/** Questions clients ask before hiring. Shown on /services/ and marked up as FAQPage for search and AI answers. */
export const faq: { q: string; a: string }[] = [
  {
    q: "What does a Revit API developer do?",
    a: "A Revit API developer writes add-ins in C# that run inside Autodesk Revit and automate work people would otherwise do by hand: checking models, placing and aligning elements, building sheets and schedules, importing CAD data and exporting drawings. The tools appear as buttons on a Revit ribbon tab, so the team uses them like any other Revit command.",
  },
  {
    q: "What kinds of Revit and AutoCAD tasks can be automated?",
    a: "Anything repetitive and rule-based. Typical examples are turning survey contours from a DWG into a Revit toposolid, cleaning up survey points, loading families from CAD, building detail legends, batch exporting PDFs and DWGs, standards checks, drawing cleanup, and tool palettes for common AutoCAD commands.",
  },
  {
    q: "How long does a custom Revit add-in take to build?",
    a: "A first working version of a focused Revit tool usually takes 2 to 6 weeks. AutoCAD automation is often 1 to 5 weeks, and Autodesk Platform Services (APS) cloud workflows 3 to 8 weeks. You get working builds early, so the tool is tested on real projects before it is finished.",
  },
  {
    q: "What is Autodesk Platform Services (APS) used for?",
    a: "APS, formerly Autodesk Forge, is Autodesk's set of cloud APIs. It is used to show Revit and DWG models in a web browser, extract sheets, PDFs and data from models without opening Revit, process large models in the cloud, and automate Autodesk Construction Cloud (Forma) tasks such as project setup and user access.",
  },
  {
    q: "Can you convert old AutoLISP routines to C#?",
    a: "Yes. Routines the office depends on are rewritten as AutoCAD .NET plugins in C#, which gives proper error handling, undo-safe transactions, real dialogs and a clean installer. Small one-off LISP helpers can stay as they are; the aim is to move the routines that matter, not rewrite everything.",
  },
  {
    q: "Do you work with firms outside the Philippines?",
    a: "Yes. All work is remote. DevCAD Solutions is run by Justine Bautista, a civil engineer and Senior Developer based in Metro Manila, who has built tools for engineering and design teams in the UAE, Australia and Japan.",
  },
  {
    q: "How do we start a project?",
    a: "Send a short brief through the contact page: the task, the software and versions you use, and where it slows your team down. You get a reply with questions or a suggested approach, and part of that is working out whether the job needs a script, an add-in or just a better process.",
  },
];
