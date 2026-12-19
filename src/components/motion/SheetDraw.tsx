/* The sheet's border lines, drawn in as if by a plotter pen when the page loads. */
export default function SheetDraw() {
  return (
    <svg className="sheet-draw" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 100">
      <rect className="sd-outer" x="0" y="0" width="100" height="100" pathLength={1} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
