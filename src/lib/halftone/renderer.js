import { mx, mn, fract, sstep, rgb, MID } from '../math';
import { createScenes, SCENE_CENTER, SCENE_ZOOM } from './scenes';

const toLum = (d, n) => {
  const lum = new Float32Array(n);
  for (let k = 0; k < n; k++) lum[k] = (d[k * 4] * 0.299 + d[k * 4 + 1] * 0.587 + d[k * 4 + 2] * 0.114) / 255;
  return lum;
};

// right: a halftone field that says what each project is about; opening a project spreads it over the screen
export function createHalftoneRenderer({ canvas, stage, state }) {
  const g = canvas.getContext('2d');
  const scenes = createScenes();
  const sceneC = {}, imgs = {}, coverC = {};

  function sceneLum(i, cols, rows, t) {
    let e = sceneC[i];
    if (!e) { const c = document.createElement('canvas'); e = sceneC[i] = { c, g: c.getContext('2d', { willReadFrequently: true }) }; }
    if (e.c.width !== cols || e.c.height !== rows) { e.c.width = cols; e.c.height = rows; }
    const sg = e.g; sg.setTransform(1, 0, 0, 1, 0, 0); sg.fillStyle = '#000'; sg.fillRect(0, 0, cols, rows);
    // scenes are drawn for a 0.89 wide panel; a narrower panel shrinks them instead of cropping
    const k0 = state.P[i].k, sw = rows * 0.89, Z = SCENE_ZOOM[k0] * mn(1, cols / sw), ax = cols * 0.5, ay = rows * MID, bx = sw * 0.5, by = rows * SCENE_CENTER[k0];
    sg.translate(ax, ay); sg.scale(Z, Z); sg.translate(-bx, -by);
    scenes[k0](sg, sw, rows, t);
    sg.setTransform(1, 0, 0, 1, 0, 0);
    return toLum(sg.getImageData(0, 0, cols, rows).data, cols * rows);
  }

  // a dropped image replaces the scene for that project
  function useImage(i, src) {
    const im = new Image();
    im.onload = () => { imgs[i] = { im, key: '', lum: null }; };
    im.src = src;
  }

  function lumOf(i, cols, rows) {
    const e = imgs[i]; if (!e) return null;
    const key = cols + 'x' + rows; if (e.key === key) return e.lum;
    const c = document.createElement('canvas'); c.width = cols; c.height = rows;
    const cg = c.getContext('2d'), s = mx(cols / e.im.width, rows / e.im.height), w = e.im.width * s, h = e.im.height * s;
    cg.drawImage(e.im, (cols - w) / 2, (rows - h) / 2, w, h);
    e.key = key; e.lum = toLum(cg.getImageData(0, 0, cols, rows).data, cols * rows);
    return e.lum;
  }

  // project page: the cover photo read as a brightness field over the whole screen
  function imgLum(im, cols, rows) {
    im._id = im._id || Math.random();
    const key = im._id + 'x' + cols + 'x' + rows; if (coverC.key === key) return coverC.lum;
    const c = document.createElement('canvas'); c.width = cols; c.height = rows;
    const cg = c.getContext('2d'), s = mx(cols / im.width, rows / im.height), w = im.width * s, h = im.height * s;
    cg.drawImage(im, (cols - w) / 2, (rows - h) / 2, w, h);
    coverC.key = key; coverC.lum = toLum(cg.getImageData(0, 0, cols, rows).data, cols * rows);
    return coverC.lum;
  }

  // a project without a cover photo uses its own scene, blown up, as the cover
  function sceneCover(st, t) {
    if (!scenes[st.k]) return null;
    const c = document.createElement('canvas'); c.width = innerWidth / 6; c.height = innerHeight / 6;
    const cg = c.getContext('2d'), sw = c.height * 0.89, Z = mn(c.width / sw, 1.6);
    cg.translate(c.width / 2, c.height * MID); cg.scale(Z, Z); cg.translate(-sw / 2, -c.height * SCENE_CENTER[st.k]);
    scenes[st.k](cg, sw, c.height, t);
    return c;
  }

  function draw(t) {
    const { P, cur, prev, mT0, detailOn, dT, tone, ink } = state;
    const W = canvas.width, Hh = canvas.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    const fx = (detailOn || t - dT < 2.2) ? 0 : W / 2;
    g.fillStyle = rgb(tone); g.fillRect(fx, 0, W - fx, Hh); stage.style.background = rgb(tone);
    const sp = 6, cols = Math.ceil(W / sp), rows = Math.ceil(Hh / sp), c0 = Math.floor(cols / 2), hc = cols - c0;
    const dtt = t - dT;
    const scale = mn(Hh / 3.6, W * 0.5 / 3.2), ox = W * 0.75, oy = Hh * MID + 0.1 * scale;
    const lum = i => lumOf(i, hc, rows) || (scenes[P[i].k] ? sceneLum(i, hc, rows, t) : null);
    const cov = P[cur].coverIm, lD = cov && (detailOn || dtt < 2.4) ? imgLum(cov, cols, rows) : null;
    const mainOn = !detailOn || dtt < 2.2;
    const lA = mainOn && mT0 + 1.4 > t ? lum(prev) : null, lB = mainOn ? lum(cur) : null;
    // organic diagonal sweep: top-right to bottom-left, with a soft uneven edge
    const swp = (x, y) => 0.55 * (1 - x / W) + 0.45 * (y / Hh) + 0.09 * (Math.sin(x * 0.011 + y * 0.008) + Math.sin(x * 0.006 - y * 0.014 + 1.7)) + 0.07 * fract(Math.sin(x * 12.9 + y * 78.2) * 43758.5);

    // opening a project: the picture wipes out, then the cover's dots wipe in the same way
    if (detailOn && lD && dtt < 2.4) {
      g.fillStyle = rgb(ink); g.globalAlpha = 0.95; g.beginPath();
      if (lB) for (let c = 0; c < hc; c++) {
        const x = (c0 + c) * sp + sp / 2;
        for (let r = 0; r < rows; r++) {
          const v = lB[r * hc + c]; if (v < 0.05) continue;
          const y = r * sp + sp / 2, k = sstep(mn(1, mx(0, (dtt - swp(x, y) * 0.5) / 0.3))); if (k >= 1) continue;
          const rad = (sp * 0.12 + mn(v, 1) * sp * 0.4) * (1 - k); if (rad < 0.4) continue;
          g.moveTo(x + rad, y); g.arc(x, y, rad, 0, 6.2832);
        }
      }
      for (let c = 0; c < cols; c++) {
        const x = c * sp + sp / 2;
        for (let r = 0; r < rows; r++) {
          const y = r * sp + sp / 2, q = sstep(mn(1, mx(0, (dtt - 0.5 - swp(x, y) * 0.75) / 0.4))); if (q <= 0) continue;
          const rad = (sp * 0.12 + mn(lD[r * cols + c] * 1.25, 1) * sp * 0.4) * q; if (rad < 0.4) continue;
          g.moveTo(x + rad, y); g.arc(x, y, rad, 0, 6.2832);
        }
      }
      g.fill(); g.globalAlpha = 1; return;
    }

    g.fillStyle = rgb(ink); g.globalAlpha = 0.95; g.beginPath();
    for (let c = lD ? 0 : c0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const x = c * sp + sp / 2, y = r * sp + sp / 2, wx = (x - ox) / scale, wy = (oy - y) / scale, rn = fract(Math.sin(x * 12.9 + y * 78.2) * 43758.5);
      let v = 0, qd = 0;
      if (lD) qd = detailOn ? mn(mx((dtt - 0.95 - 0.3 * rn - swp(x, y) * 0.6) / 0.55, 0), 1) : 1 - mn(mx((dtt - 0.3 * rn - (1 - swp(x, y)) * 0.6) / 0.55, 0), 1);
      const cs = c - c0;
      if (cs >= 0 && cs < hc && qd < 1 && mainOn) {
        // switching projects: the previous picture hands over to the next from left to right
        const k = r * hc + cs, q = mn(mx((t - mT0 - 0.45 * rn - (x / W) * 0.4) / 0.4, 0), 1);
        if (q < 1 && lA) v += lA[k] * (1 - q);
        if (q > 0 && lB) v += lB[k] * q;
      }
      if (lD) v = v * (1 - qd) + lD[r * cols + c] * 1.25 * qd;
      const n = 0.94 + 0.06 * Math.sin(wx * 3.1 + wy * 2.2 + t * 0.6);
      const rad = sp * 0.12 + mn(v, 1) * sp * 0.4 * n;
      if (rad < 0.6) continue;
      g.moveTo(x + rad, y); g.arc(x, y, rad, 0, Math.PI * 2);
    }
    g.fill(); g.globalAlpha = 1;
  }

  return { draw, useImage, sceneCover };
}
