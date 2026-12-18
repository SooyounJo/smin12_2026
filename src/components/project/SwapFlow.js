import SnapPoints from './SnapPoints';

// scroll-pinned pair flow: each step shows two pictures side by side; scrolling swaps them in place.
// the engine toggles the .on classes while scrolling
export default function SwapFlow({ title, steps }) {
  return (
    <section className="swf" style={{ height: `${steps.length * 100}vh` }}>
      <div className="pin">
        <h2 className="ptitle">{title}</h2>
        {[0, 1].map(side => [
          <figure key={`f${side}`} className={`sf${side}`}>
            {steps.map((st, i) => (
              <img key={st[side].src} src={st[side].src} alt={st[side].title} className={i ? undefined : 'on'} loading={i ? 'lazy' : undefined} />
            ))}
          </figure>,
          <div key={`c${side}`} className={`sc${side}`}>
            {steps.map((st, i) => (
              <div key={st[side].title} className={i ? undefined : 'on'}>
                <h3>{st[side].title}</h3>
                <p>{st[side].text}</p>
              </div>
            ))}
          </div>,
        ])}
        {steps.length > 2 && (
          <div className="sdots">{steps.map((_, i) => <i key={i} className={i ? undefined : 'on'} />)}</div>
        )}
      </div>
      <SnapPoints screens={steps.length} />
    </section>
  );
}
