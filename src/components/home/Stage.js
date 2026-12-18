// the right half on the home screen; it spreads over the whole screen when a project opens
export default function Stage({ onClick }) {
  return (
    <div id="stage" onClick={onClick}>
      <canvas id="rc" />
      <img id="cover" alt="" />
      <div className="scrim" />
    </div>
  );
}
