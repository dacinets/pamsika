// Scene 4 stage: "We know people who ___." One big craft card at a time fills the whole card area,
// and each word performs its craft as on the Creative Market hero (components/market/MarketHero.tsx):
// FILM rolls through a film gate under letterbox bars, SHOOT pulls focus inside AF brackets and fires a flash,
// DESIGN is drawn as outlines in a selection box before it fills, WRITE is typed with a caret and a swash,
// RECORD bounces like a level meter over a waveform, ANIMATE swings in with onion skins and hops.
// Ported from tools/teaser/craft.js. Uses globals from film.js. Pure function of the frame number.
window.STAGE = (() => {
  const SG = {w: [120, 330, 1680, 620], v: [72, 500, 936, 1000], f: [96, 330, 1008, 1080]}[FMT];
  const [X, Y, CWd, CHt] = SG, WIDE = FMT === 'w';
  // photo and word placement inside the card
  const PH = WIDE ? {x: CWd - 12 - 476, y: 12, w: 476, h: CHt - 24} : (FMT === 'v' ? {x: (CWd - 480) / 2, y: 24, w: 480, h: 600} : {x: (CWd - 520) / 2, y: 24, w: 520, h: 650});
  const VB = WIDE ? {x: 72, cy: CHt * .6, avail: CWd - PH.w - 72 - 96, vmax: 250} : {x: 48, top: PH.y + PH.h + 40, avail: CWd - 96, vmax: 190};
  const mono = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
  const HUD = {film: ['24 fps', '2.39 : 1'], shoot: ['f/2.8', '1/250', 'ISO 400'], design: ['Layer · Wordmark', 'Fill #FFFFFF'], write: ['Draft 07', '1 word'], record: ['48 kHz', 'Mono'], animate: ['Ease out back', '12 fps onion']};

  const root = document.createElement('div'); root.id = 'stg';
  root.style.cssText = `position:absolute;left:${X}px;top:${Y}px;width:${CWd}px;height:${CHt}px;border-radius:48px;overflow:hidden;transform-origin:50% 50%;
    background:radial-gradient(ellipse 80% 90% at 30% 30%,#005ABD 0%,#093972 55%,#111827 100%);border:1.5px solid rgba(255,255,255,.5);
    box-shadow:0 30px 70px rgba(0,90,189,.28),inset 0 1.5px 0 rgba(255,255,255,.45)`;
  $('cam').insertBefore(root, $('cards'));
  const CMK = CFG.crafts.map(c => c[0]);
  root.innerHTML = `
   <div id="stgPh" style="position:absolute;left:${PH.x}px;top:${PH.y}px;width:${PH.w}px;height:${PH.h}px;border-radius:36px;overflow:hidden;background:#0d121d;box-shadow:0 0 0 1.5px rgba(255,255,255,.18)">
     ${CMK.map(k => `<img data-k="${k}" src="../../public/media/market/cm-${k}-1280.webp" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0">`).join('')}
     <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,7,13,.1),transparent 40%,rgba(5,7,13,.55)),linear-gradient(120deg,rgba(0,90,189,.18),transparent 60%)"></div>
   </div>
   <div id="stgSlot" style="position:absolute;left:${VB.x}px;top:0;width:${VB.avail + 200}px;height:100%"></div>
   <div id="stgBars"><i style="position:absolute;left:0;right:0;top:0;height:${CHt * .1}px;background:#05070d;transform-origin:top;transform:scaleY(0);z-index:5"></i><i style="position:absolute;left:0;right:0;bottom:0;height:${CHt * .1}px;background:#05070d;transform-origin:bottom;transform:scaleY(0);z-index:5"></i></div>
   <div id="stgFlash" style="position:absolute;inset:0;background:#fff;opacity:0;z-index:6"></div>
   <div id="stgW" style="position:absolute;inset:0;background:#fff;opacity:0;z-index:99"></div>
   <div id="stgTop" style="position:absolute;left:${WIDE ? 40 : 32}px;${WIDE ? 'top:36px' : `top:${CHt - 88}px`};display:flex;gap:22px;align-items:center;z-index:7">
     <div class="pill gN" style="position:relative;color:#fff"><b id="stgN" style="color:#FF7A00">01</b><span id="stgT">Film and video</span></div>
     ${WIDE ? '<span id="stgHud" style="font:600 22px/1 ' + mono + ';letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.7);white-space:pre"></span>' : ''}
   </div>
   <div class="pill" id="stgCount" style="${WIDE ? `left:40px;bottom:36px` : `right:32px;top:${CHt - 88}px`};background:#fff;color:#111827;z-index:7;box-shadow:0 6px 18px rgba(0,0,0,.25)"><i></i><span>Creators found · <b id="stgCn">0</b></span></div>`;
  const css = document.createElement('style');
  css.textContent = `
  .cmV{position:absolute;left:0;top:0;font-weight:800;line-height:.86;letter-spacing:-.04em;white-space:nowrap;padding:.1em .05em .08em 0;visibility:hidden;color:#fff;text-transform:uppercase}
  .cmV .wd{display:inline-block;position:relative}
  .cmV .l{display:inline-block;position:relative}
  .cmV .dot{color:#FF7A00}
  .cmV .spr{position:absolute;left:0;right:0;height:.045em;opacity:.55;background:repeating-linear-gradient(90deg,rgba(255,255,255,.75) 0 .07em,transparent .07em .16em)}
  .cmV .af{position:absolute;inset:.02em -.03em 0 -.05em}
  .cmV .af i{position:absolute;width:.16em;height:.16em;border:0 solid #fff}
  .cmV .af i:nth-child(1){left:0;top:0;border-top-width:5px;border-left-width:5px}
  .cmV .af i:nth-child(2){right:0;top:0;border-top-width:5px;border-right-width:5px}
  .cmV .af i:nth-child(3){left:0;bottom:0;border-bottom-width:5px;border-left-width:5px}
  .cmV .af i:nth-child(4){right:0;bottom:0;border-bottom-width:5px;border-right-width:5px}
  .cmV .af b{position:absolute;left:.2em;top:.06em;font:600 22px/1 ${mono};letter-spacing:.14em;color:#FF7A00}
  .cmV .gd{position:absolute;left:-${VB.x}px;width:${CWd}px;height:2px;background:rgba(102,156,215,.8);transform-origin:left}
  .cmV .gd::after{content:attr(data-l);position:absolute;left:${VB.x}px;top:-26px;font:600 18px/1 ${mono};letter-spacing:.14em;text-transform:uppercase;color:#B3CEEB}
  .cmV .bb{position:absolute;inset:.08em -.02em .06em -.03em;border:2.5px solid #669CD7}
  .cmV .bb i{position:absolute;width:16px;height:16px;margin:-8px;background:#fff;border:2.5px solid #669CD7;border-radius:3px}
  .cmV .bb .sz{position:absolute;left:-2px;top:calc(100% + 14px);padding:7px 12px;border-radius:6px;background:#005ABD;font:600 18px/1 ${mono};letter-spacing:.12em;text-transform:uppercase;color:#fff}
  .cmV .cur{position:absolute;width:44px;height:44px;fill:#fff;stroke:#05070d;stroke-width:1.5;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))}
  .cmV .tag{position:absolute;white-space:nowrap;padding:8px 13px;border-radius:7px;background:#FF7A00;color:#111827;font:700 20px/1 Jakarta;letter-spacing:.1em;text-transform:uppercase}
  .cmV .car{position:absolute;top:.1em;bottom:.06em;width:.05em;background:#FF7A00}
  .cmV .sw{position:absolute;left:0;width:86%;bottom:-.03em;height:.12em;overflow:visible}
  .cmV .wv{position:absolute;z-index:-1;left:-2%;right:4%;top:50%;height:.62em;transform:translateY(-50%);display:flex;align-items:center;gap:4px;opacity:.55}
  .cmV .wv i{flex:1;border-radius:3px;background:linear-gradient(180deg,#FF7A00,#005ABD)}
  .cmV .gh{position:absolute;left:0;top:0;padding:inherit;white-space:nowrap;color:transparent;-webkit-text-stroke:2.5px rgba(127,178,255,.85)}
  .cmV .tl{position:absolute;left:0;right:12%;bottom:-.02em;height:4px;background:rgba(255,255,255,.22)}
  .cmV .tl i{position:absolute;top:50%;width:16px;height:16px;margin:-8px;background:#FF7A00;transform:rotate(45deg)}
  .cmV .tl b{position:absolute;top:-14px;bottom:-14px;width:4px;background:#fff}`;
  document.head.appendChild(css);

  const slot = $('stgSlot');
  const wave = Array.from({length: 48}, (_, j) => .25 + .75 * Math.abs(Math.sin(j * 1.7) * Math.cos(j * .37)));
  const verbs = CFG.crafts.map(([k, verb]) => {
    const up = verb.toUpperCase(), letters = [...up];
    const lw = letters.map(ch => `<span class="l">${ch}</span>`).join('') + '<span class="l dot">.</span>';
    let props = '';
    if (k === 'film') props = '<i class="spr" style="top:.015em"></i><i class="spr" style="bottom:.015em"></i>';
    if (k === 'shoot') props = '<span class="af"><i></i><i></i><i></i><i></i><b>AF ●</b></span>';
    if (k === 'design') props = '<i class="gd" data-l="Cap height" style="top:.13em"></i><i class="gd" data-l="Baseline" style="bottom:.1em"></i><span class="bb">' +
      ['0,0', '50,0', '100,0', '0,50', '100,50', '0,100', '50,100', '100,100'].map(p => { const [x, y] = p.split(','); return `<i style="left:${x}%;top:${y}%"></i>`; }).join('') +
      '<b class="sz">Wordmark</b></span><svg class="cur" viewBox="0 0 24 24"><path d="M3 2l7.5 19 2.6-7.9L21 10.5z"/></svg><b class="tag">Designer</b>';
    if (k === 'write') props = '<i class="car"></i><svg class="sw" viewBox="0 0 400 24" preserveAspectRatio="none"><path d="M4 16 C 90 4, 170 22, 250 12 S 360 6, 396 14" pathLength="1" fill="none" stroke="#FF7A00" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 1"/></svg>';
    if (k === 'record') props = '<span class="wv">' + wave.map(h => `<i style="height:${(h * 100).toFixed(0)}%"></i>`).join('') + '</span>';
    if (k === 'animate') props = [3, 2, 1].map(g => `<span class="gh" data-g="${g}">${up}.</span>`).join('') + '<span class="tl"><i style="left:0"></i><i style="left:45%"></i><i style="left:100%"></i><b></b></span>';
    const d = document.createElement('div'); d.className = 'cmV'; d.innerHTML = `<span class="wd">${lw}</span>${props}`;
    slot.appendChild(d);
    return {d, k, wd: d.querySelector('.wd'), ls: [...d.querySelectorAll('.l')]};
  });
  const imgs = [...root.querySelectorAll('#stgPh img')];

  function init() {          // fit each verb to the space beside the photo; one size for all six, like the hero's slot
    let fs = VB.vmax;
    verbs.forEach(v => { v.d.style.fontSize = VB.vmax + 'px'; const w = v.wd.getBoundingClientRect().width; fs = Math.min(fs, VB.vmax * VB.avail / w); });
    verbs.forEach(v => {
      v.fs = fs; v.d.style.fontSize = fs + 'px'; v.w = v.wd.offsetWidth;
      v.d.style.top = (WIDE ? VB.cy - fs * .55 : VB.top) + 'px';
      if (v.k === 'design') { const cur = v.d.querySelector('.cur'), tag = v.d.querySelector('.tag'); cur.style.left = (v.w - 10) + 'px'; cur.style.top = (fs * .42) + 'px'; tag.style.left = (v.w + 26) + 'px'; tag.style.top = (fs * .42 + 36) + 'px'; }
    });
  }

  // helpers in the hero's units: u = seconds since the craft started
  const R = (x, a, b) => cl((x - a) / (b - a));
  const eOut = x => 1 - Math.pow(1 - x, 3), eIn = x => x * x * x;
  const eBack = x => { const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const pad = (n, l = 2) => String(Math.floor(n)).padStart(l, '0');
  const fr30 = t => Math.floor(t * 30);

  function cardImg(img, k, u) {     // each photo enters the way the hero's does
    let clip = 'none', tr = 'none', op = 1, filt = 'saturate(.92) contrast(1.04)';
    if (k === 'film') { const p = eOut(R(u, 0, .55)); const ins = p < .45 ? lerp(50, 14, p / .45) : lerp(14, 0, (p - .45) / .55); clip = `inset(${ins}% 0 ${ins}% 0)`; }
    if (k === 'shoot') { const p = R(u, 0, 1.0); const b = p < .6 ? lerp(18, 4, p / .6) : p < .75 ? lerp(4, 0, (p - .6) / .15) : 0; const br = p < .7 ? .8 : p < .78 ? 1.9 : lerp(1.9, 1, R(p, .78, 1)); filt = `blur(${b}px) brightness(${br})`; tr = `scale(${lerp(1.08, 1, eOut(p))})`; }
    if (k === 'design') { const p = eOut(R(u, .05, .7)); clip = `inset(0 ${100 - 100 * p}% ${100 - 100 * p}% 0 round 24px)`; }
    if (k === 'write') { const p = Math.floor(R(u, .1, .8) * 7) / 7; clip = `inset(0 0 ${100 - 100 * p}% 0)`; }
    if (k === 'record') { const p = eBack(R(u, 0, .6)); tr = `scale(${lerp(1.18, 1, p)})`; op = R(u, 0, .3); }
    if (k === 'animate') { const p = eBack(R(u, .05, .65)); tr = `translateX(${lerp(-24, 0, p)}%) rotate(${lerp(-3, 0, p)}deg)`; op = R(u, .05, .3); }
    img.style.clipPath = clip; img.style.transform = tr; img.style.opacity = op; img.style.filter = filt;
  }

  function perform(v, u, t) {
    const {d, k, wd, ls} = v, n = ls.length;
    d.style.visibility = 'visible';
    ls.forEach(l => { l.style.transform = ''; l.style.opacity = ''; l.style.color = ''; l.style.webkitTextStroke = ''; });
    wd.style.transform = ''; wd.style.filter = ''; wd.style.opacity = '';
    if (k === 'film') {
      const p = R(u, 0, .42), s = Math.floor(p * 8) / 8;
      const y = s < .75 ? lerp(-120, 5, s / .75) : lerp(5, 0, (s - .75) / .25);
      const wv = u > .42 ? (fr30(t) % 2 ? 1 : 0) : 0;
      wd.style.transform = `translate(${wv * .004}em,${y / 100 - wv * .006}em)`;
      wd.style.filter = s < 1 ? `blur(${(1 - s) * 5}px)` : 'none';
      wd.style.opacity = u > .42 && fr30(t) % 3 === 1 ? .9 : 1;
      d.style.overflow = 'hidden';
      d.querySelectorAll('.spr').forEach(e => { e.style.backgroundPosition = `${(t * 3.3) % .16}em 0`; });
    }
    if (k === 'shoot') {
      const p = R(u, 0, .8);
      const b = p < .5 ? lerp(.1, .025, p / .5) : p < .68 ? lerp(.025, .05, (p - .5) / .18) : p < .88 ? lerp(.05, 0, (p - .68) / .2) : 0;
      wd.style.filter = `blur(${b}em) brightness(${p > .9 && p < 1 ? 1.6 : 1})`; wd.style.opacity = lerp(.4, 1, R(p, 0, .5));
      wd.style.transform = `scale(${lerp(1.05, 1, eOut(p))})`;
      const af = d.querySelector('.af'), a = eOut(R(u, 0, .6)); af.style.transform = `scale(${lerp(1.18, 1, a)})`; af.style.opacity = a;
      const lock = u > .72; af.querySelectorAll('i').forEach(i => { i.style.borderColor = lock ? C.orange : 'rgba(255,255,255,.85)'; });
      af.querySelector('b').style.opacity = lock ? 1 : 0;
    }
    if (k === 'design') {
      ls.forEach((l, j) => {
        const a = eOut(R(u, .04 + j * .055, .3 + j * .055)); l.style.opacity = a; l.style.transform = `translateY(${(1 - a) * .06}em)`;
        const f = R(u, .72, .86); l.style.color = j === n - 1 ? `rgba(255,122,0,${f})` : `rgba(255,255,255,${f})`;
        l.style.webkitTextStroke = `${Math.max(2, .01 * v.fs) * (1 - f)}px ${C.orange}`;
      });
      d.querySelectorAll('.gd').forEach((g, j) => { const a = eOut(R(u, j * .08, .45 + j * .08)); g.style.transform = `scaleX(${a})`; g.style.opacity = lerp(1, .4, R(u, .5, .9)); });
      const bb = d.querySelector('.bb'), pb = R(u, .38, .5); bb.style.opacity = pb; bb.style.transform = `scale(${lerp(.96, 1, eBack(pb))})`;
      const cm = eOut(R(u, .08, .62)), click = u > .64 && u < .72 ? .82 : 1;
      const dx = (1 - cm) * -CWd * .4, dy = (1 - cm) * CHt * .3;
      d.querySelector('.cur').style.transform = `translate(${dx}px,${dy}px) scale(${click})`; d.querySelector('.cur').style.opacity = R(u, .08, .2);
      d.querySelector('.tag').style.transform = `translate(${dx}px,${dy}px)`; d.querySelector('.tag').style.opacity = R(u, .08, .2);
    }
    if (k === 'write') {
      const per = .075, t0 = .06; let last = -1;
      ls.forEach((l, j) => { const on = u >= t0 + j * per; l.style.opacity = on ? 1 : 0; if (on) last = j; });
      const car = d.querySelector('.car'), lastEl = last >= 0 ? ls[last] : null;
      car.style.left = ((lastEl ? lastEl.offsetLeft + lastEl.offsetWidth : 0) + .01 * v.fs) + 'px';
      const typedAll = u >= t0 + (n - 1) * per; car.style.opacity = !typedAll ? 1 : (Math.floor((u - t0 - (n - 1) * per) / .28) % 2 ? 0 : 1);
      const sw = d.querySelector('.sw path'), ip = R(u, .56, .95); sw.style.strokeDashoffset = 1 - (ip < .5 ? 2 * ip * ip : 1 - Math.pow(-2 * ip + 2, 2) / 2); sw.style.opacity = ip > 0 ? 1 : 0;
    }
    if (k === 'record') {
      ls.forEach((l, j) => {
        const a = eBack(R(u, j * .04, j * .04 + .4)), ph = u - .4 - j * .05;
        const eq = ph > 0 ? .34 * Math.abs(Math.sin(ph * (8 + (j * 37) % 5 * 1.6))) : 0;
        l.style.transformOrigin = '50% 90%'; l.style.transform = `scaleY(${Math.max(.1, a) * (1 - eq)})`; l.style.opacity = cl(a * 3);
      });
      d.querySelectorAll('.wv i').forEach((b, j) => { const s = .18 + .82 * (.5 + .5 * Math.sin(t * 13.6 + j * .9)); b.style.transform = `scaleY(${s * R(u, 0, .3)})`; });
    }
    if (k === 'animate') {
      const p = eBack(R(u, .02, .55));
      wd.style.transform = `translateX(${lerp(-.8, 0, p)}em) rotate(${lerp(-5, 0, p)}deg)`; wd.style.opacity = R(u, .02, .12);
      d.querySelectorAll('.gh').forEach(g => {
        const kk = +g.dataset.g, q = eBack(R(u, .02 - kk * .06, .55 - kk * .06)), lag = R(u, .02, .55);
        g.style.transform = `translateX(${lerp(-.8, 0, q)}em) rotate(${lerp(-5, 0, q)}deg)`;
        g.style.opacity = lag <= 0 || lag >= 1 ? 0 : (.6 - kk * .14) * Math.min(1, lag * 8) * (1 - R(lag, .75, 1));
      });
      ls.forEach((l, j) => {
        const h = R(u, .6 + j * .045, 1.0 + j * .045); l.style.transformOrigin = '50% 100%';
        let sx = 1, sy = 1, ty = 0;
        if (h > 0 && h < 1) { if (h < .2) { const a = h / .2; sx = lerp(1, 1.08, a); sy = lerp(1, .86, a); } else if (h < .5) { const a = (h - .2) / .3; sx = lerp(1.08, .93, a); sy = lerp(.86, 1.1, a); ty = -.14 * Math.sin(a * Math.PI / 2); } else if (h < .8) { const a = (h - .5) / .3; sx = lerp(.93, 1.08, a); sy = lerp(1.1, .9, a); ty = -.14 * Math.cos(a * Math.PI / 2); } else { const a = (h - .8) / .2; sx = lerp(1.08, 1, a); sy = lerp(.9, 1, a); } }
        l.style.transform = `translateY(${ty}em) scale(${sx},${sy})`;
      });
      d.querySelector('.tl b').style.left = (100 * eBack(R(u, .02, .55))) + '%';
    }
  }

  function render(f) {
    const on = f >= 720 && f < 1292; root.style.display = on ? 'block' : 'none'; if (!on) return;
    const t = f / 60, seg0 = CFG.seg0, SL = CFG.segLen;
    // the card grows out of the hub, then hands over to the stack in Scene 5
    // the big card morphs (one continuous shape) into the top card of the Scene 5 deck: its rect and corner
    // radius tween to the deck card's rect while it washes to white, then the real deck card takes over in place
    const pe = A(f, 720, 48, 'move'), mo = A(f, 1260, 28, 'move'), T = STAGE.deckRect;
    root.style.opacity = pe;
    root.style.left = lerp(X, T[0], mo) + 'px'; root.style.top = lerp(Y, T[1], mo) + 'px';
    root.style.width = lerp(CWd, T[2], mo) + 'px'; root.style.height = lerp(CHt, T[3], mo) + 'px';
    root.style.borderRadius = lerp(48, 32, mo) + 'px';
    root.style.boxShadow = mo > 0 ? `0 ${lerp(30, 18, mo)}px ${lerp(70, 40, mo)}px rgba(0,90,189,${lerp(.28, .16, mo)}),inset 0 1.5px 0 rgba(255,255,255,.45)` : '';
    $('stgW').style.opacity = A(f, 1262, 16, 'move');
    root.style.transform = `scale(${lerp(.96, 1, pe)})`;
    const i = f < seg0 ? -1 : Math.min(5, Math.floor((f - seg0) / SL)), u = i < 0 ? 0 : (f - seg0 - i * SL) / 60;
    verbs.forEach((v, j) => { if (j !== i) v.d.style.visibility = 'hidden'; });
    if (i >= 0) {
      // the last word holds until the card hands over; then it leaves with the card
      perform(verbs[i], i === 5 ? Math.min(u, 2) : u, t);
    }
    imgs.forEach((im, j) => {
      if (j === i) cardImg(im, CMK[j], u);
      else if (j === i - 1) { im.style.opacity = 1; im.style.clipPath = 'none'; im.style.transform = 'none'; im.style.filter = 'saturate(.92) contrast(1.04)'; }
      else im.style.opacity = 0;
    });
    const ci = Math.max(0, i); $('stgN').textContent = `${pad(ci + 1)} / 06`; $('stgT').textContent = CFG.crafts[ci][2];
    const tp = $('stgTop'); tp.style.opacity = A(f, 768, 36); const cn = $('stgCount'); cn.style.opacity = A(f, 768, 36);
    if (WIDE) {
      const k = CMK[ci]; let live = '';
      if (i >= 0 && k === 'film') live = `TC 00:00:${pad(u)}:${pad((u % 1) * 24)}  `;
      if (i >= 0 && k === 'animate') live = `Frame ${pad(u * 12 % 48 + 1, 3)} / 048  `;
      if (i >= 0 && k === 'record') live = `● REC −${(6 + 9 * Math.abs(Math.sin(Math.floor(t * 9) * 12.9898) % 1)).toFixed(1)} dB  `;
      $('stgHud').textContent = live + (live ? HUD[k][0] : HUD[k].slice(0, 2).join('  ·  '));
    }
    const found = CFG.crafts.map((_, j) => seg0 + j * SL + 48).filter(c => f >= c).length;
    $('stgCn').textContent = found; cn.querySelector('i').style.background = found ? C.orange : C.grey; cn.querySelector('b').style.color = found === 6 ? C.orange : C.dark;
    // letterbox for FILM, flash for SHOOT, across the whole card
    const fb = i === 0 ? Math.min(eOut(R(u, 0, .2)), 1 - eIn(R(u, .9, 1.08))) : 0;
    root.querySelectorAll('#stgBars i').forEach(b => { b.style.transform = `scaleY(${fb})`; });
    $('stgFlash').style.opacity = i === 1 && u > .74 ? .7 * Math.exp(-(u - .74) * 7) : 0;
  }
  return {init, render, box: SG, deckRect: [0, 0, 240, 428]};
})();
