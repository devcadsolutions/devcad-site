import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

const base = siteConfig.url.replace(/\/$/, "");
export const absUrl = (path: string) => (path.startsWith("http") ? path : `${base}${path.startsWith("/") ? "" : "/"}${path}`);

/** Per-page metadata with canonical, Open Graph and Twitter tags filled in consistently. */
export function pageMeta({
  title,
  description,
  path,
  image,
  absoluteTitle = false,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  absoluteTitle?: boolean;
  type?: "website" | "article";
}): Metadata {
  const img = absUrl(image ?? "/og.jpg");
  const long = `${title} | ${siteConfig.name}`;
  const fullTitle = absoluteTitle ? title : long.length > 60 ? `${title} | DevCAD` : long;
  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: path, types: { "application/rss+xml": [{ url: "/notes/feed.xml", title: "DevCAD Solutions Notes" }] } },
    openGraph: {
      type,
      url: absUrl(path),
      siteName: siteConfig.name,
      locale: "en_US",
      title: fullTitle,
      description,
      images: [{ url: img, alt: title }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [img] },
  };
}

export const person = {
  "@type": "Person",
  "@id": `${base}/#justine`,
  name: "Justine Bautista",
  jobTitle: "Senior Developer",
  description: "Civil engineer and senior software developer building Revit, AutoCAD and Autodesk Platform Services automation.",
  worksFor: { "@type": "Organization", name: "Cracknell" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "FEU Institute of Technology" },
  knowsAbout: ["Revit API", "AutoCAD .NET", "AutoLISP", "Autodesk Platform Services", "BIM automation", "C#", "WPF"],
  url: `${base}/about/`,
  image: `${base}/profile/prof-pic.jpg`,
  sameAs: [siteConfig.links.linkedin].filter(Boolean),
};

export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absUrl(it.path) })),
  };
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
