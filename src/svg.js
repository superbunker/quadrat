  // ---- vectors. While an SVG is being made, every path is a Tracer: a normal path that also remembers what it was told.
  class Tracer extends Path2D {
    log = []; at = [0, 0]; from = [0, 0];
    moveTo(x, y) { super.moveTo(x, y); this.log.push(['M', x, y]); this.at = this.from = [x, y]; }
    lineTo(x, y) { super.lineTo(x, y); this.log.push([this.log.length ? 'L' : 'M', x, y]); this.at = [x, y]; }
    bezierCurveTo(...a) { super.bezierCurveTo(...a); this.log.push(['C', ...a]); this.at = a.slice(4); }
    quadraticCurveTo(a, b, x, y) { super.quadraticCurveTo(a, b, x, y); const [u, v] = this.at; this.log.push(['C', u + (a - u) * 2 / 3, v + (b - v) * 2 / 3, x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, x, y]); this.at = [x, y]; }
    closePath() { super.closePath(); this.log.push(['Z']); this.at = this.from; }
    rect(x, y, w, h) { super.rect(x, y, w, h); this.log.push(['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']); this.at = this.from = [x, y]; }
    roundRect(x, y, w, h, r) { super.roundRect(x, y, w, h, r); r = min(r, abs(w) / 2, abs(h) / 2); this.log.push(['M', x + r, y]); this.#turn(x + w - r, y + r, r, r, 0, -PI / 2, 0); this.#turn(x + w - r, y + h - r, r, r, 0, 0, PI / 2); this.#turn(x + r, y + h - r, r, r, 0, PI / 2, PI); this.#turn(x + r, y + r, r, r, 0, PI, PI * 1.5); this.log.push(['Z']); }
    arc(x, y, r, a, b, back) { super.arc(x, y, r, a, b, back); if (!back && abs(b - a) >= TAU - 1e-9) { const l = this.log.at(-1); if (l && l[0] === 'M') this.log.pop(); this.log.push(['O', x, y, r]); this.at = this.from = [x + r * cos(a), y + r * sin(a)]; } else this.#turn(x, y, r, r, 0, a, b, back); }
    ellipse(x, y, r, q, t, a, b, back) { super.ellipse(x, y, r, q, t, a, b, back); if (r === q && abs(b - a) >= TAU - 1e-9) this.log.push(['O', x, y, r]); else { this.#turn(x, y, r, q, t, a, b, back); if (abs(b - a) >= TAU - 1e-9) this.log.push(['Z']); } }
    #turn(x, y, r, q, t, a, b, back) { // arcs become cubics, which survive any transform
      if (back) { while (b > a) b -= TAU; if (a - b > TAU) b = a - TAU; } else { while (b < a) b += TAU; if (b - a > TAU) b = a + TAU; }
      const n = max(1, Math.ceil(abs(b - a) / (PI / 2) - 1e-9)), d = (b - a) / n, k = 4 / 3 * Math.tan(d / 4), ct = cos(t), st = sin(t), P = (u, v) => [x + u * r * ct - v * q * st, y + u * r * st + v * q * ct], p0 = P(cos(a), sin(a));
      this.log.push([this.log.length && this.log.at(-1)[0] !== 'Z' && this.log.at(-1)[0] !== 'O' ? 'L' : 'M', ...p0]);
      for (let i = 0; i < n; i++) { const u = a + d * i, v = u + d; this.log.push(['C', ...P(cos(u) - k * sin(u), sin(u) + k * cos(u)), ...P(cos(v) + k * sin(v), sin(v) - k * cos(v)), ...P(cos(v), sin(v))]); }
      this.at = P(cos(b), sin(b));
    }
    addPath(p, m) { super.addPath(p, m); if (!p.log) return; if (!m) { for (const o of p.log) this.log.push(o); return; }
      const even = abs(m.a * m.a + m.b * m.b - m.c * m.c - m.d * m.d) < 1e-9 && abs(m.a * m.c + m.b * m.d) < 1e-9, f = (x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
      for (const o of p.log) { if (o[0] === 'O') { if (even) this.log.push(['O', ...f(o[1], o[2]), o[3] * hypot(m.a, m.b)]); else { const t = new Tracer(); t.#turn(o[1], o[2], o[3], o[3], 0, 0, TAU); t.log.push(['Z']); this.addPath(t, m); } continue; } const q = [o[0]]; for (let i = 1; i < o.length; i += 2) q.push(...f(o[i], o[i + 1])); this.log.push(q); } }
  }

  // A long run of short straight steps is really a curve. Fit the fewest cubics that stay within tol of it.
  function curves(P, tol, out) {
    const n = P.length, dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = hypot(x, y) || 1; return [x / l, y / l]; }, loop = hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < tol;
    const fit = (i, j, t1, t2) => {
      const A = P[i], B = P[j]; if (j - i < 2) { out.push(['L', ...B]); return; }
      const u = [0]; for (let k = i + 1; k <= j; k++) u.push(u[k - i - 1] + hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const len = u[j - i] || 1;
      let a = 0, b = 0, d = 0, x = 0, y = 0; for (let k = i; k <= j; k++) { const t = u[k - i] / len, s = 1 - t, b0 = s * s * s, b1 = 3 * s * s * t, b2 = 3 * s * t * t, b3 = t * t * t, ax = t1[0] * b1, ay = t1[1] * b1, bx = t2[0] * b2, by = t2[1] * b2, rx = P[k][0] - A[0] * (b0 + b1) - B[0] * (b2 + b3), ry = P[k][1] - A[1] * (b0 + b1) - B[1] * (b2 + b3); a += ax * ax + ay * ay; b += ax * bx + ay * by; d += bx * bx + by * by; x += ax * rx + ay * ry; y += bx * rx + by * ry; }
      const det = a * d - b * b; let h1 = det ? (x * d - y * b) / det : 0, h2 = det ? (a * y - b * x) / det : 0; if (!(h1 > len * .01 && h1 < len) || !(h2 > len * .01 && h2 < len)) h1 = h2 = len / 3;
      const c1 = [A[0] + t1[0] * h1, A[1] + t1[1] * h1], c2 = [B[0] + t2[0] * h2, B[1] + t2[1] * h2]; let worst = 0, at = i + j >> 1;
      for (let k = i + 1; k < j; k++) { const t = u[k - i] / len, s = 1 - t, X = s * s * s * A[0] + 3 * s * s * t * c1[0] + 3 * s * t * t * c2[0] + t * t * t * B[0], Y = s * s * s * A[1] + 3 * s * s * t * c1[1] + 3 * s * t * t * c2[1] + t * t * t * B[1], e = hypot(X - P[k][0], Y - P[k][1]); if (e > worst) { worst = e; at = k; } }
      if (worst <= tol) { out.push(['C', ...c1, ...c2, ...B]); return; }
      const m = dir(P[at - 1], P[at + 1]); fit(i, at, t1, [-m[0], -m[1]]); fit(at, j, m, t2);
    };
    const bend = (a, b, c) => { const p = dir(a, b), q = dir(b, c); return p[0] * q[0] + p[1] * q[1] < .86; }, stops = [0]; for (let i = 1; i < n - 1; i++) if (bend(P[i - 1], P[i], P[i + 1])) stops.push(i); stops.push(n - 1);
    const round = loop && !bend(P[n - 2], P[0], P[1]) ? dir(P[n - 2], P[1]) : null;
    for (let s = 0; s < stops.length - 1; s++) { const i = stops[s], j = stops[s + 1], t2 = j === n - 1 && round ? round : dir(P[j - 1], P[j]); fit(i, j, i === 0 && round ? round : dir(P[i], P[i + 1]), [-t2[0], -t2[1]]); }
  }

  const SHEET = 3000; // an SVG has no pixels, but editors like a number
  function written(path) {
    const ops = []; let run = null; const end = () => { if (!run) return; if (run.length > 24) curves(run, .00006, ops); else run.slice(1).forEach(p => ops.push(['L', ...p])); run = null; };
    let last = [0, 0]; for (const o of path.log) { if (o[0] === 'L') { const p = [o[1], o[2]]; if (hypot(p[0] - last[0], p[1] - last[1]) > 1e-7) (run ||= [last]).push(p); last = p; } else { end(); ops.push(o); if (o[0] !== 'Z') last = o.slice(-2); } } end();
    let s = '', X = 0, Y = 0, sx = 0, sy = 0; const q = v => round(v * SHEET * 20), w = v => { const t = String(v / 20); return t.replace(/^(-?)0\./, '$1.'); }, put = (c, ...v) => { s += c + v.map((n, i) => { const t = w(n); return i && t[0] !== '-' ? ' ' + t : t; }).join(''); };
    for (const o of ops) {
      if (o[0] === 'M') { X = sx = q(o[1]); Y = sy = q(o[2]); put('M', X, Y); }
      else if (o[0] === 'L') { const x = q(o[1]), y = q(o[2]); if (x === X && y === Y) continue; put('l', x - X, y - Y); X = x; Y = y; }
      else if (o[0] === 'C') { const v = o.slice(1).map(q); put('c', v[0] - X, v[1] - Y, v[2] - X, v[3] - Y, v[4] - X, v[5] - Y); X = v[4]; Y = v[5]; }
      else if (o[0] === 'O') { const r = max(1, q(o[3])); put('M', q(o[1]) + r, q(o[2])); s += `a${w(r)} ${w(r)} 0 1 1${w(-2 * r).replace(/^(?!-)/, ' ')} 0a${w(r)} ${w(r)} 0 1 1 ${w(2 * r)} 0z`; }
      else { s += 'z'; X = sx; Y = sy; }
    }
    return s;
  }

  // An outline remembers its corners, and spells them out only if somebody asks: an SVG, or something growing along its edge.
  class Contour extends Path2D {
    #pts = []; #log = null;
    start(x, y) { super.moveTo(x, y); this.#pts.push(NaN, x, y); }
    on(x, y) { super.lineTo(x, y); this.#pts.push(x, y); }
    shut() { super.closePath(); }
    get log() { if (this.#log) return this.#log; const o = [], a = this.#pts; for (let k = 0; k < a.length;) { if (a[k] !== a[k]) { if (o.length) o.push(['Z']); o.push(['M', a[k + 1], a[k + 2]]); k += 3; } else { o.push(['L', a[k], a[k + 1]]); k += 2; } } if (o.length) o.push(['Z']); return this.#log = o; }
  }

  // The outline of everywhere h > 0, as closed loops. `cells` names the squares worth visiting, in
  // order, when the caller already knows that the rest are all in or all out.
  let next = new Int32Array(0), px, py;
  function outline(h, N, lo, step, down = lo, cells = null, many = 0) {
    if (next.length < 2 * N * N) { next = new Int32Array(2 * N * N).fill(-1); px = new Float32Array(2 * N * N); py = new Float32Array(2 * N * N); }
    const used = [], total = cells ? many : (N - 1) * (N - 1);
    const cut = (i, j, v) => { const a = j * N + i, b = v ? a + N : a + 1, id = 2 * a + v, t = h[a] / (h[a] - h[b]); px[id] = lo + (i + (v ? 0 : t)) * step; py[id] = down + (j + (v ? t : 0)) * step; return id; };
    for (let c = 0; c < total; c++) {
      const a = cells ? cells[c] : c + (c / (N - 1) | 0), k = (h[a] > 0) | (h[a + 1] > 0) << 1 | (h[a + N + 1] > 0) << 2 | (h[a + N] > 0) << 3; if (!k || k === 15) continue;
      const j = a / N | 0, i = a - j * N, go = (p, q) => { next[p] = q; used.push(p); }, T = () => cut(i, j, 0), R = () => cut(i + 1, j, 1), B = () => cut(i, j + 1, 0), L = () => cut(i, j, 1);
      switch (k) { case 1: go(T(), L()); break; case 2: go(R(), T()); break; case 3: go(R(), L()); break; case 4: go(B(), R()); break; case 6: go(B(), T()); break; case 7: go(B(), L()); break; case 8: go(L(), B()); break; case 9: go(T(), B()); break; case 11: go(R(), B()); break; case 12: go(L(), R()); break; case 13: go(T(), R()); break; case 14: go(L(), T()); break; case 5: go(T(), L()); go(B(), R()); break; case 10: go(R(), T()); go(L(), B()); break; }
    }
    const p = new Contour(), starts = Int32Array.from(used).sort(); for (const s of starts) if (next[s] >= 0) { let i = s; p.start(px[s], py[s]); while (next[i] >= 0) { const t = next[i]; next[i] = -1; i = t; p.on(px[i], py[i]); } p.shut(); }
    return p;
  }
  // Many outlines of one grid of heights: a line for each level. The edge of the grid counts as outside.
  function heights(v, N, lo, step) {
    const least = new Float64Array(N * N), most = new Float64Array(N * N), h = new Float32Array(N * N).fill(-1e-6), cells = new Int32Array(N * N), rim = k => { const x = k % N, y = k / N | 0; return !x || !y || x === N - 1 || y === N - 1; };
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; let lo = Infinity, hi = -Infinity; for (const k of [a, a + 1, a + N, a + N + 1]) { const edge = !i && !((k - a) & 1) || !j && k < a + N || i === N - 2 && (k - a === 1 || k - a === N + 1) || j === N - 2 && k >= a + N, w = v[k]; if (edge || w !== w) { lo = -Infinity; hi = Infinity; } else { if (w < lo) lo = w; if (w > hi) hi = w; } } least[a] = lo; most[a] = hi; }
    return (L, below = false) => { let many = 0; for (let j = 0; j < N - 1; j++) for (let a = j * N, end = a + N - 1; a < end; a++) if (least[a] <= L && most[a] >= L) { cells[many++] = a; for (let q = 0; q < 4; q++) { const k = a + (q & 1) + (q > 1 ? N : 0); h[k] = rim(k) ? -1e-6 : (below ? L - v[k] : v[k] - L) || 1e-9; } } return outline(h, N, lo, step, lo, cells, many); };
  }

  function svg(spec) {
    Path = Tracer; let paint = null;
    try {
      const P = plan({ ...spec, finish: 'flat' }), hex = PALETTES[P.palette], ink = i => paint ? paint(i) : hex[i + 1], defs = [], layers = []; let out = [], held = [], ids = 0, deep = 0, lift = null, recolor = null, ctm = new DOMMatrix(), plain = true; const cut = new Map();
      const n3 = v => +(v * SHEET).toFixed(2), settleDown = () => { held.sort((a, b) => b[0] - a[0]).forEach(h => out.push(h[1])); held = []; }; // overprinted inks go down light first, as on the press
      const lay = (i, over, tag) => { if (over) held.push([i, tag]); else { settleDown(); out.push(tag); } };
      const wrap = (open, go, shut = '</g>') => { settleDown(); const up = out; out = []; go(); settleDown(); const inside = out; out = up; if (inside.length) out.push(open, ...inside, shut); };
      const tint = (i, base) => { if (paint || base === undefined || base < 0 || i <= base) return ink(i); const a = rgb(ink(base)), b = rgb(ink(i)); return '#' + a.map((v, k) => round(v * (.72 + .28 * b[k] / 255)).toString(16).padStart(2, '0')).join(''); };
      const p = {
        fill: (path, i, over, rule, base) => { const d = written(path); if (d) lay(i, over, `<path fill="${tint(i, base)}"${rule === 'evenodd' ? ' fill-rule="evenodd"' : ''} d="${d}"/>`); },
        stroke: (path, i, w, over, cap) => { const d = written(path); if (d) lay(i, over, `<path fill="none" stroke="${ink(i)}" stroke-width="${n3(w < HAIR ? w * thin : w)}" stroke-linejoin="round"${cap ? ` stroke-linecap="${cap}"` : ''} d="${d}"/>`); },
        flood: i => lay(i, false, deep ? `<rect x="${-12 * SHEET}" y="${-12 * SHEET}" width="${25 * SHEET}" height="${25 * SHEET}" fill="${ink(i)}"/>` : `<rect width="${SHEET}" height="${SHEET}" fill="${ink(i)}"/>`),
        clip: (path, go, rule) => { const id = 'clip' + ++ids; defs.push(`<clipPath id="${id}"><path${rule === 'evenodd' ? ' clip-rule="evenodd"' : ''} d="${written(path)}"/></clipPath>`); wrap(`<g clip-path="url(#${id})">`, go); },
        move: (m, go) => { const was = ctm; ctm = ctm.multiply(new DOMMatrix(m)); deep++; wrap(`<g transform="matrix(${m.map((v, i) => +(i > 3 ? v * SHEET : v).toFixed(4)).join(' ')})">`, go); deep--; ctm = was; },
        layer: (m, ground, ink, clip, go, through) => { // ground fills stay, so shapes keep their holes
          const as = i => ink === undefined || ink === 'solid' || i === ground ? i : ink, q = { ...p, flood: i => { if (ink === 'solid' || i !== ground) p.flood(as(i)); }, fill: (path, i, over, rule, base) => p.fill(path, as(i), over, rule, ink === undefined || ink === 'solid' ? base : undefined), stroke: (path, i, w, over, cap) => p.stroke(path, as(i), w, over, cap), clip: (path, g2, rule) => p.clip(path, g2, rule), field: (f, inks) => { if (ink !== 'solid') lift = ground; recolor = as; try { p.field(f, inks); } finally { lift = null; recolor = null; } } }; 
          // White where a drawing is, black where it is only its own ground. The shapes stay whole underneath; release the mask to get them back.
          const masked = (g, draw, body) => {
            let shapes = cut.get(draw); if (!shapes) { settleDown(); const was = paint, up = out; out = []; paint = i => i === g ? '#000' : '#fff'; plain = true; deep++; draw(p); settleDown(); deep--; const made = out; out = up; paint = was; shapes = 'cut' + ++ids; defs.push(`<g id="${shapes}">${made.join('')}</g>`); if (plain) cut.set(draw, shapes); }
            const back = ctm.inverse(), see = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => back.transformPoint({ x, y })), xs = see.map(q => q.x), ys = see.map(q => q.y), x = min(...xs), y = min(...ys), w = max(...xs) - x, h = max(...ys) - y, id = 'mask' + ++ids; // no bigger than the page: editors turn masks into pixels
            defs.push(`<mask id="${id}" maskUnits="userSpaceOnUse" x="${n3(x - w * .01)}" y="${n3(y - h * .01)}" width="${n3(w * 1.02)}" height="${n3(h * 1.02)}"><use href="#${shapes}" xlink:href="#${shapes}"/></mask>`); wrap(`<g mask="url(#${id})">`, body); };
          if (through) masked(through.ground, through.go, () => p.move(m, () => go(q))); else if (ink === 'solid') p.move(m, () => go(q)); else p.move(m, () => masked(ground, go, () => go(q))); },
        tile: (cell, places, go) => { const id = 'cell' + ++ids; const was = ctm; ctm = new DOMMatrix(); deep++; wrap('<g>', () => go(p)); deep--; ctm = was; const inside = out.pop(); let k = out.length; const body = [inside]; while (k > 0) { const l = out.pop(); body.unshift(l); k--; if (l === '<g>') break; } defs.push(`<clipPath id="${id}c"><rect width="${SHEET}" height="${SHEET}"/></clipPath>`, `<g id="${id}" clip-path="url(#${id}c)">${body.join('')}</g>`); for (const m of places) out.push(`<use href="#${id}" xlink:href="#${id}" transform="matrix(${m.map((v, i) => +(i > 3 ? v * SHEET : v).toFixed(5)).join(' ')})"/>`); },
        field(f, inks) { plain = false; // a traced picture only covers what this view shows, so its mask cannot be shared
          // one shape for each ink, each tucked a little under the next so no gaps show
          const back = ctm.inverse(), see = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => back.transformPoint({ x, y })), xs = see.map(q => q.x), ys = see.map(q => q.y), wide = max(max(...xs) - min(...xs), max(...ys) - min(...ys)), N = 1100, lo = min(...xs) - wide * .012, down = min(...ys) - wide * .012, step = wide * 1.024 / (N - 1), // only as much of the plane as the page shows
            v = new Float32Array(N * N), h = new Float32Array(N * N), n = inks.length; for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) v[k++] = f(lo + i * step, down + j * step);
          if (recolor) inks = inks.map(recolor); if (lift === null || inks[0] !== lift) p.flood(inks[0]); for (let c = 1; c < n; c++) { const half = c < n - 1 ? .75 : .5; for (let k = 0; k < h.length; k++) { const x = k % N, y = k / N | 0; if (!x || !y || x === N - 1 || y === N - 1) { h[k] = -.01; continue; } let d = v[k] - c - half; d -= n * round(d / n); h[k] = half - abs(d) || 1e-7; } p.fill(outline(h, N, lo, step, down), inks[c], false, 'evenodd'); }
        },
      };
      const seen = {}; let name = null; const close = () => { settleDown(); if (out.length) { seen[name] = (seen[name] || 0) + 1; const label = seen[name] > 1 ? `${name} ${seen[name]}` : name; layers.push(`<g id="${label.replace(/ /g, '_')}" inkscape:groupmode="layer" inkscape:label="${label}">\n${out.join('\n')}\n</g>`); } out = []; };
      name = 'Paper'; p.flood(-1); for (const s of P.steps) { const part = s.part || 'Art'; if (part !== name) { close(); name = part; } s(p); } close();
      const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" viewBox="0 0 ${SHEET} ${SHEET}" width="${SHEET}" height="${SHEET}">\n<title>${esc(P.seed)}</title>\n<desc>quadrat ${VERSION} | seed: ${esc(P.seed)} | style: ${P.style} | palette: ${P.palette}</desc>\n${defs.length ? `<defs>\n${defs.join('\n')}\n</defs>\n` : ''}${layers.join('\n')}\n</svg>\n`;
    } finally { Path = Path2D; }
  }

