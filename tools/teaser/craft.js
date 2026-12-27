// "We know people who ___." — the Creative Market hero, rebuilt for film. Each verb holds for two beats
// of the groove (1.2 s) and performs its craft: FILM rolls into a gate under letterbox bars, SHOOT pulls
// focus inside AF brackets and fires a flash, DESIGN is drawn as outlines in a selection box before the
// fill lands, WRITE is typed with a caret and an ink swash, RECORD rides the levels over a waveform,
// ANIMATE swings in with onion skins and hops. A glass card behind the type shows the craft's photo.
// Uses globals from film.js (W, H, V, VR, F45, S, SX, STOP, SBOT, C, P, lerp, easings, $). Pure function of t.
const CR0 = 26.75, VD = 1.2, CR1 = CR0 + 6 * VD;   // 26.75 .. 33.95
const CM = [
  {k: 'film', verb: 'Film', title: 'Film and video', hud: ['24 fps', '2.39 : 1']},
  {k: 'shoot', verb: 'Shoot', title: 'Photography', hud: ['f/2.8', '1/250', 'ISO 400']},
  {k: 'design', verb: 'Design', title: 'Design and branding', hud: ['Layer · Wordmark', 'Fill #FFFFFF']},
  {k: 'write', verb: 'Write', title: 'Writing and content', hud: ['Draft 07', '1 word']},
  {k: 'record', verb: 'Record', title: 'Sound and voice', hud: ['48 kHz', 'Mono']},
  {k: 'animate', verb: 'Animate', title: 'Animation and motion', hud: ['Ease out back', '12 fps onion']},
];
function craftIndex(t) { return cl(Math.floor((t - CR0) / VD), 0, 5); }

