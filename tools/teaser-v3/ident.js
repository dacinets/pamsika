// Pamsika signature end card ("the rise"). Reusable ident: IDENT.mount(el) once, IDENT.render(L) with L = frames since the ident started (60 fps).
// Story: one point of Blue light rises from below and lands as the logo's arrow; the landing sends out a ring and the wordmark
// opens outward from that point; a glint crosses it; the tagline steps in, "business." last. The logo is never distorted:
// every piece keeps its drawn shape and arrives in place. Sound cues for the same frames are listed in audio.py ("ident").
// Needs window.LOCKUP (lockup.js) and the easing helpers A / lerp / E from film.js.
window.IDENT = (() => {
  const NS = 'http://www.w3.org/2000/svg', LK = window.LOCKUP, [vx, vy, vw, vh] = LK.vb;
  const AX = 1120, AY = 62;                         // centre of the arrow in lockup units
  const CUE = {streak: 0, land: 24, open: 26, glint: 66, tag: [72, 80, 88], settle: 120};
  let el, svg, wm, wmClip, arrow, ring, ring2, streak, glint, tags, glow;
  const mk = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  function mount(host) {
    el = host; el.innerHTML = '';
    svg = mk('svg', {viewBox: LK.vb.join(' '), width: '100%', style: 'overflow:visible;display:block'}); el.appendChild(svg);
    const defs = mk('defs', {}, svg);
    wmClip = mk('rect', {x: AX, y: vy - 40, width: 0, height: vh + 80}, mk('clipPath', {id: 'idWmClip'}, defs));
    const sg = mk('linearGradient', {id: 'idStreak', x1: 0, y1: 0, x2: 0, y2: 1}, defs);
    mk('stop', {offset: 0, 'stop-color': '#FFFFFF', 'stop-opacity': 1}, sg); mk('stop', {offset: .12, 'stop-color': '#669CD7', 'stop-opacity': .9}, sg); mk('stop', {offset: 1, 'stop-color': '#005ABD', 'stop-opacity': 0}, sg);
    const gg = mk('linearGradient', {id: 'idGlint', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 0, y2: 0}, defs);
    [[0, 0], [.5, .9], [1, 0]].forEach(([o, a]) => mk('stop', {offset: o, 'stop-color': '#FFFFFF', 'stop-opacity': a}, gg));
    const rg = mk('radialGradient', {id: 'idGlow'}, defs);
    mk('stop', {offset: 0, 'stop-color': '#669CD7', 'stop-opacity': .9}, rg); mk('stop', {offset: .35, 'stop-color': '#005ABD', 'stop-opacity': .45}, rg); mk('stop', {offset: 1, 'stop-color': '#005ABD', 'stop-opacity': 0}, rg);
    glow = mk('ellipse', {cx: AX, cy: AY, rx: 420, ry: 300, fill: 'url(#idGlow)', opacity: 0}, svg);
    streak = mk('rect', {x: AX - 7, y: AY, width: 14, height: 0, rx: 7, fill: 'url(#idStreak)', style: 'filter:drop-shadow(0 0 14px #669CD7) drop-shadow(0 0 4px #fff)'}, svg);
    ring = mk('circle', {cx: AX, cy: AY, r: 0, fill: 'none', stroke: '#FFFFFF'}, svg);
    ring2 = mk('circle', {cx: AX, cy: AY, r: 0, fill: 'none', stroke: '#669CD7'}, svg);
    wm = mk('g', {'clip-path': 'url(#idWmClip)'}, svg);
    const P = LK.paths, path = (p, g, fill) => mk('path', {d: p.d, fill: fill || p.fill, 'fill-rule': 'evenodd'}, g);
    path(P[0], wm); path(P[2], wm);
    glint = mk('g', {opacity: 0, style: 'filter:drop-shadow(0 0 10px rgba(255,255,255,.85)) drop-shadow(0 0 26px rgba(102,156,215,.7))'}, wm); path(P[0], glint, 'url(#idGlint)'); path(P[2], glint, 'url(#idGlint)');
    arrow = mk('g', {}, svg); path(P[1], arrow);
    tags = [3, 4, 5].map(i => { const g = mk('g', {}, svg); path(P[i], g); return g; });
  }
  // L: frames since the ident started. Returns nothing; pure function of L.
  function render(L) {
    if (!el) return;
    // 1. the rise: a point of light travels up from below the frame and brakes into the arrow's place
    const r = A(L, CUE.streak, 26, 'move'), head = lerp(AY + 1100, AY, r);
    const tail = lerp(520, 60, A(L, 12, 16, 'enter'));
    streak.setAttribute('y', head); streak.setAttribute('height', tail * (L < CUE.land + 2 ? 1 : 1 - A(L, CUE.land, 10)));
    streak.setAttribute('opacity', L < 0 ? 0 : A(L, 0, 4) * (1 - A(L, CUE.land, 12)));
    // 2. the landing: the arrow appears at the head of the light with a small settle; a soft bloom and two rings go out
    const ae = A(L, CUE.land - 4, 22, 'settle'), ao = A(L, CUE.land - 4, 6);
    arrow.setAttribute('opacity', ao);
    arrow.setAttribute('transform', `translate(${AX} ${AY + 34 * (1 - A(L, CUE.land - 4, 18, 'enter'))}) scale(${lerp(.55, 1, ae)}) translate(${-AX} ${-AY})`);
    arrow.style.filter = `drop-shadow(0 0 ${lerp(0, 22, ao) * (1 - A(L, CUE.land, 40, 'enter'))}px #669CD7)`;
    glow.setAttribute('opacity', .9 * A(L, CUE.land - 6, 8) * (1 - A(L, CUE.land + 4, 70, 'enter')) + .18 * A(L, CUE.land + 30, 60));
    const r1 = A(L, CUE.land, 40, 'enter'), r2 = A(L, CUE.land + 6, 48, 'enter');
    ring.setAttribute('r', lerp(30, 560, r1)); ring.setAttribute('stroke-width', lerp(6, .5, r1)); ring.setAttribute('opacity', L < CUE.land ? 0 : .55 * (1 - r1));
    ring2.setAttribute('r', lerp(30, 860, r2)); ring2.setAttribute('stroke-width', lerp(4, .5, r2)); ring2.setAttribute('opacity', L < CUE.land + 6 ? 0 : .35 * (1 - r2));
    // 3. the wordmark opens outward from the arrow, sharpening as it comes
    const o = A(L, CUE.open, 40, 'enter');
    wmClip.setAttribute('x', lerp(AX, vx - 20, o)); wmClip.setAttribute('width', lerp(0, vw + 40, o));
    wm.setAttribute('transform', `translate(0 ${10 * (1 - o)})`);
    wm.style.filter = o < 1 ? `blur(${6 * (1 - o)}px)` : 'none';
    // 4. a glint crosses the letters, left to right, once
    const gl = A(L, CUE.glint, 50, 'move');
    glint.setAttribute('opacity', L < CUE.glint ? 0 : .75 * Math.sin(Math.PI * gl));
    glint.querySelectorAll('path').forEach(p => p.setAttribute('transform', '')); glint.setAttribute('transform', '');
    const gx = lerp(-300, 1800, gl), G = $('idGlint'); G.setAttribute('x1', gx - 150); G.setAttribute('y1', 330); G.setAttribute('x2', gx + 150); G.setAttribute('y2', 130);
    // 5. the tagline steps in word group by word group, "business." last
    tags.forEach((g, i) => { const t = A(L, CUE.tag[i], 24, 'enter'); g.setAttribute('opacity', t); g.setAttribute('transform', `translate(0 ${22 * (1 - t)})`); });
    // whole lockup: arrives a touch small and keeps a slow push to the last frame
    el.style.transform = `scale(${lerp(.985, 1, A(L, CUE.land, 90, 'camera')) * lerp(1, 1.018, A(L, CUE.settle, 160, 'lin'))})`;
  }
  return {mount, render, CUE};
})();
