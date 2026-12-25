import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { categories, orderedProjects, caseStudyHref } from "@/lib/work";
import { publishedNotes } from "@/content/notes";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.url.replace(/\/$/, "");
  const paths = [
    "/",
    "/work/",
    "/services/",
    "/about/",
    "/contact/",
    "/downloads/",
    ...categories.map((c) => `/work/${c.slug}/`),
    ...orderedProjects.map((p) => caseStudyHref(p.slug)),
    ...publishedNotes.filter((n) => !n.draft).flatMap((n, i) => (i === 0 ? ["/notes/", `/notes/${n.slug}/`] : [`/notes/${n.slug}/`])),
  ];
  const priority = (p: string) => (p === "/" ? 1 : ["/services/", "/work/", "/about/", "/contact/"].includes(p) ? 0.8 : 0.6);
  const noteDate = new Map(publishedNotes.map((n) => [`/notes/${n.slug}/`, new Date(n.date)]));
  return paths.map((p) => ({ url: `${base}${p}`, lastModified: noteDate.get(p) ?? new Date(), changeFrequency: "monthly" as const, priority: priority(p) }));
}
