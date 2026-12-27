// "Ask around" — Pamsika launch teaser. Every frame is a pure function of t: window.render(t).
// Open film.html?w=1920&h=1080 (or 1080x1920). The end card text lives in END below.
const END = {eyebrow: 'Malawi’s creative market', main: 'Coming soon', url: 'pamsika.com', foot: 'Follow us for launch day'};
const Q = new URLSearchParams(location.search);
const W = +Q.get('w') || 1920, H = +Q.get('h') || 1080, V = H > W, F45 = V && H / W < 1.5, S = Math.min(W, H) / 1080;
const R = document.documentElement.style;
R.setProperty('--w', W + 'px'); R.setProperty('--h', H + 'px'); R.setProperty('--s', S);
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const P = (t, a, b) => cl((t - a) / (b - a));
const lerp = (a, b, e) => a + (b - a) * e;
const eOut = x => 1 - Math.pow(1 - x, 3), eIn = x => x * x * x, eIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eExpo = x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
const eBack = x => { const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const C = {ink: '#111827', ink2: '#0B1220', blue: '#005ABD', blue3: '#4D93E6', orange: '#FF7A00', paper: '#F3EFE6', skin: '#7A4A2E', skin2: '#5E3622', hair: '#16100C'};

// ---------- headline helper: words rise out of a mask ----------
function head(node, lines, size, opts = {}) {
  node.style.fontSize = size + 'px'; node.style.color = opts.color || '#fff'; node.style.textAlign = opts.align || 'left';
  node.innerHTML = lines.map(l => '<div>' + l.split(' ').map(w => { const acc = w.startsWith('*'); w = w.replace(/\*/g, ''); return `<span class="w"><span${acc ? ` style="color:${opts.accent || C.orange}"` : ''}>${w}</span></span>`; }).join(' ') + '</div>').join('');
  node._w = [...node.querySelectorAll('.w>span')];
  return node;
}
function rise(node, t, t0, stag = .07, d = .5, tOut = 1e9, dOut = .35) {
  node._w.forEach((s, i) => {
    const a = eOut(P(t, t0 + i * stag, t0 + i * stag + d)), b = eIn(P(t, tOut + i * .03, tOut + i * .03 + dOut));
    s.style.transform = `translateY(${(1 - a) * 110 - b * 110}%)`;
  });
  node.style.visibility = t >= t0 - .01 && t < tOut + dOut + node._w.length * .03 + .05 ? 'visible' : 'hidden';
}
function place(node, x, y, ax = 0, ay = 0) { node.style.left = x + 'px'; node.style.top = y + 'px'; node.style.transform = `translate(${-ax * 100}%,${-ay * 100}%)`; }

// ---------- hand-drawn "boil" filter shared by the illustrations ----------
function boilDefs(svg, scale) {
  const d = el('defs', {}, svg), f = el('filter', {id: svg.id + 'B', x: '-5%', y: '-5%', width: '110%', height: '110%'}, d);
  const tu = el('feTurbulence', {type: 'fractalNoise', baseFrequency: .018 / S, numOctaves: 2, seed: 1}, f);
  el('feDisplacementMap', {in: 'SourceGraphic', scale: scale * S, xChannelSelector: 'R', yChannelSelector: 'G'}, f);
  svg._turb = tu; return d;
}
const boilers = [];

// ================= Scene A/B: the group chat =================
const PHW = 600, PHH = 1240;              // phone design size
const PH = V ? H * .62 : H * .86, PS = PH / PHH, PW = PHW * PS;
const PX = W / 2, PY = V ? H * .55 : H * .54;
const phone = $('phone');
phone.style.width = PW + 'px'; phone.style.height = PH + 'px'; phone.style.setProperty('--ps', PS);
// hand behind and thumb in front, drawn in phone design units
function drawHand() {
  for (const id of ['hand', 'thumb']) { const s = $(id); s.setAttribute('width', PW); s.setAttribute('height', PH); s.setAttribute('viewBox', `0 0 ${PHW} ${PHH}`); }
  const h = $('hand'), th = $('thumb'); boilDefs(h, 2.2); boilDefs(th, 2.2); boilers.push(h, th);
  const gh = el('g', {filter: 'url(#handB)', stroke: C.ink, 'stroke-width': 5, 'stroke-linejoin': 'round'}, h);
  // sleeve (chitenje print) and palm
  el('path', {d: 'M60 1560 C80 1400 120 1320 200 1250 L520 1250 C600 1330 640 1420 650 1560 Z', fill: C.skin}, gh);
  el('path', {d: 'M20 1700 L60 1500 C200 1470 480 1470 660 1500 L700 1700 Z', fill: C.orange}, gh);
  for (let i = 0; i < 7; i++) el('circle', {cx: 70 + i * 92, cy: 1560, r: 22, fill: 'none', stroke: C.blue, 'stroke-width': 9}, gh);
  // fingers wrapping the right edge
  [[690, 0], [780, 6], [870, 10], [955, 14]].forEach(([y, r]) => el('rect', {x: 548, y, width: 92, height: 74, rx: 37, fill: C.skin, transform: `rotate(${r} 560 ${y + 37})`}, gh));
  const gt = el('g', {filter: 'url(#thumbB)', stroke: C.ink, 'stroke-width': 5, 'stroke-linejoin': 'round'}, th);
  el('path', {d: 'M-70 1330 C-60 1180 -20 1040 30 930 C50 890 110 895 112 945 C115 1010 90 1120 80 1240 Z', fill: C.skin}, gt);
  el('path', {d: 'M40 935 C55 912 92 914 98 942 C80 950 55 950 40 935 Z', fill: '#E9C7A6', stroke: 'none'}, gt);
}
drawHand();
// paper art behind the phone
(function paperArt() {
  const s = $('paperArt'); s.setAttribute('viewBox', `0 0 ${W} ${H}`); boilDefs(s, 3); boilers.push(s);
  const d = s.querySelector('defs');
  const pat = el('pattern', {id: 'dots', width: 18 * S, height: 18 * S, patternUnits: 'userSpaceOnUse'}, d);
  el('circle', {cx: 9 * S, cy: 9 * S, r: 3.2 * S, fill: C.blue}, pat);
  const g = el('g', {filter: 'url(#paperArtB)'}, s); s._g = g;
  const R0 = (V ? W * .62 : H * .62);
  s._sun = el('circle', {cx: PX + (V ? 0 : R0 * .08), cy: PY - (V ? PH * .12 : 0), r: R0, fill: '#E3DCCD'}, g);
  s._dots = el('circle', {cx: PX - R0 * .55, cy: PY + R0 * .35, r: R0 * .42, fill: 'url(#dots)', opacity: .35}, g);
  // a café cup with steam where the ring was (Thoko runs a café)
  const cupX = V ? W * .87 : PX + R0 * .7, cupY = PY - R0 * (F45 ? .22 : V ? .5 : .52), cu = S * (V ? .72 : 1.1);
  s._ring = el('g', {transform: `translate(${cupX} ${cupY}) scale(${cu})`, stroke: C.ink, 'stroke-width': 5, 'stroke-linejoin': 'round'}, g);
  el('ellipse', {cx: 0, cy: 70, rx: 120, ry: 22, fill: '#F3EFE6'}, s._ring);
  el('path', {d: 'M70 -10 C120 -10 120 50 66 46', fill: 'none', 'stroke-width': 12}, s._ring);
  el('path', {d: 'M-80 -30 L80 -30 L66 60 C40 74 -40 74 -66 60 Z', fill: C.orange}, s._ring);
  el('path', {d: 'M-74 6 L74 6', stroke: C.ink, 'stroke-width': 4, opacity: .5}, s._ring);
  s._steam = [-34, 0, 34].map(x => el('path', {d: `M${x} -50 C${x - 18} -80 ${x + 18} -100 ${x} -130 C${x - 14} -152 ${x + 10} -170 ${x} -190`, fill: 'none', stroke: C.ink, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: .55}, s._ring));
  // jacaranda blossom (Lilongwe's December trees)
  const jx = V ? -30 * S : W + 20 * S, jy = V ? H * .44 : -20 * S, jr = rng(9), jac = el('g', {}, g); s._jac = jac;
  el('path', {d: V ? `M${jx} ${jy} C ${jx + 120 * S} ${jy - 30 * S}, ${jx + 170 * S} ${jy + 40 * S}, ${jx + 230 * S} ${jy + 10 * S}` : `M${jx} ${jy} C ${jx - 120 * S} ${jy + 60 * S}, ${jx - 200 * S} ${jy + 40 * S}, ${jx - 300 * S} ${jy + 120 * S}`, fill: 'none', stroke: '#4A2E22', 'stroke-width': 12 * S, 'stroke-linecap': 'round'}, jac);
  for (let i = 0; i < 60; i++) { const f = jr(); const bx = V ? jx + f * 240 * S : jx - f * 310 * S, by = V ? jy + (jr() - .5) * 130 * S : jy + f * 120 * S + (jr() - .5) * 110 * S;
    el('circle', {cx: bx, cy: by, r: (9 + jr() * 10) * S, fill: jr() < .5 ? '#8E7CC3' : '#A897DA', stroke: C.ink, 'stroke-width': 2 * S, opacity: .95}, jac); }
  // a Lilongwe minibus passing behind (wide formats only)
  if (!V) {
    el('path', {d: `M${W * .64} ${H * .78 + 172 * S} L${W + 20} ${H * .78 + 172 * S}`, stroke: C.ink, 'stroke-width': 4 * S, 'stroke-dasharray': `${40 * S} ${22 * S}`, opacity: .5}, g);
    const bus = el('g', {stroke: C.ink, 'stroke-width': 5, 'stroke-linejoin': 'round'}, g); s._bus = bus;
    el('path', {d: 'M0 0 L300 0 C340 0 360 30 362 70 L364 140 L0 140 Z', fill: '#F3EFE6'}, bus);
    el('rect', {x: 0, y: 84, width: 364, height: 26, fill: C.blue, stroke: 'none'}, bus);
    for (let i = 0; i < 4; i++) el('rect', {x: 18 + i * 72, y: 18, width: 58, height: 46, rx: 6, fill: '#9CC3EE'}, bus);
    el('path', {d: 'M310 18 C334 20 344 40 346 64 L310 64 Z', fill: '#9CC3EE'}, bus);
    el('rect', {x: 40, y: -38, width: 150, height: 34, rx: 6, fill: C.ink}, bus);
    const sign = el('text', {x: 115, y: -14, 'text-anchor': 'middle', fill: '#fff', stroke: 'none', 'font-family': 'Inter', 'font-weight': 800, 'font-size': 20, 'letter-spacing': 2}, bus); sign.textContent = 'AREA 25';
    for (const x of [70, 290]) { el('circle', {cx: x, cy: 140, r: 30, fill: C.ink}, bus); el('circle', {cx: x, cy: 140, r: 11, fill: '#9CA3AF'}, bus); }
  }
  // hand-drawn arrow for the note
  const ax = V ? W * .2 : W * .2, ay = V ? H * .17 : H * .55;
  s._arrow = el('path', {d: V ? `M${ax} ${ay} C ${ax + 10 * S} ${ay + 90 * S}, ${PX - PW * .55} ${ay + 120 * S}, ${PX - PW * .42} ${PY - PH * .38}` : `M${ax + 120 * S} ${ay + 40 * S} C ${ax + 260 * S} ${ay + 90 * S}, ${PX - PW * .9} ${ay + 40 * S}, ${PX - PW * .56} ${ay - 30 * S}`, fill: 'none', stroke: C.ink, 'stroke-width': 4.5 * S, 'stroke-linecap': 'round'}, g);
  s._arrowLen = s._arrow.getTotalLength();
  const note = document.createElement('div'); note.className = 'note'; note.id = 'noteA';
  note.style.cssText = `position:absolute;font-size:${(V ? 54 : 50) * S}px;line-height:1;color:${C.ink};transform:rotate(-4deg);white-space:nowrap`;
  note.innerHTML = 'How Malawi finds a creator:<br><span style="color:#FF7A00">step 1, ask around</span>';
  $('sA').insertBefore(note, $('phone'));
  place(note, V ? W * .07 : W * .06, V ? H * .075 : H * .13);
})();
// the business owner, Thoko: a sticker portrait whose face falls as the replies pile up
const OWN = (function owner() {
  const s = $('paperArt'), R0 = (V ? 125 : 205) * S, ox = V ? W * .8 : W * .2, oy = V ? H * .135 : H * .6;
  const d = s.querySelector('defs'); const cp = el('clipPath', {id: 'ownClip'}, d); el('circle', {cx: 0, cy: 0, r: 230}, cp);
  const g = el('g', {}, s); const k = R0 / 230;
  const inner = el('g', {transform: `scale(${k})`, filter: 'url(#paperArtB)'}, g);
  el('circle', {r: 236, fill: C.ink}, inner);
  const c = el('g', {'clip-path': 'url(#ownClip)'}, inner);
  el('circle', {r: 230, fill: C.blue}, c);
  el('circle', {cx: -40, cy: -40, r: 260, fill: 'url(#dots)', opacity: .25}, c);
  el('path', {d: 'M-210 300 C-200 170 -120 128 -60 122 L60 122 C120 128 200 170 210 300 Z', fill: C.orange, stroke: C.ink, 'stroke-width': 6}, c);
  for (let i = 0; i < 5; i++) el('circle', {cx: -150 + i * 75, cy: 220, r: 18, fill: 'none', stroke: C.ink, 'stroke-width': 7}, c);
  el('path', {d: 'M-34 60 L-34 132 C-10 146 10 146 34 132 L34 60 Z', fill: C.skin2, stroke: C.ink, 'stroke-width': 6}, c);
  el('circle', {cx: 0, cy: -168, r: 78, fill: C.hair, stroke: C.ink, 'stroke-width': 6}, c);                  // puff
  el('path', {d: 'M-60 -232 C-30 -248 30 -248 60 -232', fill: 'none', stroke: C.orange, 'stroke-width': 12, 'stroke-linecap': 'round'}, c); // headband
  for (const sx of [-1, 1]) el('ellipse', {cx: sx * 88, cy: -16, rx: 17, ry: 26, fill: C.skin, stroke: C.ink, 'stroke-width': 6}, c);
  el('ellipse', {cx: 0, cy: -26, rx: 88, ry: 106, fill: C.skin, stroke: C.ink, 'stroke-width': 6}, c);         // face
  el('path', {d: 'M-90 -40 C-96 -110 -50 -140 0 -140 C50 -140 96 -110 90 -40 C70 -80 30 -100 0 -100 C-30 -100 -70 -80 -90 -40 Z', fill: C.hair, stroke: C.ink, 'stroke-width': 6}, c);
  for (const sx of [-1, 1]) el('circle', {cx: sx * 90, cy: 26, r: 16, fill: 'none', stroke: C.orange, 'stroke-width': 7}, c);
  el('ellipse', {cx: 0, cy: 40, rx: 70, ry: 50, fill: '#9CC3EE', opacity: .16}, c);                             // phone glow
  const eyes = [-1, 1].map(sx => { const e = el('g', {transform: `translate(${sx * 34} -24)`}, c);
    el('ellipse', {rx: 15, ry: 10, fill: '#F3EFE6'}, e); el('circle', {cx: 2, cy: 3, r: 7, fill: C.ink}, e);
    const lid = el('rect', {x: -18, y: -14, width: 36, height: 0, fill: C.skin}, e);
    const lash = el('path', {d: 'M-16 -2 C-8 -12 8 -12 16 -2', fill: 'none', stroke: C.ink, 'stroke-width': 4.5, 'stroke-linecap': 'round'}, e);
    return {e, lid, lash, sx}; });
  const brows = [-1, 1].map(sx => el('path', {fill: 'none', stroke: C.hair, 'stroke-width': 8, 'stroke-linecap': 'round'}, c));
  el('path', {d: 'M-2 -8 C-8 12 -14 20 -8 24 C-2 27 6 27 11 23', fill: 'none', stroke: C.skin2, 'stroke-width': 5, 'stroke-linecap': 'round'}, c);
  const mouth = el('path', {fill: 'none', stroke: '#4A1C17', 'stroke-width': 6, 'stroke-linecap': 'round'}, c);
  const tag = document.createElement('div');
  tag.style.cssText = `position:absolute;font:700 ${(V ? 19 : 22) * S}px/1 Inter;letter-spacing:.14em;text-transform:uppercase;background:${C.ink};color:#fff;padding:${10 * S}px ${16 * S}px;border-radius:${6 * S}px;white-space:nowrap`;
  tag.innerHTML = `<span style="color:${C.orange}">Thoko</span> · runs a café`; $('sA').insertBefore(tag, $('phone'));
  place(tag, ox, oy + R0 + 6 * S, .5, 0);
  return {g, ox, oy, eyes, brows, mouth, tag};
})();
function renderOwner(t) {
  const pop = eBack(P(t, -.35, .1)), out = P(t, 5.5, 5.9);
  OWN.g.setAttribute('transform', `translate(${OWN.ox} ${OWN.oy}) scale(${pop * (1 - .2 * out)})`); OWN.g.style.opacity = 1 - out;
  OWN.tag.style.opacity = P(t, -.1, .2) * (1 - out);
  const w = eIO(P(t, 3.3, 4.6));                       // 0 hopeful -> 1 worn out
  const blink = [1.3, 3.0, 5.0].some(b => t > b && t < b + .13);
  OWN.eyes.forEach(o => { const h = blink ? 26 : lerp(0, 11, w); o.lid.setAttribute('height', h); o.lash.setAttribute('transform', `translate(0 ${h})`); });
  OWN.brows.forEach((b, i) => { const sx = i ? 1 : -1, inn = lerp(-58, -54, w) - 10 * w, outr = lerp(-58, -48, w);
    b.setAttribute('d', `M${sx * 16} ${inn} Q${sx * 34} ${lerp(-66, -56, w)} ${sx * 54} ${outr}`); });
  const curve = lerp(16, -5, w), wid = lerp(28, 20, w);
  OWN.mouth.setAttribute('d', `M${-wid} 50 Q0 ${50 + curve} ${wid} 50`);
}
// chat
const ME = 'Anyone know a good videographer? Need one by Friday, please!';
const REPLIES = [[2.30, 'Chikondi', 'Ask my cousin, he has a camera'], [2.75, 'Mphatso', 'There’s a guy from church'], [3.20, 'Esther', 'What’s the budget?'], [3.65, 'Grace', 'I’ll forward your number to someone'], [4.10, 'Tawonga', 'Try the Blantyre group?'], [4.55, 'Lusungu', 'Following'], [5.00, 'Kelvin', 'He moved to Joburg I think']];
const NAMECOL = ['#005ABD', '#B85600', '#0F7B5F', '#8A3FB0', '#B0304A', '#005ABD', '#B85600'];
const msgs = $('msgs');
const meB = document.createElement('div'); meB.className = 'bub me'; meB.innerHTML = ME + '<small>09:14</small>'; msgs.appendChild(meB);
const repB = REPLIES.map(([t, n, m], i) => { const b = document.createElement('div'); b.className = 'bub'; b.innerHTML = `<b style="color:${NAMECOL[i]}">${n}</b>${m}`; msgs.appendChild(b); return b; });
// flying replies
const FLY = [['Ask my cousin', 'Chikondi'], ['His number changed', 'Mphatso'], ['Check Facebook?', 'Lusungu'], ['Who’s asking?', 'Kelvin', 'k'], ['Forwarded many times', '', 'o'], ['My friend’s nephew edits videos', 'Grace'], ['How much is the budget?', 'Tamanda'],
  ['I know someone, let me find his number', 'Chisomo'], ['Try the guy at Area 3', 'Yamikani'], ['Did you find someone?', 'Tawonga', 'o'], ['Same question here!', 'Mercy'], ['He’s busy until March', 'Mphatso', 'k'], ['VN', 'Kelvin'],
  ['Let me ask around', 'Esther'], ['Inbox me', 'Blessings', 'o'], ['My sister does photos', 'Lusungu'], ['He doesn’t reply on weekends', 'Chikondi', 'k'], ['Anyone??', 'Tamanda'], ['Try Instagram', 'Grace', 'o'], ['Following', 'Mercy'],
  ['He moved to Joburg', 'Yamikani'], ['Ask Kondwani, he knows people', 'Esther', 'k'], ['VN', 'Chisomo', 'o'], ['Number please', 'Kelvin'], ['Is it paid?', 'Blessings'], ['I can do it! (I have a phone)', 'Mphatso', 'o'],
  ['Who has his new number?', 'Lusungu'], ['Following', 'Tawonga', 'k'], ['Ask around', '', 'o'], ['Still looking?', 'Mercy'], ['Try the other group', 'Grace'], ['Forwarded', '', 'k'], ['Wait, which Friday?', 'Chikondi'], ['Ask my uncle', 'Tamanda', 'o']];
const fr = rng(7); const flyLayer = $('flyLayer');
const flies = FLY.map(([m, n, k], i) => {
  const d = document.createElement('div'); d.className = 'fly' + (k ? ' ' + k : '');
  const body = m === 'VN' ? `<span class="vn">&#9654; ${[10, 22, 14, 30, 18, 26, 12, 20, 28, 16, 9, 24].map(h => `<span style="height:${h * S}px"></span>`).join('')} 1:47</span>` : m;
  d.innerHTML = (n ? `<b>${n}</b>` : '') + body; flyLayer.appendChild(d); return {d, i};
});
function layoutArrow() {
  const art = $('paperArt'), n = $('noteA').getBoundingClientRect();
  const a = V ? [n.left + n.width * .4, n.bottom + 14 * S] : [n.right + 14 * S, n.top + n.height * .72];
  const b = V ? [PX - PW * .52, PY - PH * .3] : [PX - PW * .56, n.top + n.height * .72 + 40 * S];
  const c1 = V ? [a[0] - 20 * S, a[1] + 120 * S] : [a[0] + 50 * S, a[1] - 30 * S], c2 = V ? [b[0] - 120 * S, b[1] - 60 * S] : [b[0] - 60 * S, b[1] - 10 * S];
  art._arrow.setAttribute('d', `M${a} C${c1} ${c2} ${b} M${b[0] - 26 * S} ${b[1] - 18 * S} L${b} L${b[0] - 30 * S} ${b[1] + 18 * S}`);
  art._arrowLen = art._arrow.getTotalLength();
}
function layoutFlies() {
  const N = flies.length;
  flies.forEach(f => {
    const w = f.d.offsetWidth, h = f.d.offsetHeight; f.w = w; f.h = h;
    f.t0 = 5.55 + 3.05 * Math.sqrt(f.i / N);
    // spread round the phone: alternate sides, random rows
    let x, y, tries = 0;
    do { x = fr() * (W - w - 40 * S) + 20 * S; y = fr() * (H - h - 40 * S) + 20 * S; tries++; }
    while (tries < 40 && f.i < 22 && Math.abs(x + w / 2 - PX) < PW * .45 && fr() < .85);
    f.x = x; f.y = y; f.r = (fr() - .5) * 18; f.dx = (fr() - .5) * 30 * S; f.dy = (fr() - .5) * 30 * S;
  });
}
// headline
const askHead = head($('askHead'), V ? ['Ask', '*around.*'] : ['Ask *around.*'], (V ? 178 : 200) * S, {color: C.paper});
const askSub = head($('askSub'), ['For years, that’s been the plan.'], (V ? 46 : 42) * S, {color: 'rgba(243,239,230,.8)'});
askSub.style.fontFamily = 'Inter'; askSub.style.fontWeight = 500;

function renderA(t) {
  const on = t < 10.75; $('sA').style.display = on ? 'block' : 'none'; if (!on) return;
  const art = $('paperArt');
  // camera: slow push-in for the whole scene
  const push = 1 + .05 * eIO(P(t, 0, 9));
  $('sA').style.transform = `scale(${push})`;
  // phone rises in, then shakes as replies pile up
  const up = eOut(P(t, -.45, .35));
  const shake = Math.pow(P(t, 6.3, 8.7), 2) * 10 * S;
  const sx = Math.sin(t * 61) * shake, sy = Math.cos(t * 47) * shake * .6, sr = Math.sin(t * 37) * shake * .12;
  phone.style.transform = `translate(${PX - PW / 2 + sx}px,${PY - PH / 2 + (1 - up) * H * .7 + sy}px) rotate(${-2 + sr + (1 - up) * 6}deg)`;
  // art
  art._sun.setAttribute('r', (V ? W * .62 : H * .62) * (0.9 + .1 * eOut(P(t, 0, .8))));
  art._ring.style.opacity = eOut(P(t, .1, .5));
  art._steam.forEach((p, i) => { p.setAttribute('stroke-dasharray', '40 30'); p.setAttribute('stroke-dashoffset', -((t * 60 + i * 23) % 70)); });
  art._jac.style.opacity = P(t, 0, .4);
  if (art._bus) { const bx = lerp(W + 40 * S, W * .7, eOut(P(t, .2, 2.6))) - Math.max(0, t - 2.6) * 22 * S, by = H * .78 + Math.sin(t * 14) * 1.5 * S; art._bus.setAttribute('transform', `translate(${bx} ${by}) scale(${S})`); } art._dots.style.opacity = .35 * eOut(P(t, 0, .6));
  const ap = eOut(P(t, .35, .8)); art._arrow.setAttribute('stroke-dasharray', `${art._arrowLen * ap} ${art._arrowLen}`);
  const nA = $('noteA'); nA.style.clipPath = `inset(0 ${100 - 100 * eOut(P(t, -.15, .4))}% 0 0)`;
  nA.style.opacity = 1 - P(t, 5.6, 6.1); art._arrow.style.opacity = 1 - P(t, 5.6, 6.1);
  place($('hudA'), 64 * S, 56 * S); $('hudA').style.opacity = P(t, 0, .4); renderOwner(t);
  // typing
  const typ = P(t, .1, 1.7), n = Math.round(ME.length * typ), sent = t >= 1.85;
  const inp = $('input');
  inp.innerHTML = sent || n === 0 ? '<span class="ph">Message</span>' : ME.slice(Math.max(0, n - 27), n) + '<span class="car"></span>';
  meB.style.display = sent ? '' : 'none'; meB.style.transform = `scale(${lerp(.6, 1, eBack(P(t, 1.85, 2.15)))})`;
  REPLIES.forEach(([t0], i) => { const b = repB[i]; b.style.display = t >= t0 ? '' : 'none'; b.style.transform = `scale(${lerp(.5, 1, eBack(P(t, t0, t0 + .3)))})`; });
  // replies burst out of the phone
  flies.forEach(f => {
    const a = P(t, f.t0, f.t0 + .55); if (t < f.t0) { f.d.style.display = 'none'; return; }
    f.d.style.display = '';
    const e = eBack(a), sx0 = PX - f.w / 2, sy0 = PY - f.h / 2;
    const drift = (t - f.t0) * .25;
    const x = lerp(sx0, f.x, eOut(a)) + f.dx * drift, y = lerp(sy0, f.y, eOut(a)) + f.dy * drift;
    f.d.style.transform = `translate(${x}px,${y}px) rotate(${f.r * e}deg) scale(${lerp(.3, 1, e)})`;
  });
  // slab + headline
  const slabIn = eExpo(P(t, 8.55, 8.95)), grow = eIO(P(t, 10.2, 10.65));
  const sh = (V ? 560 : 400) * S, sy0 = H / 2 - sh / 2;
  const slab = $('slabA'); slab.style.background = C.ink2;
  slab.style.left = 0; slab.style.width = W * slabIn + 'px';
  slab.style.top = lerp(sy0, -10, grow) + 'px'; slab.style.height = lerp(sh, H + 20, grow) + 'px';
  slab.style.display = t >= 8.55 ? '' : 'none';
  place(askHead, W / 2, H / 2 - (V ? 50 : 30) * S, .5, .5); rise(askHead, t, 8.75, .12, .45, 10.15, .3);
  place(askSub, W / 2, H / 2 + (V ? 205 : 120) * S, .5, .5); rise(askSub, t, 9.35, .04, .45, 10.15, .3);
}

// ================= Scene C: the creator at night =================
const CX = V ? W * (F45 ? .62 : .55) : W * .7, CY = V ? H * (F45 ? .64 : .66) : H * .56; // laptop screen centre
(function nightArt() {
  const s = $('nightArt'); s.setAttribute('viewBox', `0 0 ${W} ${H}`); const d = boilDefs(s, 2.6); boilers.push(s);
  const lg = el('linearGradient', {id: 'sky', x1: 0, y1: 0, x2: 0, y2: 1}, d); el('stop', {offset: 0, 'stop-color': '#0A1A3A'}, lg); el('stop', {offset: 1, 'stop-color': '#15294F'}, lg);
  const glow = el('radialGradient', {id: 'glow'}, d); el('stop', {offset: 0, 'stop-color': '#4D93E6', 'stop-opacity': .55}, glow); el('stop', {offset: 1, 'stop-color': '#4D93E6', 'stop-opacity': 0}, glow);
  const lamp = el('radialGradient', {id: 'lamp'}, d); el('stop', {offset: 0, 'stop-color': '#FF7A00', 'stop-opacity': .45}, lamp); el('stop', {offset: 1, 'stop-color': '#FF7A00', 'stop-opacity': 0}, lamp);
  const g = el('g', {filter: 'url(#nightArtB)', 'stroke-linejoin': 'round'}, s); s._g = g;
  const u = S; // unit
  // window with the city
  const wx = V ? W * (F45 ? .42 : .1) : W * .57, wy = V ? H * (F45 ? .1 : .34) : H * .07, ww = V ? W * (F45 ? .5 : .8) : W * .36, wh = V ? H * (F45 ? .3 : .2) : H * .36;
  el('rect', {x: wx, y: wy, width: ww, height: wh, fill: 'url(#sky)', stroke: '#22345A', 'stroke-width': 10 * u}, g);
  el('circle', {cx: wx + ww * .8, cy: wy + wh * .22, r: 34 * u, fill: C.paper, opacity: .9}, g);
  const cr = rng(3); let bx = wx + 6 * u;
  while (bx < wx + ww - 6 * u) {
    const bw = (40 + cr() * 70) * u, bh = (wh * (.18 + cr() * .5)); const by = wy + wh - bh;
    el('rect', {x: bx, y: by, width: Math.min(bw, wx + ww - 6 * u - bx), height: bh - 5 * u, fill: '#0E1C38'}, g);
    for (let yy = by + 14 * u; yy < wy + wh - 20 * u; yy += 22 * u) for (let xx = bx + 10 * u; xx < bx + bw - 12 * u && xx < wx + ww - 14 * u; xx += 18 * u) if (cr() < .22) el('rect', {x: xx, y: yy, width: 7 * u, height: 9 * u, fill: cr() < .7 ? '#FFB463' : '#9CC3EE', opacity: .85}, g);
    bx += bw + 4 * u;
  }
  el('line', {x1: wx + ww / 2, y1: wy, x2: wx + ww / 2, y2: wy + wh, stroke: '#22345A', 'stroke-width': 8 * u}, g);
  // desk
  const dy = CY + 165 * S + 26 * S;
  el('rect', {x: -20, y: dy, width: W + 40, height: H - dy + 20, fill: '#1A2440'}, g);
  el('rect', {x: -20, y: dy, width: W + 40, height: 8 * u, fill: '#27365C'}, g);
  // lamp
  const lx = V ? W * .86 : W * .92;
  el('circle', {cx: lx, cy: dy - 150 * u, r: 260 * u, fill: 'url(#lamp)'}, g);
  el('path', {d: `M${lx - 70 * u} ${dy} L${lx + 50 * u} ${dy} M${lx} ${dy} L${lx - 30 * u} ${dy - 170 * u} L${lx + 30 * u} ${dy - 260 * u}`, stroke: '#2C3B60', 'stroke-width': 14 * u, fill: 'none', 'stroke-linecap': 'round'}, g);
  el('path', {d: `M${lx - 40 * u} ${dy - 210 * u} L${lx + 70 * u} ${dy - 300 * u} L${lx + 95 * u} ${dy - 215 * u} Z`, fill: C.orange, stroke: C.ink, 'stroke-width': 4 * u}, g);
  // plant
  const px = V ? W * .12 : W * .33;
  el('rect', {x: px - 40 * u, y: dy - 80 * u, width: 80 * u, height: 82 * u, rx: 10 * u, fill: '#B85600'}, g);
  [[-60, -210, -20], [10, -250, 10], [55, -190, 35], [-25, -170, -40]].forEach(([x, y, r]) => el('ellipse', {cx: px + x * u * .5, cy: dy - 80 * u + y * u * .5, rx: 22 * u, ry: 70 * u, fill: '#1F6B52', transform: `rotate(${r} ${px + x * u * .5} ${dy - 80 * u + y * u * .5})`}, g));
  // laptop glow + laptop (back of the lid faces us slightly; screen visible over the shoulder)
  el('circle', {cx: CX, cy: CY, r: 520 * u, fill: 'url(#glow)'}, g);
  const lw = 520 * u, lh = 330 * u;
  el('rect', {x: CX - lw / 2, y: CY - lh / 2, width: lw, height: lh, rx: 16 * u, fill: '#0B1220', stroke: '#3A4A6E', 'stroke-width': 6 * u}, g);
  const sc = el('g', {}, g); s._screen = sc;
  el('rect', {x: CX - lw / 2 + 16 * u, y: CY - lh / 2 + 16 * u, width: lw - 32 * u, height: lh - 32 * u, rx: 6 * u, fill: '#F3EFE6'}, sc);
  const th = [['#005ABD', 0, 0], ['#FF7A00', 1, 0], ['#111827', 2, 0], ['#4D93E6', 0, 1], ['#B85600', 1, 1], ['#1F6B52', 2, 1]];
  const gx = CX - lw / 2 + 36 * u, gy = CY - lh / 2 + 70 * u, tw = (lw - 72 * u - 2 * 16 * u) / 3, thh = 90 * u;
  el('rect', {x: gx, y: CY - lh / 2 + 34 * u, width: 170 * u, height: 16 * u, rx: 8 * u, fill: '#111827'}, sc);
  th.forEach(([c, i, j]) => el('rect', {x: gx + i * (tw + 16 * u), y: gy + j * (thh + 16 * u), width: tw, height: thh, rx: 6 * u, fill: c}, sc));
  el('path', {d: `M${CX - lw / 2 - 60 * u} ${CY + lh / 2 + 4 * u} L${CX + lw / 2 + 60 * u} ${CY + lh / 2 + 4 * u} L${CX + lw / 2 + 20 * u} ${CY + lh / 2 + 26 * u} L${CX - lw / 2 - 20 * u} ${CY + lh / 2 + 26 * u} Z`, fill: '#3A4A6E'}, g);
  // the creator, in three-quarter profile, lit by her screen, one hand on the trackpad
  const hx = V ? W * (F45 ? .3 : .27) : W * .45, hy = V ? H * (F45 ? .8 : .79) : H * .64, k = (V ? (F45 ? .85 : .95) : 1.0) * u;
  const p = el('g', {transform: `translate(${hx} ${hy}) scale(${k})`}, g); s._person = p;
  const toL = (x, y) => [(x - hx) / k, (y - hy) / k];
  const hand = toL(CX - 70 * u, CY + lh / 2 + 16 * u), sh = [120, 250], elb = [lerp(sh[0], hand[0], .5), toL(0, CY + lh / 2 + 56 * u)[1]];
  el('path', {d: 'M-120 -60 C-175 10 -175 150 -150 230 C-130 290 -100 330 -60 345 L20 340 C-20 260 -30 170 0 110 Z', fill: C.hair}, p); // braids behind
  for (let i = 0; i < 6; i++) el('path', {d: `M${-130 + i * 22} ${-20 + i * 6} C${-150 + i * 22} 120 ${-125 + i * 20} 240 ${-80 + i * 16} 335`, fill: 'none', stroke: '#2A1D15', 'stroke-width': 5}, p);
  el('path', {d: 'M-270 560 C-262 360 -180 250 -60 228 L95 228 C190 242 255 320 270 560 Z', fill: '#005ABD'}, p);            // top
  el('path', {d: 'M-20 230 C40 250 100 248 140 232', fill: 'none', stroke: '#0B3F86', 'stroke-width': 10}, p);               // neckline
  el('path', {d: `M${sh[0]} ${sh[1]} Q${sh[0] + 40} ${elb[1] + 40} ${elb[0]} ${elb[1]}`, fill: 'none', stroke: '#0A4FA6', 'stroke-width': 86, 'stroke-linecap': 'round'}, p); // upper arm
  el('path', {d: `M${elb[0]} ${elb[1]} L${hand[0] - 30} ${hand[1] + 6}`, fill: 'none', stroke: C.skin, 'stroke-width': 54, 'stroke-linecap': 'round'}, p);           // forearm
  el('ellipse', {cx: hand[0], cy: hand[1], rx: 46, ry: 26, fill: C.skin}, p);
  el('path', {d: `M${elb[0] + 20} ${elb[1] - 24} L${hand[0] - 30} ${hand[1] - 18}`, fill: 'none', stroke: '#4D93E6', 'stroke-width': 6, opacity: .7, 'stroke-linecap': 'round'}, p);
  el('path', {d: 'M-12 95 L-22 236 L66 236 L58 95 Z', fill: C.skin2}, p);                                                   // neck
  el('ellipse', {cx: -10, cy: -12, rx: 104, ry: 118, fill: C.skin}, p);                                                      // cranium
  const face = 'M30 -112 C80 -104 98 -76 101 -48 C103 -32 110 -16 123 0 C127 8 119 14 108 16 C112 25 110 31 104 35 C110 43 108 51 100 55 C102 70 95 88 79 96 C55 108 20 112 -5 104 L-20 40 Z';
  el('path', {d: face, fill: C.skin}, p);
  el('path', {d: 'M101 -48 C103 -32 110 -16 123 0 C127 8 119 14 108 16 C112 25 110 31 104 35 C110 43 108 51 100 55 C102 70 95 88 79 96', fill: 'none', stroke: '#7FB2EE', 'stroke-width': 7, opacity: .85, 'stroke-linecap': 'round'}, p); // screen light on her profile
  el('path', {d: 'M88 -84 C52 -140 -60 -152 -112 -86 C-140 -48 -136 10 -120 48 L-66 40 C-58 -6 -26 -52 52 -70 C70 -73 82 -76 88 -84 Z', fill: C.hair}, p); // hair
  for (let i = 0; i < 5; i++) el('path', {d: `M${70 - i * 34} ${-80 + i * 4} C${40 - i * 34} ${-110 + i * 6} ${-20 - i * 30} ${-120 + i * 14} ${-60 - i * 18} ${-100 + i * 20}`, fill: 'none', stroke: '#2A1D15', 'stroke-width': 5}, p);
  el('ellipse', {cx: -26, cy: 8, rx: 17, ry: 25, fill: C.skin2}, p);                                                         // ear
  el('circle', {cx: -24, cy: 50, r: 15, fill: 'none', stroke: C.orange, 'stroke-width': 6}, p);                              // hoop earring
  el('path', {d: 'M54 -54 C66 -60 82 -60 96 -52', fill: 'none', stroke: C.hair, 'stroke-width': 8, 'stroke-linecap': 'round'}, p); // brow
  const eye = el('g', {transform: 'translate(78 -30)'}, p); s._eye = eye;
  el('path', {d: 'M-16 0 C-8 -9 8 -9 16 -2 C8 6 -8 7 -16 0 Z', fill: '#F3EFE6'}, eye);
  el('circle', {cx: 7, cy: -1, r: 6, fill: C.ink}, eye);
  el('path', {d: 'M-17 -1 C-8 -11 9 -11 18 -3', fill: 'none', stroke: C.ink, 'stroke-width': 4, 'stroke-linecap': 'round'}, eye);
  el('path', {d: 'M104 35 C96 37 92 42 99 45 C93 48 95 53 100 55', fill: '#5E2A22'}, p);                                    // lips
  el('path', {d: 'M108 16 C100 18 96 14 98 8', fill: 'none', stroke: C.skin2, 'stroke-width': 4}, p);                        // nostril
})();
const cText1 = head($('cText1'), ['Across town,'], (V ? 50 : 46) * S, {color: 'rgba(255,255,255,.72)'}); cText1.style.fontFamily = 'Inter'; cText1.style.fontWeight = 500; cText1.style.textTransform = 'none';
const cText2 = head($('cText2'), F45 ? ['the right', 'creator', 'is waiting', 'to be *found.*'] : V ? ['the right', 'creator is', 'waiting to', 'be *found.*'] : ['the right creator', 'is waiting', 'to be *found.*'], (F45 ? 84 : V ? 120 : 104) * S, {accent: C.blue3});
const CARDS = [['Brand film · 0:30', 'film'], ['Poster series', 'poster'], ['Logo for a juice bar', 'logo'], ['Wedding shoot', 'photo'], ['Animation reel', 'anim'], ['Podcast intro', 'pod']];
function thumb(kind) {
  const u = S, box = (bg, inner) => `<div style="height:${120 * u}px;border-radius:${6 * u}px;background:${bg};position:relative;overflow:hidden">${inner}</div>`;
  const play = `<div style="position:absolute;left:50%;top:50%;width:${44 * u}px;height:${44 * u}px;margin:${-22 * u}px 0 0 ${-22 * u}px;border-radius:50%;background:rgba(255,255,255,.9)"><div style="position:absolute;left:${17 * u}px;top:${12 * u}px;border-left:${16 * u}px solid #111827;border-top:${10 * u}px solid transparent;border-bottom:${10 * u}px solid transparent"></div></div>`;
  if (kind === 'film') return box('linear-gradient(180deg,#F2A65A 0%,#C8553D 55%,#2B1B2E 100%)',
    `<div style="position:absolute;left:0;right:0;top:0;height:${12 * u}px;background:#000"></div><div style="position:absolute;left:0;right:0;bottom:0;height:${12 * u}px;background:#000"></div>
     <div style="position:absolute;left:${120 * u}px;top:${30 * u}px;width:${34 * u}px;height:${34 * u}px;border-radius:50%;background:#FFE2B8"></div>
     <div style="position:absolute;left:${40 * u}px;bottom:${12 * u}px;width:${30 * u}px;height:${62 * u}px;border-radius:${15 * u}px ${15 * u}px 0 0;background:#1A1020"></div>
     <div style="position:absolute;left:${46 * u}px;bottom:${70 * u}px;width:${18 * u}px;height:${18 * u}px;border-radius:50%;background:#1A1020"></div>${play}
     <div style="position:absolute;right:${8 * u}px;bottom:${16 * u}px;font:700 ${12 * u}px Inter;color:#fff">00:30</div>`);
  if (kind === 'poster') return box('#FF7A00',
    `<div style="position:absolute;left:${14 * u}px;top:${12 * u}px;font:800 ${30 * u}px/.85 Sora;letter-spacing:-.04em;color:#111827;text-transform:uppercase">Msasa<br>Nights</div>
     <div style="position:absolute;right:${-20 * u}px;bottom:${-24 * u}px;width:${110 * u}px;height:${110 * u}px;border-radius:50%;background:#005ABD"></div>
     <div style="position:absolute;right:${22 * u}px;bottom:${22 * u}px;width:${40 * u}px;height:${40 * u}px;border-radius:50%;border:${5 * u}px solid #F3EFE6"></div>
     <div style="position:absolute;left:${14 * u}px;bottom:${12 * u}px;font:700 ${11 * u}px/1.3 Inter;letter-spacing:.12em;color:#111827">LIVE · SAT 8 PM</div>`);
  if (kind === 'logo') return box('#FFFFFF',
    `<div style="position:absolute;left:50%;top:${14 * u}px;width:${54 * u}px;height:${54 * u}px;margin-left:${-27 * u}px;border-radius:50%;background:#1F6B52"></div>
     <div style="position:absolute;left:50%;top:${22 * u}px;width:${22 * u}px;height:${34 * u}px;margin-left:${-4 * u}px;border-radius:0 ${22 * u}px 0 ${22 * u}px;background:#9BD770;transform:rotate(20deg)"></div>
     <div style="position:absolute;left:50%;top:${28 * u}px;width:${20 * u}px;height:${20 * u}px;margin-left:${-18 * u}px;border-radius:50%;background:#FF7A00"></div>
     <div style="position:absolute;left:0;right:0;top:${76 * u}px;text-align:center;font:800 ${17 * u}px/1 Sora;letter-spacing:-.02em;color:#1F6B52">chisomo</div>
     <div style="position:absolute;left:0;right:0;top:${96 * u}px;text-align:center;font:700 ${9 * u}px/1 Inter;letter-spacing:.3em;color:#FF7A00">JUICES</div>`);
  if (kind === 'photo') return box('linear-gradient(160deg,#F6D7A7,#D9945B 60%,#8C4A2F)',
    `<div style="position:absolute;left:${56 * u}px;bottom:0;width:${56 * u}px;height:${82 * u}px;border-radius:${28 * u}px ${28 * u}px 0 0;background:#F3EFE6"></div>
     <div style="position:absolute;left:${68 * u}px;bottom:${76 * u}px;width:${32 * u}px;height:${32 * u}px;border-radius:50%;background:#5E3622"></div>
     <div style="position:absolute;left:${108 * u}px;bottom:0;width:${60 * u}px;height:${90 * u}px;border-radius:${30 * u}px ${30 * u}px 0 0;background:#1B2440"></div>
     <div style="position:absolute;left:${122 * u}px;bottom:${84 * u}px;width:${32 * u}px;height:${32 * u}px;border-radius:50%;background:#4A2A1A"></div>
     <div style="position:absolute;inset:0;background:radial-gradient(circle at 70% 20%,rgba(255,255,255,.55),rgba(255,255,255,0) 40%)"></div>`);
  if (kind === 'anim') return box('#4D93E6',
    `<div style="position:absolute;left:${60 * u}px;top:${28 * u}px;width:${86 * u}px;height:${72 * u}px;border-radius:${40 * u}px ${46 * u}px ${30 * u}px ${36 * u}px;background:#FF7A00;border:${3 * u}px solid #111827"></div>
     <div style="position:absolute;left:${82 * u}px;top:${46 * u}px;width:${16 * u}px;height:${20 * u}px;border-radius:50%;background:#fff;border:${3 * u}px solid #111827"></div>
     <div style="position:absolute;left:${106 * u}px;top:${44 * u}px;width:${16 * u}px;height:${20 * u}px;border-radius:50%;background:#fff;border:${3 * u}px solid #111827"></div>
     <div style="position:absolute;left:${92 * u}px;top:${74 * u}px;width:${22 * u}px;height:${10 * u}px;border-radius:0 0 ${11 * u}px ${11 * u}px;background:#111827"></div>
     <div style="position:absolute;left:${10 * u}px;bottom:${10 * u}px;font:700 ${11 * u}px Inter;color:#fff;letter-spacing:.1em">12 FPS</div>`);
  const bars = Array.from({length: 22}, (_, i) => `<span style="display:inline-block;width:${4 * u}px;margin-right:${3 * u}px;height:${(10 + 34 * Math.abs(Math.sin(i * 1.7))) * u}px;background:#FF7A00;border-radius:${2 * u}px;vertical-align:middle"></span>`).join('');
  return box('#111827', `<div style="position:absolute;left:${12 * u}px;top:${12 * u}px;font:700 ${11 * u}px Inter;letter-spacing:.16em;color:#9CC3EE">EPISODE 12</div>
     <div style="position:absolute;left:${12 * u}px;top:${30 * u}px;font:800 ${18 * u}px/1 Sora;color:#fff;text-transform:uppercase;letter-spacing:-.02em">Made in Malawi</div>
     <div style="position:absolute;left:${12 * u}px;bottom:${14 * u}px;height:${48 * u}px;line-height:${48 * u}px">${bars}</div>`);
}
const cards = CARDS.map(([cap, kind], i) => {
  const d = document.createElement('div');
  d.style.cssText = `position:absolute;left:0;top:0;width:${230 * S}px;background:#F3EFE6;border:${3 * S}px solid #111827;border-radius:${10 * S}px;padding:${10 * S}px;box-shadow:0 ${18 * S}px ${40 * S}px rgba(0,0,0,.4)`;
  d.innerHTML = `${thumb(kind)}
  <div style="font:600 ${21 * S}px/1.3 Inter;color:#111827;margin-top:${10 * S}px">${cap}</div><div style="font:600 ${16 * S}px/1.3 Inter;color:rgba(17,24,39,.55);margin-top:${4 * S}px;letter-spacing:.06em;text-transform:uppercase">Seen by ${[3, 2, 4, 1, 3, 2][i]}</div>`;
  $('cards').appendChild(d);
  const r = rng(40 + i); return {d, t0: 12.0 + i * .55, ang: (F45 ? -Math.PI / 2 + .55 : V ? -Math.PI / 2 : -Math.PI / 2 + .45) + (r() - .5) * (V && !F45 ? 1.6 : 1.0), dist: (V ? .4 : .5) * Math.min(W, H) + r() * 120 * S, rot: (r() - .5) * 26};
});
function renderC(t) {
  const on = t >= 10.6 && t < 17.7; $('sC').style.display = on ? 'block' : 'none'; if (!on) return;
  const k = 1.06 - .06 * eOut(P(t, 10.6, 16.8));
  const art = $('nightArt'); art._g.style.transform = `scale(${k})`;
  const bl = [12.6, 14.9, 16.2].some(b => t > b && t < b + .14); art._eye.setAttribute('transform', `translate(78 -30) scale(1 ${bl ? .12 : 1})`); art._g.style.transformOrigin = `${CX}px ${CY}px`;
  place($('hudC'), 64 * S, 56 * S); $('hudC').style.opacity = P(t, 10.9, 11.4);
  const tx = V ? 70 * S : 110 * S;
  place(cText1, tx, V ? 150 * S : 200 * S); rise(cText1, t, 11.1, .08, .5, 16.3, .3);
  place(cText2, tx, V ? 230 * S : 270 * S); rise(cText2, t, 11.75, .08, .55, 16.3, .3);
  cards.forEach(c => {
    const a = P(t, c.t0, c.t0 + 2.6); c.d.style.display = t >= c.t0 && a < 1 ? '' : 'none';
    const e = eOut(a), x = CX + Math.cos(c.ang) * c.dist * e - 115 * S, y = CY - 60 * S + Math.sin(c.ang) * c.dist * e;
    c.d.style.transform = `translate(${x}px,${y}px) rotate(${c.rot * e}deg) scale(${lerp(.35, 1, eOut(P(t, c.t0, c.t0 + .5))) * lerp(1, .8, a)})`;
    c.d.style.opacity = Math.min(P(t, c.t0, c.t0 + .2), 1 - P(a, .55, 1));
  });
  // iris into the creator's dot on the map
  const ir = eIO(P(t, 16.8, 17.65)), D0 = MAP.pairs[0].c;
  const rad = lerp(Math.hypot(W, H), 16 * S, ir);
  const ox = (D0[0] - CX) * ir, oy = (D0[1] - CY) * ir;
  $('sC').style.clipPath = `circle(${rad}px at ${CX}px ${CY}px)`;
  $('sC').style.transform = `translate(${ox}px,${oy}px)`;
  $('sC').style.opacity = 1 - P(t, 17.45, 17.7);
}

// ================= Scenes D–H: the map, the snap, the market =================
const MAP = (function buildMap() {
  const s = $('map'); s.setAttribute('viewBox', `0 0 ${W} ${H}`); const d = boilDefs(s, 1.6); boilers.push(s);
  const hub = [W / 2, V ? H * .46 : H * .5];
  const gl = el('radialGradient', {id: 'hubglow'}, d); el('stop', {offset: 0, 'stop-color': '#FF7A00', 'stop-opacity': .5}, gl); el('stop', {offset: 1, 'stop-color': '#FF7A00', 'stop-opacity': 0}, gl);
  const root = el('g', {}, s); const streets = el('g', {filter: 'url(#mapB)'}, root);
  const r = rng(21);
  // streets: gently curved roads plus a river
  for (let i = 0; i < 26; i++) {
    const vert = i % 2, o = r();
    const a = vert ? [o * W, -50] : [-50, o * H], b = vert ? [o * W + (r() - .5) * 300 * S, H + 50] : [W + 50, o * H + (r() - .5) * 300 * S];
    const m = [(a[0] + b[0]) / 2 + (r() - .5) * 200 * S, (a[1] + b[1]) / 2 + (r() - .5) * 200 * S];
    el('path', {d: `M${a} Q${m} ${b}`, fill: 'none', stroke: '#1E3560', 'stroke-width': (i % 5 === 0 ? 9 : 3.5) * S}, streets);
  }
  el('path', {d: V ? `M${-50} ${H * .78} C ${W * .3} ${H * .7}, ${W * .6} ${H * .9}, ${W + 50} ${H * .8}` : `M${W * .78} -50 C ${W * .7} ${H * .3}, ${W * .9} ${H * .6}, ${W * .82} ${H + 50}`, fill: 'none', stroke: '#16305C', 'stroke-width': 34 * S, 'stroke-linecap': 'round'}, streets);
  for (let i = 0; i < 260; i++) el('rect', {x: r() * W, y: r() * H, width: (8 + r() * 18) * S, height: (8 + r() * 18) * S, fill: '#14244A', opacity: .9}, streets);
  // pairs: an orange business and a blue creator who never meet
  const NP = V ? 9 : 11, pairs = [];
  const cells = []; const cols = V ? 4 : 6, rows = V ? 6 : 4;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) cells.push([(i + .5) / cols * W, (j + .5) / rows * H]);
  const rr = rng(5); const pick = () => { const k = Math.floor(rr() * cells.length); return cells.splice(k, 1)[0]; };
  for (let p = 0; p < NP; p++) {
    let b = pick(), c = pick();
    const jit = v => [v[0] + (rr() - .5) * W / cols * .6, v[1] + (rr() - .5) * H / rows * .6];
    b = jit(b); c = jit(c);
    if (p === 0) { c = V ? [W * .7, H * .78] : [W * .8, H * .3]; b = V ? [W * .24, H * .2] : [W * .16, H * .72]; }
    pairs.push({b, c});
  }
  const lines = el('g', {}, root), dots = el('g', {}, root), labels = el('g', {}, root);
  const M = 220;
  pairs.forEach((pr, i) => {
    // tangled search path from the business, wandering, looping, and stopping short of the creator
    const {b, c} = pr, dx = c[0] - b[0], dy = c[1] - b[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    const way = [b]; const K = 9;
    for (let k = 1; k <= K; k++) {
      const f = k / K * .9, amp = (rr() - .5) * Math.min(L * .9, 420 * S);
      way.push([b[0] + dx * f + nx * amp, b[1] + dy * f + ny * amp]);
      if (k === 3 || k === 6) { const w = way[way.length - 1], lr = (40 + rr() * 50) * S, a0 = rr() * 6; for (let q = 1; q <= 5; q++) way.push([w[0] + Math.cos(a0 + q * 1.3) * lr, w[1] + Math.sin(a0 + q * 1.3) * lr]); }
    }
    const end = way[way.length - 1]; way.push([end[0] + nx * 120 * S, end[1] + ny * 120 * S]);
    const pts = catmull(way, M);
    // straight target: business -> hub -> creator
    const tgt = []; for (let m = 0; m < M; m++) { const f = m / (M - 1); tgt.push(f < .5 ? [lerp(b[0], hub[0], f * 2), lerp(b[1], hub[1], f * 2)] : [lerp(hub[0], c[0], f * 2 - 1), lerp(hub[1], c[1], f * 2 - 1)]); }
    pr.pts = pts; pr.tgt = tgt;
    pr.path = el('path', {fill: 'none', stroke: C.paper, 'stroke-width': 3.2 * S, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .55}, lines);
    pr.t0 = 17.05 + i * .22;
    pr.bd = dot(dots, b, C.orange); pr.cd = dot(dots, c, C.blue3);
    pr.pulse = [0, 1, 2].map(() => el('circle', {cx: 0, cy: 0, r: 5 * S, fill: '#fff'}, lines));
  });
  function dot(g, [x, y], col) {
    const gg = el('g', {transform: `translate(${x} ${y})`}, g);
    const ring = el('circle', {r: 30 * S, fill: 'none', stroke: col, 'stroke-width': 3 * S}, gg);
    el('circle', {r: 13 * S, fill: col, stroke: C.ink2, 'stroke-width': 4 * S}, gg);
    return {g: gg, ring};
  }
  // craft labels next to creators
  const CR = ['Film', 'Shoot', 'Design', 'Write', 'Record', 'Animate'];
  pairs.forEach((pr, i) => {
    const g = el('g', {transform: `translate(${pr.c[0] + 26 * S} ${pr.c[1] - 26 * S})`, opacity: 0}, labels);
    const txt = CR[i % 6].toUpperCase();
    el('rect', {x: 0, y: -22 * S, width: (txt.length * 17 + 30) * S, height: 40 * S, rx: 6 * S, fill: C.blue}, g);
    const tt = el('text', {x: 15 * S, y: 6 * S, fill: '#fff', 'font-family': 'Inter', 'font-weight': 700, 'font-size': 19 * S, 'letter-spacing': 2.4 * S}, g); tt.textContent = txt;
    pr.label = g; pr.craft = i % 6;
  });
  // hub
  const hubG = el('g', {transform: `translate(${hub[0]} ${hub[1]})`}, root);
  const hubGlow = el('circle', {r: 420 * S, fill: 'url(#hubglow)'}, hubG);
  const hubRing = el('circle', {r: 100 * S, fill: 'none', stroke: C.orange, 'stroke-width': 4 * S}, hubG);
  const hubDisc = el('circle', {r: 96 * S, fill: C.ink2, stroke: '#fff', 'stroke-width': 5 * S}, hubG);
  const sym = el('image', {href: 'assets/pamsika-ik-symbol-full-color.svg', x: -70 * S, y: -74 * S, width: 140 * S, height: 140 * S}, hubG);
  return {s, root, streets, pairs, hub, hubG, hubGlow, hubRing, hubDisc, sym, M};
})();
function catmull(p, n) {
  const segs = p.length - 1, out = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1) * segs, k = Math.min(segs - 1, Math.floor(u)), f = u - k;
    const p0 = p[Math.max(0, k - 1)], p1 = p[k], p2 = p[k + 1], p3 = p[Math.min(p.length - 1, k + 2)];
    const q = j => .5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * f + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * f * f + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * f * f * f);
    out.push([q(0), q(1)]);
  }
  return out;
}
const dText1 = head($('dText1'), ['No one place', 'to *look.*'], (V ? 118 : 112) * S);
const dText2 = head($('dText2'), ['No one place', 'to be *found.*'], (V ? 118 : 112) * S, {accent: C.blue3});
const eText = head($('eText'), V ? ['Not for', 'much', '*longer.*'] : ['Not for much *longer.*'], (V ? 190 : 150) * S, {align: 'center'});
// craft roll
const craftEl = $('craft');
craftEl.innerHTML = `<div class="who" id="who">We know people who</div><div class="d" id="roll" style="position:absolute;overflow:hidden;font-size:${(V ? 200 : 210) * S}px;height:1.2em;line-height:1.2em"><div id="rollIn"></div></div>`;
const CRAFTS = ['Film.', 'Shoot.', 'Design.', 'Write.', 'Record.', 'Animate.'];
$('rollIn').innerHTML = CRAFTS.map((c, i) => `<div style="height:1.2em;color:${i % 2 ? C.blue3 : C.orange}">${c}</div>`).join('');
const gHead = head(document.createElement('div'), V ? ['Creators', 'and briefs.', '*One market.*'] : ['Creators and briefs.', '*One market.*'], (V ? 150 : 140) * S, {align: 'center'});
gHead.className = 'head d'; craftEl.appendChild(gHead);
const gSub = head(document.createElement('div'), ['Find a creator. Post a brief. Get found.'], (V ? 44 : 40) * S, {align: 'center', color: 'rgba(255,255,255,.8)'});
gSub.className = 'head'; gSub.style.fontWeight = 500; craftEl.appendChild(gSub);
// end card
const ec = $('endCard');
const bigSym = document.createElement('img'); bigSym.src = 'assets/pamsika-ik-symbol-full-color.svg';
bigSym.style.cssText = `position:absolute;left:50%;top:50%;width:${(V ? 420 : 360) * S}px;height:auto;pointer-events:none`;
const burst = document.createElement('div');
burst.style.cssText = `position:absolute;left:50%;top:50%;border-radius:50%;border:${6 * S}px solid ${C.orange};pointer-events:none`;
ec.innerHTML = `<div id="ecIn" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;width:${V ? W * .86 : W * .6}px">
 <div id="ec1" style="font:600 ${26 * S}px/1 Inter;letter-spacing:.22em;text-transform:uppercase;color:rgba(255,255,255,.72)">${END.eyebrow}</div>
 <div id="ec2w" style="position:relative;width:${V ? W * .78 : W * .4}px;margin:${44 * S}px auto ${30 * S}px"><img id="ec2" src="assets/wordmark-rev.svg" style="display:block;width:100%"><img id="ecSheen" src="assets/wordmark-rev.svg" style="position:absolute;left:0;top:0;width:100%;filter:brightness(1.9) saturate(.6)"></div>
 <div id="ec3" class="d" style="font-size:${(V ? 130 : 120) * S}px;color:${C.orange}">${END.main}</div>
 <div id="ecRule" style="width:${80 * S}px;height:${6 * S}px;background:#fff;margin:${44 * S}px auto ${36 * S}px"></div>
 <div id="ec4" style="font:700 ${(V ? 56 : 50) * S}px/1 Inter;color:#fff;letter-spacing:-.01em">${END.url}</div>
 <div id="ec5" style="font:500 ${(V ? 34 : 30) * S}px/1 Inter;color:rgba(255,255,255,.7);margin-top:${22 * S}px">${END.foot}</div></div>`;

