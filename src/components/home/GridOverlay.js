import { GRID_GUIDE } from '@/data/site';

// toggled with the G key
export default function GridOverlay() {
  return (
    <div id="gridov" aria-hidden="true">
      {GRID_GUIDE.cols.map(v => <i key={`c${v}`} style={{ left: `${v}vw`, top: 0, bottom: 0, width: 1 }} />)}
      {GRID_GUIDE.rows.map(v => <i key={`r${v}`} style={{ top: `${v}vh`, left: 0, right: 0, height: 1 }} />)}
    </div>
  );
}
