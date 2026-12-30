// "Ask around." — Pamsika studio teaser, v3.0 design system. 30.0 s, 1,800 frames at 60 fps.
// Every frame is a pure function of the frame number: window.render(f). Copy and timings live in CFG.
// Storyboard: "Ask around teaser v3 storyboard" (Claude Doc). Scene borders: 0, 240, 480, 720, 1260, 1500, 1800.
const CFG = {
  fps: 60, frames: 1800,
  me: 'Anyone know a good videographer? Need one by Friday, please!',
  replies: [[168, 'Chikondi', 'Ask my cousin, he has a camera'], [204, 'Mphatso', 'There’s a guy from church'],
    [240, 'Esther', 'What’s the budget?'], [255, 'Grace', 'I’ll forward your number to someone'], [270, 'Tawonga', 'Try the Blantyre group?'], [285, 'Kelvin', 'Following']],
  flies: [[300, 'Mphatso', 'His number changed', 760, 150], [318, 'Kelvin', 'He moved to Joburg I think', 1370, 70], [333, 'Tawonga', 'Try the other group?', 780, 740],
    [345, 'Lusungu', 'Who’s asking?', 1560, 300, 'o'], [355, 'Esther', 'What’s the budget?', 740, 450], [363, 'Grace', 'Following', 1620, 560],
    [370, '', 'Forwarded many times', 1180, 900, 'o'], [376, 'Chisomo', 'Ask around', 1210, 470]],
  heads: {
    h1: {lines: ['Need a', 'videographer', 'by *Friday?*'], size: 88, x: 120, y: 400, align: 'left', in: 120, out: 240, tone: 'night'},
    h2: {lines: ['Ask', '*around.*'], size: 120, x: 120, y: 380, align: 'left', in: 258, out: 380, tone: 'night'},
    h3: {lines: ['*One* place. Every creator.'], size: 88, x: 960, y: 120, align: 'center', in: 612, out: 720, tone: 'day'},
    h4: {lines: ['We know people who'], size: 88, x: 960, y: 176, align: 'center', in: 774, out: 1260, tone: 'day'},
    h5: {lines: ['Creators and briefs.', '*One* market.'], size: 88, x: 960, y: 106, align: 'center', in: 1356, out: 1500, tone: 'day'},
    h6: {lines: ['*Coming soon*'], size: 88, x: 960, y: 640, align: 'center', in: 1620, out: 1e9, tone: 'dark'},
  },
  crafts: [['film', 'Film', 'Film and video'], ['shoot', 'Shoot', 'Photography'], ['design', 'Design', 'Design and branding'],
    ['write', 'Write', 'Writing and content'], ['record', 'Record', 'Sound and voice'], ['animate', 'Animate', 'Animation and motion']],
  seg0: 786, segLen: 66,
};
window.FPS = CFG.fps; window.FRAMES = CFG.frames;

// ---------- layouts: 16:9 master, 9:16 vertical, 4:5 feed (designed on a 1200 x 1500 canvas) ----------
const Q = new URLSearchParams(location.search), W = +Q.get('w') || 1920, H = +Q.get('h') || 1080;
// soon=0: the post-launch end card, without the "Coming soon" line; the button moves up into its place
const SOON = Q.get('soon') !== '0';
const FMT = H > W ? (H / W > 1.5 ? 'v' : 'f') : 'w';
const LAYOUTS = {
  w: {SW: 1920, SH: 1080, phone: [1340, 540, 1], chip1: [560, 876], counter1: [120, 662], flies: null,
    map: {box: [140, 1780, 300, 980], hub: [960, 540], tad: [1560, 822], n: 11},
    heads: {}, verb: [138, 132],
    panel: [120, 330, 1680, 600, false], card: i => [168 + i * 264, 452],
    stack: [528, 452], brief: [1018, 452], meet: [520, 412, 880, 508],
    lockup: [510, 250, 900], btn: 780},
  v: {SW: 1080, SH: 1920, phone: [540, 1010, .72], chip1: [72, 1400], counter1: [72, 520],
    flies: [[60, 690], [560, 600], [80, 1260], [760, 860], [60, 960], [840, 1130], [560, 1400], [400, 1050]],
    map: {box: [90, 990, 560, 1480], hub: [540, 1000], tad: [800, 1380], n: 9},
    heads: {h1: {x: 72, y: 250}, h2: {x: 72, y: 250}, h3: {lines: ['*One* place.', 'Every creator.'], size: 96, y: 250},
      h4: {lines: ['We know', 'people who'], size: 96, y: 250}, h5: {lines: ['Creators', 'and briefs.', '*One* market.'], size: 96, y: 250}, h6: {y: 1080}}, verb: [318, 132],
    panel: [108, 500, 864, 1032, true], card: i => [156 + (i % 3) * 264, 612 + Math.floor(i / 3) * 452],
    stack: [108, 820], brief: [598, 820], meet: [100, 780, 880, 508],
    lockup: [110, 700, 860], btn: 1220},
  f: {SW: 1200, SH: 1500, phone: [600, 930, .72], chip1: [80, 1300], counter1: [80, 390],
    flies: [[80, 600], [640, 470], [100, 1150], [860, 760], [70, 860], [930, 1050], [640, 1300], [480, 980]],
    map: {box: [90, 1110, 470, 1400], hub: [600, 900], tad: [860, 1290], n: 9},
    heads: {h1: {x: 80, y: 120}, h2: {x: 80, y: 120}, h3: {lines: ['*One* place.', 'Every creator.'], size: 96, y: 120},
      h4: {lines: ['We know', 'people who'], size: 96, y: 100}, h5: {lines: ['Creators', 'and briefs.', '*One* market.'], size: 96, y: 120}, h6: {y: 820}}, verb: [148, 132],
    panel: [168, 330, 864, 1032, true], card: i => [216 + (i % 3) * 264, 442 + Math.floor(i / 3) * 452],
    stack: [168, 640], brief: [658, 640], meet: [160, 600, 880, 508],
    lockup: [170, 420, 860], btn: 960},
};
const LY = LAYOUTS[FMT], SW = LY.SW, SH = LY.SH;
for (const k in LY.heads) Object.assign(CFG.heads[k], LY.heads[k]);
if (LY.flies) CFG.flies.forEach((fl, i) => { fl[3] = LY.flies[i][0]; fl[4] = LY.flies[i][1]; });

