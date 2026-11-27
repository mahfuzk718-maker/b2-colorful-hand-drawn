/* B2 Colorful Hand-Drawn - style-test drawing kit (v0.1).
 * Static SVG primitives only: hand-drawn strokes, offset colour fills,
 * paper texture, the "Pip" stick figure, and a small prop set.
 * Not an animation engine. All visual constants come from b2-tokens.json
 * (injected as window.B2_TOKENS by render-style-test.mjs). */
(function (global) {
  const NS = 'http://www.w3.org/2000/svg';
  const f = (n) => Math.round(n * 10) / 10;
  const rad = (d) => (d * Math.PI) / 180;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Catmull-Rom through points -> smooth cubic path
  function crPath(p, close) {
    if (p.length < 2) return '';
    let d = `M${f(p[0][0])},${f(p[0][1])}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ` +
           `${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
    }
    return close ? d + ' Z' : d;
  }

  function ellipsePts(cx, cy, rx, ry, a0 = 0, sweep = Math.PI * 2, n = 24) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (sweep * i) / n;
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return pts;
  }

  function roundRectPts(x, y, w, h, r) {
    const pts = [];
    const corner = (cx, cy, a0) => {
      for (let i = 0; i <= 4; i++) {
        const a = a0 + (Math.PI / 2) * (i / 4);
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
    };
    corner(x + w - r, y + r, -Math.PI / 2);
    corner(x + w - r, y + h - r, 0);
    corner(x + r, y + h - r, Math.PI / 2);
    corner(x + r, y + r, Math.PI);
    return pts;
  }

  class Pen {
    constructor(parent, T, seed = 7) {
      this.g = parent; this.T = T; this.rand = mulberry32(seed);
    }
    r(a = 1) { return (this.rand() * 2 - 1) * a; }

    el(tag, attrs = {}, parent = this.g) {
      const e = document.createElementNS(NS, tag);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      parent.appendChild(e);
      return e;
    }
    group(attrs = {}) { return this.el('g', attrs); }
    into(g) { const p = new Pen(g, this.T); p.rand = this.rand; return p; }

    // densify + perpendicular jitter
    rough(points, jitter, closed) {
      const pts = closed ? [...points, points[0]] : points;
      const out = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
        const len = Math.hypot(x2 - x1, y2 - y1) || 1;
        const n = Math.max(1, Math.round(len / 36));
        const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
        for (let k = 0; k < n; k++) {
          const t = k / n, d = this.r(jitter);
          out.push([x1 + (x2 - x1) * t + nx * d, y1 + (y2 - y1) * t + ny * d]);
        }
      }
      const last = pts[pts.length - 1];
      out.push([last[0] + this.r(jitter * 0.6), last[1] + this.r(jitter * 0.6)]);
      return out;
    }

    // Hand-drawn stroke: main pass + lighter second pass
    stroke(points, o = {}) {
      const L = this.T.line;
      const w = o.w ?? L.propMajor, c = o.color ?? this.T.color.ink.line;
      const j = o.jitter ?? L.jitter.prop;
      const base = { fill: 'none', stroke: c, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      const p1 = o.exact ? points : this.rough(points, j, o.closed);
      this.el('path', { ...base, d: crPath(p1), 'stroke-width': w, opacity: o.opacity ?? 1 }, o.parent || this.g);
      if (L.doubleStroke.enabled && o.double !== false) {
        const off = L.doubleStroke.secondPassOffset;
        const p2 = this.rough(points, j * 1.3, o.closed).map(([x, y]) => [x + this.r(off), y + this.r(off)]);
        this.el('path', { ...base, d: crPath(p2), 'stroke-width': w * 0.55,
          opacity: (o.opacity ?? 1) * L.doubleStroke.secondPassOpacity }, o.parent || this.g);
      }
    }

    // Colour fill, slightly misregistered from the outline
    fill(points, color, o = {}) {
      const m = this.T.line.fillMisregistration;
      const dx = o.dx ?? m.dx * (this.rand() > 0.5 ? 1 : -1) * 0.8;
      const dy = o.dy ?? m.dy * 0.8;
      const p = this.rough(points, o.jitter ?? 2.2, true).map(([x, y]) => [x + dx, y + dy]);
      this.el('path', { d: crPath(p, true), fill: color, opacity: o.opacity ?? 0.95,
        filter: o.filter ?? 'url(#crayon)' }, o.parent || this.g);
    }

    shape(points, o = {}) {
      if (o.fill) this.fill(points, o.fill, o);
      if (o.stroke !== false) this.stroke(points, { ...o, closed: true });
    }

    circle(cx, cy, rx, ry = rx, o = {}) {
      if (o.fill) this.fill(ellipsePts(cx, cy, rx, ry), o.fill, o);
      if (o.stroke === false) return;
      const a0 = this.rand() * Math.PI * 2;
      const pts = ellipsePts(cx, cy, rx, ry, a0, Math.PI * 2 + (this.T.line.circleOvershootRad), 26)
        .map(([x, y], i) => [x + this.r(rx * 0.015 + 0.5), y + this.r(ry * 0.015 + 0.5)]);
      this.stroke(pts, { ...o, exact: true, double: o.double });
    }

    curve(points, o = {}) { this.stroke(points, { jitter: 0.8, ...o }); }

    wash(points, color, opacity = 0.6) {
      const p = this.rough(points, 10, true);
      this.el('path', { d: crPath(p, true), fill: color, opacity, filter: 'url(#wash)' });
    }

    text(x, y, str, o = {}) {
      const t = this.el('text', {
        x, y, 'font-family': o.font ?? 'Caveat', 'font-size': o.size ?? 48,
        'font-weight': o.weight ?? 700, fill: o.color ?? this.T.color.ink.line,
        'text-anchor': o.anchor ?? 'start', 'dominant-baseline': o.baseline ?? 'alphabetic',
        transform: o.rotate ? `rotate(${o.rotate} ${x} ${y})` : '',
      }, o.parent || this.g);
      t.textContent = str;
      return t;
    }

    arrow(points, o = {}) {
      this.curve(points, { w: this.T.line.annotation, ...o });
      const [a, b] = [points[points.length - 2], points[points.length - 1]];
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), s = o.head ?? 22;
      for (const d of [-0.5, 0.5]) {
        this.stroke([b, [b[0] - Math.cos(ang + d) * s, b[1] - Math.sin(ang + d) * s]],
          { w: this.T.line.annotation, jitter: 0.5, double: false });
      }
    }

    sparkle(cx, cy, s, color) {
      const c = color ?? this.T.color.accent.mustard;
      for (const a of [0, 45, 90, 135]) {
        const k = a % 90 ? 0.55 : 1, dx = Math.cos(rad(a)) * s * k, dy = Math.sin(rad(a)) * s * k;
        this.stroke([[cx - dx, cy - dy], [cx + dx, cy + dy]], { w: 3, color: c, jitter: 0.4, double: false });
      }
    }
  }

  // ---------- Paper ----------
  function defs(svg, T, W, H) {
    const P = T.paper, pc = T.color.paper;
    const d = document.createElementNS(NS, 'defs');
    d.innerHTML = `
      <filter id="grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="${P.grain.baseFrequency}" numOctaves="${P.grain.octaves}" seed="4" stitchTiles="stitch"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.28  0 0 0 0 0.18  1.9 0 0 0 -0.75"/>
      </filter>
      <filter id="mottle" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="${P.mottle.baseFrequency}" numOctaves="${P.mottle.octaves}" seed="9"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.42  0 0 0 0 0.25  2.2 0 0 0 -0.9"/>
      </filter>
      <filter id="crayon" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="2" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G" result="d"/>
        <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="1" seed="5" result="g"/>
        <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.35" result="ga"/>
        <feComposite in="d" in2="ga" operator="in"/>
      </filter>
      <filter id="wash" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" seed="11" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="22" xChannelSelector="R" yChannelSelector="G"/>
        <feGaussianBlur stdDeviation="0.8"/>
      </filter>
      <radialGradient id="vignette" cx="50%" cy="48%" r="75%">
        <stop offset="62%" stop-color="${pc.fiber}" stop-opacity="0"/>
        <stop offset="100%" stop-color="${pc.fiber}" stop-opacity="${P.vignette.opacity}"/>
      </radialGradient>`;
    svg.appendChild(d);
  }

  function paperBase(pen, W, H) {
    const T = pen.T;
    pen.el('rect', { x: 0, y: 0, width: W, height: H, fill: T.paper.base });
    pen.el('rect', { x: 0, y: 0, width: W, height: H, filter: 'url(#mottle)', opacity: T.paper.mottle.opacity * 2.2 });
  }

  function paperTop(pen, W, H) {
    const T = pen.T;
    const g = pen.group({ style: 'mix-blend-mode:multiply' });
    pen.el('rect', { x: 0, y: 0, width: W, height: H, filter: 'url(#grain)', opacity: T.paper.grain.opacity * 3 }, g);
    const n = Math.round((W * H) / 1e6 * T.paper.fibers.countPerMegapixel);
    const fp = pen.into(g);
    for (let i = 0; i < n; i++) {
      const x = pen.rand() * W, y = pen.rand() * H, a = pen.rand() * Math.PI, l = 6 + pen.rand() * 16;
      fp.el('path', {
        d: `M${f(x)},${f(y)} q${f(Math.cos(a) * l * 0.5 + pen.r(3))},${f(Math.sin(a) * l * 0.5 + pen.r(3))} ${f(Math.cos(a) * l)},${f(Math.sin(a) * l)}`,
        stroke: T.color.paper.fiber, 'stroke-width': 0.9, fill: 'none', opacity: T.paper.fibers.opacity,
      });
    }
    pen.el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#vignette)' }, g);
  }

  // ---------- Pip (stick figure) ----------
  const EXPR = {
    happy:      { brows: [[-4, 0], [4, 0]], browCurve: -0.35, mouth: 'smile', eye: 'dot' },
    curious:    { brows: [[-10, 0], [2, 0]], browCurve: -0.3, mouth: 'smallSmile', eye: 'dot', lookY: -0.05 },
    surprised:  { brows: [[-14, 0], [-14, 0]], browCurve: -0.5, mouth: 'o', eye: 'big' },
    thinking:   { brows: [[-6, 10], [2, -10]], browCurve: 0, mouth: 'flat', eye: 'dot', lookX: 0.25, lookY: -0.2 },
    sad:        { brows: [[2, -14], [2, 14]], browCurve: 0.1, mouth: 'frown', eye: 'dot', lookY: 0.12 },
    determined: { brows: [[4, 14], [4, -14]], browCurve: 0, mouth: 'firm', eye: 'dot' },
    laughing:   { brows: [[-8, 0], [-8, 0]], browCurve: -0.4, mouth: 'open', eye: 'closed' },
  };

  function face(pen, hc, R, dir, exprName, o = {}) {
    const T = pen.T, ink = T.color.ink.line, E = EXPR[exprName] || EXPR.happy;
    const fx = hc[0] + dir * 0.2 * R, fy = hc[1];
    const lx = (E.lookX || 0) * R * dir, ly = (E.lookY || 0) * R;
    const eyes = [[fx - 0.33 * R, fy - 0.04 * R], [fx + 0.33 * R, fy - 0.04 * R]];
    const er = 0.09 * R * (E.eye === 'big' ? 1.35 : 1);
    eyes.forEach(([x, y], i) => {
      if (E.eye === 'closed') {
        pen.curve([[x - 0.12 * R, y + 0.03 * R], [x, y - 0.08 * R], [x + 0.12 * R, y + 0.03 * R]], { w: 4, double: false, jitter: 0.3 });
      } else {
        pen.el('ellipse', { cx: f(x + lx), cy: f(y + ly), rx: f(er), ry: f(er * 1.15), fill: ink });
      }
      // brows: [lift px, tilt deg] per eye
      const [lift, tilt] = E.brows[i];
      const bx = x, by = y - 0.3 * R + lift * (R / 46), bw = 0.16 * R, t = rad(tilt);
      const p0 = [bx - Math.cos(t) * bw, by - Math.sin(t) * bw], p2 = [bx + Math.cos(t) * bw, by + Math.sin(t) * bw];
      const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2 + E.browCurve * 0.2 * R];
      pen.curve([p0, p1, p2], { w: 3.6, double: false, jitter: 0.2 });
    });
    // cheeks
    if (o.cheeks !== false) {
      eyes.forEach(([x, y]) => pen.el('ellipse', { cx: f(x + dir * 0.04 * R), cy: f(y + 0.27 * R), rx: f(0.13 * R), ry: f(0.075 * R),
        fill: T.color.accent.blush, opacity: 0.55 }));
    }
    const mx = fx, my = fy + 0.36 * R, mw = 0.17 * R;
    const M = {
      smile:      () => pen.curve([[mx - mw, my - 0.03 * R], [mx, my + 0.1 * R], [mx + mw, my - 0.03 * R]], { w: 3.8, double: false, jitter: 0.2 }),
      smallSmile: () => pen.curve([[mx - mw * 0.6, my], [mx, my + 0.05 * R], [mx + mw * 0.6, my - 0.02 * R]], { w: 3.6, double: false, jitter: 0.2 }),
      flat:       () => pen.curve([[mx - mw * 0.6, my + 0.02 * R], [mx + mw * 0.6, my - 0.03 * R]], { w: 3.6, double: false, jitter: 0.2 }),
      frown:      () => pen.curve([[mx - mw * 0.7, my + 0.06 * R], [mx, my - 0.03 * R], [mx + mw * 0.7, my + 0.06 * R]], { w: 3.6, double: false, jitter: 0.2 }),
      firm:       () => pen.curve([[mx - mw * 0.8, my], [mx + mw * 0.8, my]], { w: 4.2, double: false, jitter: 0.2 }),
      o:          () => pen.circle(mx, my + 0.02 * R, 0.08 * R, 0.1 * R, { w: 3.4, fill: ink, double: false, filter: 'none', dx: 0, dy: 0 }),
      open:       () => pen.shape([[mx - mw * 1.1, my - 0.04 * R], [mx + mw * 1.1, my - 0.04 * R], [mx + mw * 0.6, my + 0.13 * R], [mx - mw * 0.6, my + 0.13 * R]],
                    { w: 3.4, fill: T.color.accent.tomato, jitter: 0.3, double: false, dx: 0, dy: 0 }),
    };
    (M[E.mouth] || M.smile)();
  }

  function head(pen, hc, R, dir, expr, o = {}) {
    const T = pen.T, w = T.line.character;
    pen.circle(hc[0], hc[1], R, R * 1.02, { w, fill: T.color.paper.ivory, jitter: T.line.jitter.character, dx: 0, dy: 0, filter: 'none' });
    // hair tuft: three curls on top, toward the back of the head
    const bx = hc[0] - dir * 0.25 * R, by = hc[1] - R * 0.98;
    for (let i = 0; i < 3; i++) {
      const sx = bx + dir * (i - 1) * 0.16 * R;
      pen.curve([[sx, by + 0.03 * R], [sx - dir * 0.06 * R, by - 0.2 * R], [sx + dir * 0.1 * R, by - 0.3 * R]], { w: 4, double: false, jitter: 0.3 });
    }
    face(pen, hc, R, dir, expr, o);
  }

  /* pose angles (deg): 0 = straight down, +90 = screen right, 180 = up */
  function pip(pen, o) {
    const T = pen.T, C = T.character.proportionsH, Hd = o.H, R = Hd / 2, dir = o.dir ?? 1;
    const w = T.line.character, j = T.line.jitter.character, ink = T.color.ink.line;
    const P = Object.assign({
      lean: 0, tilt: 0,
      armL: [-18, -8], armR: [18, 8],
      legL: [-7, -2], legR: [7, 2], expr: 'happy', holding: null,
    }, o.pose || {});
    const v = (a) => [Math.sin(rad(a)), Math.cos(rad(a))];
    const seg = (p, a, len) => [p[0] + v(a)[0] * len, p[1] + v(a)[1] * len];
    const legH = (l) => Math.cos(rad(l[0])) * C.thigh * Hd + Math.cos(rad(l[1])) * C.shin * Hd;
    const hip = [o.x, o.ground - Math.max(legH(P.legL), legH(P.legR)) - 0.07 * Hd];
    const up = [Math.sin(rad(P.lean)), -Math.cos(rad(P.lean))];
    const neckBase = [hip[0] + up[0] * C.torso * Hd, hip[1] + up[1] * C.torso * Hd];
    const ta = rad(P.lean + P.tilt);
    const hc = [neckBase[0] + Math.sin(ta) * (C.neck * Hd + R), neckBase[1] - Math.cos(ta) * (C.neck * Hd + R)];
    const sh = [neckBase[0] - up[0] * 0.14 * Hd, neckBase[1] - up[1] * 0.14 * Hd];

    const limb = (start, ang, l1, l2) => {
      const k = seg(start, ang[0], l1), e = seg(k, ang[1], l2);
      pen.stroke([start, k, e], { w, jitter: j });
      return e;
    };
    // legs + shoes
    [P.legL, P.legR].forEach((l) => {
      const foot = limb(hip, l, C.thigh * Hd, C.shin * Hd);
      pen.fill(ellipsePts(foot[0] + dir * 0.1 * Hd, foot[1] + 0.02 * Hd, C.foot * Hd * 0.55, 0.085 * Hd), ink, { dx: 0, dy: 0, jitter: 0.6, filter: 'none', opacity: 1 });
    });
    // torso (slight organic bend)
    const mid = [(hip[0] + neckBase[0]) / 2 - up[1] * 0.04 * Hd * dir, (hip[1] + neckBase[1]) / 2];
    pen.stroke([hip, mid, neckBase], { w, jitter: j * 0.6 });
    // arms (back arm first)
    const hands = [];
    const arms = dir > 0 ? [P.armL, P.armR] : [P.armR, P.armL];
    arms.forEach((a) => hands.push(limb(sh, a, C.upperArm * Hd, C.forearm * Hd)));
    // signature teal scarf
    const sc = T.color.accent.teal;
    pen.shape(roundRectPts(neckBase[0] - 0.36 * R, neckBase[1] - 0.1 * Hd, 0.72 * R, 0.17 * Hd, 0.07 * Hd),
      { fill: sc, w: 3.4, jitter: 0.5, dx: 1, dy: 1 });
    const tx = neckBase[0] - dir * 0.18 * R, ty = neckBase[1] + 0.05 * Hd;
    pen.shape([[tx - 0.09 * Hd, ty], [tx + 0.07 * Hd, ty], [tx - dir * 0.06 * Hd + 0.04 * Hd, ty + 0.42 * Hd], [tx - dir * 0.06 * Hd - 0.1 * Hd, ty + 0.38 * Hd]],
      { fill: sc, w: 3.4, jitter: 0.5, dx: 1, dy: 1 });
    // held prop sits under the hand
    if (P.holding === 'mug') {
      const hnd = dir > 0 ? hands[1] : hands[1];
      props.mug(pen, hnd[0] + dir * 0.16 * Hd, hnd[1] + 0.2 * Hd, Hd * 0.38, T.color.accent.tomato, { steam: true });
    }
    hands.forEach(([x, y]) => pen.circle(x, y, 0.08 * Hd, 0.08 * Hd, { w: 4, fill: T.color.paper.ivory, dx: 0, dy: 0, filter: 'none', double: false }));
    head(pen, hc, R, dir, P.expr, o);
    return { hip, neckBase, hc, hands };
  }

  // ---------- Props ----------
  const props = {
    mug(pen, cx, by, s, color, o = {}) {
      const A = pen.T.color, w = pen.T.line.propDetail + 0.6;
      const x = cx - s / 2, y = by - s;
      pen.circle(x + s * 1.02, y + s * 0.45, s * 0.22, s * 0.24, { w, double: false });
      pen.shape([[x, y], [x + s, y], [x + s * 0.94, by], [x + s * 0.06, by]], { fill: color, w, jitter: 0.6 });
      pen.stroke([[x + s * 0.2, y + s * 0.45], [x + s * 0.8, y + s * 0.45]], { w: 2, color: A.paper.ivory, double: false, jitter: 0.4 });
      if (o.steam) for (let i = 0; i < 2; i++) {
        const sx = x + s * (0.32 + i * 0.36), sy = y - s * 0.12;
        pen.curve([[sx, sy], [sx - s * 0.12, sy - s * 0.3], [sx + s * 0.08, sy - s * 0.6], [sx - s * 0.04, sy - s * 0.9]], { w: 2.6, color: A.ink.soft, double: false });
      }
    },
    books(pen, x, by, s) {
      const A = pen.T.color.accent, w = pen.T.line.propDetail + 0.8;
      [[A.teal, 0.0, 1.0], [A.plum, 0.06, 0.86], [A.mustard, -0.03, 0.94]].forEach(([c, off, wd], i) => {
        const y = by - (i + 1) * s * 0.26, bx = x + off * s;
        pen.shape([[bx, y], [bx + s * wd, y], [bx + s * wd, y + s * 0.24], [bx, y + s * 0.24]], { fill: c, w, jitter: 0.8 });
        pen.stroke([[bx + s * 0.08, y + s * 0.12], [bx + s * wd * 0.55, y + s * 0.12]], { w: 2, color: pen.T.color.paper.ivory, double: false, jitter: 0.3 });
      });
    },
    plant(pen, cx, by, s) {
      const A = pen.T.color.accent, w = pen.T.line.propMajor;
      const leaf = (bx, byy, ang, len) => {
        const a = rad(ang), t = [bx + Math.sin(a) * len, byy - Math.cos(a) * len];
        const n = [-Math.cos(a) * len * 0.26, -Math.sin(a) * len * 0.26];
        const m = [(bx + t[0]) / 2, (byy + t[1]) / 2];
        pen.shape([[bx, byy], [m[0] + n[0], m[1] + n[1]], t, [m[0] - n[0], m[1] - n[1]]], { fill: A.leaf, w: w - 1, jitter: 0.7 });
        pen.stroke([[bx, byy], [m[0], m[1]], [t[0] * 0.85 + bx * 0.15, t[1] * 0.85 + byy * 0.15]], { w: 2, double: false, jitter: 0.4 });
      };
      const top = by - s * 0.62;
      [[-55, 0.85], [-25, 1.05], [5, 1.2], [32, 1.0], [60, 0.8]].forEach(([a, l]) => leaf(cx, top + s * 0.04, a, s * l * 0.8));
      pen.shape([[cx - s * 0.42, top], [cx + s * 0.42, top], [cx + s * 0.32, by], [cx - s * 0.32, by]], { fill: A.tomato, w, jitter: 1 });
      pen.stroke([[cx - s * 0.4, top + s * 0.12], [cx + s * 0.4, top + s * 0.12]], { w: 2.4, double: false });
    },
    clock(pen, cx, cy, r) {
      const C = pen.T.color;
      pen.circle(cx, cy, r, r, { w: pen.T.line.propMajor, fill: C.paper.ivory });
      for (let i = 0; i < 12; i++) {
        const a = rad(i * 30), k = i % 3 ? 0.84 : 0.76;
        pen.stroke([[cx + Math.sin(a) * r * k, cy - Math.cos(a) * r * k], [cx + Math.sin(a) * r * 0.9, cy - Math.cos(a) * r * 0.9]], { w: 2.2, double: false, jitter: 0.2 });
      }
      pen.stroke([[cx, cy], [cx + r * 0.05, cy - r * 0.55]], { w: 4, double: false, jitter: 0.2 });
      pen.stroke([[cx, cy], [cx + r * 0.42, cy + r * 0.12]], { w: 3, double: false, jitter: 0.2, color: C.accent.tomato });
      pen.circle(cx, cy, 4, 4, { w: 2, fill: C.ink.line, filter: 'none', dx: 0, dy: 0, double: false });
    },
    lamp(pen, cx, by, s) {
      const A = pen.T.color.accent, w = pen.T.line.propDetail + 1;
      pen.shape([[cx - s * 0.22, by], [cx + s * 0.22, by], [cx + s * 0.16, by - s * 0.08], [cx - s * 0.16, by - s * 0.08]], { fill: A.wood, w, jitter: 0.5 });
      pen.stroke([[cx, by - s * 0.08], [cx + s * 0.02, by - s * 0.62]], { w });
      pen.shape([[cx - s * 0.18, by - s * 0.62], [cx + s * 0.22, by - s * 0.62], [cx + s * 0.32, by - s * 0.98], [cx - s * 0.08, by - s * 0.98]].map(([x, y]) => [x - s * 0.05, y]),
        { fill: A.mustard, w, jitter: 0.8 });
    },
    phone(pen, cx, cy, s) {
      const A = pen.T.color, w = pen.T.line.propDetail + 1;
      pen.shape(roundRectPts(cx - s * 0.27, cy - s * 0.5, s * 0.54, s, s * 0.09), { fill: A.accent.plum, w, jitter: 0.5 });
      pen.shape(roundRectPts(cx - s * 0.2, cy - s * 0.4, s * 0.4, s * 0.72, s * 0.04), { fill: A.wash.skyLight, w: 2.4, jitter: 0.4, double: false });
      pen.circle(cx, cy + s * 0.4, s * 0.04, s * 0.04, { w: 2, double: false });
    },
    bulb(pen, cx, cy, s) {
      const A = pen.T.color, w = pen.T.line.propDetail + 1;
      pen.circle(cx, cy, s * 0.36, s * 0.38, { w, fill: A.accent.mustard });
      pen.shape([[cx - s * 0.16, cy + s * 0.34], [cx + s * 0.16, cy + s * 0.34], [cx + s * 0.14, cy + s * 0.58], [cx - s * 0.14, cy + s * 0.58]], { fill: A.ink.faint, w, jitter: 0.4 });
      [-1, 1].forEach((k) => pen.stroke([[cx + k * s * 0.08, cy + s * 0.32], [cx + k * s * 0.06, cy + s * 0.06]], { w: 2.2, double: false, color: A.ink.soft, jitter: 0.2 }));
      pen.circle(cx, cy + s * 0.02, s * 0.08, s * 0.05, { w: 2.2, double: false, color: A.ink.soft });
      for (const a of [-60, -30, 0, 30, 60]) {
        const t = rad(a);
        pen.stroke([[cx + Math.sin(t) * s * 0.5, cy - Math.cos(t) * s * 0.5], [cx + Math.sin(t) * s * 0.68, cy - Math.cos(t) * s * 0.68]], { w: 3, double: false, color: A.accent.mustard, jitter: 0.3 });
      }
    },
  };

  // ---------- Environment pieces ----------
  const env = {
    window(pen, x, y, w, h) {
      const C = pen.T.color;
      pen.shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { fill: C.accent.sky, w: pen.T.line.propMajor, jitter: 1.4, dx: 0, dy: 0, opacity: 1 });
      pen.circle(x + w * 0.72, y + h * 0.27, Math.min(w, h) * 0.12, Math.min(w, h) * 0.12, { w: 3.4, fill: C.accent.mustard });
      const cl = (cx, cy, s) => {
        const bumps = [[-0.55, 0.05, 0.38], [-0.15, -0.2, 0.48], [0.32, -0.08, 0.42], [0.65, 0.12, 0.3]];
        const outline = [];
        bumps.forEach(([bx, by, br], i) => {
          for (let k = 0; k <= 6; k++) { const a = Math.PI * (1 + k / 6) - (i === 0 ? 0.6 : 0); outline.push([cx + bx * s + Math.cos(a) * br * s, cy + by * s + Math.sin(a) * br * s]); }
        });
        outline.push([cx + 0.95 * s, cy + 0.28 * s], [cx - 0.92 * s, cy + 0.28 * s]);
        pen.shape(outline, { fill: C.paper.ivory, w: 2.8, jitter: 0.5, dx: 2, dy: 2, filter: 'none' });
      };
      cl(x + w * 0.3, y + h * 0.36, w * 0.14);
      // frame + mullions
      pen.stroke([[x + w / 2, y], [x + w / 2, y + h]], { w: pen.T.line.propMajor });
      pen.stroke([[x, y + h * 0.52], [x + w, y + h * 0.52]], { w: pen.T.line.propMajor });
      pen.stroke([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { w: pen.T.line.propMajor + 1.5, closed: true, color: C.ink.line });
      // sill
      pen.shape([[x - 26, y + h], [x + w + 26, y + h], [x + w + 20, y + h + 26], [x - 20, y + h + 26]], { fill: C.accent.wood, w: pen.T.line.propMajor });
      // curtains overlap the frame edges
      const cw = w * 0.2;
      [[x - cw * 0.7, 1], [x + w - cw * 0.3, -1]].forEach(([cx]) => {
        const pts = [[cx, y - 26], [cx + cw, y - 26], [cx + cw * 0.85, y + h * 0.5], [cx + cw * 1.05, y + h + 36], [cx - cw * 0.05, y + h + 36], [cx + cw * 0.15, y + h * 0.5]];
        pen.shape(pts, { fill: C.accent.blush, w: pen.T.line.background, jitter: 1.4 });
        pen.stroke([[cx + cw * 0.5, y - 20], [cx + cw * 0.42, y + h * 0.5], [cx + cw * 0.55, y + h + 30]], { w: 2, double: false, color: C.ink.soft });
      });
    },
    table(pen, x, topY, w, ground) {
      const C = pen.T.color, lw = pen.T.line.propMajor;
      pen.shape([[x, topY], [x + w, topY], [x + w, topY + 24], [x, topY + 24]], { fill: C.accent.wood, w: lw });
      [x + w * 0.1, x + w * 0.9].forEach((lx) => pen.stroke([[lx, topY + 24], [lx + (lx < x + w / 2 ? -6 : 6), ground]], { w: lw }));
    },
    rug(pen, cx, cy, rx, ry) {
      const C = pen.T.color;
      pen.fill(ellipsePts(cx, cy, rx, ry), C.accent.blush, { opacity: 0.75, dx: 0, dy: 0 });
      pen.circle(cx, cy, rx, ry, { w: pen.T.line.background, jitter: 1.6 });
      pen.circle(cx, cy, rx * 0.8, ry * 0.7, { w: 2.2, double: false, color: C.accent.tomato });
    },
    frame(pen, x, y, w, h) {
      const C = pen.T.color;
      pen.shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { fill: C.paper.ivory, w: pen.T.line.propMajor, dx: 0, dy: 0 });
      pen.shape([[x + w * 0.12, y + h * 0.82], [x + w * 0.42, y + h * 0.3], [x + w * 0.62, y + h * 0.6], [x + w * 0.75, y + h * 0.45], [x + w * 0.88, y + h * 0.82]],
        { fill: C.accent.leaf, w: 2.6, double: false });
      pen.circle(x + w * 0.74, y + h * 0.24, w * 0.08, w * 0.08, { w: 2.2, fill: C.accent.tomato, double: false });
    },
  };

  // ---------- Caption ----------
  function wrap(text, maxChars) {
    const words = text.split(/\s+/);
    if (text.length <= maxChars) return [text];
    // balanced split into two lines (captions are max 2 lines)
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      const score = Math.max(a.length, b.length);
      if (!best || score < best[0]) best = [score, [a, b]];
    }
    return best[1];
  }

  function caption(pen, W, H, fmt, text, place) {
    const T = pen.T, C = T.caption, F = C.formats[fmt];
    const lines = wrap(text, F.maxCharsPerLine).slice(0, C.maxLines);
    const g = pen.group({ class: 'caption' });
    const cp = pen.into(g);
    const lh = F.fontSize * F.lineHeight;
    // measure
    const probe = cp.text(0, -500, '', { font: C.font, size: F.fontSize, weight: 400 });
    let tw = 0;
    lines.forEach((l) => { probe.textContent = l; tw = Math.max(tw, probe.getComputedTextLength()); });
    probe.remove();
    const bw = Math.min(W * F.maxWidthPct, tw + F.paddingX * 2), bh = lines.length * lh + F.paddingY * 2;
    const cx = place?.cx ?? W / 2;
    const bx = cx - bw / 2;
    const by = place?.cy != null ? place.cy - bh / 2 : F.anchor === 'bottom-center' ? H - F.bottomMarginPx - bh : H * F.centerYPct - bh / 2;
    const s = C.boxShadow;
    cp.el('path', { d: crPath(cp.rough(roundRectPts(bx + s.dx, by + s.dy, bw, bh, C.boxRadius), 1.2, true), true), fill: C.boxStroke, opacity: s.opacity });
    cp.el('path', { d: crPath(cp.rough(roundRectPts(bx, by, bw, bh, C.boxRadius), 1.0, true), true), fill: C.boxFill });
    cp.stroke(roundRectPts(bx, by, bw, bh, C.boxRadius), { w: C.boxStrokeWidth, closed: true, jitter: 1.0 });
    if (C.tape.enabled) {
      const tx = bx - 18, ty = by - 8;
      cp.el('path', { d: crPath(cp.rough([[tx, ty + 14], [tx + 92, ty - 10], [tx + 100, ty + 18], [tx + 8, ty + 42]], 1.2, true), true),
        fill: C.tape.color, opacity: C.tape.opacity, filter: 'url(#crayon)' });
    }
    lines.forEach((l, i) => cp.text(cx, by + F.paddingY + lh * i + F.fontSize * 0.92, l,
      { font: C.font, size: F.fontSize, weight: 400, color: C.textColor, anchor: 'middle' }));
    return { x: bx, y: by, w: bw, h: bh, lines };
  }

  global.B2 = { NS, Pen, defs, paperBase, paperTop, pip, head, face, props, env, caption, ellipsePts, roundRectPts, crPath, EXPR, wrap };
})(window);
