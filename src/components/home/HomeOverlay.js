import ProjectInfo from '../project/ProjectInfo';

function MetaLines({ lines = [] }) {
  return lines.map((l, i) => (i ? <span key={l}>{l}</span> : <b key={l}>{l}</b>));
}

// #kind, #tags, #title and #prompt are rewritten in place by the engine (project change, end screen),
// so their React children must stay constant: always the first project's values
export default function HomeOverlay({ brand, first, project, projects, current, onOpen, onSelect }) {
  return (
    <div id="ui">
      <p className="meta" id="metaMain">
        <b>{brand}</b>
        <span id="kind">{first.kind}</span>
        <span id="tags">{first.tags}</span>
      </p>
      <p className="meta" id="metaDetail"><MetaLines lines={project.meta} /></p>
      <div className="head" id="head">
        <h1 className="title" id="title">{first.title}</h1>
        <nav className="dots" id="dots" aria-label="Projects">
          {projects.map((st, i) => (
            <button key={st.title} type="button" aria-label={st.title} aria-current={String(i === current)} onClick={() => onSelect(i)} />
          ))}
        </nav>
      </div>
      <button className="card" id="card" type="button" aria-label="Open project" onClick={onOpen}>
        <p id="prompt" aria-live="polite" />
      </button>
      <div className="info" id="info"><ProjectInfo project={project} /></div>
    </div>
  );
}
