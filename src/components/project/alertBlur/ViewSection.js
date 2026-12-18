// two prototype photos on the left, a grid of form studies on the right
export default function ViewSection({ title, view }) {
  return (
    <section className="pEx abView">
      <h2 className="ptitle">{title}</h2>
      <figure className="f1"><img src={view.main.src} alt={view.main.alt} /></figure>
      <figure className="f2"><img src={view.sub.src} alt={view.sub.alt} /></figure>
      <figure className="f3 fgrid">
        {view.grid.map(src => <img key={src} src={src} alt="" loading="lazy" />)}
      </figure>
    </section>
  );
}
