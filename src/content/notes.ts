export type NoteBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "list"; items: string[] }
  | { type: "code"; lang: string; code: string };

export type Note = {
  slug: string;
  title: string;
  summary: string;
  /** ISO date */
  date: string;
  tags: string[];
  /** Drafts are only built when NEXT_PUBLIC_SHOW_DRAFTS=1, for review. */
  draft?: boolean;
  related?: string[];
  body: NoteBlock[];
};

export const notes: Note[] = [
  {
    slug: "contour-lines-to-revit-toposolid",
    title: "Turning contour lines in a linked DWG into a Revit toposolid",
    summary:
      "The general approach behind Import Topo from CAD: read the contours from the linked drawing, collect clean points with real elevations, and create the toposolid in one transaction.",
    date: "2026-11-08",
    tags: ["Revit API", "Toposolid", "CAD import", "C#"],
    related: ["cracknell-import-topo-from-cad"],
    body: [
      {
        type: "p",
        text: "Site teams usually get topography as a survey drawing: contour polylines drawn at their real elevations. Rebuilding that terrain in Revit by hand means placing points one at a time, which is slow and easy to get wrong. The add-in reads the linked drawing instead. This note covers the general approach, not the production code.",
      },
      { type: "h2", text: "1. Read the geometry from the linked drawing" },
      {
        type: "p",
        text: "A linked or imported DWG is an ImportInstance. Its geometry comes back as a GeometryInstance, and GetInstanceGeometry() returns it with the link's transform already applied, so the points land where the drawing sits in the model.",
      },
      {
        type: "code",
        lang: "csharp",
        code: `var options = new Options { ComputeReferences = false };
var points = new List<XYZ>();

foreach (var obj in importInstance.get_Geometry(options))
{
    if (obj is not GeometryInstance gi) continue;
    foreach (var item in gi.GetInstanceGeometry())
    {
        switch (item)
        {
            case PolyLine pl: points.AddRange(pl.GetCoordinates()); break;
            case Curve c:     points.AddRange(c.Tessellate());      break;
        }
    }
}`,
      },
      { type: "h2", text: "2. Clean the points before Revit sees them" },
      {
        type: "list",
        items: [
          "Contours drawn flat at Z = 0 carry no elevation. Check for that early and tell the user, instead of building a flat toposolid.",
          "Neighbouring polylines share vertices. Merge points that sit within a small tolerance so the surface doesn't get spikes.",
          "Very dense polylines add points without adding accuracy. Thinning them keeps the toposolid fast to edit.",
        ],
      },
      { type: "h2", text: "3. Create the toposolid" },
      {
        type: "p",
        text: "Revit 2024 replaced topography surfaces with toposolids. Toposolid.Create takes the points, a toposolid type and a level, and runs inside a normal transaction.",
      },
      {
        type: "code",
        lang: "csharp",
        code: `var typeId = new FilteredElementCollector(doc)
    .OfClass(typeof(ToposolidType))
    .FirstElementId();

using var tx = new Transaction(doc, "Import topo from CAD");
tx.Start();
var topo = Toposolid.Create(doc, cleanedPoints, typeId, levelId);
tx.Commit();`,
      },
      { type: "h2", text: "Worth building in" },
      {
        type: "list",
        items: [
          "A way to pick which DWG layers hold the contours, since survey drawings mix contours with text, grids and boundaries.",
          "A short summary before anything is created: how many points, and the lowest and highest elevation found.",
          "A single transaction, so a wrong pick is one undo away.",
        ],
      },
    ],
  },
  {
    slug: "revit-pdf-dwg-exports-with-aps",
    title: "Batch PDF and DWG exports from Revit models with Autodesk Platform Services",
    summary:
      "How a cloud export workflow is put together: package the model and its links, upload in chunks, run a Model Derivative job, then collect the drawings. No local Revit machine needed.",
    date: "2026-12-19",
    tags: ["APS", "Model Derivative", "Revit", "PDF export", "DWG export"],
    related: ["revit-pdf-dwg-exporter-via-aps", "revit-link-packaging-workflow-for-aps-translation", "large-revit-model-processing-with-aps"],
    body: [
      {
        type: "p",
        text: "Publishing sheet sets from a desktop Revit session ties up a machine and a person, one set at a time. Autodesk Platform Services (APS) can do the heavy part in the cloud. This note walks through the shape of that workflow and the places it usually goes wrong. It covers the general approach, not production code.",
      },
      { type: "h2", text: "1. Package the model with its links" },
      {
        type: "p",
        text: "A host model with linked RVTs only translates correctly if the links travel with it in the folder structure the host expects. Put the host and its links in one ZIP, keep the relative paths, and tell the translation job which file is the root.",
      },
      {
        type: "code",
        lang: "json",
        code: `{
  "input": {
    "urn": "<base64 URN of the uploaded ZIP>",
    "compressedUrn": true,
    "rootFilename": "Project-Host.rvt"
  },
  "output": {
    "formats": [{ "type": "svf2", "views": ["2d", "3d"] }]
  }
}`,
      },
      { type: "h2", text: "2. Upload large files in chunks" },
      {
        type: "p",
        text: "Big models fail as single uploads. The Object Storage Service hands out signed S3 upload URLs for each part, so the file goes up in chunks and a dropped connection only costs one part. Trim what the export doesn't need first: purged families, old design options and unused CAD imports all add size.",
      },
      {
        type: "list",
        items: [
          "Request signed URLs for the parts: GET .../buckets/{bucket}/objects/{name}/signeds3upload?parts=N",
          "PUT each chunk to its URL, retrying only the chunks that fail",
          "Finish with a POST to the same signeds3upload endpoint, passing the upload key",
        ],
      },
      { type: "h2", text: "3. Run the job and watch the manifest" },
      {
        type: "p",
        text: "POST the job to the Model Derivative designdata/job endpoint, then poll the manifest until it reports success or failure. The manifest is also where the 2D sheets show up, each as its own derivative. For Revit 2022 and later files, sheets come through as vector PDFs you can download directly.",
      },
      {
        type: "p",
        text: "Which outputs you get, DWG included, depends on the file version and the formats Model Derivative supports for Revit at the time. Check Autodesk's supported formats table rather than assuming.",
      },
      { type: "h2", text: "Worth building in" },
      {
        type: "list",
        items: [
          "A preflight checklist before upload: sheets published, links loaded, file names without odd characters. Most failed jobs come from skipped preparation, not from APS.",
          "Visible progress through each stage (upload, translate, extract, download), so users don't start the job twice.",
          "Readable error messages that point at the cause, such as a missing link or an unsupported file version.",
        ],
      },
    ],
  },
  {
    slug: "autolisp-to-csharp-autocad-net",
    title: "Moving an old AutoLISP routine to C# and the AutoCAD .NET API",
    summary:
      "A side-by-side example of porting a small LISP command to a C# plugin, and the checklist I use to decide when a routine is worth moving at all.",
    date: "2026-12-19",
    tags: ["AutoLISP", "AutoCAD .NET", "C#", "Legacy modernisation"],
    related: ["autocad-tool-palette-cad-productivity-tools"],
    body: [
      {
        type: "p",
        text: "Most offices have a folder of AutoLISP routines that one person wrote years ago. They still work, mostly, but nobody wants to touch them. Moving the important ones to C# gives you proper error handling, a debugger, version control that people actually use, and a path to WPF dialogs and installers.",
      },
      { type: "h2", text: "The LISP version" },
      {
        type: "p",
        text: "A typical small routine: pick objects and move them onto a layer, creating the layer if it's missing.",
      },
      {
        type: "code",
        lang: "lisp",
        code: `(defun c:TOLAYER (/ ss lay)
  (setq lay "A-ANNO-NOTE")
  (if (not (tblsearch "LAYER" lay))
    (command "_.-LAYER" "_M" lay ""))
  (if (setq ss (ssget))
    (command "_.CHPROP" ss "" "_LA" lay ""))
  (princ))`,
      },
      { type: "h2", text: "The C# version" },
      {
        type: "p",
        text: "The same command as a .NET plugin. Everything happens inside one transaction, so a failure leaves the drawing as it was, and there's no reliance on command-line prompts that change between versions.",
      },
      {
        type: "code",
        lang: "csharp",
        code: `[CommandMethod("TOLAYER", CommandFlags.Modal | CommandFlags.UsePickSet)]
public void ToLayer()
{
    const string layer = "A-ANNO-NOTE";
    var doc = Application.DocumentManager.MdiActiveDocument;
    var ed = doc.Editor;

    var sel = ed.GetSelection();
    if (sel.Status != PromptStatus.OK) return;

    using var tr = doc.Database.TransactionManager.StartTransaction();
    var layers = (LayerTable)tr.GetObject(doc.Database.LayerTableId, OpenMode.ForRead);
    if (!layers.Has(layer))
    {
        layers.UpgradeOpen();
        var rec = new LayerTableRecord { Name = layer };
        layers.Add(rec);
        tr.AddNewlyCreatedDBObject(rec, true);
    }

    foreach (var id in sel.Value.GetObjectIds())
    {
        var ent = (Entity)tr.GetObject(id, OpenMode.ForWrite);
        ent.Layer = layer;
    }
    tr.Commit();
    ed.WriteMessage($"\\n{sel.Value.Count} object(s) moved to {layer}.");
}`,
      },
      { type: "h2", text: "When a routine is worth moving" },
      {
        type: "list",
        items: [
          "It's used every week by more than one person.",
          "It breaks quietly, or only one person knows how to fix it.",
          "It needs a proper dialog, settings, or to talk to Excel, a database or the web.",
          "It has to run across several AutoCAD versions and be installed the same way on every machine.",
        ],
      },
      {
        type: "p",
        text: "Small one-off helpers can stay as LISP. The goal is to move the routines the office depends on, not to rewrite everything.",
      },
    ],
  },
  {
    slug: "embed-aps-viewer-in-a-web-app",
    title: "Embedding the Autodesk APS Viewer in a web app, without leaking your keys",
    summary:
      "The smallest working setup for showing a Revit or DWG model in the browser: a server route that hands out short-lived viewer tokens, and a page that loads the model by URN.",
    date: "2026-12-24",
    tags: ["APS", "Viewer", "JavaScript", "Revit", "Web app"],
    related: ["aps-viewer-web-based-model-viewer", "projectforge-aps-enabled-model-viewer"],
    body: [
      {
        type: "p",
        text: "Sending a model link is easier than asking someone to install Revit. The Autodesk Platform Services (APS) Viewer shows translated models in any browser. Getting a first model on screen is quick. Most of the mistakes come from the setup around it, the token most of all. This note covers the general approach, not production code.",
      },
      { type: "h2", text: "1. Keep the client secret on the server" },
      {
        type: "p",
        text: "The viewer needs an access token, and the token comes from your APS client ID and secret. The secret must never reach the browser. Add a small server route that asks APS for a two-legged token with only the viewables:read scope, and return just the token and its expiry.",
      },
      {
        type: "code",
        lang: "javascript",
        code: `// Node / Express
app.get("/api/viewer-token", async (req, res) => {
  const basic = Buffer.from(
    \`\${process.env.APS_CLIENT_ID}:\${process.env.APS_CLIENT_SECRET}\`
  ).toString("base64");

  const r = await fetch("https://developer.api.autodesk.com/authentication/v2/token", {
    method: "POST",
    headers: {
      Authorization: \`Basic \${basic}\`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials&scope=viewables:read",
  });
  const { access_token, expires_in } = await r.json();
  res.json({ access_token, expires_in });
});`,
      },
      {
        type: "p",
        text: "A viewables:read token can only display models. If someone copies it out of the browser, they can't upload, delete or read your buckets.",
      },
      { type: "h2", text: "2. Load the viewer and the model" },
      {
        type: "p",
        text: "Include the viewer's script and stylesheet from Autodesk's CDN (version 7), then start it with a function that fetches your token. The model is identified by its URN, which is the base64 ID you get when the file is uploaded and translated.",
      },
      {
        type: "code",
        lang: "javascript",
        code: `const options = {
  env: "AutodeskProduction2",
  api: "streamingV2",
  getAccessToken: async (done) => {
    const { access_token, expires_in } = await fetch("/api/viewer-token").then((r) => r.json());
    done(access_token, expires_in);
  },
};

Autodesk.Viewing.Initializer(options, () => {
  const viewer = new Autodesk.Viewing.GuiViewer3D(document.getElementById("viewer"));
  viewer.start();
  Autodesk.Viewing.Document.load(\`urn:\${urn}\`, (doc) => {
    viewer.loadDocumentNode(doc, doc.getRoot().getDefaultGeometry());
  }, (code, message) => console.error("Could not load model", code, message));
});`,
      },
      { type: "h2", text: "Where it usually goes wrong" },
      {
        type: "list",
        items: [
          "The model was never translated. Uploading a file isn't enough: run a Model Derivative job and wait for the manifest to report success before you try to show it.",
          "The URN is wrong. It has to be URL-safe base64 with no padding, and the same string you translated.",
          "The viewer opens a 3D view nobody wanted. getDefaultGeometry() picks one for you. To open a sheet, search the document for 2D viewables and load that node instead.",
          "Tokens expire after about an hour. Because getAccessToken fetches a new one, long sessions keep working.",
        ],
      },
      { type: "h2", text: "Worth building in" },
      {
        type: "list",
        items: [
          "A loading state and a clear message when a model is still translating.",
          "A list of sheets and views, so people don't have to use the viewer's own model browser.",
          "Simple access rules on the token route, so only signed-in users can open client models.",
        ],
      },
    ],
  },
  {
    slug: "custom-revit-ribbon-tab-for-addins",
    title: "Building a custom Revit ribbon tab for your firm's add-ins",
    summary:
      "How to give internal Revit tools one home: an external application that creates a tab and panels at startup, a manifest file, and a few habits that keep the toolbar tidy as tools are added.",
    date: "2026-12-24",
    tags: ["Revit API", "Ribbon", "C#", "Add-ins", "BIM tools"],
    related: ["cracknell-revit-toolbar"],
    body: [
      {
        type: "p",
        text: "Once a team has more than a few Revit add-ins, nobody can find them. Each one adds a button under the shared Add-Ins tab, and the newest tools get used least. A custom ribbon tab fixes that: one branded tab, panels grouped by task, and a single installer. This note covers the general approach, not production code.",
      },
      { type: "h2", text: "1. Create the tab when Revit starts" },
      {
        type: "p",
        text: "The ribbon is built by an external application, a class that implements IExternalApplication. Revit calls OnStartup once, which is where you create the tab, its panels and the buttons. Each button points to an external command class in your assembly.",
      },
      {
        type: "code",
        lang: "csharp",
        code: `public class App : IExternalApplication
{
    const string Tab = "DevCAD";

    public Result OnStartup(UIControlledApplication app)
    {
        app.CreateRibbonTab(Tab);
        var site = app.CreateRibbonPanel(Tab, "Site");

        var path = Assembly.GetExecutingAssembly().Location;
        var data = new PushButtonData("ImportTopo", "Import\\nTopo", path,
                                      "DevCAD.Commands.ImportTopoCommand")
        {
            ToolTip = "Create a toposolid from contour lines in a linked DWG.",
            LargeImage = LoadIcon("topo32.png"),
            Image = LoadIcon("topo16.png"),
        };
        site.AddItem(data);
        return Result.Succeeded;
    }

    public Result OnShutdown(UIControlledApplication app) => Result.Succeeded;
}`,
      },
      { type: "h2", text: "2. Register it with a manifest" },
      {
        type: "p",
        text: "Revit finds add-ins through .addin files in its Addins folder, one folder per Revit version. Register the application once. The buttons it creates load their commands from the same DLL, so you don't need a manifest entry per tool.",
      },
      {
        type: "code",
        lang: "xml",
        code: `<?xml version="1.0" encoding="utf-8"?>
<RevitAddIns>
  <AddIn Type="Application">
    <Name>DevCAD Tools</Name>
    <Assembly>C:\\Program Files\\DevCAD\\DevCAD.Tools.dll</Assembly>
    <FullClassName>DevCAD.App</FullClassName>
    <AddInId>8f1c6a52-3b0e-4d6a-9a77-2f3e1d4c5b60</AddInId>
    <VendorId>DEVCAD</VendorId>
  </AddIn>
</RevitAddIns>`,
      },
      { type: "h2", text: "Habits that keep it tidy" },
      {
        type: "list",
        items: [
          "Group panels by what people are doing (Site, Families, Sheets, QA), not by who wrote the tool.",
          "Give every button a tooltip that says what it changes in the model. People try tools they understand.",
          "Use stacked or pulldown buttons for related tools, so the tab still fits on a laptop screen.",
          "Grey out tools that don't apply with IExternalCommandAvailability, for example a sheet tool when no sheet is open.",
          "Keep one installer that copies the DLL and the .addin files for every supported Revit version.",
        ],
      },
      {
        type: "p",
        text: "Adding a new tool then means writing one command class and one PushButtonData, and the whole team sees it at their next restart.",
      },
    ],
  },
  {
    slug: "automate-acc-forma-project-user-access",
    title: "Adding users to Autodesk Construction Cloud (Forma) projects with the Admin API",
    summary:
      "Why project access is worth automating, and how the Admin API assigns users and product access across many projects in a few calls instead of an afternoon in project settings.",
    date: "2026-12-24",
    tags: ["APS", "ACC", "Forma", "Admin API", "Permissions"],
    related: ["forma-admin-permission-management-tool"],
    body: [
      {
        type: "p",
        text: "Giving a new starter access to twenty projects in Autodesk Construction Cloud, which Autodesk now documents under the Forma name, means opening each project's settings and adding them by hand. The Admin API does the same in a loop. This note covers the general approach, not production code.",
      },
      { type: "h2", text: "1. Get the right token and project ID" },
      {
        type: "list",
        items: [
          "The endpoints need the account:write scope. Use a three-legged token from an admin who signs in, or a two-legged token that acts as an admin by sending their user ID in the User-Id header.",
          "Project IDs from the Data Management API start with \"b.\". The Admin API wants the same ID without that prefix.",
          "These endpoints work with ACC projects, not older BIM 360 ones.",
        ],
      },
      { type: "h2", text: "2. Add one user" },
      {
        type: "p",
        text: "POST the user's email and the products they should see. Product access is set per product (docs, build, designCollaboration, modelCoordination and so on) as administrator, member or none.",
      },
      {
        type: "code",
        lang: "javascript",
        code: `await fetch(
  \`https://developer.api.autodesk.com/construction/admin/v1/projects/\${projectId}/users\`,
  {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${token}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: "new.starter@example.com",
      products: [
        { key: "projectAdministration", access: "none" },
        { key: "docs", access: "member" },
        { key: "designCollaboration", access: "member" },
      ],
    }),
  }
);`,
      },
      {
        type: "p",
        text: "Watch the rules for projectAdministration: if it's none, the other products must be member, and if it's administrator, they must all be administrator. Member isn't allowed for projectAdministration itself.",
      },
      { type: "h2", text: "3. Add many users at once" },
      {
        type: "p",
        text: "For a batch, POST to projects/{projectId}/users:import on the v2 path with a users array, up to 200 per request. The call returns 202 and finishes in the background, so check the project's user list afterwards. Set suppressAdministrativeEmails if you don't want everyone to get an invite email.",
      },
      { type: "h2", text: "Worth building in" },
      {
        type: "list",
        items: [
          "Access templates by role (designer, reviewer, site team), so admins pick a role instead of ticking product boxes.",
          "A preview of every change before it runs, across all selected projects.",
          "A log of who granted what and when. The API doesn't keep one for you in a form that's easy to report on.",
        ],
      },
    ],
  },
  {
    slug: "reload-revit-links-local-and-cloud-api",
    title: "Finding and reloading broken Revit links with the API, local and cloud",
    summary:
      "How a link manager reads every Revit link's status, reloads the ones that moved, and points cloud links at the right ACC model, plus the rules that keep it from fighting Revit.",
    date: "2026-12-28",
    tags: ["Revit API", "Revit links", "ACC", "C#", "Model management"],
    related: ["revit-link-manager-reference-workflow-tool"],
    body: [
      {
        type: "p",
        text: "Open a large project and the Manage Links dialog often tells a sad story: links Not Found because a folder was renamed, cloud models that point to an old copy, links someone unloaded months ago. Fixing them one row at a time is slow. A small add-in can report every link at once and repair most of them in a single pass. This note covers the general approach, not production code.",
      },
      { type: "h2", text: "1. List every link and its status" },
      {
        type: "p",
        text: "Each Revit link in a model is a RevitLinkType (the file) with one or more RevitLinkInstance elements (its placements). The type holds the external file reference, which tells you the saved path and whether Revit could load it.",
      },
      {
        type: "code",
        lang: "csharp",
        code: `var report = new List<(string Name, string Path, LinkedFileStatus Status)>();

foreach (RevitLinkType link in new FilteredElementCollector(doc).OfClass(typeof(RevitLinkType)))
{
    if (link.IsNestedLink) continue;            // nested links are managed by their parent
    var ext = link.GetExternalFileReference();
    var path = ModelPathUtils.ConvertModelPathToUserVisiblePath(ext.GetAbsolutePath());
    report.Add((link.Name, path, ext.GetLinkedFileStatus()));
}`,
      },
      {
        type: "p",
        text: "LinkedFileStatus separates the cases you care about: Loaded, NotFound, Unloaded, and a few others such as an invalid or locally unloaded link. That list alone is worth showing to the team before anything changes.",
      },
      { type: "h2", text: "2. Reload from a new local path" },
      {
        type: "p",
        text: "When a link is Not Found because files moved, search the new project folder for a file with the same name and reload from it. LoadFrom takes a ModelPath and a workset configuration, and returns a LinkLoadResult that says whether it worked.",
      },
      {
        type: "code",
        lang: "csharp",
        code: `var newPath = ModelPathUtils.ConvertUserVisiblePathToModelPath(foundFile);
// null keeps the worksets the link had open before
LinkLoadResult result = link.LoadFrom(newPath, null);

if (result.LoadResult != LinkLoadResultType.LinkLoaded)
    log.Add($"{link.Name}: {result.LoadResult}");`,
      },
      { type: "h2", text: "3. Point a link at a cloud model" },
      {
        type: "p",
        text: "Models in Autodesk Construction Cloud aren't addressed by a file path. Build a cloud ModelPath from the region and the project and model GUIDs, then load from it the same way. The GUIDs come from the cloud model you want to link, for example from the Data Management API or from a host model that already links it correctly.",
      },
      {
        type: "code",
        lang: "csharp",
        code: `ModelPath cloudPath = ModelPathUtils.ConvertCloudGUIDsToCloudPath(
    ModelPathUtils.CloudRegionUS, projectGuid, modelGuid);

link.LoadFrom(cloudPath, null);`,
      },
      { type: "h2", text: "Rules that keep it out of trouble" },
      {
        type: "list",
        items: [
          "Load, reload and unload links with no transaction open. Revit runs those operations itself, so call them between transactions, not inside one.",
          "Warn the user first: loading links clears the model's undo history, so earlier steps can't be undone afterwards.",
          "Report first, fix second. Show the full list with the proposed new path for each link and let a person approve it.",
          "Match on file name and check the match. Two folders can hold files with the same name, so warn instead of guessing.",
          "Leave nested links alone. Repair them in the model that owns them.",
          "Log every change with the old and new path, so a wrong repair is easy to undo.",
        ],
      },
    ],
  },
];

const showDrafts = process.env.NEXT_PUBLIC_SHOW_DRAFTS === "1";

export const publishedNotes = notes
  .filter((n) => showDrafts || !n.draft)
  .sort((a, b) => b.date.localeCompare(a.date));