function renderD(t) {
  const on = t >= 16.75; $('sD').style.display = on ? 'block' : 'none'; if (!on) return;
  const {pairs, hub} = MAP;
  // camera: ease out from the creator's dot, then a slow drift
  const z0 = eIO(P(t, 16.8, 19.5)), D0 = pairs[0].c;
  let sc = lerp(1.55, 1.0, z0), ox = lerp(D0[0], W / 2, z0), oy = lerp(D0[1], H / 2, z0);
  sc *= 1 + .06 * eIO(P(t, 25.0, 33.4)) - .04 * eIO(P(t, 33.4, 41));
  MAP.root.style.transformOrigin = '0 0';
  MAP.root.setAttribute('transform', `translate(${W / 2} ${H / 2}) scale(${sc}) translate(${-ox} ${-oy})`);
  MAP.streets.style.opacity = lerp(.25, 1, P(t, 16.9, 18.5)) * (1 - .45 * P(t, 23.2, 23.8)) * (1 + .35 * P(t, 25.4, 26.2));
  const snapT = 25.0;
  pairs.forEach((pr, i) => {
    const ta = 16.85 + i * .07, appear = eBack(P(t, ta, ta + .4));
    pr.bd.g.setAttribute('transform', `translate(${pr.b[0]} ${pr.b[1]}) scale(${appear})`);
    pr.cd.g.setAttribute('transform', `translate(${pr.c[0]} ${pr.c[1]}) scale(${i === 0 ? 1 : appear})`);
    // creators send out unanswered pings
    const ph = ((t - pr.t0 + i * .37) % 1.6) / 1.6, pingOn = t < snapT;
    pr.cd.ring.setAttribute('r', (16 + 40 * ph) * S); pr.cd.ring.setAttribute('opacity', pingOn ? (1 - ph) * .8 : 0);
    pr.bd.ring.setAttribute('r', 30 * S); pr.bd.ring.setAttribute('opacity', t > snapT + .3 ? .9 : .5);
    // search line grows, jitters while waiting, then snaps straight through the hub
    const grow = eIO(P(t, pr.t0, pr.t0 + 4.2));
    const sn = eExpo(P(t, snapT + i * .025, snapT + .7 + i * .025));
    const jit = t > 23.2 && t < snapT + .1 ? 1.8 * S * P(t, 23.2, 24.9) : 0;
    const n = Math.max(2, Math.round(lerp(grow * MAP.M, MAP.M, sn)));
    let dd = '';
    for (let m = 0; m < n; m++) {
      const a = pr.pts[m], b = pr.tgt[m];
      const x = lerp(a[0], b[0], sn) + (jit ? Math.sin(m * 1.7 + t * 40) * jit : 0), y = lerp(a[1], b[1], sn) + (jit ? Math.cos(m * 1.3 + t * 37) * jit : 0);
      dd += (m ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    pr.path.setAttribute('d', t >= pr.t0 ? dd : '');
    pr.path.setAttribute('opacity', (sn > 0 ? lerp(.55, .9, sn) : .55) * (1 - .5 * P(t, 33.4, 34)));
    pr.path.setAttribute('stroke', sn > .5 ? (i % 2 ? '#FFB463' : '#9CC3EE') : C.paper);
    pr.path.setAttribute('stroke-width', lerp(3.2, 4.2, sn) * S);
    // after the snap: light travels business -> hub -> creator
    pr.pulse.forEach((c, q) => {
      const live = t > snapT + .8 && t < 34;
      const f = (((t - snapT - .8) * .55 + q / 3 + i * .13) % 1 + 1) % 1, k = Math.floor(f * (MAP.M - 1)), pt = pr.tgt[k];
      c.setAttribute('cx', pt[0]); c.setAttribute('cy', pt[1]); c.setAttribute('opacity', live ? .9 * Math.sin(f * Math.PI) : 0);
      c.setAttribute('fill', f < .5 ? C.orange : C.blue3);
    });
    // craft labels light up during the roll
    const ci = craftIndex(t), lab = t > 26.7 && t < 30.6 && pr.craft === ci ? 1 : 0;
    pr.label.setAttribute('opacity', lab); pr.cd.ring.setAttribute('opacity', lab ? 1 : pr.cd.ring.getAttribute('opacity'));
    if (lab) pr.cd.ring.setAttribute('r', 30 * S);
  });
  // hub appears with the snap
  const hb = eBack(P(t, snapT + .55, snapT + 1.15));
  MAP.hubG.setAttribute('transform', `translate(${hub[0]} ${hub[1]}) scale(${hb})`);
  MAP.hubGlow.setAttribute('opacity', .4 + .6 * Math.exp(-Math.max(0, t - snapT - .6) * 1.5));
  const rp = P(t, snapT + .6, snapT + 1.8); MAP.hubRing.setAttribute('r', (100 + 260 * eOut(rp)) * S); MAP.hubRing.setAttribute('opacity', 1 - rp);
  MAP.hubG.style.opacity = 1 - P(t, 26.3, 26.8) * .85 - P(t, 33.0, 33.4) * .15;
  $('flash').style.background = `radial-gradient(circle at ${hub[0]}px ${hub[1]}px, rgba(255,150,40,.95), rgba(255,122,0,.35) 35%, rgba(255,122,0,0) 70%)`;
  $('flash').style.opacity = .9 * Math.exp(-Math.max(0, t - snapT - .58) * 9) * (t > snapT + .55 ? 1 : 0);
  // overall dim for the text beats
  const dim = Math.max(.55 * P(t, 23.0, 23.6) * (1 - P(t, snapT, snapT + .3)), .55 * P(t, 26.3, 26.9), .82 * P(t, 33.3, 34.1));
  MAP.s.style.opacity = 1 - dim;
  // D text
  const lx = V ? 70 * S : 110 * S;
  place(dText1, lx, V ? H * .1 : H * .14); rise(dText1, t, 18.4, .07, .5, 22.9, .3);
  place(dText2, lx, V ? H * .1 + 270 * S : H * .14 + 250 * S); rise(dText2, t, 20.2, .07, .5, 22.9, .3);
  dText1.style.textShadow = dText2.style.textShadow = `0 0 ${40 * S}px rgba(11,18,32,.9)`;
  place(eText, W / 2, H / 2, .5, .5); rise(eText, t, 23.45, .16, .5, 24.75, .22);
  // craft roll
  const cOn = t > 26.4 && t < 30.75; craftEl.style.display = t > 26.4 && t < 33.5 ? 'block' : 'none';
  const who = $('who'), roll = $('roll');
  const cy = V ? H * .44 : H * .44;
  place(who, W / 2, cy - (V ? 150 : 150) * S, .5, 1); who.style.opacity = cOn ? Math.min(P(t, 26.5, 26.9), 1 - P(t, 30.4, 30.7)) : 0;
  roll.style.left = '0'; roll.style.width = W + 'px'; roll.style.textAlign = 'center'; roll.style.top = (cy - (V ? 130 : 135) * S) + 'px';
  roll.style.visibility = cOn ? 'visible' : 'hidden';
  const ci = craftIndex(t), cf = t < 26.75 ? 0 : ci + eExpo(P((t - 26.75) % .6, .0, .22)) - 1;
  const enter = eOut(P(t, 26.6, 26.9)), leave = eIn(P(t, 30.4, 30.7));
  $('rollIn').style.transform = `translateY(${(-Math.max(0, cf) + (1 - enter) - leave) * 1.2}em)`;
  place(gHead, W / 2, H / 2 - (V ? 40 : 30) * S, .5, .5); rise(gHead, t, 30.75, .1, .5, 33.1, .3);
  place(gSub, W / 2, H / 2 + (V ? 300 : 190) * S, .5, .5); rise(gSub, t, 31.6, .04, .45, 33.1, .3);
  // end card
  ec.style.display = t > 33.4 ? 'block' : 'none';
  if (!bigSym.parentNode) { ec.appendChild(burst); ec.appendChild(bigSym); }
  // the symbol rises big from the hub, bursts, then hands over to the wordmark
  const sIn = eBack(P(t, 33.4, 33.85)), sOut = eIO(P(t, 34.15, 34.6));
  bigSym.style.transform = `translate(-50%,-50%) translateY(${(1 - sIn) * 120 * S - sOut * 60 * S}px) scale(${lerp(.4, 1, sIn) * lerp(1, .55, sOut)})`;
  bigSym.style.opacity = Math.min(P(t, 33.4, 33.55), 1 - sOut);
  const bp = P(t, 33.62, 34.5); burst.style.width = burst.style.height = (200 + 1200 * eOut(bp)) * S + 'px';
  burst.style.transform = 'translate(-50%,-50%)'; burst.style.opacity = bp > 0 && bp < 1 ? 1 - bp : 0;
  const ea = [34.35, 34.3, 34.85, 35.1, 35.3, 35.5];
  ['ec1', 'ec2w', 'ec3', 'ecRule', 'ec4', 'ec5'].forEach((id, i) => { const n = $(id), a = eOut(P(t, ea[i], ea[i] + .6)); n.style.opacity = id === 'ec2w' ? 1 : a; n.style.transform = id === 'ecRule' ? `scaleX(${a})` : id === 'ec2w' ? `scale(${lerp(.92, 1, a)})` : `translateY(${(1 - a) * 30 * S}px)`; });
  $('ec2').style.clipPath = `inset(0 ${100 - 100 * eOut(P(t, 34.3, 34.95))}% 0 0)`;
  const shx = lerp(-15, 110, eIO(P(t, 35.0, 36.0))); $('ecSheen').style.clipPath = `polygon(${shx}% 0, ${shx + 9}% 0, ${shx + 3}% 100%, ${shx - 6}% 100%)`; $('ecSheen').style.opacity = t > 35 && t < 36 ? .85 : 0;
  ec.style.opacity = 1 - P(t, 40.3, 41);
  MAP.s.style.opacity = (1 - dim) * (1 - P(t, 40.3, 41));
}
function craftIndex(t) { return cl(Math.floor((t - 26.75) / .6), 0, 5); }

const DUR = 41, FPS = 30;
window.render = function (t) {
  renderA(t); renderC(t); renderD(t);
  const bs = Math.floor(t * 8) % 3 + 1; boilers.forEach(s => s._turb && s._turb.setAttribute('seed', bs));
  $('grain').style.transform = `translate(${(Math.floor(t * 24) * 37 % 100) - 50}px,${(Math.floor(t * 24) * 53 % 100) - 50}px)`;
};
window.DUR = DUR; window.FPS = FPS;
document.fonts.ready.then(() => { $('sA').style.transform = 'none'; layoutArrow(); layoutFlies(); window.render(0); window.READY = true; });