// ---------- helpers ----------
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, a = {}, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, e) => a + (b - a) * e;
function bez(x1, y1, x2, y2) {           // cubic-bezier(x1,y1,x2,y2) as a function of x in 0..1
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
  return x => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x; for (let i = 0; i < 8; i++) { const d = dX(t); if (Math.abs(d) < 1e-6) break; t -= (X(t) - x) / d; } t = cl(t); return Y(t); };
}
const E = {enter: bez(.16, 1, .3, 1), exit: bez(.7, 0, .84, 0), move: bez(.65, 0, .35, 1), camera: bez(.45, 0, .15, 1), settle: bez(.34, 1.3, .64, 1), lin: x => cl(x)};
const P = (f, a, d) => cl((f - a) / d);                 // 0..1 progress of a move that starts at a and lasts d frames
const A = (f, a, d, e = 'enter') => E[e](P(f, a, d));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mix(c1, c2, e) { const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const a = h(c1), b = h(c2); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], e))).join(',')})`; }
const C = {blue: '#005ABD', orange: '#FF7A00', dark: '#111827', deep: '#093972', b60: '#669CD7', b30: '#B3CEEB', b15: '#D9E6F5', o40: '#FFCA99', white: '#FFFFFF', grey: '#9AA3B2'};
function show(el, o, x = 0, y = 0, s = 1) { el.style.opacity = o; el.style.visibility = o <= 0.001 ? 'hidden' : 'visible'; el.style.transform = (el._base || '') + ` translate(${x}px,${y}px) scale(${s})`; }

// ---------- stage size ----------
$('stage').style.width = SW + 'px'; $('stage').style.height = SH + 'px'; $('stage').style.transform = `scale(${W / SW})`;
$('map').setAttribute('width', SW); $('map').setAttribute('height', SH); $('map').setAttribute('viewBox', `0 0 ${SW} ${SH}`);

// ---------- headlines ----------
const HEADS = {};
function buildHead(key, o) {
  const d = document.createElement('div'); d.className = 'hd'; d.style.fontSize = o.size + 'px';
  d.style.textAlign = o.align; d.style.top = o.y + 'px';
  if (o.align === 'center') { d.style.left = '0'; d.style.width = SW + 'px'; } else d.style.left = o.x + 'px';
  const words = [];
  o.lines.forEach(line => {
    const ln = document.createElement('span'); ln.className = 'ln';
    line.split(' ').forEach((w, i) => {
      const acc = /\*/.test(w); const s = document.createElement('span'); s.className = 'w';
      s.textContent = w.replace(/\*/g, ''); s.dataset.acc = acc ? 1 : 0;
      if (i) ln.appendChild(document.createTextNode(' ')); ln.appendChild(s); words.push(s);
    });
    d.appendChild(ln);
  });
  $('heads').appendChild(d); HEADS[key] = {el: d, words, o};
}
function headColor(h, day) {   // White on Night, Dark on Daylight. Highlight: Orange on Night and Dark, Blue on Daylight
  h.words.forEach(w => { w.style.color = w.dataset.acc === '1' ? (day > .5 ? C.blue : C.orange) : mix(C.white, C.dark, day); });
}
function renderHead(h, f, inAt = h.o.in, outAt = h.o.out) {
  if (f < inAt || f >= outAt + 32) { h.el.style.visibility = 'hidden'; return; }
  h.el.style.visibility = 'visible';
  h.words.forEach((w, i) => { const e = A(f, inAt + 3 * i, 36), ex = A(f, outAt + 2 * i, 22, 'move'); w.style.opacity = e * (1 - ex); w.style.transform = `translateY(${16 * (1 - e) - 16 * ex}px)`; });
}
// h4 verb: one big word under "We know people who", swapped per craft
const VERB = (() => {
  const box = document.createElement('div'); box.className = 'hd'; box.style.cssText += ';left:0;width:' + SW + 'px;text-align:center;top:' + LY.verb[0] + 'px;font-size:' + LY.verb[1] + 'px;color:' + C.blue;
  const ws = CFG.crafts.map(c => { const s = document.createElement('span'); s.className = 'w'; s.style.position = 'absolute'; s.style.left = '0'; s.style.width = SW + 'px'; s.textContent = c[1] + '.'; box.appendChild(s); return s; });
  $('heads').appendChild(box); return {box, ws};
})();

// ---------- phone chat ----------
const msgs = $('msgs');
const BUBS = [];
function addBub(t, who, text, me) {
  const b = document.createElement('div'); b.className = 'bub' + (me ? ' me' : '');
  b.innerHTML = (who ? `<b>${who}</b>` : '') + text; b.style.position = 'absolute'; msgs.appendChild(b); BUBS.push({b, t}); return b;
}
addBub(92, '', CFG.me, true);
CFG.replies.forEach(([t, w, m]) => addBub(t, w, m));
const FLIES = CFG.flies.map(([t, who, m, x, y, k]) => {
  const d = document.createElement('div'); d.className = 'fly gN' + (k ? ' ' + k : ''); d.innerHTML = (who ? `<b>${who}</b>` : '') + m;
  d.style.left = x + 'px'; d.style.top = y + 'px'; $('flies').appendChild(d); return {d, t, x, y};
});

// ---------- portraits ----------
function face(holder, opts, vb) {
  const s = sv('svg', {viewBox: vb, width: '100%', height: '100%'}); holder.appendChild(s); drawPerson(s, opts); return s;
}

// ---------- map ----------
const MAP = (() => {
  const svg = $('map'), r = rng(11);
  const roads = sv('g', {fill: 'none', 'stroke-linecap': 'round'}, svg);
  for (let i = 0; i < Math.ceil(SH / 120); i++) {
    const y0 = 60 + i * 120 + (r() - .5) * 60, pts = [];
    for (let x = -100; x <= SW + 100; x += 300) pts.push([x, y0 + (r() - .5) * 120]);
    sv('path', {d: catmull(pts), 'stroke-width': 2}, roads);
  }
  for (let i = 0; i < Math.ceil(SW / 250); i++) {
    const x0 = 120 + i * 250 + (r() - .5) * 80, pts = [];
    for (let y = -100; y <= SH + 100; y += 260) pts.push([x0 + (r() - .5) * 140, y]);
    sv('path', {d: catmull(pts), 'stroke-width': 2}, roads);
  }
  const river = sv('path', {d: catmull([[-100, SH * .83], [SW * .21, SH * .72], [SW * .42, SH * .8], [SW * .62, SH * .65], [SW * .83, SH * .7], [SW + 100, SH * .56]]), fill: 'none', 'stroke-width': 26, 'stroke-linecap': 'round'}, svg);
  const HUB = LY.map.hub, PC = [LY.phone[0], LY.phone[1]];
  const biz = [PC], cre = [LY.map.tad];
  const ok = (p, L) => L.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > (FMT === 'w' ? 190 : 150)) && Math.hypot(p[0] - HUB[0], p[1] - HUB[1]) > 260;
  let guard = 0;
  const [bx0, bx1, by0, by1] = LY.map.box, nd = LY.map.n;
  while ((biz.length < nd || cre.length < nd) && guard++ < 6000) {
    const p = [bx0 + r() * (bx1 - bx0), by0 + r() * (by1 - by0)];
    if (!ok(p, biz.concat(cre))) continue;
    (biz.length <= cre.length ? biz : cre).push(p);
  }
  const N = 90, lines = [];
  biz.forEach((b, i) => {
    const c = cre[(i * 5 + 3) % cre.length];
    // wandering: a loose random walk that heads towards c but loops and stops at ~70 %
    const ctrl = [b]; let p = b.slice();
    for (let k = 1; k <= 6; k++) {
      const tx = lerp(b[0], c[0], k / 6 * .72), ty = lerp(b[1], c[1], k / 6 * .72);
      p = [tx + (r() - .5) * 340, ty + (r() - .5) * 300]; ctrl.push(p);
    }
    const wander = sampleCatmull(ctrl, N);
    const straight = []; for (let j = 0; j <= N; j++) { const u = j / N; straight.push(u < .5 ? [lerp(b[0], HUB[0], u * 2), lerp(b[1], HUB[1], u * 2)] : [lerp(HUB[0], c[0], u * 2 - 1), lerp(HUB[1], c[1], u * 2 - 1)]); }
    const el = sv('path', {fill: 'none', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, svg);
    lines.push({wander, straight, el, delay: i * 3});
  });
  const dots = sv('g', {}, svg);
  const mk = (p, kind) => { const g = sv('g', {transform: `translate(${p[0]} ${p[1]})`}, dots); const halo = sv('circle', {r: 22}, g); const core = sv('circle', {r: 10}, g); return {g, halo, core, kind, p}; };
  const D = biz.map(p => mk(p, 'b')).concat(cre.map(p => mk(p, 'c')));
  return {svg, roads, river, lines, D, N, HUB, thoko: biz[0], tadala: cre[0]};
})();
function catmull(pts) { return 'M' + sampleCatmull(pts, pts.length * 12).map(p => p.map(v => v.toFixed(1)).join(' ')).join('L'); }
function sampleCatmull(pts, n) {
  const P2 = [pts[0]].concat(pts, [pts[pts.length - 1]]), out = [], segs = pts.length - 1;
  for (let j = 0; j <= n; j++) {
    const u = j / n * segs, s = Math.min(segs - 1, Math.floor(u)), t = u - s;
    const [p0, p1, p2, p3] = [P2[s], P2[s + 1], P2[s + 2], P2[s + 3]], t2 = t * t, t3 = t2 * t;
    out.push([0, 1].map(k => .5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
  }
  return out;
}

// ---------- craft cards ----------
const CW = 240, CY0 = LY.card(0)[1];
const CARDS = CFG.crafts.map(([k, verb, title], i) => {
  const c = document.createElement('div'); c.className = 'card gD';
  c.innerHTML = `<div class="white" style="position:absolute;inset:0;border-radius:32px;background:#fff;opacity:0"></div>
   <div class="ph"><img src="../../public/media/market/cm-${k}-640.webp"><div class="ov"></div></div>
   <div class="tt">${title}</div>
   <div class="pill pl"><i></i><span>Waiting</span></div>
   <div class="ck" style="opacity:0"><svg width="30" height="30" viewBox="0 0 30 30"><path d="M7 15.5l5.5 5.5L23.5 9" fill="none" stroke="#111827" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="28" stroke-dashoffset="28"/></svg></div>`;
  c.style.left = LY.card(i)[0] + 'px'; c.style.top = LY.card(i)[1] + 'px';
  $('cards').appendChild(c);
  const ov = c.querySelector('.ov'); buildOverlay(k, ov);
  return {c, k, white: c.querySelector('.white'), pill: c.querySelector('.pl'), dot: c.querySelector('.pl i'), word: c.querySelector('.pl span'), ck: c.querySelector('.ck'), ckp: c.querySelector('.ck path'), ov};
});
function buildOverlay(k, ov) {
  const W2 = 216, H2 = 236; const s = sv('svg', {viewBox: `0 0 ${W2} ${H2}`, width: W2, height: H2, style: 'position:absolute;inset:0'}); ov.appendChild(s);
  ov._s = s; ov._parts = {};
  const P2 = ov._parts;
  if (k === 'film') {
    P2.t = sv('rect', {x: 0, y: 0, width: W2, height: 0, fill: C.dark}, s); P2.b = sv('rect', {x: 0, y: H2, width: W2, height: 0, fill: C.dark}, s);
    P2.rec = sv('g', {}, s); sv('circle', {cx: 22, cy: 18, r: 7, fill: C.orange}, P2.rec); sv('text', {x: 36, y: 25, fill: '#fff', 'font-family': 'Jakarta', 'font-weight': 700, 'font-size': 18}, P2.rec).textContent = 'REC';
    P2.tc = sv('text', {x: W2 - 12, y: H2 - 10, fill: '#fff', 'font-family': 'Jakarta', 'font-weight': 600, 'font-size': 18, 'text-anchor': 'end'}, s);
  } else if (k === 'shoot') {
    P2.br = sv('g', {fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round'}, s);
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sy]) => sv('path', {d: `M${sx * -40} ${sy * -20}V${sy * -40}H${sx * -20}`}, P2.br));
    P2.fl = sv('rect', {x: 0, y: 0, width: W2, height: H2, fill: '#fff', opacity: 0}, s);
  } else if (k === 'design') {
    P2.box = sv('rect', {x: 34, y: 54, width: 148, height: 128, fill: 'rgba(0,90,189,.08)', stroke: C.blue, 'stroke-width': 3, 'stroke-dasharray': 552, 'stroke-dashoffset': 552}, s);
    P2.h = sv('g', {fill: '#fff', stroke: C.blue, 'stroke-width': 3}, s);
    [[34, 54], [182, 54], [34, 182], [182, 182]].forEach(([x, y]) => sv('rect', {x: x - 7, y: y - 7, width: 14, height: 14}, P2.h));
  } else if (k === 'write') {
    P2.bg = sv('rect', {x: 12, y: H2 - 66, width: W2 - 24, height: 52, rx: 14, fill: 'rgba(255,255,255,.94)'}, s);
    P2.tx = sv('text', {x: 26, y: H2 - 31, fill: C.dark, 'font-family': 'Jakarta', 'font-weight': 600, 'font-size': 22}, s);
    P2.car = sv('rect', {x: 26, y: H2 - 54, width: 2.5, height: 28, fill: C.blue}, s);
  } else if (k === 'record') {
    P2.bg = sv('rect', {x: 0, y: H2 - 84, width: W2, height: 84, fill: 'rgba(17,24,39,.72)'}, s);
    P2.bars = []; for (let i = 0; i < 14; i++) P2.bars.push(sv('rect', {x: 14 + i * 14, y: H2 - 42, width: 8, height: 4, rx: 4, fill: i > 10 ? C.orange : '#fff'}, s));
  } else if (k === 'animate') {
    P2.g = sv('g', {}, s); P2.balls = [];
    for (let i = 3; i >= 0; i--) P2.balls.push(sv('circle', {r: 16, fill: C.orange, opacity: i ? .22 : 1}, P2.g));
    P2.balls.reverse();
    sv('line', {x1: 24, y1: H2 - 26, x2: W2 - 24, y2: H2 - 26, stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: .8}, s);
  }
}
function renderOverlay(card, f, s0) {
  const ov = card.ov, P2 = ov._parts, k = card.k, m = P(f, s0 + 12, 36), on = f >= s0 + 6 ? 1 - A(f, s0 + 66, 18, 'exit') : 0;
  ov.style.opacity = on; if (!on) return;
  const H2 = 236, W2 = 216;
  if (k === 'film') {
    const b = 30 * E.move(m); P2.t.setAttribute('height', b); P2.b.setAttribute('y', H2 - b); P2.b.setAttribute('height', b);
    P2.rec.style.opacity = A(f, s0 + 18, 12); const fr = Math.max(0, f - s0 - 18); P2.tc.textContent = `00:00:0${Math.floor(fr / 60)}:${String(Math.floor(fr % 60 / 2.5)).padStart(2, '0')}`; P2.tc.style.opacity = P2.rec.style.opacity;
  } else if (k === 'shoot') {
    const e = E.move(m), sc = lerp(2.2, 1, e); P2.br.setAttribute('transform', `translate(108 118) scale(${sc})`); P2.br.style.opacity = A(f, s0 + 12, 12);
    const fl = f - (s0 + 40); P2.fl.setAttribute('opacity', fl >= 0 && fl < 12 ? (1 - fl / 12) * .85 : 0);
  } else if (k === 'design') {
    P2.box.setAttribute('stroke-dashoffset', 552 * (1 - E.move(m))); P2.h.style.opacity = A(f, s0 + 36, 12);
  } else if (k === 'write') {
    const txt = 'Moni, Lilongwe!'; const n = Math.floor(cl((f - s0 - 12) / 30) * txt.length); P2.tx.textContent = txt.slice(0, n);
    const w = n ? P2.tx.getComputedTextLength() : 0; P2.car.setAttribute('x', 27 + w); P2.car.style.opacity = Math.floor(f / 15) % 2 && f > s0 + 44 ? 0 : 1;
    P2.bg.style.opacity = A(f, s0 + 6, 12);
  } else if (k === 'record') {
    P2.bg.style.opacity = A(f, s0 + 6, 12);
    P2.bars.forEach((b, i) => { const lv = m > i / 14 ? (.35 + .65 * Math.abs(Math.sin(f * .21 + i * 1.7) * Math.cos(f * .09 + i))) : .05; const h = 4 + 58 * lv; b.setAttribute('y', H2 - 42 - h / 2); b.setAttribute('height', h); });
  } else if (k === 'animate') {
    P2.balls.forEach((b, i) => { const u = cl(m - i * .08); const x = lerp(36, 180, u), y = (H2 - 42) - 120 * 4 * u * (1 - u); b.setAttribute('cx', x); b.setAttribute('cy', y); b.setAttribute('opacity', u > 0 ? (i ? .22 : 1) : 0); });
  }
}

// ---------- grain ----------
(function grain() { const g = $('grain'); g.width = SW / 2; g.height = SH / 2; const x = g.getContext('2d'), d = x.createImageData(SW / 2, SH / 2), r = rng(3); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); g.style.width = SW + 'px'; g.style.height = SH + 'px'; })();

// glow sits inside the camera, behind the panel, so the glass picks it up
$('cam').insertBefore($('glow'), $('panel'));

// ---------- render ----------
function camera(f) {
  let s = 1, x = 0;
  if (f < 240) s = 1 + .03 * f / 240;
  else if (f < 390) s = 1.03;
  else if (f < 480) s = lerp(1.03, 1, A(f, 390, 90, 'camera'));
  else if (f < 720) s = 1 + .02 * (f - 480) / 240;
  else if (f < 1260) { s = lerp(1.02, 1.05, A(f, 720, 90, 'camera')); x = lerp(20, -20, cl((f - 810) / 360)); }
  else if (f < 1500) s = lerp(1.05, 1, A(f, 1260, 90, 'camera'));
  return {s, x};
}
window.render = function (f) {
  f = Math.round(f);
  const day = E.move(P(f, 540, 60)), dark = E.move(P(f, 1500, 48));
  $('bgNight').style.opacity = 1; $('bgDay').style.opacity = day; $('bgDark').style.opacity = dark;
  const cam = camera(f); $('cam').style.transform = `translate(${cam.x}px,0) scale(${cam.s})`; $('cam').style.transformOrigin = `${SW / 2}px ${SH / 2}px`;

  // ----- Scenes 1-2: phone, chat, bursts, counter -----
  const pull = A(f, 390, 72, 'camera');
  const s12 = $('s12'); s12.style.visibility = f < 480 ? 'visible' : 'hidden';
  const ph = $('phone'); ph.style.left = (LY.phone[0] - 280) + 'px'; ph.style.top = (LY.phone[1] - 480) + 'px'; ph.style.transform = `scale(${LY.phone[2] * lerp(1, .03 / LY.phone[2], pull)})`; ph.style.opacity = 1 - P(f, 400, 50);
  $('msgs').style.opacity = 1 - .65 * A(f, 300, 48, 'move');
  // typing
  const inp = $('input'); const typed = Math.floor(cl((f - 18) / 66) * CFG.me.length);
  inp.innerHTML = f < 18 ? '<span class="ph">Message</span>' : f < 92 ? CFG.me.slice(0, typed).slice(-30) + '<span class="car"></span>' : '<span class="ph">Message</span>';
  const pr = f - 90; $('send').style.transform = `scale(${pr >= 0 && pr < 12 ? 1 - .03 * Math.sin(Math.PI * pr / 12) : 1})`;
  // bubbles stack from the bottom; a new one pushes the others up as it enters
  let y = 0; const gap = 14;
  for (let i = BUBS.length - 1; i >= 0; i--) {
    const {b, t} = BUBS[i]; const e = A(f, t, 36); const h = b._h || (b._h = b.offsetHeight);
    if (f < t) { b.style.visibility = 'hidden'; continue; }
    b.style.visibility = 'visible'; b.style.bottom = (18 + y) + 'px'; b.style[b.classList.contains('me') ? 'right' : 'left'] = '24px';
    b.style.opacity = e; b.style.transform = `translateY(${16 * (1 - e)}px)`;
    y += (h + gap) * e;
  }
  // name chip
  const chip = $('thokoChip'); chip.style.left = LY.chip1[0] + 'px'; chip.style.top = LY.chip1[1] + 'px';
  const ce = A(f, 12, 36), cx = A(f, 384, 26, 'move'); chip.style.opacity = ce * (1 - cx); chip.style.transform = `translateY(${16 * (1 - ce) - 16 * cx}px)`;
  // bursts
  FLIES.forEach(({d, t, x, y}, i) => {
    if (f < t) { d.style.opacity = 0; return; }
    const e = A(f, t, 36), ex = A(f, 372 + i * 3, 28, 'move');
    const vx = x + d.offsetWidth / 2 - LY.phone[0], vy = y + d.offsetHeight / 2 - LY.phone[1], L = Math.hypot(vx, vy) || 1;
    d.style.opacity = e * (1 - ex); d.style.transform = `translate(${-24 * vx / L * (1 - e) - vx * .35 * ex}px,${-24 * vy / L * (1 - e) - vy * .35 * ex}px) scale(${lerp(.96, 1, e) * lerp(1, .8, ex)})`;
  });
  // counter that stays at zero
  const c1 = $('counter1'); c1.style.left = LY.counter1[0] + 'px'; c1.style.top = LY.counter1[1] + 'px';
  const c1e = A(f, 270, 36), c1x = A(f, 384, 26, 'move'); c1.style.opacity = c1e * (1 - c1x); c1.style.transform = `translateY(${16 * (1 - c1e) - 16 * c1x}px)`;
  const pulse = [330, 360, 390].reduce((a, t) => Math.max(a, f >= t && f < t + 12 ? Math.sin(Math.PI * (f - t) / 12) : 0), 0);
  c1.querySelector('i').style.boxShadow = `0 0 0 ${8 * pulse}px rgba(154,163,178,${.35 * pulse})`;

  // ----- Map: pull-back, tangle, snap -----
  const mapL = $('mapL'); const mapOn = f >= 390 && f < 768;
  mapL.style.visibility = mapOn ? 'visible' : 'hidden';
  if (mapOn) {
    const ms = lerp(5, 1, A(f, 390, 90, 'camera'));
    mapL.style.transformOrigin = `${MAP.thoko[0]}px ${MAP.thoko[1]}px`; mapL.style.transform = `scale(${ms})`;
    mapL.style.opacity = P(f, 390, 40) * (1 - A(f, 720, 36, 'exit'));
    const snap = A(f, 540, 48, 'move');
    MAP.roads.setAttribute('stroke', day > .5 ? 'rgba(0,90,189,.10)' : 'rgba(102,156,215,.16)');
    MAP.river.setAttribute('stroke', day > .5 ? 'rgba(179,206,235,.45)' : 'rgba(9,57,114,.6)');
    MAP.lines.forEach(L => {
      const draw = lerp(cl((f - 430 - L.delay) / 90), 1, snap);
      const n = Math.max(2, Math.round(draw * MAP.N));
      const pts = []; for (let j = 0; j <= n && j <= MAP.N; j++) { const a = L.wander[j], b = L.straight[j]; pts.push([lerp(a[0], b[0], snap), lerp(a[1], b[1], snap)]); }
      L.el.setAttribute('d', 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'));
      L.el.setAttribute('stroke', day > .5 ? `rgba(0,90,189,${lerp(.55, .35, day)})` : `rgba(255,202,153,${lerp(.55, .8, snap)})`);
      L.el.style.opacity = f < 430 + L.delay ? 0 : 1;
    });
    MAP.D.forEach((d, i) => {
      const e = d.p === MAP.thoko ? 1 : A(f, 410 + i * 3, 36);
      d.g.style.opacity = e;
      const col = d.kind === 'b' ? C.orange : (day > .5 ? C.blue : C.b60);
      d.core.setAttribute('fill', col); d.halo.setAttribute('fill', col); d.halo.setAttribute('opacity', .18);
      if (d.p === MAP.thoko) d.g.style.opacity = P(f, 430, 20);
    });
  }
  // Tadala chip
  const tc = $('tadChip'); tc.style.left = Math.max(60, MAP.tadala[0] - 690) + 'px'; tc.style.top = (MAP.tadala[1] - 56) + 'px';
  const te = A(f, 480, 36), tx = A(f, 540, 18, 'exit'); tc.style.opacity = f >= 480 ? te * (1 - tx) : 0; tc.style.transform = `translateY(${16 * (1 - te) - 16 * tx}px)`;
  // hub pill
  const hub = $('hub'); hub.style.left = LY.map.hub[0] + 'px'; hub.style.top = LY.map.hub[1] + 'px'; const he = A(f, 576, 36), hm = A(f, 720, 48, 'move');
  hub.style.opacity = f >= 576 ? he * (1 - A(f, 720, 36, 'exit')) : 0;
  hub.style.transform = `translate(-50%,-50%) translate(0,${lerp(0, -170, hm)}px) scale(${lerp(.96, 1, he)})`;

  // ----- Scene 4: panel and craft cards -----
  const pe = A(f, 720, 48, 'move'), px = A(f, 1260, 36, 'exit');
  const pan = $('panel'); Object.assign(pan.style, {left: LY.panel[0] + 'px', top: LY.panel[1] + 'px', width: LY.panel[2] + 'px', height: LY.panel[3] + 'px', transformOrigin: `${LY.panel[2] / 2}px ${LY.panel[3] / 2}px`}); pan.querySelector('.t span').style.display = LY.panel[4] ? 'none' : ''; pan.style.opacity = 0; pan.style.visibility = 'hidden'; pan.style.transform = `scale(${lerp(.96, 1, pe)})`;
  const c2 = $('counter2'); STAGE.deckRect = [LY.stack[0] + 2.5 * 18, LY.stack[1], CW, 428]; STAGE.render(f);
  const checks = CFG.crafts.map((_, i) => CFG.seg0 + i * CFG.segLen + 48);
  const found = checks.filter(t => f >= t).length; $('c2n').textContent = found;
  c2.querySelector('i').style.background = found ? C.orange : C.grey;
  c2.querySelector('b').style.color = found === 6 ? C.orange : C.dark;
  // active card
  let active = -1, lift = 0;
  CARDS.forEach((cd, i) => {
    const s0 = CFG.seg0 + i * CFG.segLen; const L = A(f, s0, 36) * (1 - A(f, s0 + 54, 12, 'move'));
    if (L > lift) { lift = L; active = i; }
    cd._L = L;
  });
  // scene 5 stack / meet positions
  const stk = (i) => ({x: LY.stack[0] + (i - 2.5) * 18 - LY.card(i)[0], y: LY.stack[1] + (Math.abs(i - 2.5) - 2.5) * -6 - LY.card(i)[1]});
  // the big card lands as the top (ANIMATE) card; the other five fan out from behind it
  const slide = CARDS.map((_, i) => A(f, 1290 + [12, 9, 6, 3, 0, 0][i], 48, 'settle'));
  const meet = A(f, 1344, 48, 'move');
  const endX = A(f, 1500, 18, 'exit');
  const SB = STAGE.box, T = STAGE.deckRect;
  CARDS.forEach((cd, i) => {
    const vis = f >= 1282 && f < 1520; cd.c.style.visibility = vis ? 'visible' : 'hidden'; if (!vis) return;
    const tx = LY.stack[0] + (i - 2.5) * 18, ty = LY.stack[1] + (Math.abs(i - 2.5) - 2.5) * -6;
    cd.c.style.left = tx + 'px'; cd.c.style.top = ty + 'px';
    const top = i === 5, sl = slide[i];
    cd.c.style.opacity = (top ? A(f, 1282, 8) : A(f, 1290, 6)) * (1 - endX); cd.c.style.filter = 'none'; cd.c.style.zIndex = i;
    // inner content of the top card washes in over the white card it replaces
    cd.c.querySelectorAll(':scope > *').forEach(n => { n.style.opacity = top && n !== cd.white ? A(f, 1282, 16, 'enter') : 1; });
    cd.c.style.transform = `translate(${(T[0] - tx) * (1 - sl) + 78 * meet}px,${(T[1] - ty) * (1 - sl)}px) rotate(${top ? 0 : (i - 2.5) * -1.6 * Math.sin(Math.PI * sl)}deg) scale(${lerp(1, .96, endX)})`;
    cd.white.style.opacity = 1; cd.ck.style.opacity = 1; cd.ckp.setAttribute('stroke-dashoffset', 0);
    cd.pill.style.background = C.orange; cd.word.textContent = 'Found'; cd.pill.style.color = C.dark; cd.dot.style.background = C.dark;
    cd.ov.style.opacity = 0;
  });
  // warm glow behind the active card
  const gl = $('glow'); const gmo = A(f, 1260, 28, 'move'); gl.style.left = lerp(SB[0] + SB[2] * (FMT === 'w' ? .7 : .5), T[0] + T[2] / 2, gmo) + 'px'; gl.style.top = lerp(SB[1] + SB[3] * .5, T[1] + T[3] / 2, gmo) + 'px'; gl.style.opacity = .8 * A(f, 768, 36) * (1 - A(f, 1262, 30, 'move'));

  // ----- Scene 5: brief card + meet container -----
  const br = $('brief'); const be = A(f, 1312, 36); br.style.zIndex = 20;
  br.style.left = LY.brief[0] + 'px'; br.style.top = LY.brief[1] + 'px';
  br.style.opacity = f >= 1312 ? be * (1 - endX) : 0; br.style.transform = `translate(${-78 * meet}px,${16 * (1 - be)}px) scale(${lerp(1, .96, endX)})`;
  const mt = $('meet'); mt.style.left = LY.meet[0] + 'px'; mt.style.top = LY.meet[1] + 'px'; mt.style.width = LY.meet[2] + 'px'; mt.style.height = LY.meet[3] + 'px';
  mt.style.opacity = meet * (1 - endX); mt.style.transform = `scale(${lerp(.98, 1, meet) * lerp(1, .96, endX)})`;

  // ----- Scene 6: end card -----
  // signature end card (ident.js): the rise starts at 1524, as the night settles
  const lk = $('lockup'); Object.assign(lk.style, {left: LY.lockup[0] + 'px', top: LY.lockup[1] + 'px', width: LY.lockup[2] + 'px'}); lk.style.opacity = f >= 1500 ? 1 : 0; IDENT.render(f - 1524);
  const bt = $('btn'), bIn = SOON ? 1650 : 1620; bt.style.left = SW / 2 + 'px'; bt.style.top = (SOON ? LY.btn : HEADS.h6.o.y + 20) + 'px'; const bte = A(f, bIn, 36), bp = f - 1716;
  bt.style.opacity = f >= bIn ? bte : 0;
  bt.style.transform = `translate(-50%,${16 * (1 - bte)}px) scale(${bp >= 0 && bp < 12 ? 1 - .03 * Math.sin(Math.PI * bp / 12) : 1})`;

  // ----- headlines -----
  for (const k in HEADS) { const h = HEADS[k]; if (k === 'h6' && !SOON) { h.el.style.visibility = 'hidden'; continue; } renderHead(h, f); headColor(h, k === 'h6' ? 0 : (h.o.tone === 'day' ? 1 : 0)); }
  HEADS.h6.words.forEach(w => w.style.color = C.orange);
  // verb swap
  VERB.ws.forEach((w, i) => { w.style.opacity = 0; }); if (0) VERB.ws.forEach((w, i) => {
    const s0 = CFG.seg0 + i * CFG.segLen, next = i < 5 ? s0 + CFG.segLen : 1260;
    if (f < s0 || f >= next + 18) { w.style.opacity = 0; return; }
    const e = A(f, i ? s0 + 12 : s0, 36), x = A(f, next - 6, 18, 'exit'); w.style.opacity = e * (1 - x); w.style.transform = `translateY(${16 * (1 - e) - 16 * x}px)`;
  });
};

// ---------- boot ----------
(async () => {
  await Promise.all([200, 500, 600, 700].map(w => document.fonts.load(`${w} 40px Jakarta`)));
  await document.fonts.ready;
  while (!window.STAGE || !window.IDENT) await new Promise(r => setTimeout(r, 20));
  face($('thokoFace'), {hair: 'wrap', outfit: 'blue', earring: 'hoop', turn: .15, smile: .9, glow: .5}, '-150 -175 300 300');
  face($('tadFace'), {hair: 'puff', glasses: true, outfit: 'overshirt', earring: 'pearl', turn: -.3, smile: .3, glow: .9}, '-150 -185 300 300');
  face($('briefFace'), {hair: 'wrap', outfit: 'blue', earring: 'hoop', turn: .15, smile: .9, glow: .5}, '-150 -175 300 300');
  for (const k in CFG.heads) buildHead(k, CFG.heads[k]);
  STAGE.init(); IDENT.mount($('lockup'));
  await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  render(0); window.READY = true;
})();
