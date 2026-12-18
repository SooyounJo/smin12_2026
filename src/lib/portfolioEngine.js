import { H, mx, mn, sstep, hex, createRandom } from './math';
import { buildShape, hasShape } from './stitch/shapes';
import { createStitchRenderer } from './stitch/renderer';
import { createHalftoneRenderer } from './halftone/renderer';
import { createNudgeModel } from './nudgeModel';

// drives everything that runs per frame or per scroll: the two canvases, opening a project,
// the scroll-driven project pages and the end screen. React renders the markup; this finds it by id.
export function createPortfolioEngine({ projects, site, onProjectChange }) {
  const $ = id => document.getElementById(id);
  const body = document.body, root = document.documentElement;
  const left = $('left'), lc = $('lc'), rc = $('rc'), stageEl = $('stage'), coverEl = $('cover');
  const pagesEl = $('pages'), uiEl = $('ui'), navEl = $('pnav'), gridEl = $('gridov');
  const head = $('head'), titleEl = $('title'), tagsEl = $('tags'), kindEl = $('kind'), brandEl = document.querySelector('#metaMain b'), promptEl = $('prompt');

  // ---------- lifecycle ----------
  let alive = true, raf = 0;
  const disposers = [];
  const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); disposers.push(() => target.removeEventListener(type, fn, opts)); };
  const timers = [], misc = [];
  const later = (ms, f) => timers.push(setTimeout(f, ms));
  const defer = (ms, f) => misc.push(setTimeout(f, ms));
  const clearTimers = () => { timers.forEach(clearTimeout); timers.length = 0; };

  // ---------- state ----------
  const P = projects.map(p => ({ ...p }));
  const N = innerWidth < 760 ? 8000 : 14000;
  const DPR = mn(devicePixelRatio, 1.25);
  const rnd = createRandom(11);
  P[0].pos = buildShape(P[0].k, N, rnd);
  const state = {
    P, cur: 0, prev: 0, prog: 1, t0: 0, burst: 0.55, clock: 0, idle: 0, mT0: -9,
    detailOn: false, dT: -99, gate: 0,
    yaw: 0.3, pitch: 0.12, drag: false, mwx: 99, mwy: 99,
    tone: hex(P[0].col), toneT: hex(P[0].col), ink: hex(P[0].dot), inkT: hex(P[0].dot),
  };
  const auto = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  const stitch = createStitchRenderer({ canvas: lc, state, count: N, rnd, dpr: DPR });
  const halftone = createHalftoneRenderer({ canvas: rc, stage: stageEl, state });
  const models = [];

  P.forEach(st => { if (st.cover) { const im = new Image(); im.onload = () => { st.coverIm = im; }; im.src = st.cover; } });

  // the other projects' shapes are built one at a time after the first paint
  const queue = P.filter(st => !st.pos && hasShape(st.k));
  const build = () => { const st = queue.shift(); if (!st || !alive) return; st.pos = buildShape(st.k, N, rnd); defer(16, build); };
  defer(60, build);

  // ---------- title and text ----------
  const mctx = document.createElement('canvas').getContext('2d');
  let swapT = 0, typer = 0;

  function fit() {
    titleEl.style.fontSize = '';
    const avail = left.clientWidth * 0.96 - 32, w = titleEl.scrollWidth;
    if (w > avail) titleEl.style.fontSize = (parseFloat(getComputedStyle(titleEl).fontSize) * avail / w) + 'px';
    // put the ink of the first letter on the margin line and the cap height on the lower band line
    const cs = getComputedStyle(titleEl), fs = parseFloat(cs.fontSize);
    mctx.font = `${cs.fontWeight} ${fs}px "Wanted Sans"`;
    const m = mctx.measureText(titleEl.textContent[0] || 'H'), H0 = mctx.measureText('H');
    const base = (fs - (H0.fontBoundingBoxAscent + H0.fontBoundingBoxDescent)) / 2 + H0.fontBoundingBoxAscent;
    head.style.left = (innerWidth * 0.024 + m.actualBoundingBoxLeft) + 'px';
    head.style.top = (innerHeight * 0.837 - (base - H0.actualBoundingBoxAscent)) + 'px';
    head.style.transformOrigin = `${-m.actualBoundingBoxLeft}px ${base - H0.actualBoundingBoxAscent}px`;
    if (state.detailOn) head.style.transform = `scale(${innerHeight * 0.078 / fs})`;
  }

  function show(st) {
    clearTimeout(swapT); head.style.opacity = 0; head.style.transform = 'translateY(8px)';
    tagsEl.style.opacity = 0;
    swapT = setTimeout(() => {
      const em = body.classList.contains('endMode');
      titleEl.textContent = em ? site.end.title : st.title;
      tagsEl.textContent = em ? '' : st.tags;
      kindEl.textContent = em ? site.end.kind : (st.kind || '');
      kindEl.style.display = (em || st.kind) ? '' : 'none';
      brandEl.textContent = em ? site.end.label : site.brand;
      tagsEl.style.opacity = 1; fit(); head.style.opacity = 1; head.style.transform = 'none';
    }, 220);
    clearInterval(typer); let i = 0; promptEl.textContent = '';
    typer = setInterval(() => { promptEl.textContent = st.p.slice(0, ++i); if (i >= st.p.length) clearInterval(typer); }, 28);
  }

  function size() {
    lc.width = lc.clientWidth * DPR; lc.height = lc.clientHeight * DPR;
    rc.width = rc.clientWidth; rc.height = rc.clientHeight;
    fit();
  }

  // ---------- switching projects ----------
  function goTo(i) {
    i = (i + P.length) % P.length;
    if (i === state.cur || !P[i].pos || state.prog < 1) return;
    stitch.morphTo(P[i]);
    state.prog = 0; state.t0 = -1;
    state.prev = state.cur; state.mT0 = state.clock;
    state.cur = i; state.idle = 0; onProjectChange(i); show(P[i]);
    state.toneT.splice(0, 3, ...hex(P[i].col)); state.inkT.splice(0, 3, ...hex(P[i].dot));
  }
  const userGo = i => { state.idle = 0; goTo(i); };

  // ---------- project page ----------
  // click: the stage spreads over the screen, the dots regroup into the cover photo, the photo resolves, then the info arrives in order
  function openDetail() {
    const st = P[state.cur]; if (state.detailOn || state.prog < 1) return;
    if (!st.cover) st.coverIm = halftone.sceneCover(st, state.clock);
    if (!st.coverIm) return;
    root.classList.add('lock');
    clearTimers();
    state.detailOn = true; state.dT = state.clock; state.idle = 0;
    if (st.cover) coverEl.src = st.cover;
    state.toneT.splice(0, 3, 18, 18, 20); state.inkT.splice(0, 3, 255, 250, 244);
    body.classList.add('detail');
    head.style.transform = `scale(${innerHeight * 0.078 / parseFloat(getComputedStyle(titleEl).fontSize)})`;
    if (st.cover) later(1800, () => body.classList.add('photo'));
    later(2300, () => body.classList.add('info-on'));
    preparePages(); later(2300, () => body.classList.add('pages-on'));
  }

  function closeDetail() {
    if (!state.detailOn) return;
    clearTimers();
    body.classList.remove('info-on', 'photo', 'pages-on');
    if (!body.classList.contains('endSlide')) pagesEl.scrollTop = 0;
    stageEl.style.transform = uiEl.style.transform = ''; coverEl.style.scale = ''; uiEl.style.opacity = '';
    head.style.transform = 'none';
    later(450, () => {
      state.detailOn = false; state.dT = state.clock; body.classList.remove('detail'); root.classList.remove('lock');
      state.toneT.splice(0, 3, ...hex(P[state.cur].col)); state.inkT.splice(0, 3, ...hex(P[state.cur].dot));
    });
  }

  // ---------- end screen: reaching the last page slides everything up and the home screen says thank you ----------
  function startEndMode() {
    body.classList.add('endMode', 'endSlide');
    const last = P.length - 1; if (state.cur !== last) { state.prog = 1; goTo(last); }
    closeDetail(); later(1100, () => { body.classList.remove('endSlide'); pagesEl.scrollTop = 0; });
    later(500, () => show(P[state.cur]));
  }
  function stopEndMode() {
    if (!body.classList.contains('endMode')) return;
    body.classList.remove('endMode'); show(P[state.cur]);
  }

  // one scroll down from the home screen opens the first project's cover, and its pages scroll on from there
  function startPages() {
    if (state.detailOn || state.clock < state.gate) return;
    state.gate = state.clock + 1.2; stopEndMode();
    const i = 0;
    if (state.cur !== i) {
      state.prev = state.cur; state.cur = i; stitch.jumpTo(P[i]); state.prog = 1; state.mT0 = state.clock;
      onProjectChange(i); show(P[i]); state.toneT.splice(0, 3, ...hex(P[i].col));
      defer(450, openDetail);
    } else openDetail();
  }

  // ---------- project pages, scrolled after the cover ----------
  const projSections = [...pagesEl.querySelectorAll('section[data-proj]')];
  const io = new IntersectionObserver(es => es.forEach(e => {
    const vis = e.isIntersecting && e.intersectionRect.height > innerHeight * 0.3;
    e.target.classList.toggle('in', vis);
    const v = e.target.querySelector('video');
    if (v) { if (v.dataset.rate) v.playbackRate = +v.dataset.rate; if (vis) v.play().catch(() => {}); else v.pause(); }
  }), { root: pagesEl, threshold: [0, 0.1, 0.2, 0.3, 0.35, 0.5, 0.7, 1] });
  pagesEl.querySelectorAll('section:not(.spacer)').forEach(sec => io.observe(sec));

  function preparePages() {
    pagesEl.scrollTop = 0;
    pagesEl.querySelectorAll('.pEnd').forEach(sec => { sec._done = false; });
    pagesEl.querySelectorAll('canvas.nm3d:not([data-on])').forEach(cv3 => models.push(createNudgeModel(cv3)));
    onScroll();
  }

  function onScroll() {
    const y = pagesEl.scrollTop, vh = innerHeight;
    // the cover drifts up and fades as the first page arrives
    const sp0 = pagesEl.firstElementChild, hold = sp0 ? sp0.offsetHeight - vh : vh, c = mn(1, mx(0, (y - hold) / vh)), f = mn(1, y / (vh * 0.5));
    stageEl.style.transform = `translateY(${-c * vh * 0.25}px)`; coverEl.style.scale = 1 + mn(1, y / vh) * 0.09;
    uiEl.style.transform = `translateY(${-f * vh * 0.03}px)`; uiEl.style.opacity = 1 - f;
    flowFrame();
  }

  // pinned pages: the cover and concept share one background, the words change on scroll
  function dualFrame() {
    pagesEl.querySelectorAll('.dual').forEach(sec => {
      const t = -sec.getBoundingClientRect().top;
      sec.classList.toggle('two', t > innerHeight * 0.5); sec.classList.toggle('three', t > innerHeight * 1.5);
    });
  }

  // topic page: the model slides aside and the notification screens appear
  function topicFrame() {
    pagesEl.querySelectorAll('.nmAngle').forEach(sec => {
      const p = mn(1, mx(0, -sec.getBoundingClientRect().top / innerHeight)), k = sstep(p);
      sec.style.setProperty('--p', k.toFixed(3)); sec.classList.toggle('two', p > 0.45);
      const cv3 = sec.querySelector('canvas.nm3d'); if (cv3) cv3.dataset.spin = p * p * (3 - 2 * p);
    });
  }

  // scroll-pinned pair flow: only the pictures and words change as you scroll
  function swapFlowFrame() {
    pagesEl.querySelectorAll('.swf').forEach(sec => {
      const n0 = sec.querySelectorAll('.sf0 img').length, n = mn(n0 - 1, mx(0, Math.round(-sec.getBoundingClientRect().top / innerHeight)));
      if (sec.dataset.s === String(n)) return; sec.dataset.s = n;
      sec.querySelectorAll('figure').forEach(fig => fig.querySelectorAll('img').forEach((im, i) => { if (Math.abs(i - n) < 2) im.loading = 'eager'; im.classList.toggle('on', i === n); }));
      sec.querySelectorAll('.sc0, .sc1').forEach(col => [...col.children].forEach((d, i) => d.classList.toggle('on', i === n)));
      sec.querySelectorAll('.sdots i').forEach((d, i) => d.classList.toggle('on', i === n));
    });
  }

  function endFrame() {
    pagesEl.querySelectorAll('.pEnd').forEach(sec => {
      const r = sec.getBoundingClientRect();
      if (!sec._done && r.top < innerHeight * 0.5) { sec._done = true; startEndMode(); }
      else if (sec._done && r.top > innerHeight * 0.95) sec._done = false;
    });
  }

  function navFrame() {
    const y = pagesEl.scrollTop + innerHeight * 0.5; let active = -1;
    projSections.forEach((sec, i) => { if (sec.offsetTop <= y) active = i; });
    [...navEl.children].forEach((b, i) => b.classList.toggle('on', i === active));
  }

  function flowFrame() {
    swapFlowFrame(); topicFrame(); endFrame(); navFrame(); dualFrame();
  }

  // one wheel gesture = one page: move to the next or previous snap point
  let pageLock = 0;
  const snapTops = () => [...pagesEl.querySelectorAll('section, .snap')].map(el => el.classList.contains('snap') ? el.parentElement.offsetTop + el.offsetTop : el.offsetTop).sort((a, b) => a - b);
  function pageStep(dir) {
    const y = pagesEl.scrollTop, T = snapTops();
    const next = dir > 0 ? T.find(v => v > y + 4) : [...T].reverse().find(v => v < y - 4);
    if (next === undefined) return false;
    pagesEl.scrollTo({ top: next, behavior: 'smooth' }); return true;
  }

  function scrollToProject(i) {
    const sec = projSections[i]; if (sec) pagesEl.scrollTo({ top: sec.offsetTop, behavior: 'smooth' });
  }

  // ---------- input ----------
  on(pagesEl, 'scroll', onScroll, { passive: true });
  on(pagesEl, 'wheel', e => {
    if (!state.detailOn) return;
    e.preventDefault();
    if (Math.abs(e.deltaY) < 8 || performance.now() < pageLock) return;
    pageLock = performance.now() + 750;
    // scrolling back up past the top of a project returns home
    if (e.deltaY < 0 && pagesEl.scrollTop < 4) { if (state.clock >= state.gate) { state.gate = state.clock + 1.2; closeDetail(); } return; }
    pageStep(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  on(window, 'wheel', e => {
    if (state.detailOn) return;
    if (e.deltaY > 12) startPages();
  }, { passive: true });

  on(window, 'keydown', e => {
    if (state.detailOn) {
      if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); pageStep(1); }
      if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); pageStep(-1); }
    }
    if (e.key === 'Escape') return state.detailOn ? closeDetail() : undefined;
    if (e.key === 'g' || e.key === 'G') return gridEl.classList.toggle('on');
    if (state.detailOn) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); startPages(); return; }
    if (e.key === 'Enter' && document.activeElement === document.body) return openDetail();
    if (e.key === 'ArrowRight') userGo(state.cur + 1);
    if (e.key === 'ArrowLeft') userGo(state.cur - 1);
    if (/^[1-9]$/.test(e.key) && +e.key <= P.length) userGo(+e.key - 1);
  });

  let ty0 = null;
  on(window, 'touchstart', e => { ty0 = e.touches[0].clientY; }, { passive: true });
  on(window, 'touchend', e => {
    if (ty0 === null || state.detailOn) return;
    const d = ty0 - e.changedTouches[0].clientY;
    if (d > 50) startPages();
    ty0 = null;
  }, { passive: true });

  // drag the stitched object to turn it; a click without dragging opens the project
  let px0 = 0, py0 = 0, downX = 0, downY = 0;
  on(lc, 'pointerdown', e => { state.drag = true; px0 = downX = e.clientX; py0 = downY = e.clientY; lc.setPointerCapture(e.pointerId); });
  on(lc, 'pointermove', e => {
    const r = lc.getBoundingClientRect(), L = stitch.layout;
    state.mwx = (e.clientX - r.left - L.cx) / L.px; state.mwy = (L.cy - (e.clientY - r.top)) / L.px;
    if (!state.drag) return;
    state.yaw += (e.clientX - px0) * 0.006; state.pitch = mn(mx(state.pitch + (e.clientY - py0) * 0.004, -0.9), 0.9); px0 = e.clientX; py0 = e.clientY;
  });
  const end = e => { state.drag = false; if (e && e.type === 'pointerup' && H(e.clientX - downX, e.clientY - downY) < 6) openDetail(); };
  on(lc, 'pointerup', end); on(lc, 'pointercancel', end);
  on(lc, 'pointerleave', () => { state.mwx = state.mwy = 99; });

  // drop an image on the right to preview it for the current project
  on(stageEl, 'dragover', e => { e.preventDefault(); stageEl.classList.add('over'); });
  on(stageEl, 'dragleave', () => stageEl.classList.remove('over'));
  on(stageEl, 'drop', e => {
    e.preventDefault(); stageEl.classList.remove('over');
    const f = [...e.dataTransfer.files].find(file => file.type.startsWith('image/'));
    if (f) { halftone.useImage(state.cur, URL.createObjectURL(f)); state.prev = state.cur; state.mT0 = state.clock; }
  });

  // ---------- loop ----------
  size();
  const ro = new ResizeObserver(size); ro.observe(body);
  if (document.fonts) document.fonts.ready.then(() => { if (alive) fit(); });
  show(P[0]);

  let last = performance.now(), odd = false;
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    if (now - last < 30) return;
    const dt = mn((now - last) / 1000, 0.05); last = now; state.clock += dt;
    const { clock } = state;
    if (state.prog < 1) { if (state.t0 < 0) state.t0 = clock; state.prog = mn((clock - state.t0) / 2.4, 1); }
    else if (auto && !state.detailOn) { state.idle += dt; if (state.idle > 3.5) goTo(state.cur + 1); }
    if (!state.drag) {
      if (P[state.cur].spin === false) { const tgt = Math.round(state.yaw / (Math.PI * 2)) * Math.PI * 2 + Math.sin(clock * 0.6) * 0.16; state.yaw += (tgt - state.yaw) * 0.03; state.pitch += (0 - state.pitch) * 0.03; }
      else { state.yaw += dt * 0.55; state.pitch += (0.18 - state.pitch) * 0.02; }
    }
    for (let k = 0; k < 3; k++) { state.tone[k] += (state.toneT[k] - state.tone[k]) * mn(1, dt * 2.5); state.ink[k] += (state.inkT[k] - state.ink[k]) * mn(1, dt * 2.5); }
    const settled = state.detailOn && clock - state.dT > 3.6 && P[state.cur].cover;
    if (body.classList.contains('pages-on')) flowFrame();
    if (!(state.detailOn && clock - state.dT > 1.2)) stitch.draw(clock);
    if (!settled && ((odd = !odd) || state.prog < 1 || state.detailOn || clock - state.dT < 2.2)) halftone.draw(clock);
  }
  raf = requestAnimationFrame(frame);

  return {
    openDetail,
    closeDetail,
    startPages,
    scrollToProject,
    goTo: i => { stopEndMode(); userGo(i); },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      clearTimers(); misc.forEach(clearTimeout);
      clearTimeout(swapT); clearInterval(typer);
      disposers.forEach(f => f());
      io.disconnect(); ro.disconnect();
      models.forEach(destroyModel => destroyModel());
      body.classList.remove('detail', 'photo', 'info-on', 'pages-on', 'endMode', 'endSlide');
      root.classList.remove('lock');
    },
  };
}
