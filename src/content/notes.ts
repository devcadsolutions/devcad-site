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
];

const showDrafts = process.env.NEXT_PUBLIC_SHOW_DRAFTS === "1";

export const publishedNotes = notes
  .filter((n) => showDrafts || !n.draft)
  .sort((a, b) => b.date.localeCompare(a.date));
