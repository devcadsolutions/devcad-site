"use client";

import { useEffect, useRef } from "react";

/* An AutoCAD-style crosshair that follows the pointer across the hero sheet,
   with a live coordinate readout. Fine pointers only, and never under reduced motion. */
export default function Crosshair() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const sheet = el?.parentElement;
    if (!el || !sheet) return;
    const fine = window.matchMedia("(pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduced.matches) return;

    const readout = el.querySelector<HTMLElement>(".ch-read");
    let raf = 0;
    let x = 0;
    let y = 0;
    const draw = () => {
      el.style.setProperty("--cx", `${x}px`);
      el.style.setProperty("--cy", `${y}px`);
      if (readout) readout.textContent = `X ${(x * 10).toFixed(0).padStart(5, " ")}  Y ${(y * 10).toFixed(0).padStart(5, " ")}`;
    };
    const onMove = (e: PointerEvent) => {
      const r = sheet.getBoundingClientRect();
      x = e.clientX - r.left;
      y = e.clientY - r.top;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
      el.classList.add("on");
    };
    const onLeave = () => el.classList.remove("on");
    sheet.addEventListener("pointermove", onMove);
    sheet.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      sheet.removeEventListener("pointermove", onMove);
      sheet.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={ref} className="crosshair" aria-hidden="true">
      <span className="ch-h" />
      <span className="ch-v" />
      <span className="ch-box" />
      <span className="ch-read" />
    </div>
  );
}
