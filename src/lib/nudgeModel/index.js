import { VS, FS } from './shaders';

const DEFAULT_VIDEO = '/img/mute-ui-1.mp4';
const ENV_MAP = '/img/env.jpg';
const ENV_DIFFUSE = '/img/env-d.jpg';

function matrices(yaw, pitch, asp) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const r = [[cy, 0, sy], [sy * sp, cp, -cy * sp], [-sy * cp, sp, cy * cp]];
  const f = 1 / Math.tan(0.24), d = 6.3, nr = 0.1, fr = 30, A = (fr + nr) / (nr - fr), B = 2 * fr * nr / (nr - fr);
  const M = new Float32Array(16);
  for (let c = 0; c < 3; c++) { M[c * 4] = f / asp * r[0][c]; M[c * 4 + 1] = f * r[1][c]; M[c * 4 + 2] = A * r[2][c]; M[c * 4 + 3] = -r[2][c]; }
  M[12] = 0; M[13] = -0.02; M[14] = -A * d + B; M[15] = d;
  return { M, R: new Float32Array([r[0][0], r[1][0], r[2][0], r[0][1], r[1][1], r[2][1], r[0][2], r[1][2], r[2][2]]) };
}

const decode = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));

// the real CAD model (from the STL), studio-lit, frosted glass front, drag to turn it.
// reads from the canvas dataset: src (model json), vid (video on the LED panel), spin (0..1, scroll-driven turn)
export function createNudgeModel(canvas) {
  let alive = true, raf = 0, vid = null;
  const cleanups = [];
  const listen = (target, type, fn) => { target.addEventListener(type, fn); cleanups.push(() => target.removeEventListener(type, fn)); };
  canvas.dataset.on = '1';

  async function init() {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false }); if (!gl) return;
    const js = await (await fetch(canvas.dataset.src)).json();
    if (!alive) return;

    const qv = new Int16Array(decode(js.v).buffer), qn = new Int8Array(decode(js.f).buffer), qa = js.ao ? decode(js.ao) : null;
    const n = js.n, extra = (js.disc || []).length;
    const pos = new Float32Array(n * 9 + 216 + extra * 3 + 36), nor = new Float32Array(n * 9 + 216 + extra * 3 + 36), ao = new Float32Array(n * 3 + 72 + extra + 12);
    const map = (x, y, z) => [y, z, -x];
    for (let t = 0; t < n; t++) {
      const m = map(qn[t * 3] / 127, qn[t * 3 + 1] / 127, qn[t * 3 + 2] / 127);
      for (let v = 0; v < 3; v++) {
        const k = t * 3 + v, i = k * 3, q = map(qv[i] / 32767, qv[i + 1] / 32767, qv[i + 2] / 32767);
        pos.set(q, i); nor.set(m, i); ao[k] = qa ? qa[k] / 255 : 1;
      }
    }

    // LED panel, metal disc and frosted glass, appended after the shell
    const LB = (js.lbox || []).map(g => map(...g)), DC = (js.disc || []).map(g => map(...g));
    const G = js.gbox ? LB.concat(DC, js.gbox.map(g => map(...g))) : null, nL = LB.length, nD = DC.length;
    if (G) {
      for (let t = 0; t < G.length; t += 3) {
        const A = G[t], B = G[t + 1], C = G[t + 2], e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
        let nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const l = Math.hypot(...nn) || 1; nn = nn.map(v => v / l);
        for (let k = 0; k < 3; k++) { pos.set(G[t + k], n * 9 + (t + k) * 3); nor.set(nn, n * 9 + (t + k) * 3); ao[n * 3 + t + k] = 1; }
      }
    }
    // floor quad for the soft contact shadow
    const fb = n * 3 + (G ? G.length : 0), FY = -1.003, FS2 = 3.2;
    [[-FS2, FY, -FS2], [FS2, FY, -FS2], [FS2, FY, FS2], [-FS2, FY, -FS2], [FS2, FY, FS2], [-FS2, FY, FS2]].forEach((q, k) => { pos.set(q, (fb + k) * 3); nor.set([0, 1, 0], (fb + k) * 3); ao[fb + k] = 1; });
    // glow quad just in front of the LED panel
    const hb = fb + 6;
    if (LB.length) {
      const fr = []; let mnX = 1e9; LB.forEach(q => { mnX = Math.min(mnX, q[0]); }); LB.forEach(q => { if (q[0] < mnX + 0.004) fr.push(q); });
      let y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; fr.forEach(q => { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]); });
      const ey = (y1 - y0) * 0.28, ez = (z1 - z0) * 0.45, X = mnX - 0.03;
      [[X, y0 - ey, z0 - ez], [X, y1 + ey, z0 - ez], [X, y1 + ey, z1 + ez], [X, y0 - ey, z0 - ez], [X, y1 + ey, z1 + ez], [X, y0 - ey, z1 + ez]].forEach((q, k) => { pos.set(q, (hb + k) * 3); nor.set([-1, 0, 0], (hb + k) * 3); ao[hb + k] = 1; });
    }

    const shader = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const attr = (d, name, size) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); };
    attr(pos, 'p', 3); attr(nor, 'n', 3); attr(ao, 'a', 1);
    const u = name => gl.getUniformLocation(pr, name);
    const uM = u('M'), uR = u('R'), uG = u('glass'), uT = u('uT'), uLo = u('uLo'), uHi = u('uHi'), uMd = u('uMode'), uBl = u('uBl');

    const texture = (src, unit, name) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([200, 200, 200, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.uniform1i(u(name), unit);
      const im = new Image();
      im.onload = () => { if (!alive) return; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); };
      im.src = src;
    };
    texture(ENV_MAP, 0, 'uE'); texture(ENV_DIFFUSE, 1, 'uD');

    // the LED panel samples a playing video, blurred in the shader
    const vtx = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, vtx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.uniform1i(u('uV'), 2);
    vid = document.createElement('video'); vid.muted = true; vid.loop = true; vid.playsInline = true; vid.setAttribute('playsinline', '');
    let vsrc = '';
    const videoTick = () => {
      const want = canvas.dataset.vid || DEFAULT_VIDEO;
      if (want !== vsrc) { vsrc = want; vid.src = want; vid.play().catch(() => {}); }
      if (vid.paused) vid.play().catch(() => {});
      if (vid.readyState >= 2) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, vtx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vid); }
    };
    gl.uniform1f(uMd, -1);
    if (nL) {
      const a = [1e9, 1e9], b = [-1e9, -1e9];
      LB.forEach(q => { a[0] = Math.min(a[0], q[2]); a[1] = Math.min(a[1], q[1]); b[0] = Math.max(b[0], q[2]); b[1] = Math.max(b[1], q[1]); });
      gl.uniform2f(uLo, a[0], a[1]); gl.uniform2f(uHi, b[0], b[1]);
    }
    gl.enable(gl.DEPTH_TEST);

    const Y0 = +(canvas.dataset.yaw || 0.9), P0 = 0.12;
    let yaw = Y0, pitch = P0, vy = 0, drag = false, x0 = 0, y0 = 0, last = performance.now(), idle = 0, spinEase = 0;
    const spin = () => +(canvas.dataset.spin || 0);
    const stage = canvas.closest('.stage'), sec = canvas.closest('section');
    listen(stage, 'pointerdown', e => { if (spin() > 0.35) return; drag = true; x0 = e.clientX; y0 = e.clientY; stage.classList.add('used'); stage.setPointerCapture(e.pointerId); e.preventDefault(); });
    listen(stage, 'pointermove', e => { if (!drag) return; vy = (e.clientX - x0) * 0.008; yaw += vy; pitch = Math.max(-0.4, Math.min(0.6, pitch + (e.clientY - y0) * 0.005)); x0 = e.clientX; y0 = e.clientY; });
    listen(stage, 'pointerup', () => { drag = false; });

    const frame = now => {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (!sec.classList.contains('in')) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!drag) {
        vy *= 0.9; yaw += vy; idle += dt;
        // after a pause it settles back to the front
        if (idle > 1.6) { const tg = Y0 + Math.round((yaw - Y0) / (Math.PI * 2)) * Math.PI * 2; yaw += (tg - yaw) * Math.min(1, dt * 2.2); pitch += (P0 - pitch) * Math.min(1, dt * 2.2); }
      } else idle = 0;
      const dpr = Math.min(devicePixelRatio, 2), w = canvas.clientWidth * dpr | 0, h = canvas.clientHeight * dpr | 0;
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const s = spin();
      spinEase += (s - spinEase) * Math.min(1, dt * 1.6);
      if (s > 0.35) { yaw += (Y0 - yaw) * Math.min(1, dt * 4); pitch += (P0 - pitch) * Math.min(1, dt * 4); vy = 0; }
      const m = matrices(yaw + spinEase * (1.8 - Y0), pitch, w / h); gl.uniformMatrix4fv(uM, false, m.M); gl.uniformMatrix3fv(uR, false, m.R);

      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.uniform1f(uG, 4); gl.drawArrays(gl.TRIANGLES, fb, 6);
      gl.disable(gl.BLEND); gl.depthMask(true);
      gl.uniform1f(uG, 0); gl.drawArrays(gl.TRIANGLES, 0, n * 3);
      if (nL) { videoTick(); gl.uniform1f(uT, now / 1000); gl.uniform1f(uG, 2); gl.drawArrays(gl.TRIANGLES, n * 3, nL); }
      if (nD) { gl.uniform1f(uG, 3); gl.drawArrays(gl.TRIANGLES, n * 3 + nL, nD); }
      if (G) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        gl.uniform1f(uG, 1); gl.drawArrays(gl.TRIANGLES, n * 3 + nL + nD, G.length - nL - nD);
        if (nL) {
          gl.uniform1f(uBl, 0.55 + 0.6 * s); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE);
          gl.uniform1f(uG, 5); gl.drawArrays(gl.TRIANGLES, hb, 6); gl.enable(gl.DEPTH_TEST);
        }
        gl.depthMask(true);
      }
    };
    raf = requestAnimationFrame(frame);
  }

  init().catch(() => {});

  return function destroy() {
    alive = false;
    cancelAnimationFrame(raf);
    cleanups.forEach(f => f());
    if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); }
    delete canvas.dataset.on;
  };
}
