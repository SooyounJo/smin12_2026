import { H, ab, mx, mn, sstep, rgb, dark, MID } from '../math';

const SS = 0.074, GW = 380, GH = 380;

// left: the project object as cross-stitch that turns like 3D and bursts into the next shape
export function createStitchRenderer({ canvas, state, count: N, rnd, dpr }) {
  const g = canvas.getContext('2d');
  const first = state.P[0];
  const rnd4 = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) rnd4[i] = rnd();
  const from = new Float32Array(first.pos), to = new Float32Array(first.pos);
  const off = new Float32Array(N * 2), vel = new Float32Array(N * 2);
  const NOCK = new Int32Array(N).fill(-1);
  let ckFrom = first.ck || NOCK, ckTo = ckFrom, nFrom = first.pos.nrm, nTo = nFrom;
  const lb = new Float32Array(GW * GH), zb = new Float32Array(GW * GH), cb = new Int32Array(GW * GH);
  const layout = { cx: 0, cy: 0, px: 1 };

  function morphTo(st) {
    from.set(to); to.set(st.pos);
    ckFrom = ckTo; ckTo = st.ck || NOCK; nFrom = nTo; nTo = st.pos.nrm;
  }

  function jumpTo(st) {
    from.set(st.pos); to.set(st.pos);
    ckFrom = ckTo = st.ck || NOCK; nFrom = nTo = st.pos.nrm;
  }

  function draw(t) {
    const { prog, burst, drag, mwx, mwy, yaw, pitch, tone } = state;
    const W = canvas.width / dpr, Hh = canvas.height / dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Hh);
    zb.fill(-1e9); cb.fill(0);
    let gx0 = GW, gx1 = 0, gy0 = GH, gy1 = 0;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), ss = state.P[state.cur].ss || SS;
    for (let i = 0, j = 0; i < N; i++, j += 3) {
      let pp = 1, sw = 0, bx = to[j], by = to[j + 1], bz = to[j + 2], x = bx, y = by, z = bz;
      if (prog < 1) {
        const r = i * 4, pd = 0.5 * mn(mx(0.55 * rnd4[r] + 0.45 * ((from[j] + 5) / 10), 0), 1);
        pp = sstep(mn(mx((prog - pd) / 0.5, 0), 1));
        sw = Math.sin(Math.PI * Math.pow(pp, 0.55)) * burst;
        bx = from[j] + (to[j] - from[j]) * pp; by = from[j + 1] + (to[j + 1] - from[j + 1]) * pp; bz = from[j + 2] + (to[j + 2] - from[j + 2]) * pp;
        const dx = bx + (rnd4[r + 1] - 0.5) * 0.8, dy = by + (rnd4[r + 2] - 0.5) * 0.8, dz = bz + (rnd4[r + 3] - 0.5) * 0.8, dl = H(dx, dy, dz) + 1e-3, bm = 0.3 + rnd4[r] * 0.5;
        x = bx + (Math.sin(rnd4[r + 1] * 40 + t * 0.7) * 0.25 + dx / dl * bm) * sw;
        y = by + (Math.cos(rnd4[r + 2] * 40 + t * 0.9) * 0.25 + dy / dl * bm) * sw;
        z = bz + (Math.sin(rnd4[r + 3] * 40 + t * 0.5) * 0.25 + dz / dl * bm) * sw;
      }
      const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw;
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const o = i * 2;
      // stitches near the pointer get pushed aside and spring back
      const ddx = x1 + off[o] - mwx, ddy = y2 + off[o + 1] - mwy, d2 = ddx * ddx + ddy * ddy;
      if (d2 < 0.81 && !drag) { const d = Math.sqrt(d2) + 1e-3, f = (0.9 - d) * 0.05; vel[o] += ddx / d * f; vel[o + 1] += ddy / d * f + 0.004; }
      if (off[o] || off[o + 1] || vel[o] || vel[o + 1]) {
        vel[o] = (vel[o] - off[o] * 0.04) * 0.88; vel[o + 1] = (vel[o + 1] - off[o + 1] * 0.04) * 0.88;
        off[o] += vel[o]; off[o + 1] += vel[o + 1];
        if (ab(off[o]) + ab(off[o + 1]) < 0.002 && ab(vel[o]) + ab(vel[o + 1]) < 0.0005) off[o] = off[o + 1] = vel[o] = vel[o + 1] = 0;
      }
      const gx = Math.round((x1 + off[o]) / ss) + (GW >> 1), gy = Math.round((y2 + off[o + 1]) / ss) + (GH >> 1);
      if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) continue;
      const k = gy * GW + gx;
      // back faces never show through gaps between front stitches
      if (sw < 0.05) { const nq = pp > 0.5 ? nTo : nFrom, nzq = nq[j + 1] * sp + (-nq[j] * syw + nq[j + 2] * cyw) * cp; if (nzq < -0.08) continue; }
      if (z2 <= zb[k]) continue;
      zb[k] = z2; if (gx < gx0) gx0 = gx; if (gx > gx1) gx1 = gx; if (gy < gy0) gy0 = gy; if (gy > gy1) gy1 = gy;
      const ckv = (pp > 0.5 ? ckTo : ckFrom)[i], nn = pp > 0.5 ? nTo : nFrom;
      cb[k] = ckv >= 0 ? 10 + ckv : 1;
      // light from the surface normal, turned with the object
      const nx = nn[j], ny = nn[j + 1], nz = nn[j + 2], nx1 = nx * cyw + nz * syw, nz1 = -nx * syw + nz * cyw, ny2 = ny * cp - nz1 * sp, nz2 = ny * sp + nz1 * cp;
      lb[k] = sw > 0.4 ? 0.5 : mx(0, -0.42 * nx1 + 0.56 * ny2 + 0.71 * nz2);
    }
    const px = mn(W / 5.3, Hh / 5.9), cx = W * 0.528, cy = Hh * MID, cs = ss * px, rr = cs * 0.34;
    layout.cx = cx; layout.cy = cy; layout.px = px;
    const paths = new Map();
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      const k = gy * GW + gx; let c0 = cb[k];
      if (!c0) { // close pinholes: an empty stitch boxed in by three or four neighbours takes their look
        const nb = (cb[k - 1] ? 1 : 0) + (cb[k + 1] ? 1 : 0) + (cb[k - GW] ? 1 : 0) + (cb[k + GW] ? 1 : 0);
        if (nb < 3) continue;
        const src = cb[k - 1] ? k - 1 : cb[k + 1] ? k + 1 : cb[k - GW] ? k - GW : k + GW; c0 = cb[src]; lb[k] = lb[src];
      }
      // outline where the silhouette ends; inside, tone from light, darkened by the part's own colour
      const edge = !(cb[k - 1] && cb[k + 1] && cb[k - GW] && cb[k + GW]);
      const L = lb[k], lv = L > 0.82 ? 0 : L > 0.62 ? 1 : L > 0.4 ? 2 : L > 0.18 ? 3 : 4;
      let v;
      if (edge) v = 5;
      else if (c0 >= 10) { const c = c0 - 10, cl = ((c >> 8) * 0.3 + (c >> 4 & 15) * 0.59 + (c & 15) * 0.11) / 15; v = mn(5, lv + (cl > 0.7 ? 0 : cl > 0.45 ? 1 : cl > 0.22 ? 2 : 3)) + 1; v = mn(v, 5); }
      else v = lv + 1;
      const X = cx + (gx - (GW >> 1)) * cs, Y = cy - (gy - (GH >> 1)) * cs;
      let p = paths.get(v); if (!p) paths.set(v, p = new Path2D());
      p.moveTo(X - rr, Y - rr); p.lineTo(X + rr, Y + rr); p.moveTo(X + rr, Y - rr); p.lineTo(X - rr, Y + rr);
    }
    // five stitch shades from the project's own colour, palest to deepest
    const SHADES = [rgb(tone, 0.8), rgb(tone, 0.55), rgb(tone, 0.15), dark(tone, 0.72), dark(tone, 0.45)];
    if (tone[0] + tone[1] + tone[2] < 90) { SHADES[0] = '#d6d6d8'; SHADES[1] = '#a6a6aa'; SHADES[2] = '#6a6a70'; SHADES[3] = '#2c2c30'; SHADES[4] = '#0d0d0f'; }
    g.lineWidth = mx(1.2, cs * 0.24); g.lineCap = 'round';
    for (const [v, p] of paths) {
      g.strokeStyle = SHADES[v - 1];
      g.stroke(p);
    }
  }

  return { draw, morphTo, jumpTo, layout };
}
