import Link from "next/link";
import SplitText from "@/components/motion/SplitText";
import SheetDraw from "@/components/motion/SheetDraw";
import type { PortfolioProject } from "@/lib/portfolio-projects";
import { caseStudyHref, categoryOf, coverImage, sheetCode } from "@/lib/work";

/* A page header drawn as a smaller sheet with a title block strip. */
export function PageHead({
  title,
  lede,
  sheet,
  meta,
  children,
}: {
  title: string;
  lede?: React.ReactNode;
  sheet: string;
  meta: { label: string; value: React.ReactNode }[];
  children?: React.ReactNode;
}) {
  return (
    <section className="wrap" style={{ paddingTop: 8, paddingBottom: 24 }} aria-labelledby="page-title">
      <div className="sheet sheet-sm">
        <SheetDraw />
        <div className="page-head">
          <h1 id="page-title" className="h1"><SplitText text={title} /></h1>
          {lede && <p className="lede">{lede}</p>}
          {children}
        </div>
        <dl className="title-block" style={{ gridTemplateColumns: `repeat(${meta.length}, minmax(0, 1fr)) 0.7fr` }}>
          {meta.map((m) => (
            <div key={m.label}>
              <dt className="lettering">{m.label}</dt>
              <dd>{m.value}</dd>
            </div>
          ))}
          <div className="sheet-no">
            <dt className="lettering">Sheet</dt>
            <dd>{sheet}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

/* Split a short label into at most two balanced lines. */
function wrapLabel(label: string, max = 12): string[] {
  if (label.length <= max) return [label];
  const words = label.split(" ");
  let best: string[] = [label];
  let bestScore = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const score = Math.max(a.length, b.length);
    if (score < bestScore) {
      bestScore = score;
      best = [a, b];
    }
  }
  return best;
}

/* A process diagram drawn in the sheet style, used where a project has no screenshot. */
function FlowDiagram({ steps, code }: { steps: string[]; code: string }) {
  const n = steps.length;
  const boxW = 112;
  const gap = 24;
  const width = n * boxW + (n - 1) * gap + 24;
  const boxY = 58;
  const boxH = 64;
  return (
    <svg viewBox={`0 0 ${width} 170`} aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <defs>
        <marker id={`arrow-${code}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0L10 5L0 10z" fill="currentColor" />
        </marker>
      </defs>
      {steps.map((step, i) => {
        const x = 12 + i * (boxW + gap);
        const lines = wrapLabel(step);
        const last = i === n - 1;
        return (
          <g key={step} className="fd-step" style={{ "--fi": i } as React.CSSProperties}>
            <circle className="fd-num" cx={x + boxW / 2} cy={boxY - 22} r="11" fill="none" stroke="currentColor" />
            <text x={x + boxW / 2} y={boxY - 18} textAnchor="middle" fontSize="11" fill="currentColor">{i + 1}</text>
            <path d={`M${x + boxW / 2} ${boxY - 11}V${boxY}`} stroke="currentColor" opacity=".6" />
            <rect
              className="fd-box"
              pathLength={1}
              x={x}
              y={boxY}
              width={boxW}
              height={boxH}
              fill="none"
              stroke="currentColor"
              strokeWidth={last ? 1.8 : 1}
            />
            {lines.map((line, j) => (
              <text
                className="fd-text"
                key={line}
                x={x + boxW / 2}
                y={boxY + boxH / 2 + (j - (lines.length - 1) / 2) * 18 + 5}
                textAnchor="middle"
                fontSize="15"
                fontWeight={last ? 600 : 500}
                fill="currentColor"
              >
                {line}
              </text>
            ))}
            {!last && (
              <path
                className="fd-arrow"
                d={`M${x + boxW + 4} ${boxY + boxH / 2}H${x + boxW + gap - 4}`}
                stroke="currentColor"
                markerEnd={`url(#arrow-${code})`}
              />
            )}
          </g>
        );
      })}
      <path d={`M12 ${boxY + boxH + 24}H${width - 12}`} stroke="currentColor" strokeDasharray="6 4" opacity=".4" />
      <text x="12" y={boxY + boxH + 42} fontSize="11" fill="currentColor" opacity=".8">Process diagram</text>
      <text x={width - 12} y={boxY + boxH + 42} textAnchor="end" fontSize="11" fill="currentColor" opacity=".8">{code}</text>
    </svg>
  );
}

/* Shown where a project has no real screenshot yet. */
export function DrawingPlaceholder({ code, title, flow }: { code: string; title: string; flow?: string[] }) {
  if (flow?.length) {
    return (
      <div className="placeholder placeholder-flow" role="img" aria-label={`${title}, process: ${flow.join(", then ")}`}>
        <FlowDiagram steps={flow} code={code} />
      </div>
    );
  }
  return (
    <div className="placeholder" role="img" aria-label={`${title}, no screenshot available`}>
      <svg viewBox="0 0 320 200" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
        <g fill="none" stroke="currentColor" strokeWidth="1">
          <path d="M160 40v120M100 100h120" strokeDasharray="6 4" opacity=".5" />
          <path d="M120 70l40-20 40 20v50l-40 20-40-20z" />
          <path d="M120 70l40 20 40-20M160 90v50" />
        </g>
        <text x="160" y="182" textAnchor="middle" fontSize="11" fill="currentColor" opacity=".8">{code} / no screenshot yet</text>
      </svg>
    </div>
  );
}

export function WorkCard({ p, no }: { p: PortfolioProject; no: number }) {
  const img = coverImage(p);
  const cat = categoryOf(p);
  const code = sheetCode(p);
  return (
    <Link href={caseStudyHref(p.slug)} className="detail">
      <div className="model">
        <div className="model-bar">
          <span>{cat?.label}</span>
          <span>{p.employer ? `Built at ${p.employer}` : p.technologies[0]}</span>
        </div>
        {img ? (
          <img src={img.src} alt={`${p.title}, screenshot`} width={img.width} height={img.height} loading="lazy" />
        ) : (
          <DrawingPlaceholder code={code} title={p.title} flow={p.flow} />
        )}
      </div>
      <div className="detail-caption">
        <span className="detail-callout" aria-hidden="true">
          <span className="bubble"><span>{no}</span><span>{code}</span></span>
        </span>
        <div>
          <h3 className="h3">{p.title}</h3>
          <p>{p.problem}</p>
        </div>
      </div>
    </Link>
  );
}
