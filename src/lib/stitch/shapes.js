import { H, ab, mx, mn, rot2 } from '../math';

const G = 0.064;

// one point per surface voxel, so the visible skin is evenly covered with no gaps
function sample(sdf, b, N, rnd) {
  const out = new Float32Array(N * 3), nrm = new Float32Array(N * 3); out.nrm = nrm;
  const pts = [];
  for (let x = -b[0]; x <= b[0]; x += G) for (let y = -b[1]; y <= b[1]; y += G) for (let z = -b[2]; z <= b[2]; z += G) {
    // jitter inside the voxel so the points never line up into a lattice that beats against the stitch grid
    const jx = x + (rnd() - 0.5) * G, jy = y + (rnd() - 0.5) * G, jz = z + (rnd() - 0.5) * G, d = sdf(jx, jy, jz);
    if (d < 0 && d > -G * 1.1) pts.push(jx, jy, jz);
  }
  const cnt = pts.length / 3, idx = Array.from({ length: cnt }, (_, i) => i);
  for (let i = cnt - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  for (let i = 0; i < N; i++) {
    const k = idx[i % mx(cnt, 1)] * 3, x = pts[k], y = pts[k + 1], z = pts[k + 2];
    out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
    const e = 0.02, nx = sdf(x + e, y, z) - sdf(x - e, y, z), ny = sdf(x, y + e, z) - sdf(x, y - e, z), nz = sdf(x, y, z + e) - sdf(x, y, z - e), l = H(nx, ny, nz) || 1;
    nrm[i * 3] = nx / l; nrm[i * 3 + 1] = ny / l; nrm[i * 3 + 2] = nz / l;
  }
  return out;
}

// every object gets the same footprint so projects feel like one set
function normalize(pos, N, fit = 3.3) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < N; i++) { const x = pos[i * 3], y = pos[i * 3 + 1]; x0 = mn(x0, x); x1 = mx(x1, x); y0 = mn(y0, y); y1 = mx(y1, y); }
  const k = mn(fit / (y1 - y0), fit * 1.25 / (x1 - x0)), ox = (x0 + x1) / 2, oy = (y0 + y1) / 2;
  for (let i = 0; i < N; i++) { pos[i * 3] = (pos[i * 3] - ox) * k; pos[i * 3 + 1] = (pos[i * 3 + 1] - oy) * k; pos[i * 3 + 2] *= k; }
  return pos;
}

const SHAPES = {
  // Alert Blur: tall black device, slanted back, plinth and a side lever
  nudge: {
    bounds: [1.3, 2.1, 1.3],
    sdf: (x, y, z) => {
      const [u, w] = rot2(x, z, -0.62);
      const yb = y + 1.3, depth = yb < 2.55 ? 1.05 - yb * 0.27 : 0.55;
      const body = mx(ab(u) - 0.8, y - 1.85, -(y + 1.3), w - 0.45, -(w - 0.45 + depth));
      const cap = mx(ab(u) - 0.8, ab(y - 1.55) - 0.3, w - 0.45, -(w - 0.45 + 0.6));
      const screen = mx(ab(u) - 0.66, ab(y - 0.3) - 1.4, -(w - 0.38));
      const plinth = mx(ab(u) - 0.72, ab(y + 1.48) - 0.18, w - 0.3, -(w + 0.72));
      const hole = mn(H(u, y - 0.25) - 0.2, mx(ab(u) - 0.05, ab(y + 0.05) - 0.25));
      const holeCut = mx(hole, w - 0.2);
      const pin = mx(H(y + 1.18, w + 0.25) - 0.05, ab(u - 0.92) - 0.14);
      return mn(mx(mn(body, cap), -screen, -holeCut), plinth, pin);
    },
  },
};

export const hasShape = key => key in SHAPES;

export function buildShape(key, N, rnd) {
  const { sdf, bounds } = SHAPES[key];
  return normalize(sample(sdf, bounds, N, rnd), N);
}
