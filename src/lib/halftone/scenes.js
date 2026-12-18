import { mn, mx, fract, sstep, roundRect } from '../math';

const LED = { w: 32, h: 64 };
const DIG = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111' };

// what the device's LED matrix shows, one state per notification
const LED_STATES = [
  // clock over a dusk glow
  (g, w, h, t) => {
    let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0d1014'); gr.addColorStop(0.55, '#2a0f14'); gr.addColorStop(0.75, '#6e1a12'); gr.addColorStop(1, '#2a0f10'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    gr = g.createLinearGradient(0, h * 0.6, w, h); gr.addColorStop(0, '#e6b8ff'); gr.addColorStop(0.35, '#ffb23a'); gr.addColorStop(0.6, '#ff5a12'); gr.addColorStop(1, 'rgba(255,90,18,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, h * (0.62 + 0.02 * Math.sin(t))); g.quadraticCurveTo(w * 0.5, h * (0.86 + 0.03 * Math.sin(t * 1.3)), w, h * 0.82); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.fillStyle = 'rgba(255,128,24,.85)'; g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
    const d = new Date(), hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
    g.fillStyle = '#ffffff';
    [[hh, 25], [mm, 33]].forEach(([str, y]) => [...str].forEach((ch, k) => { const m = DIG[ch]; for (let p = 0; p < 15; p++) if (m[p] === '1') g.fillRect(12 + k * 4 + p % 3, y + Math.floor(p / 3), 1, 1); }));
  },
  // a breathing blob
  (g, w, h, t) => {
    g.fillStyle = '#050507'; g.fillRect(0, 0, w, h);
    const s = 1 + 0.06 * Math.sin(t * 1.6); g.save(); g.translate(w / 2, h * 0.46); g.scale(1, 1.9 * s);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.48 * s); gr.addColorStop(0, '#ff8a00'); gr.addColorStop(0.3, '#ffd21a'); gr.addColorStop(0.5, '#ffb8d8'); gr.addColorStop(0.68, '#7a6cff'); gr.addColorStop(0.85, '#2a2aa8'); gr.addColorStop(1, 'rgba(10,10,40,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, w * 0.48 * s, 0, 7); g.fill(); g.restore();
  },
  // a soft card
  (g, w, h, t) => {
    g.fillStyle = '#050507'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7a3cff'; roundRect(g, 3.5, 12, w - 7, h - 24, 4); g.fill();
    const gr = g.createLinearGradient(0, 14 + Math.sin(t) * 2, 0, h - 14); gr.addColorStop(0, '#0a2fb0'); gr.addColorStop(0.2, '#0a8cf0'); gr.addColorStop(0.5, '#b8b8ff'); gr.addColorStop(0.75, '#ffc8b0'); gr.addColorStop(1, '#ff8a2a');
    g.fillStyle = gr; roundRect(g, 5, 14, w - 10, h - 28, 3); g.fill();
  },
  // a colour square over a dim field
  (g, w, h, t) => {
    let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a4a2a'); gr.addColorStop(0.3, '#1a1012'); gr.addColorStop(0.6, '#2a1022'); gr.addColorStop(1, '#3a2266'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    gr = g.createLinearGradient(4, 34, 28, 12); gr.addColorStop(0, '#ffb020'); gr.addColorStop(0.45, '#ff2a6a'); gr.addColorStop(0.75, '#e020c0'); gr.addColorStop(1, '#8a3cff');
    g.fillStyle = 'rgba(255,90,160,.6)'; roundRect(g, 3, 11, w - 6, 25, 2); g.fill();
    g.fillStyle = gr; roundRect(g, 4 + Math.sin(t) * 0.5, 12, w - 8, 23, 2); g.fill();
  },
];

// where each scene's picture is centred, so it can sit on the shared middle line
export const SCENE_CENTER = { nudge: 0.47 };
export const SCENE_ZOOM = { nudge: 1.0 };

// scenes are drawn in grey and read back as brightness, which becomes the white halftone on the right
export function createScenes() {
  const ledC = document.createElement('canvas'); ledC.width = LED.w; ledC.height = LED.h;
  const lg = ledC.getContext('2d');

  function ledFrame(t) {
    const n = LED_STATES.length, T = 3.6, k = t / T, a = Math.floor(k) % n, b = (a + 1) % n, f = sstep(mn(1, mx(0, (fract(k) - 0.8) / 0.2)));
    lg.globalAlpha = 1; LED_STATES[a](lg, LED.w, LED.h, t);
    if (f > 0) { lg.globalAlpha = f; LED_STATES[b](lg, LED.w, LED.h, t); lg.globalAlpha = 1; }
  }

  return {
    // Alert Blur: the device from the front, its screen changing with each notification
    nudge(g, w, h, t) {
      const sh = h * 0.7, sw = sh / 2, x = w * 0.5 - sw / 2, y = h * 0.45 - sh / 2, fr = sw * 0.07;
      g.fillStyle = '#5e5e5e'; g.fillRect(x - fr, y - fr, sw + fr * 2, sh + fr * 2); g.fillStyle = '#000'; g.fillRect(x, y, sw, sh);
      g.fillStyle = '#7a7a7a'; g.fillRect(x - fr * 0.4, y + sh + fr, sw + fr * 0.8, fr * 1.6);
      ledFrame(t);
      g.imageSmoothingEnabled = false; g.drawImage(ledC, x, y, sw, sh);
      g.globalCompositeOperation = 'lighter'; g.drawImage(ledC, x, y, sw, sh); g.globalAlpha = 0.6; g.drawImage(ledC, x, y, sw, sh);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true;
    },
  };
}
