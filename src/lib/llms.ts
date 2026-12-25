import { siteConfig } from "@/config/site";
import { publishedNotes, type NoteBlock } from "@/content/notes";
import { faq } from "@/content/faq";
import { categoryOf, orderedProjects, caseStudyHref } from "@/lib/work";

const base = siteConfig.url.replace(/\/$/, "");
const u = (p: string) => `${base}${p}`;

const intro = `# DevCAD Solutions

> DevCAD Solutions is the practice of Justine Bautista, a civil engineer and Senior Developer in Metro Manila, Philippines. Justine builds Revit API add-ins, AutoCAD .NET and AutoLISP automation, and Autodesk Platform Services (APS) cloud workflows for engineering and design teams, working remotely with firms in the UAE, Australia, Japan and elsewhere.

- Current role: Senior Developer at Cracknell (UAE-based), building internal BIM automation.
- Background: design engineering (incinerator plant modelling for Kawasaki projects), then CAD and BIM software for Australian engineering firms.
- Contact: ${u("/contact/")} or ${siteConfig.links.email}. LinkedIn: ${siteConfig.links.linkedin}
- Web and app development is offered separately at https://website.devcad.tech`;

function services() {
  return `## Services\n\n${siteConfig.services
    .map((s) => `- ${s.title}: ${s.description} Typical first version: ${s.timeline.toLowerCase().replace("-", " to ")}. Tools: ${s.tools.join(", ")}.`)
    .join("\n")}`;
}

/** Short index for AI assistants, following the llms.txt convention. */
export function llmsTxt() {
  const work = orderedProjects
    .map((p) => `- [${p.title}](${u(caseStudyHref(p.slug))}): ${p.overview}`)
    .join("\n");
  const notes = publishedNotes.map((n) => `- [${n.title}](${u(`/notes/${n.slug}/`)}): ${n.summary}`).join("\n");
  return `${intro}

${services()}

## Main pages

- [Services](${u("/services/")}): what can be built, timelines, process and common questions
- [Work](${u("/work/")}): case studies grouped by Revit, AutoCAD and APS
- [About](${u("/about/")}): background and career
- [Notes](${u("/notes/")}): technical write-ups with code
- [Contact](${u("/contact/")}): send a project brief

## Case studies

${work}

## Notes

${notes}

## Optional

- [Full text for AI assistants](${u("/llms-full.txt")}): every case study, note and FAQ answer in one file
`;
}

const block = (b: NoteBlock) =>
  b.type === "h2" ? `### ${b.text}` : b.type === "p" ? b.text : b.type === "list" ? b.items.map((i) => `- ${i}`).join("\n") : "```" + b.lang + "\n" + b.code + "\n```";

/** Everything in one file, so an assistant can answer from the source instead of guessing. */
export function llmsFullTxt() {
  const work = orderedProjects
    .map((p) =>
      [
        `## ${p.title}`,
        `URL: ${u(caseStudyHref(p.slug))}`,
        `Category: ${categoryOf(p)?.label ?? ""}${p.employer ? ` | Built at ${p.employer}` : ""}`,
        `Overview: ${p.overview}`,
        `Problem: ${p.problem}`,
        `Solution: ${p.solution}`,
        `Result: ${p.result}`,
        `Key features: ${p.keyFeatures.join("; ")}`,
        `Technology: ${p.technologies.join(", ")}`,
      ].join("\n")
    )
    .join("\n\n");
  const notes = publishedNotes
    .map((n) => [`## ${n.title}`, `URL: ${u(`/notes/${n.slug}/`)} | Published ${n.date}`, n.summary, ...n.body.map(block)].join("\n\n"))
    .join("\n\n");
  const qa = faq.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n");
  return `${intro}

${services()}

# Frequently asked questions

${qa}

# Case studies

${work}

# Notes

${notes}
`;
}
