import SnapPoints from '../SnapPoints';

// sits over the cover photo: the first screen shows the cover, scrolling on swaps in the concept over the key image
export default function ConceptSection({ title, concept }) {
  return (
    <section data-proj={title} className="spacer dual">
      <div className="pin">
        <div className="sc2" />
        <div className="cx">
          <img className="cbg" src={concept.bg} alt="" />
          <i className="cbgs" />
          <p className="key rv">Concept</p>
          <div className="info rv" style={{ transitionDelay: '.12s' }}>
            <div className="role">
              <h2>Keywords</h2>
              <div className="pills">{concept.keywords.map(k => <span key={k}>{k}</span>)}</div>
            </div>
            <div className="topic">
              <h2>{concept.paraH}</h2>
              <p>{concept.para}</p>
            </div>
          </div>
        </div>
      </div>
      <SnapPoints screens={2} />
    </section>
  );
}
