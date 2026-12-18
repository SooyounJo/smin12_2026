export const H = Math.hypot;
export const ab = Math.abs;
export const mx = Math.max;
export const mn = Math.min;

export const fract = x => x - Math.floor(x);
export const sstep = x => x * x * (3 - 2 * x);
export const rot2 = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

// seeded, so the stitch layout is the same on every visit
export function createRandom(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const rgb = (c, k = 0) => `rgb(${c.map(v => Math.round(v + (255 - v) * k)).join(',')})`;
export const dark = (c, k) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
}

// shared horizontal middle line for the left object and the right picture
export const MID = (0.093 + 0.814) / 2;
