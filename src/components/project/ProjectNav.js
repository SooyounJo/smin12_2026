// right-edge bars on the project pages, one per section that has data-proj
export default function ProjectNav({ items, onSelect }) {
  return (
    <nav id="pnav" aria-label="Projects">
      {items.map((label, i) => (
        <button key={label} type="button" aria-label={label} onClick={() => onSelect(i)}>
          <i />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
