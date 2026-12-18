// transparent page: reaching it slides the pages away and the home screen shows the thank-you title
export default function EndSection({ label }) {
  return <section className="pEnd" data-proj={label} aria-label="Back to the start" />;
}
