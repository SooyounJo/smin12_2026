// extra wheel stops inside a pinned section that is `screens` viewports tall
export default function SnapPoints({ screens }) {
  return Array.from({ length: screens - 1 }, (_, k) => (
    <i key={k} className="snap" style={{ top: `${(k + 1) * 100}vh` }} />
  ));
}
