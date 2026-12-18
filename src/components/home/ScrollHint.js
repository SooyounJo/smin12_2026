export default function ScrollHint({ onClick }) {
  return (
    <button id="scrollHint" type="button" aria-label="Scroll down to see the project" onClick={onClick}>
      <span>Scroll</span>
      <i />
    </button>
  );
}
