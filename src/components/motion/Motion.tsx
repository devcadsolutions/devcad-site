"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/*
 * Site-wide motion, all in one place:
 *  - a plotter-style wipe between pages (cover, navigate, reveal)
 *  - reveal-on-scroll for anything matching REVEAL
 *  - a ruler-style scroll progress bar and a compact header once scrolled
 *
 * Nothing here runs when the visitor prefers reduced motion, and without
 * JavaScript every element is simply visible: the hidden start states only
 * apply under html.motion, which this component adds.
 */

const REVEAL = [
  ".h2",
  ".section-head .lede",
  ".schedule tbody tr",
  ".detail",
  ".legend > li",
  ".steps > li",
  ".title-block > div",
  ".demo-split > *",
  ".closing-grid > *",
  ".checklist-ink > li",
  ".filters",
  ".timeline > li",
  ".cs-block > *",
  ".gallery",
  ".cs-placeholder",
  ".brief",
  ".next-steps > li",
  ".career > li",
  ".portrait",
  ".checklist > li",
  ".prose > p",
  "[data-reveal]",
].join(",");

const SHEETS: [string, string, string][] = [
  ["/work/case-studies/", "W-0xx", "Case study"],
  ["/work/", "W-001", "Work"],
  ["/services/", "S-001", "Services"],
  ["/about/", "P-001", "About"],
  ["/contact/", "C-001", "Contact"],
  ["/downloads/", "D-001", "Downloads"],
  ["/notes/", "N-001", "Notes"],
];

function sheetFor(path: string): [string, string] {
  for (const [prefix, code, label] of SHEETS) if (path.startsWith(prefix)) return [code, label];
  return ["A-001", "Home"];
}

const COVER_MS = 420;

export default function Motion() {
  const pathname = usePathname();
  const router = useRouter();
  const [label, setLabel] = useState<[string, string]>(["A-001", "Home"]);
  const enabled = useRef(false);
  const pending = useRef<string | null>(null);

  // Turn motion on once, unless the visitor asked for less of it.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      enabled.current = !mq.matches;
      document.documentElement.classList.toggle("motion", enabled.current);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // Reveal on scroll. Re-scanned on every route change.
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("motion")) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          // Also reveal anything already scrolled past, so a fast scroll or a jump never leaves gaps.
          if (e.isIntersecting || e.boundingClientRect.bottom < 0) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    const scan = () => {
      const els = document.querySelectorAll<HTMLElement>(REVEAL);
      els.forEach((el) => {
        if (el.classList.contains("is-in") || el.dataset.rv) return;
        el.dataset.rv = "1";
        // Stagger siblings that share a parent.
        const parent = el.parentElement;
        if (parent) {
          const i = Array.from(parent.children).indexOf(el);
          el.style.setProperty("--ri", String(Math.min(i, 8)));
        }
        io.observe(el);
      });
    };
    scan();
    // Some sections render after hydration (galleries, demos).
    const t = window.setTimeout(scan, 400);
    return () => {
      window.clearTimeout(t);
      io.disconnect();
    };
  }, [pathname]);

  // Scroll progress and compact header.
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? window.scrollY / max : 0;
        document.documentElement.style.setProperty("--scroll", p.toFixed(4));
        document.documentElement.classList.toggle("scrolled", window.scrollY > 24);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  // Page transitions: cover the page, navigate, then reveal the new one.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!enabled.current || e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      // Same page, hash only: let the browser scroll.
      if (url.pathname === location.pathname && url.search === location.search) return;
      // Runs in the capture phase, ahead of Next's own Link handler, which we take over here.
      e.preventDefault();
      e.stopPropagation();
      const href = url.pathname + url.search + url.hash;
      pending.current = href;
      setLabel(sheetFor(url.pathname));
      document.documentElement.classList.remove("plot-in");
      document.documentElement.classList.add("plot-out");
      window.setTimeout(() => router.push(href), COVER_MS);
      // Safety net: never leave the cover up if the route doesn't change.
      window.setTimeout(() => {
        if (pending.current === href) {
          pending.current = null;
          document.documentElement.classList.remove("plot-out");
        }
      }, 4000);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  // When the new route has rendered, wipe the cover away.
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("plot-out")) return;
    pending.current = null;
    window.scrollTo(0, 0);
    root.classList.remove("plot-out");
    root.classList.add("plot-in");
    const t = window.setTimeout(() => root.classList.remove("plot-in"), 900);
    return () => window.clearTimeout(t);
  }, [pathname]);

  const [code, name] = label;
  return (
    <>
      <div className="scroll-ruler" aria-hidden="true" />
      <div className="plotter" aria-hidden="true">
        <div className="plotter-head" />
        <div className="plotter-label">
          <span className="lettering">Plotting sheet</span>
          <strong>{code}</strong>
          <span>{name}</span>
        </div>
      </div>
    </>
  );
}
