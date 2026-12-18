const LEFTS = [26.4, 50, 73.6];

// three captioned columns on the lower band (Situation / Problem / UX Approach)
export default function Cols({ rows }) {
  return (
    <div className="cols">
      {rows.map(([h, p], i) => (
        <div key={h} className="rv" style={{ left: `${LEFTS[i]}vw`, transitionDelay: `${0.15 + i * 0.12}s` }}>
          <h3>{h}</h3>
          <p>{p}</p>
        </div>
      ))}
    </div>
  );
}
