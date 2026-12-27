// The film's two people, Thoko and Tadala, drawn by one hand: smooth vector shapes,
// gradient skin and soft shading, no outlines. drawPerson() returns handles for the
// parts that animate (eyes, lids, brows, mouth). Units: the face is about 240 tall,
// centred on (0, 0); the caller positions and scales the returned group.
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  let uid = 0;
  function grad(defs, type, stops, attrs = {}) {
    const id = 'pg' + (++uid), g = mk(type === 'r' ? 'radialGradient' : 'linearGradient', Object.assign({id}, attrs), defs);
    stops.forEach(([o, c, op]) => mk('stop', {offset: o, 'stop-color': c, 'stop-opacity': op ?? 1}, g));
    return `url(#${id})`;
  }
  const SKIN = {light: '#9A6440', mid: '#7A4A2E', dark: '#5A331E', lip1: '#5C2724', lip2: '#86423A', blush: '#C9674F'};

  window.drawPerson = function (svg, o) {
    const defs = svg.querySelector('defs') || mk('defs', {}, svg);
    const g = mk('g', {}, o.parent || svg);
    const tx = o.turn || 0;                         // -1..1: shifts features for a three-quarter view
    const skin = grad(defs, 'r', [[0, SKIN.light], [.55, SKIN.mid], [1, SKIN.dark]], {cx: .4 - tx * .1, cy: .32, r: .8});
    const skinNeck = grad(defs, 'l', [[0, SKIN.dark], [1, SKIN.mid]], {x1: 0, y1: 0, x2: 0, y2: 1});
    // ---------- body ----------
    const body = mk('g', {}, g);
    if (o.outfit === 'overshirt') {
      mk('path', {d: 'M-40 88 L-46 168 L46 168 L40 88 Z', fill: skinNeck}, body);
      mk('path', {d: 'M-210 380 C-206 250 -150 178 -62 160 L62 160 C150 178 206 250 210 380 Z', fill: grad(defs, 'l', [[0, '#F59A78'], [1, '#D7664A']], {x1: 0, y1: 0, x2: .3, y2: 1})}, body);
      mk('path', {d: 'M-58 158 L0 250 L58 158 C30 148 -30 148 -58 158 Z', fill: '#FFF1E6'}, body);                   // tee
      mk('path', {d: 'M-60 158 L-14 248 L-42 254 L-100 180 Z', fill: '#E57A5B'}, body);                                  // collar flaps
      mk('path', {d: 'M60 158 L14 248 L42 254 L100 180 Z', fill: '#C95A40'}, body);
      mk('path', {d: 'M-156 260 C-146 320 -136 360 -132 380', fill: 'none', stroke: '#C25A40', 'stroke-width': 4, opacity: .6}, body);
      mk('path', {d: 'M156 260 C146 320 136 360 132 380', fill: 'none', stroke: '#B8503A', 'stroke-width': 4, opacity: .6}, body);
    } else {
      mk('path', {d: 'M-40 88 L-46 168 L46 168 L40 88 Z', fill: skinNeck}, body);
      mk('path', {d: 'M-210 380 C-206 250 -150 178 -62 160 C-30 182 30 182 62 160 C150 178 206 250 210 380 Z', fill: grad(defs, 'l', [[0, '#1C6BD0'], [1, '#004A9E']], {x1: 0, y1: 0, x2: .2, y2: 1})}, body);
      const bid = 'pb' + (++uid), bcp = mk('clipPath', {id: bid}, defs);
      mk('path', {d: 'M-210 380 C-206 250 -150 178 -62 160 C-30 182 30 182 62 160 C150 178 206 250 210 380 Z'}, bcp);
      const pat = mk('g', {opacity: .5, 'clip-path': `url(#${bid})`}, body);
      for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) mk('circle', {cx: -210 + i * 38 + (j % 2) * 19, cy: 200 + j * 38, r: 7, fill: 'none', stroke: '#FF9A3C', 'stroke-width': 4}, pat);
      mk('path', {d: 'M-62 160 C-30 182 30 182 62 160', fill: 'none', stroke: '#FF7A00', 'stroke-width': 8}, body);
    }
    mk('ellipse', {cx: 0, cy: 112, rx: 38, ry: 16, fill: SKIN.dark, opacity: .6}, body);                                // chin shadow
    // ---------- hair behind ----------
    if (o.hair === 'puff') {
      mk('ellipse', {cx: 0, cy: -40, rx: 104, ry: 112, fill: '#1A110D'}, g);
    }
    // ---------- ears ----------
    for (const sx of [-1, 1]) {
      const ex = sx * (80 - (sx === Math.sign(tx) ? 0 : 0)) + tx * 6;
      mk('ellipse', {cx: ex, cy: 2, rx: 14, ry: 23, fill: SKIN.mid}, g);
      mk('ellipse', {cx: ex + sx * 2, cy: 4, rx: 6, ry: 12, fill: SKIN.dark, opacity: .5}, g);
      if (o.earring === 'pearl') { mk('circle', {cx: ex, cy: 30, r: 8, fill: '#FFF8EE'}, g); mk('circle', {cx: ex - 2, cy: 28, r: 2.5, fill: '#fff'}, g); }
      else { mk('circle', {cx: ex, cy: 36, r: 13, fill: 'none', stroke: '#F0B44C', 'stroke-width': 4.5}, g); }
    }
    // ---------- face ----------
    const faceD = `M-80 -66 C-84 -6 ${-78 + tx * 6} 44 ${-56 + tx * 6} 78 C${-38 + tx * 6} 104 ${-18 + tx * 8} 118 ${tx * 10} 120 C${20 + tx * 8} 118 ${40 + tx * 4} 104 ${57 + tx * 2} 78 C78 44 84 -6 80 -66 C72 -128 -72 -128 -80 -66 Z`;
    mk('path', {d: faceD, fill: skin}, g);
    mk('path', {d: `M${tx > 0 ? -80 : 80} -40 C${tx > 0 ? -78 : 78} 20 ${tx > 0 ? -66 : 66} 60 ${tx > 0 ? -48 : 48} 86 C${tx > 0 ? -62 : 62} 50 ${tx > 0 ? -70 : 70} 0 ${tx > 0 ? -80 : 80} -40 Z`, fill: SKIN.dark, opacity: .35}, g); // far-cheek shade
    const fx = tx * 14;                              // feature shift
    for (const sx of [-1, 1]) mk('ellipse', {cx: fx + sx * 48, cy: 34, rx: 20, ry: 12, fill: SKIN.blush, opacity: .22}, g);
    // nose
    mk('path', {d: `M${fx - 6} 0 C${fx - 10} 12 ${fx - 14} 20 ${fx - 14} 26 C${fx - 8} 24 ${fx - 6} 14 ${fx - 6} 0 Z`, fill: SKIN.dark, opacity: .35}, g);
    mk('path', {d: `M${fx - 16} 28 C${fx - 12} 36 ${fx + 12} 36 ${fx + 16} 28`, fill: 'none', stroke: SKIN.dark, 'stroke-width': 4.5, 'stroke-linecap': 'round'}, g);
    mk('ellipse', {cx: fx + 2, cy: 24, rx: 8, ry: 5, fill: SKIN.light, opacity: .55}, g);
    // eyes
    const eyes = [-1, 1].map(sx => {
      const ex = fx + sx * 34, ey = -6, eg = mk('g', {transform: `translate(${ex} ${ey})`}, g);
      const cid = 'pe' + (++uid), cp = mk('clipPath', {id: cid}, defs);
      const almond = 'M-21 1 C-13 -11 11 -12 21 -2 C11 8 -11 9 -21 1 Z';
      mk('path', {d: almond}, cp);
      mk('path', {d: almond, fill: '#FBF6EF'}, eg);
      const inner = mk('g', {'clip-path': `url(#${cid})`}, eg);
      const iris = mk('g', {}, inner);
      mk('circle', {cx: 2, cy: 0, r: 9.5, fill: '#3E2517'}, iris); mk('circle', {cx: 2, cy: 0, r: 4.5, fill: '#0D0806'}, iris); mk('circle', {cx: 5.5, cy: -3.5, r: 2.6, fill: '#fff'}, iris);
      const lid = mk('rect', {x: -24, y: -14, width: 48, height: 0, fill: SKIN.mid}, inner);
      const lash = mk('path', {d: `M-23 2 C-13 -13 12 -14 23 -3 L${sx * 27} -8`, fill: 'none', stroke: '#140C08', 'stroke-width': 4.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, eg);
      mk('path', {d: 'M-16 6 C-6 10 8 10 16 5', fill: 'none', stroke: SKIN.dark, 'stroke-width': 2, opacity: .5}, eg);
      return {g: eg, iris, lid, lash, ex, ey};
    });
    // brows (filled, shaped)
    const brows = [-1, 1].map(sx => {
      const b = mk('g', {transform: `translate(${fx + sx * 34} -40)`}, g);
      mk('path', {d: sx < 0 ? 'M22 2 C10 -8 -10 -10 -26 2 C-12 -3 6 -2 22 6 Z' : 'M-22 2 C-10 -8 10 -10 26 2 C12 -3 -6 -2 -22 6 Z', fill: '#1A110D'}, b);
      return {g: b, sx};
    });
    // mouth
    const upper = mk('path', {fill: SKIN.lip1}, g), lower = mk('path', {fill: SKIN.lip2}, g), shine = mk('ellipse', {cx: fx + 6, cy: 64, rx: 9, ry: 3, fill: '#fff', opacity: .25}, g);
    function mouth(smile) {                       // smile: 1 happy, 0 neutral, -1 worried
      const c = -6 * smile, m = fx;
      upper.setAttribute('d', `M${m - 30} ${54 + c} C${m - 18} ${42} ${m - 6} ${43} ${m} ${47} C${m + 6} ${43} ${m + 18} ${42} ${m + 30} ${54 + c} C${m + 14} ${57 + smile * 3} ${m - 14} ${57 + smile * 3} ${m - 30} ${54 + c} Z`);
      lower.setAttribute('d', `M${m - 27} ${55 + c} C${m - 14} ${72 + smile * 4} ${m + 14} ${72 + smile * 4} ${m + 27} ${55 + c} C${m + 12} ${59 + smile * 3} ${m - 12} ${59 + smile * 3} ${m - 27} ${55 + c} Z`);
    }
    mouth(o.smile ?? .4);
    // ---------- hair in front ----------
    const hairG = mk('g', {}, g);
    if (o.hair === 'puff') {
      const r = (s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(17);
      for (let i = 0; i < 34; i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 70; mk('circle', {cx: 14 + Math.cos(a) * rr * 1.1, cy: -150 + Math.sin(a) * rr * .8, r: 22 + r() * 16, fill: r() < .5 ? '#1A110D' : '#26180F'}, hairG); }
      for (let i = 0; i < 9; i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 55; const x = 14 + Math.cos(a) * rr, y = -150 + Math.sin(a) * rr * .8; mk('path', {d: `M${x - 10} ${y} a10 10 0 0 1 18 -4`, fill: 'none', stroke: '#5A3E30', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: .55}, hairG); }
      mk('path', {d: 'M-86 -52 C-90 -118 -30 -146 16 -140 C64 -134 92 -104 86 -50 C72 -86 44 -98 10 -98 C-30 -96 -66 -84 -86 -52 Z', fill: '#1A110D'}, hairG);
      mk('path', {d: 'M-30 -126 C0 -136 40 -130 64 -112', fill: 'none', stroke: '#4A3226', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: .8}, hairG);
      for (const [x, y, rr] of [[-90, -36, 20], [-94, -10, 17], [-90, 14, 14], [90, -34, 19], [93, -10, 15]]) mk('circle', {cx: x, cy: y, r: rr, fill: '#1A110D'}, hairG);
    } else if (o.hair === 'wrap') {
      const wrapFill = grad(defs, 'l', [[0, '#FF9A3C'], [1, '#E06A00']], {x1: 0, y1: 0, x2: 1, y2: 1});
      const wid = 'pw' + (++uid), wcp = mk('clipPath', {id: wid}, defs);
      const wd = 'M-92 -44 C-118 -150 -30 -206 36 -194 C116 -180 128 -96 94 -44 C62 -84 -58 -86 -92 -44 Z';
      mk('path', {d: wd}, wcp);
      mk('path', {d: wd, fill: wrapFill}, hairG);
      const pg = mk('g', {'clip-path': `url(#${wid})`}, hairG);
      for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) mk('circle', {cx: -104 + i * 28 + (j % 2) * 14, cy: -196 + j * 26, r: 6, fill: 'none', stroke: '#0B4FA8', 'stroke-width': 3.5, opacity: .8}, pg);
      mk('path', {d: 'M-80 -60 C-40 -96 50 -98 86 -58', fill: 'none', stroke: '#B85600', 'stroke-width': 8, opacity: .7}, hairG);
      mk('ellipse', {cx: 74, cy: -176, rx: 40, ry: 26, fill: '#FF8A1E', transform: 'rotate(-30 74 -176)'}, hairG);           // knot
      mk('ellipse', {cx: 98, cy: -150, rx: 26, ry: 16, fill: '#E06A00', transform: 'rotate(30 98 -150)'}, hairG);
      for (const sx of [-1, 1]) mk('path', {d: `M${sx * 80} -50 C${sx * 84} -30 ${sx * 82} -14 ${sx * 76} -4 L${sx * 70} -40 Z`, fill: '#1A110D'}, hairG);
    }
    // ---------- glasses ----------
    if (o.glasses) {
      const gl = mk('g', {}, g);
      for (const e of eyes) {
        mk('rect', {x: e.ex - 29, y: e.ey - 22, width: 58, height: 42, rx: 19, fill: '#EAF2FF', 'fill-opacity': .1, stroke: '#1B1626', 'stroke-width': 4.5}, gl);
        mk('path', {d: `M${e.ex - 18} ${e.ey - 14} L${e.ex - 4} ${e.ey - 18}`, stroke: '#fff', 'stroke-width': 3, opacity: .45, 'stroke-linecap': 'round'}, gl);
      }
      mk('path', {d: `M${eyes[0].ex + 29} ${eyes[0].ey - 4} C${fx - 2} ${eyes[0].ey - 10} ${fx + 2} ${eyes[0].ey - 10} ${eyes[1].ex - 29} ${eyes[1].ey - 4}`, fill: 'none', stroke: '#1B1626', 'stroke-width': 4}, gl);
      for (const e of eyes) mk('path', {d: `M${e.ex + Math.sign(e.ex - fx) * 29} ${e.ey - 6} L${Math.sign(e.ex - fx) * 80 + tx * 6} ${e.ey - 4}`, stroke: '#1B1626', 'stroke-width': 4}, gl);
    }
    // ---------- screen / phone light ----------
    const glow = mk('path', {d: faceD, fill: grad(defs, 'l', [[0, '#9CC3EE', 0], [1, '#9CC3EE', .35]], {x1: 0, y1: 0, x2: 0, y2: 1}), opacity: o.glow ?? 0}, g);
    return {
      g, mouth, glow,
      set({blink = 0, tired = 0, look = [0, 0], brow = 0, smile}) {
        eyes.forEach(e => { e.lid.setAttribute('height', Math.max(blink * 26, tired * 11)); e.iris.setAttribute('transform', `translate(${look[0]} ${look[1]})`); });
        brows.forEach(b => b.g.setAttribute('transform', `translate(${fx + b.sx * 34} ${-40 - brow * 6 + tired * 3}) rotate(${b.sx * (tired * 9 - brow * 4)})`));
        if (smile !== undefined) mouth(smile);
      },
    };
  };
})();
