import { publishedNotes } from "@/content/notes";
import { siteConfig } from "@/config/site";

export const dynamic = "force-static";

const base = siteConfig.url.replace(/\/$/, "");
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** RSS feed of published notes, so readers and aggregators can follow new posts. */
export function GET() {
  const items = publishedNotes
    .map((n) => {
      const url = `${base}/notes/${n.slug}/`;
      return `    <item>
      <title>${esc(n.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(`${n.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${esc(n.summary)}</description>
${n.tags.map((t) => `      <category>${esc(t)}</category>`).join("\n")}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>DevCAD Solutions Notes</title>
    <link>${base}/notes/</link>
    <atom:link href="${base}/notes/feed.xml" rel="self" type="application/rss+xml"/>
    <description>Notes on Revit API, AutoCAD .NET and Autodesk Platform Services work by Justine Bautista.</description>
    <language>en</language>
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
