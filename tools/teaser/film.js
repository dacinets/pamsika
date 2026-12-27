// "Ask around" — Pamsika launch teaser. Every frame is a pure function of t: window.render(t).
// Open film.html?w=1920&h=1080 (or 1080x1920). The end card text lives in END below.
const END = {eyebrow: 'Malawi’s creative market', main: 'Coming soon', url: 'pamsika.com', foot: 'Follow us for launch day'};
const Q = new URLSearchParams(location.search);
const W = +Q.get('w') || 1920, H = +Q.get('h') || 1080, V = H > W, F45 = V && H / W < 1.5, S = Math.min(W, H) / 1080;
const VR = V && !F45;                       // 9:16 Reels/Stories: keep text out of the top 14 % and bottom 35 %
const SX = V ? W * .065 : W * .05, STOP = VR ? H * .14 : H * .05, SBOT = VR ? H * .65 : H * .95;  // title-safe margins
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
const PH = VR ? H * .56 : V ? H * .6 : H * .86, PS = PH / PHH, PW = PHW * PS;
const PX = W / 2, PY = VR ? H * .62 : V ? H * .57 : H * .54;
const phone = $('phone');
phone.style.width = PW + 'px'; phone.style.height = PH + 'px'; phone.style.setProperty('--ps', PS);
// hand behind and thumb in front, drawn in phone design units
function drawHand() {
  for (const id of ['hand', 'thumb']) { const s = $(id); s.setAttribute('width', PW); s.setAttribute('height', PH); s.setAttribute('viewBox', `0 0 ${PHW} ${PHH}`); }
  const h = $('hand'), th = $('thumb'), d = el('defs', {}, h), d2 = el('defs', {}, th);
  const sk = (dd, id) => { const g = el('linearGradient', {id, x1: 0, y1: 0, x2: 1, y2: 1}, dd); el('stop', {offset: 0, 'stop-color': '#9A6440'}, g); el('stop', {offset: 1, 'stop-color': '#6A3E25'}, g); return `url(#${id})`; };
  const gh = el('g', {}, h), skin = sk(d, 'handSk');
  el('path', {d: 'M60 1560 C80 1400 120 1320 200 1250 L520 1250 C600 1330 640 1420 650 1560 Z', fill: skin}, gh);
  const sl = el('linearGradient', {id: 'sleeveG', x1: 0, y1: 0, x2: 0, y2: 1}, d); el('stop', {offset: 0, 'stop-color': '#FF9A3C'}, sl); el('stop', {offset: 1, 'stop-color': '#E06A00'}, sl);
  el('path', {d: 'M20 1700 L60 1500 C200 1470 480 1470 660 1500 L700 1700 Z', fill: 'url(#sleeveG)'}, gh);
  for (let i = 0; i < 7; i++) el('circle', {cx: 70 + i * 92, cy: 1560, r: 18, fill: 'none', stroke: '#0B4FA8', 'stroke-width': 7, opacity: .8}, gh);
  [[690, 0], [780, 6], [870, 10], [955, 14]].forEach(([y, r]) => { el('rect', {x: 548, y, width: 92, height: 74, rx: 37, fill: skin, transform: `rotate(${r} 560 ${y + 37})`}, gh); el('path', {d: `M600 ${y + 14} C620 ${y + 20} 628 ${y + 40} 622 ${y + 58}`, fill: 'none', stroke: '#5A331E', 'stroke-width': 4, opacity: .35, transform: `rotate(${r} 560 ${y + 37})`}, gh); });
  const gt = el('g', {}, th), skin2 = sk(d2, 'thumbSk');
  el('path', {d: 'M-70 1330 C-60 1180 -20 1040 30 930 C50 890 110 895 112 945 C115 1010 90 1120 80 1240 Z', fill: skin2}, gt);
  el('path', {d: 'M84 960 C92 1040 80 1130 70 1230', fill: 'none', stroke: '#5A331E', 'stroke-width': 6, opacity: .3}, gt);
  el('path', {d: 'M40 935 C55 912 92 914 98 942 C80 950 55 950 40 935 Z', fill: '#E9C7A6'}, gt);
}
drawHand();
// the morning scene behind the phone: soft colour blobs, a café cup, jacaranda and a minibus
(function paperArt() {
  const s = $('paperArt'); s.setAttribute('viewBox', `0 0 ${W} ${H}`); boilDefs(s, 0);
  const d = s.querySelector('defs');
  const pat = el('pattern', {id: 'dots', width: 18 * S, height: 18 * S, patternUnits: 'userSpaceOnUse'}, d);
  el('circle', {cx: 9 * S, cy: 9 * S, r: 3 * S, fill: C.blue}, pat);
  const bl = el('filter', {id: 'blobBlur', x: '-50%', y: '-50%', width: '200%', height: '200%'}, d); el('feGaussianBlur', {stdDeviation: 60 * S}, bl);
  const lg = (id, a, b) => { const g = el('linearGradient', {id, x1: 0, y1: 0, x2: 1, y2: 1}, d); el('stop', {offset: 0, 'stop-color': a}, g); el('stop', {offset: 1, 'stop-color': b}, g); return `url(#${id})`; };
  const g = el('g', {}, s); s._g = g;
  const R0 = (V ? W * .62 : H * .62);
  // blurred colour fields that the glass picks up
  el('circle', {cx: V ? W * .15 : W * .18, cy: V ? H * .3 : H * .4, r: 340 * S, fill: '#9CC3EE', opacity: .55, filter: 'url(#blobBlur)'}, g);
  el('circle', {cx: V ? W * .9 : W * .82, cy: V ? H * .62 : H * .3, r: 300 * S, fill: '#FFC68A', opacity: .55, filter: 'url(#blobBlur)'}, g);
  // a rounded "cloud" of panels behind the phone, like a stacked UI
  s._sun = el('g', {}, g);
  const cw = V ? W * .82 : H * .95, chh = V ? H * .44 : H * .66;
  el('rect', {x: PX - cw / 2, y: PY - chh / 2, width: cw, height: chh, rx: 60 * S, fill: lg('cloudG', '#DCE8F8', '#C3D8F3')}, s._sun);
  el('rect', {x: PX - cw / 2 - 90 * S, y: PY - chh * .05, width: 260 * S, height: chh * .42, rx: 40 * S, fill: '#CFE0F5'}, s._sun);
  el('rect', {x: PX + cw / 2 - 150 * S, y: PY - chh / 2 - 70 * S, width: 300 * S, height: 220 * S, rx: 44 * S, fill: '#E6EEF9'}, s._sun);
  s._dots = el('circle', {cx: PX - R0 * .55, cy: PY + R0 * .35, r: R0 * .36, fill: 'url(#dots)', opacity: .25}, g);
  // a café cup with steam (Thoko runs a café)
  const cupX = V ? W * .87 : PX + R0 * .72, cupY = PY - R0 * (F45 ? .2 : V ? .5 : .5), cu = S * (V ? .72 : 1.05);
  s._ring = el('g', {transform: `translate(${cupX} ${cupY}) scale(${cu})`}, g);
  el('ellipse', {cx: 0, cy: 74, rx: 124, ry: 24, fill: '#1B2440', opacity: .12}, s._ring);
  el('ellipse', {cx: 0, cy: 68, rx: 120, ry: 22, fill: lg('saucerG', '#FFFFFF', '#E4E9F2')}, s._ring);
  el('path', {d: 'M70 -8 C124 -10 124 52 64 48', fill: 'none', stroke: '#E06A00', 'stroke-width': 14, 'stroke-linecap': 'round'}, s._ring);
  el('path', {d: 'M-80 -30 L80 -30 L66 58 C40 74 -40 74 -66 58 Z', fill: lg('cupG', '#FF9A3C', '#E06A00')}, s._ring);
  el('ellipse', {cx: 0, cy: -30, rx: 80, ry: 12, fill: '#6B3A1E'}, s._ring);
  el('path', {d: 'M-60 -14 L-52 44', stroke: '#fff', 'stroke-width': 8, opacity: .35, 'stroke-linecap': 'round'}, s._ring);
  s._steam = [-34, 0, 34].map(x => el('path', {d: `M${x} -50 C${x - 18} -80 ${x + 18} -100 ${x} -130 C${x - 14} -152 ${x + 10} -170 ${x} -190`, fill: 'none', stroke: '#8A97AD', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: .55}, s._ring));
  // jacaranda blossom (Lilongwe's December trees)
  const jx = V ? -30 * S : W + 20 * S, jy = V ? H * .44 : -20 * S, jr = rng(9), jac = el('g', {}, g); s._jac = jac;
  el('path', {d: V ? `M${jx} ${jy} C ${jx + 120 * S} ${jy - 30 * S}, ${jx + 170 * S} ${jy + 40 * S}, ${jx + 230 * S} ${jy + 10 * S}` : `M${jx} ${jy} C ${jx - 120 * S} ${jy + 60 * S}, ${jx - 200 * S} ${jy + 40 * S}, ${jx - 300 * S} ${jy + 120 * S}`, fill: 'none', stroke: '#5A3A2C', 'stroke-width': 12 * S, 'stroke-linecap': 'round'}, jac);
  for (let i = 0; i < 70; i++) { const f = jr(); const bx = V ? jx + f * 240 * S : jx - f * 310 * S, by = V ? jy + (jr() - .5) * 130 * S : jy + f * 120 * S + (jr() - .5) * 110 * S;
    el('circle', {cx: bx, cy: by, r: (9 + jr() * 10) * S, fill: ['#8E7CC3', '#A897DA', '#7A68B3'][Math.floor(jr() * 3)], opacity: .95}, jac); }
  // a Lilongwe minibus passing behind (wide formats only)
  if (!V) {
    el('path', {d: `M${W * .64} ${H * .78 + 172 * S} L${W + 20} ${H * .78 + 172 * S}`, stroke: '#8A97AD', 'stroke-width': 4 * S, 'stroke-dasharray': `${40 * S} ${22 * S}`, opacity: .6}, g);
    const bus = el('g', {}, g); s._bus = bus;
    el('ellipse', {cx: 182, cy: 172, rx: 190, ry: 12, fill: '#1B2440', opacity: .15}, bus);
    el('path', {d: 'M0 0 L300 0 C340 0 360 30 362 70 L364 140 L0 140 Z', fill: lg('busG', '#FFFFFF', '#DDE4EF')}, bus);
    el('rect', {x: 0, y: 84, width: 364, height: 26, fill: C.blue}, bus);
    for (let i = 0; i < 4; i++) el('rect', {x: 18 + i * 72, y: 18, width: 58, height: 46, rx: 8, fill: lg('winG' + i, '#BFD8F5', '#7FB2EE')}, bus);
    el('path', {d: 'M310 18 C334 20 344 40 346 64 L310 64 Z', fill: '#7FB2EE'}, bus);
    el('rect', {x: 40, y: -38, width: 150, height: 34, rx: 8, fill: C.ink}, bus);
    const sign = el('text', {x: 115, y: -14, 'text-anchor': 'middle', fill: '#fff', 'font-family': 'Inter', 'font-weight': 800, 'font-size': 20, 'letter-spacing': 2}, bus); sign.textContent = 'AREA 25';
    for (const x of [70, 290]) { el('circle', {cx: x, cy: 140, r: 30, fill: '#1B2440'}, bus); el('circle', {cx: x, cy: 140, r: 12, fill: '#B8C2D3'}, bus); }
  }
  // thin arrow from the label to the phone
  s._arrow = el('path', {d: 'M0 0', fill: 'none', stroke: C.ink, 'stroke-width': 3 * S, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .8}, g);
  s._arrowLen = 1;
  const note = document.createElement('div'); note.id = 'noteA';
  note.style.cssText = `position:absolute;white-space:nowrap;color:${C.ink}`;
  note.innerHTML = `<div style="font:300 ${(V ? 40 : 36) * S}px/1.2 Sora;letter-spacing:-.01em">How Malawi finds a creator:</div><div style="font:700 ${(V ? 46 : 42) * S}px/1.25 Sora;letter-spacing:-.02em;color:${C.orange}">Step 1. Ask around.</div>`;
  $('sA').insertBefore(note, $('phone'));
  place(note, SX, V ? STOP + 46 * S : H * .1);
})();
// the business owner, Thoko: a glass card portrait whose face falls as the replies pile up
const OWN = (function owner() {
  const cw = (V ? 230 : 380) * S, chh = cw * 1.12, ox = V ? W - SX - cw : SX, oy = V ? STOP : H * .34;
  const card = document.createElement('div'); card.className = 'glass glass-light';
  card.style.cssText += `;position:absolute;left:${ox}px;top:${oy}px;width:${cw}px;height:${chh}px;border-radius:${28 * S}px;overflow:hidden`;
  const svg = el('svg', {width: cw, height: chh, viewBox: '-215 -255 430 482', style: 'position:absolute;inset:0'});
  card.appendChild(svg);
  const d = el('defs', {}, svg); const bg = el('radialGradient', {id: 'ownBg', cx: .5, cy: .35, r: .7}, d); el('stop', {offset: 0, 'stop-color': '#4D93E6', 'stop-opacity': .9}, bg); el('stop', {offset: 1, 'stop-color': '#005ABD', 'stop-opacity': .2}, bg);
  el('circle', {cx: 0, cy: -40, r: 230, fill: 'url(#ownBg)'}, svg);
  const p = drawPerson(svg, {hair: 'wrap', outfit: 'blue', earring: 'hoop', turn: .15, smile: .9, glow: .5});
  p.g.setAttribute('transform', 'translate(0 20) scale(1.02)');
  $('sA').insertBefore(card, $('phone'));
  const lt = lowerThird('Thoko Banda', 'Café owner · Area 3', 'light'); $('sA').insertBefore(lt, $('phone'));
  place(lt, ox + (V ? 0 : 0), oy + chh + 18 * S, 0, 0); if (V) { lt.style.left = ''; lt.style.right = (W - (ox + cw)) + 'px'; }
  return {card, p, lt};
})();
function lowerThird(name, role, tone) {
  const d = document.createElement('div'); d.className = 'glass ' + (tone === 'light' ? 'glass-light' : 'glass-dark');
  d.style.cssText += `;position:absolute;display:flex;align-items:center;gap:${16 * S}px;padding:${16 * S}px ${24 * S}px ${16 * S}px ${20 * S}px;border-radius:${16 * S}px;white-space:nowrap`;
  const ink = tone === 'light' ? C.ink : '#fff';
  d.innerHTML = `<span style="width:${6 * S}px;align-self:stretch;border-radius:3px;background:${C.orange}"></span><span><span style="display:block;font:700 ${(V ? 26 : 28) * S}px/1.1 Sora;letter-spacing:-.01em;color:${ink}">${name}</span><span style="display:block;font:300 ${(V ? 22 : 23) * S}px/1.35 Inter;color:${ink};opacity:.8;margin-top:${4 * S}px">${role}</span></span>`;
  d._bar = d.firstChild; return d;
}
function showLT(lt, t, t0, t1) {
  const a = eOut(P(t, t0, t0 + .5)), b = eIn(P(t, t1 - .35, t1));
  lt.style.opacity = Math.min(a, 1 - b); lt.style.clipPath = `inset(0 ${100 - 100 * a}% 0 0 round ${16 * S}px)`;
}
function renderOwner(t) {
  const pop = eBack(P(t, -.35, .15)), out = P(t, 5.5, 5.9);
  OWN.card.style.transform = `translateY(${(1 - pop) * 40 * S}px) scale(${lerp(.9, 1, pop) * (1 - .1 * out)})`; OWN.card.style.opacity = Math.min(1, pop) * (1 - out);
  showLT(OWN.lt, t, .3, 5.7);
  const w = eIO(P(t, 3.3, 4.6));                       // 0 hopeful -> 1 worn out
  const blink = [1.3, 3.0, 5.0].some(b => t > b && t < b + .13) ? 1 : 0;
  OWN.p.set({blink, tired: w, brow: lerp(.8, -1, w) < 0 ? 0 : lerp(.8, 0, w), smile: lerp(.9, -1, w), look: [lerp(4, 6, w), lerp(3, 5, w)]});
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
  const a = V ? [n.left + 30 * S, n.bottom + 16 * S] : [n.right + 20 * S, n.top + n.height * .7];
  const b = V ? [PX - PW * .5 - 14 * S, PY - PH * .34] : [PX - PW * .5 - 18 * S, n.top + n.height * .7 + 60 * S];
  const c1 = V ? [a[0], a[1] + 100 * S] : [a[0] + 60 * S, a[1]], c2 = V ? [b[0] - 80 * S, b[1]] : [b[0] - 60 * S, b[1]];
  const hd = 16 * S;
  art._arrow.setAttribute('d', `M${a} C${c1} ${c2} ${b} M${b[0] - hd} ${b[1] - hd * .8} L${b} L${b[0] - hd} ${b[1] + hd * .8}`);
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
askSub.style.fontFamily = 'Sora'; askSub.style.fontWeight = 300; askSub.style.letterSpacing = '-.01em';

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
  art._sun.style.transformOrigin = `${PX}px ${PY}px`; art._sun.style.transform = `scale(${.94 + .06 * eOut(P(t, -.2, .8))})`;
  art._ring.style.opacity = eOut(P(t, .1, .5));
  art._steam.forEach((p, i) => { p.setAttribute('stroke-dasharray', '40 30'); p.setAttribute('stroke-dashoffset', -((t * 60 + i * 23) % 70)); });
  art._jac.style.opacity = P(t, 0, .4);
  if (art._bus) { const bx = lerp(W + 40 * S, W * .7, eOut(P(t, .2, 2.6))) - Math.max(0, t - 2.6) * 22 * S, by = H * .78 + Math.sin(t * 14) * 1.5 * S; art._bus.setAttribute('transform', `translate(${bx} ${by}) scale(${S})`); } art._dots.style.opacity = .35 * eOut(P(t, 0, .6));
  const ap = eOut(P(t, .35, .8)); art._arrow.setAttribute('stroke-dasharray', `${art._arrowLen * ap} ${art._arrowLen}`);
  const nA = $('noteA'); nA.style.clipPath = `inset(0 ${100 - 100 * eOut(P(t, -.15, .45))}% 0 0)`;
  nA.style.opacity = 1 - P(t, 5.6, 6.1); art._arrow.style.opacity = 1 - P(t, 5.6, 6.1);
  place($('hudA'), SX, VR ? STOP - 10 * S : V ? STOP - 40 * S : H * .05); $('hudA').style.opacity = P(t, 0, .4); renderOwner(t);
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
// Tadala, a young designer, works late behind her laptop; her portfolio sits on a glass panel behind her.
const TX = V ? W * .5 : W * .74, TY = VR ? H * .6 : V ? H * .56 : H * .45, TK = (VR ? .95 : V ? .95 : 1.0) * S;   // her face centre and scale
const CX = TX, CY = TY + 250 * TK;                                                     // top edge of the laptop lid
(function nightArt() {
  const s = $('nightArt'); s.setAttribute('viewBox', `0 0 ${W} ${H}`); const d = el('defs', {}, s);
  const lg = (id, stops, x2 = 0, y2 = 1) => { const g = el('linearGradient', {id, x1: 0, y1: 0, x2, y2}, d); stops.forEach(([o, c, op]) => el('stop', {offset: o, 'stop-color': c, 'stop-opacity': op ?? 1}, g)); return `url(#${id})`; };
  const rg = (id, stops) => { const g = el('radialGradient', {id}, d); stops.forEach(([o, c, op]) => el('stop', {offset: o, 'stop-color': c, 'stop-opacity': op ?? 1}, g)); return `url(#${id})`; };
  const bl = el('filter', {id: 'nBlur', x: '-50%', y: '-50%', width: '200%', height: '200%'}, d); el('feGaussianBlur', {stdDeviation: 70 * S}, bl);
  const g = el('g', {}, s); s._g = g;
  el('rect', {width: W, height: H, fill: lg('nsky', [[0, '#0A1A3A'], [1, '#0B1220']])}, g);
  el('circle', {cx: TX - 300 * S, cy: TY - 200 * S, r: 360 * S, fill: '#1E4E9A', opacity: .55, filter: 'url(#nBlur)'}, g);
  el('circle', {cx: TX + 380 * S, cy: TY + 120 * S, r: 300 * S, fill: '#B85600', opacity: .35, filter: 'url(#nBlur)'}, g);
  const sr = rng(4); for (let i = 0; i < 70; i++) el('circle', {cx: sr() * W, cy: sr() * H * .7, r: (.8 + sr() * 1.8) * S, fill: '#fff', opacity: .2 + sr() * .5}, g);
  // rounded "cloud" blobs behind her, like stacked app windows
  const bw = (V ? 900 : 860) * TK / S * S, bh = 560 * TK;
  el('rect', {x: TX - bw * .62, y: TY - bh * .62, width: bw * .5, height: bh * .55, rx: 46 * S, fill: lg('nb1', [[0, '#1F5FB8'], [1, '#123A78']], 1, 1), opacity: .9}, g);
  el('rect', {x: TX + bw * .18, y: TY - bh * .78, width: bw * .42, height: bh * .5, rx: 46 * S, fill: lg('nb2', [[0, '#2A6FCC'], [1, '#174A93']], 1, 1), opacity: .85}, g);
  el('rect', {x: TX + bw * .26, y: TY + bh * .05, width: bw * .38, height: bh * .42, rx: 46 * S, fill: lg('nb3', [[0, '#1A4F9E'], [1, '#0F2F66']], 1, 1), opacity: .9}, g);
  el('circle', {cx: TX + bw * .5, cy: TY - bh * .72, r: 36 * S, fill: '#F3EFE6', opacity: .9}, g);
  s._fg = el('g', {}, s);
})();
// glass panel with her portfolio, between the background and her
const PNL = (function panel() {
  const pw = (V ? 760 : 720) * TK, ph = 440 * TK, px = V ? TX - pw / 2 : TX - pw * .36, py = TY - ph * .78;
  const p = document.createElement('div'); p.className = 'glass glass-dark';
  p.style.cssText += `;position:absolute;left:${px}px;top:${py}px;width:${pw}px;height:${ph}px;border-radius:${28 * TK}px;overflow:hidden`;
  const kinds = ['film', 'poster', 'logo', 'photo', 'anim', 'pod'];
  p.innerHTML = `<div style="display:flex;align-items:center;gap:${10 * TK}px;padding:${18 * TK}px ${22 * TK}px;border-bottom:1px solid rgba(255,255,255,.12)">${['#FF5F57', '#FEBC2E', '#28C840'].map(c => `<i style="width:${12 * TK}px;height:${12 * TK}px;border-radius:50%;background:${c};opacity:.8"></i>`).join('')}
    <span style="margin-left:${14 * TK}px;font:500 ${18 * TK}px Inter;color:rgba(255,255,255,.7)">tadala.design / portfolio</span><span style="margin-left:auto;font:300 ${17 * TK}px Inter;color:rgba(255,255,255,.6)">Profile views this week: <b style="font-weight:700;color:#FFB463">3</b></span></div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:${14 * TK}px;padding:${18 * TK}px ${22 * TK}px;transform-origin:0 0">${kinds.map(k => `<div style="zoom:${TK / S * 1.02}">${thumb(k)}</div>`).join('')}</div>`;
  $('sC').insertBefore(p, $('cards'));
  return p;
})();
// Tadala and her laptop, in front of the panel
const TAD = (function tadala() {
  const svg = el('svg', {class: 'layer', viewBox: `0 0 ${W} ${H}`, style: 'width:100%;height:100%;position:absolute;inset:0'});
  $('sC').insertBefore(svg, $('cards'));
  const d = el('defs', {}, svg);
  const p = drawPerson(svg, {hair: 'puff', glasses: true, outfit: 'overshirt', earring: 'pearl', turn: -.3, smile: .3, glow: .9});
  p.g.setAttribute('transform', `translate(${TX} ${TY}) scale(${TK})`);
  // laptop lid (its back faces us) and the desk
  const lw = 640 * TK, lh = 400 * TK, lx = TX - lw / 2 - 30 * TK, ly = CY;
  const lgd = el('linearGradient', {id: 'lidG', x1: 0, y1: 0, x2: 0, y2: 1}, d); el('stop', {offset: 0, 'stop-color': '#2A3756'}, lgd); el('stop', {offset: 1, 'stop-color': '#151D33'}, lgd);
  const glow = el('radialGradient', {id: 'lidGlow', cx: .5, cy: 1, r: .7}, d); el('stop', {offset: 0, 'stop-color': '#9CC3EE', 'stop-opacity': .5}, glow); el('stop', {offset: 1, 'stop-color': '#9CC3EE', 'stop-opacity': 0}, glow);
  el('ellipse', {cx: lx + lw / 2, cy: ly + 10 * TK, rx: lw * .7, ry: 160 * TK, fill: 'url(#lidGlow)'}, svg);
  el('rect', {x: -10, y: ly + lh * .78, width: W + 20, height: H, fill: '#16213D'}, svg);                           // desk
  el('rect', {x: -10, y: ly + lh * .78, width: W + 20, height: 6 * TK, fill: '#24345A'}, svg);
  el('rect', {x: lx, y: ly, width: lw, height: lh, rx: 26 * TK, fill: 'url(#lidG)'}, svg);
  el('rect', {x: lx + 6 * TK, y: ly + 6 * TK, width: lw - 12 * TK, height: 6 * TK, rx: 3 * TK, fill: '#5A6E98', opacity: .7}, svg);
  el('circle', {cx: lx + lw * .5, cy: ly + lh * .42, r: 44 * TK, fill: '#FF7A00'}, svg);                              // stickers
  el('rect', {x: lx + lw * .66, y: ly + lh * .2, width: 120 * TK, height: 46 * TK, rx: 23 * TK, fill: '#4D93E6', transform: `rotate(-8 ${lx + lw * .72} ${ly + lh * .25})`}, svg);
  const st = el('text', {x: lx + lw * .66 + 60 * TK, y: ly + lh * .2 + 31 * TK, 'text-anchor': 'middle', fill: '#fff', 'font-family': 'Sora', 'font-weight': 700, 'font-size': 22 * TK, transform: `rotate(-8 ${lx + lw * .72} ${ly + lh * .25})`}, svg); st.textContent = 'MADE IN MW';
  // hands on the keyboard, peeking round the lid
  // mug and plant
  const mx = lx + lw + 110 * TK, my = ly + lh * .78;
  el('rect', {x: mx - 40 * TK, y: my - 96 * TK, width: 80 * TK, height: 96 * TK, rx: 14 * TK, fill: '#F3EFE6'}, svg);
  el('path', {d: `M${mx + 40 * TK} ${my - 74 * TK} c30 0 30 44 0 44`, fill: 'none', stroke: '#F3EFE6', 'stroke-width': 12 * TK}, svg);
  el('rect', {x: mx - 40 * TK, y: my - 60 * TK, width: 80 * TK, height: 14 * TK, fill: '#FF7A00'}, svg);
  const pxl = lx - 150 * TK;
  el('path', {d: `M${pxl - 44 * TK} ${my} L${pxl + 44 * TK} ${my} L${pxl + 34 * TK} ${my - 80 * TK} L${pxl - 34 * TK} ${my - 80 * TK} Z`, fill: '#B85600'}, svg);
  [[-40, -190, -24], [0, -230, 4], [40, -180, 28], [-14, -160, -40]].forEach(([x, y, r]) => el('ellipse', {cx: pxl + x * TK * .6, cy: my - 80 * TK + y * TK * .45, rx: 20 * TK, ry: 62 * TK, fill: '#1F7A5C', transform: `rotate(${r} ${pxl + x * TK * .6} ${my - 80 * TK + y * TK * .45})`}, svg));
  const lt = lowerThird('Tadala Phiri', 'Graphic designer · Area 47', 'dark'); $('sC').appendChild(lt);
  place(lt, SX, VR ? H * .58 : V ? H * .87 : H * .8);
  return {p, svg, lt};
})();
const cText1 = head($('cText1'), ['Across town,'], (V ? 54 : 50) * S, {color: 'rgba(255,255,255,.8)'}); cText1.style.fontFamily = 'Sora'; cText1.style.fontWeight = 300; cText1.style.textTransform = 'none'; cText1.style.letterSpacing = '-.01em';
const cText2 = head($('cText2'), VR ? ['the right', 'creator is', 'waiting to', 'be *found.*'] : V ? ['the right creator', 'is waiting', 'to be *found.*'] : ['the right creator', 'is waiting', 'to be *found.*'], (F45 ? 84 : V ? 108 : 96) * S, {accent: C.blue3});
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
  d.className = 'glass glass-light'; d.style.cssText += `;position:absolute;left:0;top:0;width:${230 * S}px;border-radius:${16 * S}px;padding:${10 * S}px`;
  d.innerHTML = `${thumb(kind)}
  <div style="font:600 ${21 * S}px/1.3 Inter;color:#111827;margin-top:${10 * S}px">${cap}</div><div style="font:600 ${16 * S}px/1.3 Inter;color:rgba(17,24,39,.55);margin-top:${4 * S}px;letter-spacing:.06em;text-transform:uppercase">Seen by ${[3, 2, 4, 1, 3, 2][i]}</div>`;
  $('cards').appendChild(d);
  const r = rng(40 + i); return {d, t0: 12.0 + i * .55, ang: -Math.PI / 2 + (V ? .5 : .75) + (r() - .5) * .7, dist: (V ? .4 : .5) * Math.min(W, H) + r() * 120 * S, rot: (r() - .5) * 26};
});
function renderC(t) {
  const on = t >= 10.6 && t < 17.7; $('sC').style.display = on ? 'block' : 'none'; if (!on) return;
  const k = 1.05 - .05 * eOut(P(t, 10.6, 16.8));
  $('sC').style.setProperty('--k', k);
  for (const n of [$('nightArt'), TAD.svg, PNL]) { n.style.transformOrigin = `${CX}px ${CY}px`; n.style.transform = `scale(${n === $('nightArt') ? 1 + (k - 1) * .5 : k})`; }
  const blink = [12.6, 14.9, 16.2].some(b => t > b && t < b + .14) ? 1 : 0;
  const lookUp = eIO(P(t, 14.2, 14.6)) * (1 - eIO(P(t, 15.4, 15.8)));          // glances up at the panel, hoping
  TAD.p.set({blink, look: [-3, lerp(6, -5, lookUp)], brow: lookUp * .6, smile: lerp(.3, .1, lookUp)});
  place($('hudC'), SX, VR ? STOP - 10 * S : V ? STOP - 40 * S : H * .05); $('hudC').style.opacity = P(t, 10.9, 11.4);
  place(cText1, SX, V ? STOP + 10 * S : H * .2); rise(cText1, t, 11.1, .08, .5, 16.3, .3);
  place(cText2, SX, V ? STOP + 80 * S : H * .2 + 72 * S); rise(cText2, t, 11.75, .08, .55, 16.3, .3);
  PNL.style.opacity = eOut(P(t, 10.7, 11.3));
  showLT(TAD.lt, t, 12.3, 16.2);
  cards.forEach(c => {
    const a = P(t, c.t0, c.t0 + 2.6); c.d.style.display = t >= c.t0 && a < 1 ? '' : 'none';
    const e = eOut(a), x0 = CX + 200 * TK, y0 = CY - 40 * S, x = x0 + Math.cos(c.ang) * c.dist * e - 115 * S, y = y0 + Math.sin(c.ang) * c.dist * e;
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
  const s = $('map'); s.setAttribute('viewBox', `0 0 ${W} ${H}`); const d = boilDefs(s, 0);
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
const craftEl = $('craft');
const gHead = head(document.createElement('div'), V ? ['Creators', 'and briefs.', '*One market.*'] : ['Creators and briefs.', '*One market.*'], (V ? 150 : 140) * S, {align: 'center'});
gHead.className = 'head d'; craftEl.appendChild(gHead);
const gSub = head(document.createElement('div'), ['Find a creator. Post a brief. Get found.'], (V ? 44 : 40) * S, {align: 'center', color: 'rgba(255,255,255,.8)'});
gSub.className = 'head'; gSub.style.fontFamily = 'Sora'; gSub.style.fontWeight = 300; gSub.style.letterSpacing = '-.01em'; craftEl.appendChild(gSub);
// end card
const ec = $('endCard');
const bigSym = document.createElement('img'); bigSym.src = 'assets/pamsika-ik-symbol-full-color.svg';
bigSym.style.cssText = `position:absolute;left:50%;top:50%;width:${(V ? 420 : 360) * S}px;height:auto;pointer-events:none`;
const burst = document.createElement('div');
burst.style.cssText = `position:absolute;left:50%;top:50%;border-radius:50%;border:${6 * S}px solid ${C.orange};pointer-events:none`;
ec.innerHTML = `<div id="ecIn" style="position:absolute;left:50%;top:${VR ? 42 : 50}%;transform:translate(-50%,-50%);text-align:center;width:${V ? W * .86 : W * .6}px">
 <div id="ec1" style="font:600 ${26 * S}px/1 Inter;letter-spacing:.22em;text-transform:uppercase;color:rgba(255,255,255,.72)">${END.eyebrow}</div>
 <div id="ec2w" style="position:relative;width:${V ? W * .78 : W * .4}px;margin:${44 * S}px auto ${30 * S}px"><img id="ec2" src="assets/wordmark-rev.svg" style="display:block;width:100%"><img id="ecSheen" src="assets/wordmark-rev.svg" style="position:absolute;left:0;top:0;width:100%;filter:brightness(1.9) saturate(.6)"></div>
 <div id="ec3" class="d" style="font-size:${(V ? 130 : 120) * S}px;color:${C.orange}">${END.main}</div>
 <div id="ecRule" style="width:${80 * S}px;height:${6 * S}px;background:#fff;margin:${44 * S}px auto ${36 * S}px"></div>
 <div id="ec4" style="font:700 ${(V ? 56 : 50) * S}px/1 Inter;color:#fff;letter-spacing:-.01em">${END.url}</div>
 <div id="ec5" style="font:300 ${(V ? 36 : 32) * S}px/1 Sora;letter-spacing:-.01em;color:rgba(255,255,255,.7);margin-top:${22 * S}px">${END.foot}</div></div>`;

function renderD(t) {
  const on = t >= 16.75; $('sD').style.display = on ? 'block' : 'none'; if (!on) return;
  const {pairs, hub} = MAP;
  // camera: ease out from the creator's dot, then a slow drift
  const z0 = eIO(P(t, 16.8, 19.5)), D0 = pairs[0].c;
  let sc = lerp(1.55, 1.0, z0), ox = lerp(D0[0], W / 2, z0), oy = lerp(D0[1], H / 2, z0);
  sc *= 1 + .06 * eIO(P(t, 25.0, 36.35)) - .04 * eIO(P(t, 36.35, 43.95));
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
    pr.path.setAttribute('opacity', (sn > 0 ? lerp(.55, .9, sn) : .55) * (1 - .5 * P(t, 36.35, 36.95)));
    pr.path.setAttribute('stroke', sn > .5 ? (i % 2 ? '#FFB463' : '#9CC3EE') : C.paper);
    pr.path.setAttribute('stroke-width', lerp(3.2, 4.2, sn) * S);
    // after the snap: light travels business -> hub -> creator
    pr.pulse.forEach((c, q) => {
      const live = t > snapT + .8 && t < 36.95;
      const f = (((t - snapT - .8) * .55 + q / 3 + i * .13) % 1 + 1) % 1, k = Math.floor(f * (MAP.M - 1)), pt = pr.tgt[k];
      c.setAttribute('cx', pt[0]); c.setAttribute('cy', pt[1]); c.setAttribute('opacity', live ? .9 * Math.sin(f * Math.PI) : 0);
      c.setAttribute('fill', f < .5 ? C.orange : C.blue3);
    });
    // craft labels light up during the roll
    const ci = craftIndex(t), lab = t > 26.7 && t < CR1 - .1 && pr.craft === ci ? 1 : 0;
    pr.label.setAttribute('opacity', lab); pr.cd.ring.setAttribute('opacity', lab ? 1 : pr.cd.ring.getAttribute('opacity'));
    if (lab) pr.cd.ring.setAttribute('r', 30 * S);
  });
  // hub appears with the snap
  const hb = eBack(P(t, snapT + .55, snapT + 1.15));
  MAP.hubG.setAttribute('transform', `translate(${hub[0]} ${hub[1]}) scale(${hb})`);
  MAP.hubGlow.setAttribute('opacity', .4 + .6 * Math.exp(-Math.max(0, t - snapT - .6) * 1.5));
  const rp = P(t, snapT + .6, snapT + 1.8); MAP.hubRing.setAttribute('r', (100 + 260 * eOut(rp)) * S); MAP.hubRing.setAttribute('opacity', 1 - rp);
  MAP.hubG.style.opacity = 1 - P(t, 26.3, 26.8) * .85 - P(t, 35.95, 36.35) * .15;
  $('flash').style.background = `radial-gradient(circle at ${hub[0]}px ${hub[1]}px, rgba(255,150,40,.95), rgba(255,122,0,.35) 35%, rgba(255,122,0,0) 70%)`;
  $('flash').style.opacity = .9 * Math.exp(-Math.max(0, t - snapT - .58) * 9) * (t > snapT + .55 ? 1 : 0);
  // overall dim for the text beats
  const dim = Math.max(.55 * P(t, 23.0, 23.6) * (1 - P(t, snapT, snapT + .3)), .74 * P(t, 26.3, 26.9), .82 * P(t, 36.25, 37.05));
  MAP.s.style.opacity = 1 - dim;
  // D text
  const lx = SX;
  place(dText1, lx, VR ? STOP + 20 * S : V ? H * .07 : H * .14); rise(dText1, t, 18.4, .07, .5, 22.9, .3);
  place(dText2, lx, VR ? STOP + 290 * S : V ? H * .07 + 270 * S : H * .14 + 250 * S); rise(dText2, t, 20.2, .07, .5, 22.9, .3);
  dText1.style.textShadow = dText2.style.textShadow = `0 0 ${40 * S}px rgba(11,18,32,.9)`;
  place(eText, W / 2, H / 2, .5, .5); rise(eText, t, 23.45, .16, .5, 24.75, .22);
  craftEl.style.display = t > 26.35 && t < E0 + .1 ? 'block' : 'none';
  CMX.render(t);
  place(gHead, W / 2, H / 2 - (V ? 40 : 30) * S, .5, .5); rise(gHead, t, 34.0, .1, .5, 36.05, .3);
  place(gSub, W / 2, H / 2 + (V ? 300 : 190) * S, .5, .5); rise(gSub, t, 34.8, .04, .45, 36.05, .3);
  // end card
  ec.style.display = t > 36.35 ? 'block' : 'none';
  if (!bigSym.parentNode) { ec.appendChild(burst); ec.appendChild(bigSym); }
  // the symbol rises big from the hub, bursts, then hands over to the wordmark
  const sIn = eBack(P(t, 36.35, 36.8)), sOut = eIO(P(t, 37.1, 37.55));
  bigSym.style.transform = `translate(-50%,-50%) translateY(${(1 - sIn) * 120 * S - sOut * 60 * S}px) scale(${lerp(.4, 1, sIn) * lerp(1, .55, sOut)})`;
  bigSym.style.opacity = Math.min(P(t, 36.35, 36.5), 1 - sOut);
  const bp = P(t, 36.57, 37.45); burst.style.width = burst.style.height = (200 + 1200 * eOut(bp)) * S + 'px';
  burst.style.transform = 'translate(-50%,-50%)'; burst.style.opacity = bp > 0 && bp < 1 ? 1 - bp : 0;
  const ea = [37.3, 37.25, 37.8, 38.05, 38.25, 38.45];
  ['ec1', 'ec2w', 'ec3', 'ecRule', 'ec4', 'ec5'].forEach((id, i) => { const n = $(id), a = eOut(P(t, ea[i], ea[i] + .6)); n.style.opacity = id === 'ec2w' ? 1 : a; n.style.transform = id === 'ecRule' ? `scaleX(${a})` : id === 'ec2w' ? `scale(${lerp(.92, 1, a)})` : `translateY(${(1 - a) * 30 * S}px)`; });
  $('ec2').style.clipPath = `inset(0 ${100 - 100 * eOut(P(t, 37.25, 37.9))}% 0 0)`;
  const shx = lerp(-15, 110, eIO(P(t, 37.95, 38.95))); $('ecSheen').style.clipPath = `polygon(${shx}% 0, ${shx + 9}% 0, ${shx + 3}% 100%, ${shx - 6}% 100%)`; $('ecSheen').style.opacity = t > 37.95 && t < 38.95 ? .85 : 0;
  ec.style.opacity = 1 - P(t, 43.25, 43.95);
  MAP.s.style.opacity = (1 - dim) * (1 - P(t, 43.25, 43.95));
}

const E0 = 36.35, DUR = 44, FPS = 30;
window.render = function (t) {
  renderA(t); renderC(t); renderD(t);
  const bs = Math.floor(t * 8) % 3 + 1; boilers.forEach(s => s._turb && s._turb.setAttribute('seed', bs));
  $('grain').style.transform = `translate(${(Math.floor(t * 24) * 37 % 100) - 50}px,${(Math.floor(t * 24) * 53 % 100) - 50}px)`;
};
window.DUR = DUR; window.FPS = FPS;
document.fonts.ready.then(() => { CMX.fit(); $('sA').style.transform = 'none'; layoutArrow(); layoutFlies(); window.render(0); window.READY = true; });
