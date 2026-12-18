export default function BackButton({ onClick }) {
  return (
    <button className="backb" id="backBtn" type="button" aria-label="Back to works" onClick={onClick}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M10 3 5 8l5 5" />
      </svg>
      Back
    </button>
  );
}