const CMX = (() => {
  const root = document.createElement('div'); root.className = 'layer'; root.id = 'cmRoot'; $('craft').appendChild(root);
  const mono = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
  // layout per format
  const L = V ? {
    cw: W * (F45 ? .5 : .52), cy: F45 ? H * .11 : STOP + 70 * S, lead: (F45 ? 88 : 96) * S, vmax: (F45 ? 220 : 236) * S,
    bottom: F45 ? H * .93 : SBOT, avail: W - 2 * SX,
  } : {cw: H * .72 * .8, cy: H * .115, lead: 118 * S, vmax: 330 * S, bottom: H * .925, avail: W * .76 - SX};
  L.ch = L.cw * 1.25; L.cx = V ? W - SX - L.cw : W * .47;

  const html = [];
  html.push(`<div id="cmBars"><i class="t"></i><i class="b"></i></div><div id="cmFlash"></div>`);
  html.push(`<div id="cmTop"><p class="id"><span>Pamsika</span>Creative Market</p><p class="cmh" id="cmHud"></p></div>`);
  html.push(`<figure id="cmCard"><div class="fr">${CM.map(c => `<img data-k="${c.k}" src="../../public/media/market/cm-${c.k}-1280.webp">`).join('')}<div class="sh"></div></div>
    <figcaption class="cap glass glass-dark"><span><b id="cmCapN">01</b><span id="cmCapT"></span></span><i>↗</i></figcaption></figure>`);
  html.push(`<div id="cmTitle"><div class="ln"><span>We know</span></div><div class="ln"><span>people who</span></div><div id="cmSlot"></div></div>`);
  if (!V) html.push(`<div id="cmIndex">${CM.map((c, i) => `<div class="it" data-i="${i}"><span>${c.verb}</span><em>${String(i + 1).padStart(2, '0')}</em><u><s></s></u></div>`).join('')}</div>`);
  root.insertAdjacentHTML('afterbegin', html.join(''));

  const css = document.createElement('style');
  css.textContent = `
  #craft{--m:${mono}}
  #cmBars i{position:absolute;left:0;right:0;height:${H * .085}px;background:#000;z-index:5}
  #cmBars .t{top:0;transform-origin:top}#cmBars .b{bottom:0;transform-origin:bottom}
  #cmFlash{position:absolute;inset:0;background:#fff;opacity:0;z-index:6;pointer-events:none}
  #cmTop{position:absolute;left:${SX}px;right:${SX}px;top:${V ? STOP - (F45 ? 0 : 6 * S) : STOP}px;display:flex;justify-content:space-between;align-items:center;gap:${20 * S}px;z-index:3}
  #cmTop .id{display:flex;align-items:center;gap:${14 * S}px;font:700 ${(V ? 20 : 18) * S}px/1 Sora;letter-spacing:.24em;text-transform:uppercase;color:#fff;white-space:nowrap}
  #cmTop .id::before{content:'';width:${30 * S}px;height:${2.5 * S}px;background:${C.orange}}
  #cmTop .id span{color:rgba(255,255,255,.55)}
  #cmTop .cmh{display:flex;gap:${22 * S}px;font:600 ${(V ? 17 : 16) * S}px/1 var(--m);letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.62);white-space:pre}
  #cmTop .cmh b{color:#fff;font-weight:600}#cmTop .cmh em{font-style:normal;color:${C.orange}}
  #cmCard{position:absolute;left:${L.cx}px;top:${L.cy}px;width:${L.cw}px;height:${L.ch}px;margin:0;z-index:1}
  #cmCard .fr{position:absolute;inset:0;overflow:hidden;border-radius:${14 * S}px;background:#0d121d;box-shadow:0 ${50 * S}px ${120 * S}px -${40 * S}px rgba(0,0,0,.95),0 0 0 ${1.5 * S}px rgba(255,255,255,.14)}
  #cmCard img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(.92) contrast(1.04);opacity:0}
  #cmCard .sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,7,13,.12),transparent 38%,rgba(5,7,13,.72)),linear-gradient(120deg,rgba(0,90,189,.2),transparent 60%)}
  #cmCard .cap{position:absolute;left:${14 * S}px;right:${14 * S}px;top:${14 * S}px;display:flex;align-items:center;justify-content:space-between;padding:${10 * S}px ${10 * S}px ${10 * S}px ${18 * S}px;border-radius:${10 * S}px;font:700 ${(V ? 17 : 16) * S}px/1.2 Sora;letter-spacing:.12em;text-transform:uppercase;color:#fff}
  #cmCard .cap b{color:${C.orange};margin-right:${12 * S}px}
  #cmCard .cap i{font-style:normal;display:grid;place-items:center;width:${40 * S}px;height:${40 * S}px;border-radius:${9 * S}px;background:rgba(255,255,255,.12);font:400 ${22 * S}px/1 Inter}
  #cmTitle{position:absolute;left:${SX}px;bottom:${H - L.bottom}px;z-index:2;font-family:Sora;text-transform:uppercase;color:#fff;text-shadow:0 ${4 * S}px ${40 * S}px rgba(0,0,0,.45)}
  #cmTitle .ln{overflow:hidden;font-size:${L.lead}px;font-weight:300;line-height:.9;letter-spacing:-.045em;padding:.04em 0 .06em;margin-bottom:-.06em}
  #cmTitle .ln span{display:block}
  #cmSlot{position:relative;height:${L.vmax * .98}px;margin-top:${4 * S}px}
  .cmV{position:absolute;left:0;top:0;font-weight:800;line-height:.86;letter-spacing:-.06em;white-space:nowrap;padding:.1em .05em .08em 0;visibility:hidden}
  .cmV .wd{display:inline-block;position:relative}
  .cmV .l{display:inline-block;position:relative}
  .cmV .dot{color:${C.orange}}
  .cmV .spr{position:absolute;left:0;right:0;height:.045em;opacity:.55;background:repeating-linear-gradient(90deg,rgba(255,255,255,.75) 0 .07em,transparent .07em .16em)}
  .cmV .af{position:absolute;inset:.02em -.03em 0 -.05em}
  .cmV .af i{position:absolute;width:.16em;height:.16em;border:0 solid #fff}
  .cmV .af i:nth-child(1){left:0;top:0;border-top-width:${4 * S}px;border-left-width:${4 * S}px}
  .cmV .af i:nth-child(2){right:0;top:0;border-top-width:${4 * S}px;border-right-width:${4 * S}px}
  .cmV .af i:nth-child(3){left:0;bottom:0;border-bottom-width:${4 * S}px;border-left-width:${4 * S}px}
  .cmV .af i:nth-child(4){right:0;bottom:0;border-bottom-width:${4 * S}px;border-right-width:${4 * S}px}
  .cmV .af b{position:absolute;left:.2em;top:.06em;font:600 ${16 * S}px/1 var(--m);letter-spacing:.14em;color:${C.orange}}
  .cmV .gd{position:absolute;left:-${SX}px;width:${W}px;height:${1.5 * S}px;background:rgba(77,147,230,.75);transform-origin:left}
  .cmV .gd::after{content:attr(data-l);position:absolute;left:${SX}px;top:-${20 * S}px;font:600 ${13 * S}px/1 var(--m);letter-spacing:.14em;text-transform:uppercase;color:#9cc3ee}
  .cmV .bb{position:absolute;inset:.08em -.02em .06em -.03em;border:${2 * S}px solid #3d8bff}
  .cmV .bb i{position:absolute;width:${12 * S}px;height:${12 * S}px;margin:-${6 * S}px;background:#fff;border:${2 * S}px solid #3d8bff;border-radius:${2 * S}px}
  .cmV .bb .sz{position:absolute;left:-${2 * S}px;top:calc(100% + ${12 * S}px);padding:${5 * S}px ${9 * S}px;border-radius:${4 * S}px;background:#3d8bff;font:600 ${13 * S}px/1 var(--m);letter-spacing:.12em;text-transform:uppercase;color:#fff}
  .cmV .cur{position:absolute;width:${34 * S}px;height:${34 * S}px;fill:#fff;stroke:#05070d;stroke-width:1.5;filter:drop-shadow(0 ${4 * S}px ${10 * S}px rgba(0,0,0,.5))}
  .cmV .tag{position:absolute;white-space:nowrap;padding:${6 * S}px ${10 * S}px;border-radius:${5 * S}px;background:${C.orange};color:${C.ink};font:700 ${14 * S}px/1 Sora;letter-spacing:.12em;text-transform:uppercase}
  .cmV .car{position:absolute;top:.1em;bottom:.06em;width:.05em;background:${C.orange}}
  .cmV .sw{position:absolute;left:0;width:86%;bottom:-.03em;height:.12em;overflow:visible}
  .cmV .wv{position:absolute;z-index:-1;left:-2%;right:4%;top:50%;height:.62em;transform:translateY(-50%);display:flex;align-items:center;gap:${3 * S}px;opacity:.55}
  .cmV .wv i{flex:1;border-radius:${2 * S}px;background:linear-gradient(180deg,${C.orange},${C.blue})}
  .cmV .gh{position:absolute;left:0;top:0;padding:inherit;white-space:nowrap;color:transparent;-webkit-text-stroke:${2 * S}px rgba(127,178,255,.85)}
  .cmV .tl{position:absolute;left:0;right:12%;bottom:-.02em;height:${3 * S}px;background:rgba(255,255,255,.22)}
  .cmV .tl i{position:absolute;top:50%;width:${12 * S}px;height:${12 * S}px;margin:-${6 * S}px;background:${C.orange};transform:rotate(45deg)}
  .cmV .tl b{position:absolute;top:-${12 * S}px;bottom:-${12 * S}px;width:${3 * S}px;background:#fff}
  #cmIndex{position:absolute;right:${SX}px;bottom:${H - L.bottom + 10 * S}px;width:${200 * S}px;z-index:2}
  #cmIndex .it{position:relative;display:flex;justify-content:space-between;align-items:baseline;padding:${12 * S}px 0 ${14 * S}px;font:700 ${17 * S}px/1 Sora;letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.45)}
  #cmIndex .it em{font:600 ${14 * S}px/1 var(--m);font-style:normal;letter-spacing:.1em;color:${C.orange}}
  #cmIndex .it u{position:absolute;left:0;right:0;bottom:0;height:${1.5 * S}px;background:rgba(255,255,255,.16);overflow:hidden}
  #cmIndex .it u s{position:absolute;inset:0;background:${C.orange};transform-origin:left;transform:scaleX(0)}
  #cmIndex .it.on{color:#fff}#cmIndex .it.on u{height:${2.5 * S}px}
  `;
  document.head.appendChild(css);

  // the six verbs, each with its props
  const slot = $('cmSlot');
  const wave = Array.from({length: 48}, (_, j) => .25 + .75 * Math.abs(Math.sin(j * 1.7) * Math.cos(j * .37)));
  const verbs = CM.map((c, i) => {
    const up = c.verb.toUpperCase(), letters = [...up];
    const lw = letters.map((ch, j) => `<span class="l">${ch}</span>`).join('') + '<span class="l dot">.</span>';
    let props = '';
    if (c.k === 'film') props = '<i class="spr" style="top:.015em"></i><i class="spr" style="bottom:.015em"></i>';
    if (c.k === 'shoot') props = '<span class="af"><i></i><i></i><i></i><i></i><b>AF ●</b></span>';
    if (c.k === 'design') props = '<i class="gd" data-l="Cap height" style="top:.13em"></i><i class="gd" data-l="Baseline" style="bottom:.1em"></i><span class="bb">' +
      ['0,0', '50,0', '100,0', '0,50', '100,50', '0,100', '50,100', '100,100'].map(p => { const [x, y] = p.split(','); return `<i style="left:${x}%;top:${y}%"></i>`; }).join('') +
      '<b class="sz">Wordmark</b></span><svg class="cur" viewBox="0 0 24 24"><path d="M3 2l7.5 19 2.6-7.9L21 10.5z"/></svg><b class="tag">Designer</b>';
    if (c.k === 'write') props = '<i class="car"></i><svg class="sw" viewBox="0 0 400 24" preserveAspectRatio="none"><path d="M4 16 C 90 4, 170 22, 250 12 S 360 6, 396 14" pathLength="1" fill="none" stroke="#FF7A00" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 1"/></svg>';
    if (c.k === 'record') props = '<span class="wv">' + wave.map(h => `<i style="height:${(h * 100).toFixed(0)}%"></i>`).join('') + '</span>';
    if (c.k === 'animate') props = [3, 2, 1].map(g => `<span class="gh" data-g="${g}">${up}.</span>`).join('') + '<span class="tl"><i style="left:0"></i><i style="left:45%"></i><i style="left:100%"></i><b></b></span>';
    const d = document.createElement('div'); d.className = 'cmV'; d.innerHTML = `<span class="wd">${lw}</span>${props}`;
    slot.appendChild(d);
    return {d, c, wd: d.querySelector('.wd'), ls: [...d.querySelectorAll('.l')]};
  });
  const imgs = [...root.querySelectorAll('#cmCard img')];
  const items = [...root.querySelectorAll('#cmIndex .it')];

  // fit each verb to the available width, like the site's --len rule but measured
  function fit() {
    root.style.display = 'block';
    verbs.forEach(v => {
      v.d.style.fontSize = L.vmax + 'px'; v.d.style.visibility = 'hidden';
      const w = v.wd.getBoundingClientRect().width;
      v.fs = Math.min(L.vmax, L.vmax * L.avail / w);
      v.d.style.fontSize = v.fs + 'px';
      v.w = v.wd.getBoundingClientRect().width;
      if (v.c.k === 'design') { const cur = v.d.querySelector('.cur'), tag = v.d.querySelector('.tag'); cur.style.left = (v.w - 8 * S) + 'px'; cur.style.top = (v.fs * .42) + 'px'; tag.style.left = (v.w + 22 * S) + 'px'; tag.style.top = (v.fs * .42 + 30 * S) + 'px'; }
    });
    root.style.display = 'none';
  }

  const fr = t => Math.floor(t * 30);
  const pad = (n, l = 2) => String(Math.floor(n)).padStart(l, '0');
  function hud(i, u, t) {
    const c = CM[i]; let live = '';
    if (c.k === 'film') live = `TC 00:00:${pad(u)}:${pad((u % 1) * 24)}`;
    if (c.k === 'animate') live = `Frame ${pad(u * 12 % 48 + 1, 3)} / 048`;
    if (c.k === 'record') live = `● REC  −${(6 + 9 * Math.abs(Math.sin(Math.floor(t * 9) * 12.9898) % 1)).toFixed(1)} dB`;
    $('cmHud').innerHTML = `<b>${pad(i + 1)} / 06</b>${live ? `<em>${live}</em>` : ''}${c.hud.slice(0, V ? 1 : 3).map(h => `<span>${h}</span>`).join('')}`;
  }

  // card photo entrances (each mirrors the site's)
  function cardImg(img, k, u) {
    let clip = 'none', tr = 'none', op = 1, filt = 'saturate(.92) contrast(1.04)';
    if (k === 'film') { const p = eOut(P(u, 0, .55)); const ins = p < .45 ? lerp(50, 14, p / .45) : lerp(14, 0, (p - .45) / .55); clip = `inset(${ins}% 0 ${ins}% 0)`; }
    if (k === 'shoot') { const p = P(u, 0, 1.0); const b = p < .6 ? lerp(18, 4, p / .6) : p < .75 ? lerp(4, 0, (p - .6) / .15) : 0; const br = p < .7 ? .8 : p < .78 ? 1.9 : lerp(1.9, 1, P(p, .78, 1)); filt = `blur(${b * S}px) brightness(${br})`; tr = `scale(${lerp(1.08, 1, eOut(p))})`; }
    if (k === 'design') { const p = eOut(P(u, .05, .7)); clip = `inset(0 ${100 - 100 * p}% ${100 - 100 * p}% 0 round ${14 * S}px)`; }
    if (k === 'write') { const p = Math.floor(P(u, .1, .8) * 7) / 7; clip = `inset(0 0 ${100 - 100 * p}% 0)`; }
    if (k === 'record') { const p = eBack(P(u, 0, .6)); tr = `scale(${lerp(1.18, 1, p)})`; op = cl(P(u, 0, .3)); }
    if (k === 'animate') { const p = eBack(P(u, .05, .65)); tr = `translateX(${lerp(-24, 0, p)}%) rotate(${lerp(-3, 0, p)}deg)`; op = cl(P(u, .05, .3)); }
    img.style.clipPath = clip; img.style.transform = tr; img.style.opacity = op; img.style.filter = filt;
  }

  function perform(v, u, t) {
    const {d, c, wd, ls} = v, n = ls.length;
    d.style.visibility = 'visible';
    ls.forEach(l => { l.style.transform = ''; l.style.opacity = ''; l.style.color = ''; l.style.webkitTextStroke = ''; });
    wd.style.transform = ''; wd.style.filter = ''; wd.style.opacity = '';
    if (c.k === 'film') {
      const p = P(u, 0, .42), s = Math.floor(p * 8) / 8;
      const y = s < .75 ? lerp(-120, 5, s / .75) : lerp(5, 0, (s - .75) / .25);
      const wv = u > .42 ? (fr(t) % 2 ? 1 : 0) : 0;
      wd.style.transform = `translate(${wv * .004}em,${y / 100 - wv * .006}em)`;
      wd.style.filter = s < 1 ? `blur(${(1 - s) * 5 * S}px)` : 'none';
      wd.style.opacity = u > .42 && fr(t) % 3 === 1 ? .9 : 1;
      d.style.overflow = 'hidden';
      d.querySelectorAll('.spr').forEach(e => { e.style.backgroundPosition = `${(t * 3.3) % .16}em 0`; });
    }
    if (c.k === 'shoot') {
      const p = P(u, 0, .8);
      const b = p < .5 ? lerp(.1, .025, p / .5) : p < .68 ? lerp(.025, .05, (p - .5) / .18) : p < .88 ? lerp(.05, 0, (p - .68) / .2) : 0;
      wd.style.filter = `blur(${b}em) brightness(${p > .9 && p < 1 ? 1.6 : 1})`; wd.style.opacity = lerp(.4, 1, P(p, 0, .5));
      wd.style.transform = `scale(${lerp(1.05, 1, eOut(p))})`;
      const af = d.querySelector('.af'), a = eOut(P(u, 0, .6)); af.style.transform = `scale(${lerp(1.18, 1, a)})`; af.style.opacity = a;
      const lock = u > .72; af.querySelectorAll('i').forEach(i => { i.style.borderColor = lock ? C.orange : 'rgba(255,255,255,.85)'; });
      af.querySelector('b').style.opacity = lock ? 1 : 0;
    }
    if (c.k === 'design') {
      ls.forEach((l, j) => {
        const a = eOut(P(u, .04 + j * .055, .3 + j * .055)); l.style.opacity = a; l.style.transform = `translateY(${(1 - a) * .06}em)`;
        const f = P(u, .72, .86); l.style.color = j === n - 1 ? `rgba(255,122,0,${f})` : `rgba(255,255,255,${f})`;
        l.style.webkitTextStroke = `${Math.max(1.5, .01 * v.fs) * (1 - f)}px ${C.orange}`;
      });
      d.querySelectorAll('.gd').forEach((g, j) => { const a = eOut(P(u, j * .08, .45 + j * .08)); g.style.transform = `scaleX(${a})`; g.style.opacity = lerp(1, .4, P(u, .5, .9)); });
      const bb = d.querySelector('.bb'), pb = P(u, .38, .5); bb.style.opacity = pb; bb.style.transform = `scale(${lerp(.96, 1, eBack(pb))})`;
      const cm = eOut(P(u, .08, .62)), click = u > .64 && u < .72 ? .82 : 1;
      const dx = (1 - cm) * -W * .5, dy = (1 - cm) * H * .3;
      d.querySelector('.cur').style.transform = `translate(${dx}px,${dy}px) scale(${click})`; d.querySelector('.cur').style.opacity = P(u, .08, .2);
      d.querySelector('.tag').style.transform = `translate(${dx}px,${dy}px)`; d.querySelector('.tag').style.opacity = P(u, .08, .2);
    }
    if (c.k === 'write') {
      const per = .075, t0 = .06; let last = -1;
      ls.forEach((l, j) => { const on = u >= t0 + j * per; l.style.opacity = on ? 1 : 0; if (on) last = j; });
      const car = d.querySelector('.car');
      const lastEl = last >= 0 ? ls[last] : null;
      const x = lastEl ? lastEl.offsetLeft + lastEl.offsetWidth : 0;
      car.style.left = (x + .01 * v.fs) + 'px';
      const typedAll = u >= t0 + (n - 1) * per; car.style.opacity = !typedAll ? 1 : (Math.floor((u - t0 - (n - 1) * per) / .28) % 2 ? 0 : 1);
      const sw = d.querySelector('.sw path'), ip = P(u, .56, .95); sw.style.strokeDashoffset = 1 - (ip < .5 ? 2 * ip * ip : 1 - Math.pow(-2 * ip + 2, 2) / 2); sw.style.opacity = ip > 0 ? 1 : 0;
    }
    if (c.k === 'record') {
      ls.forEach((l, j) => {
        const a = eBack(P(u, j * .04, j * .04 + .4)); const ph = u - .4 - j * .05;
        const eq = ph > 0 ? .34 * Math.abs(Math.sin(ph * (8 + (j * 37) % 5 * 1.6))) : 0;
        l.style.transformOrigin = '50% 90%'; l.style.transform = `scaleY(${Math.max(.1, a) * (1 - eq)})`; l.style.opacity = cl(a * 3);
      });
      d.querySelectorAll('.wv i').forEach((b, j) => { const s = .18 + .82 * (.5 + .5 * Math.sin(t * 13.6 + j * .9)); b.style.transform = `scaleY(${s * cl(P(u, 0, .3))})`; });
    }
    if (c.k === 'animate') {
      const p = eBack(P(u, .02, .55));
      wd.style.transform = `translateX(${lerp(-.8, 0, p)}em) rotate(${lerp(-5, 0, p)}deg)`; wd.style.opacity = cl(P(u, .02, .12));
      d.querySelectorAll('.gh').forEach(g => {
        const k = +g.dataset.g, q = eBack(P(u, .02 - k * .06, .55 - k * .06)), lag = P(u, .02, .55);
        g.style.transform = `translateX(${lerp(-.8, 0, q)}em) rotate(${lerp(-5, 0, q)}deg)`;
        g.style.opacity = lag <= 0 || lag >= 1 ? 0 : (.6 - k * .14) * Math.min(1, lag * 8) * (1 - P(lag, .75, 1));
      });
      ls.forEach((l, j) => {
        const h = P(u, .6 + j * .045, 1.0 + j * .045); l.style.transformOrigin = '50% 100%';
        let sx = 1, sy = 1, ty = 0;
        if (h > 0 && h < 1) { if (h < .2) { const a = h / .2; sx = lerp(1, 1.08, a); sy = lerp(1, .86, a); } else if (h < .5) { const a = (h - .2) / .3; sx = lerp(1.08, .93, a); sy = lerp(.86, 1.1, a); ty = -.14 * Math.sin(a * Math.PI / 2); } else if (h < .8) { const a = (h - .5) / .3; sx = lerp(.93, 1.08, a); sy = lerp(1.1, .9, a); ty = -.14 * Math.cos(a * Math.PI / 2); } else { const a = (h - .8) / .2; sx = lerp(1.08, 1, a); sy = lerp(.9, 1, a); } }
        l.style.transform = `translateY(${ty}em) scale(${sx},${sy})`;
      });
      d.querySelector('.tl b').style.left = (100 * eBack(P(u, .02, .55))) + '%';
    }
  }

  function render(t) {
    const on = t > 26.35 && t < CR1 + .6;
    root.style.display = on ? 'block' : 'none';
    if (!on) return;
    const i = t < CR0 ? 0 : craftIndex(t), u = t < CR0 ? 0 : t - CR0 - i * VD;
    const inA = eOut(P(t, 26.4, 26.95)), out = eIn(P(t, CR1, CR1 + .4));
    // lead lines rise in, everything rises out at the end
    root.querySelectorAll('#cmTitle .ln span').forEach((s, j) => { const a = eOut(P(t, 26.4 + j * .08, 26.9 + j * .08)), b = eIn(P(t, CR1 + j * .03, CR1 + .35 + j * .03)); s.style.transform = `translateY(${(1 - a) * 112 - b * 112}%)`; });
    verbs.forEach((v, j) => { if (j !== i || t < CR0) v.d.style.visibility = 'hidden'; });
    if (t >= CR0) { perform(verbs[i], u, t); verbs[i].d.style.transform = `translateY(${-out * 40 * S}px)`; verbs[i].d.style.opacity = 1 - out; }
    // card
    const card = $('cmCard');
    card.style.opacity = Math.min(cl(P(t, 26.4, 26.7)), 1 - out);
    card.style.transform = `translateY(${(1 - inA) * 60 * S + out * -30 * S}px) scale(${lerp(.94, 1, inA)})`;
    imgs.forEach((im, j) => { if (j === i) cardImg(im, CM[j].k, t < CR0 ? .99 : u); else if (j === i - 1 && t >= CR0) { im.style.opacity = 1; im.style.clipPath = 'none'; im.style.transform = 'none'; im.style.filter = 'saturate(.92) contrast(1.04)'; } else im.style.opacity = 0; });
    $('cmCapN').textContent = pad(i + 1); $('cmCapT').textContent = CM[i].title;
    // top row + index
    $('cmTop').style.opacity = Math.min(cl(P(t, 26.5, 26.8)), 1 - out);
    hud(i, u, t);
    items.forEach((it, j) => { it.classList.toggle('on', j === i); it.querySelector('s').style.transform = `scaleX(${j < i ? 1 : j === i ? (t < CR0 ? 0 : u / VD) : 0})`; });
    const ix = $('cmIndex'); if (ix) { ix.style.opacity = Math.min(cl(P(t, 26.6, 26.95)), 1 - out); ix.style.transform = `translateY(${(1 - eOut(P(t, 26.6, 27.0))) * 20 * S}px)`; }
    // letterbox for FILM, flash for SHOOT
    const fb = i === 0 && t >= CR0 ? Math.min(eOut(P(u, 0, .2)), 1 - eIn(P(u, 1.05, 1.2))) : 0;
    root.querySelectorAll('#cmBars i').forEach(b => { b.style.transform = `scaleY(${fb})`; });
    $('cmFlash').style.opacity = i === 1 && t >= CR0 && u > .74 ? .7 * Math.exp(-(u - .74) * 7) : 0;
  }
  return {fit, render};
})();
