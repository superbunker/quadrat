const Quadrat = (() => {
  // Every picture lives in a unit square, so any size is the same drawing.
  const VERSION = '0.17', TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
  const { sin, cos, PI, hypot, atan2, abs, floor, min, max, sqrt, pow, round } = Math;

  // ---- chance. Each part of a picture has its own stream, so changing one leaves the others alone.
  // A seed ending in `alt 12` is a relative of the seed before it, and `alt 12 alt 7` a relative of that.
  // The last digit of the number says what kind of relative it is. 0 and 1 only drift. The others
  // throw something out and start it again: 2 the shapes, 3 the view, 4 what it is crossed with, 5 what
  // is laid over it, 6 the drawing and its style, 7 shapes and view, 8 shapes and crossing, 9 most of it.
  const RESET = [[], [], ['forms'], ['view'], ['cross'], ['over'], ['main'], ['forms', 'view'], ['forms', 'cross'], ['main', 'view', 'cross', 'over']];
  const belongs = part => part === 'forms' || part === 'view' ? part : part === 'accident' ? 'over' : part.startsWith('cross') || part === 'mixed' ? 'cross' : part === 'plan' || part === 'press' || part === 'frame' || part === 'join' || part === 'line' || part === 'traits' ? null : 'main';
  const family = seed => { let s = seed.trim().toLowerCase(), m; const alts = []; while ((m = s.match(/^(.+) alt (\d{1,6})$/))) { alts.unshift(+m[2]); s = m[1]; } return { root: s, alts }; };
  function dice(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); const f = () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; for (let i = 0; i < 4; i++) f(); return f; }
  // A seed can have two parents: `[seed / style / palette] x [seed / style / palette] 12`. Each parent
  // is written out the way it was picked. The number says how they are mixed. See `breed`.
  const known = new Map(), pair = root => {
    if (root[0] !== '[') return null; if (known.has(root)) return known.get(root);
    const take = i => { let deep = 0; for (let j = i; j < root.length; j++) { if (root[j] === '[') deep++; if (root[j] === ']' && !--deep) return j; } return -1; }, a = take(0), sep = '] x [', b = a > 0 && root.startsWith(sep, a) ? take(a + 4) : -1, n = b > 0 && root.slice(b + 1).match(/^ (\d{1,6})$/);
    const one = s => { const m = s.match(/^(.+) \/ ([a-z]+) \/ ([a-z]+)$/), style = m && KINDS.find(v => v === m[2]), palette = m && Object.keys(PALETTES).find(v => v.toLowerCase() === m[3]); return style && palette ? { seed: m[1], style, palette } : null; };
    const A = n && one(root.slice(1, a)), B = n && one(root.slice(a + 5, b)), found = A && B ? { A, B, n: +n[1] } : null; if (known.size > 4000) known.clear(); known.set(root, found); return found;
  };
  const cross2 = (a, b, n) => `[${a.seed} / ${a.style} / ${a.palette}] x [${b.seed} / ${b.style} / ${b.palette}] ${n}`.toLowerCase();
  // Who a child takes after. P gives the drawing, unless said otherwise, and Q gives:
  // 0 its drawing, crop and colors. 1 the crossing, layering and colors. 2 and 3 its own drawing, laid
  // through P's. 4 the shapes. 5 every other choice in the drawing if both have the same style.
  function breed(root) {
    const two = pair(root); if (!two) return null; const { A, B, n } = two, d = dice(root + '/genes'), photo = B.style === 'image' ? B : A.style === 'image' ? A : null, [P, Q] = photo ? [photo === B ? A : B, photo] : floor(n / 6) % 2 ? [B, A] : [A, B], how = n % 6, from = {}; for (const k of GENES) from[k] = P;
    const give = (...ks) => ks.forEach(k => { from[k] = Q; }), maybe = (...ks) => ks.forEach(k => { if (d() < .5) from[k] = Q; }), kid = { P, Q, from, guest: null, weave: false, show: false, turn: false, photo, draw: P };
    if (photo) { if (floor(n / 6) % 2) from.palette = Q; return kid; } // see photo.js
    if (how === 0) { give('view', 'frame', 'over', 'palette'); kid.guest = Q; }
    if (how === 1) { give('cross', 'over', 'palette'); maybe('view', 'line'); kid.turn = true; }
    if (how === 2 || how === 3) { kid.guest = Q; maybe('palette', 'view', 'line', 'over'); }
    if (how === 4) { maybe('palette', 'view', 'line'); if (['plate', 'specimen', 'freakout'].includes(P.style)) { give('forms'); kid.show = true; } else kid.guest = Q; } // the other styles have no use for shapes
    if (how === 5) { maybe('palette', 'view', 'forms', 'cross', 'over', 'line', 'traits'); if (P.style === Q.style) kid.weave = true; else kid.guest = Q; }
    return kid;
  }
  const GENES = ['main', 'traits', 'forms', 'line', 'view', 'frame', 'cross', 'over', 'palette', 'press'];
  const been = (seed, digits, gene) => { const { root, alts } = family(seed); if (alts.some(n => digits.includes(n % 10))) return true; const kid = breed(root); return !!kid && (gene === 'forms' && kid.show || gene === 'over' && kid.turn || been(kid.from[gene].seed, digits, gene)); };
  function stream(seed, part) {
    const { root, alts } = family(seed), group = belongs(part);
    const born = breed(root), gene = !born ? null : group ?? (GENES.includes(part) ? part : null);
    const start = () => { if (!gene) return dice(root + '/' + part); if (born.weave && gene === 'main') { const x = stream(born.P.seed, part).draw, y = stream(born.Q.seed, part).draw, coin = dice(root + '/weave/' + part); return loose => { const u = x(loose), v = y(loose); return coin() < .5 ? u : v; }; } return stream(born.from[gene].seed, part).draw; };
    let trail = root, base = start(), drift = [];
    for (const n of alts) { trail += ' alt ' + n; const d = n % 10, f = dice(trail + '/' + part); if (RESET[d].includes(group)) { base = f; drift = []; } else drift.push({ f, far: d ? .08 : .05, turn: d === 1 ? .08 : d ? .02 : .01 }); }
    const draw = loose => { let v = base(); for (const { f, far, turn } of drift) { const a = f(), b = f(), c = f(); if (a < turn) v = b; else if (loose) { v += (b + c - 1) * far; v = v < 0 ? -v : v >= 1 ? 1.999999 - v : v; } } return v; };
    const f = () => draw(true), pickf = () => draw(false);
    const r = { f, draw, range: (a, b) => a + (b - a) * f(), int: (a, b) => a + floor(pickf() * (b - a + 1)), pick: a => a[floor(pickf() * a.length)], chance: p => pickf() < p, sign: () => pickf() < .5 ? -1 : 1 };
    r.shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = floor(pickf() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    return r;
  }

  // ---- inks: paper, key (the dark one), then four colours from dark to light.
  // They print in reverse, light first and key last, so keep that order in new palettes.
  const PALETTES = {
    // the dry ones: paper stock, one good ink, and a color somebody chose in a meeting
    Manual: ['#dedccf', '#1b1c1c', '#7a2e24', '#5f6a6b', '#9b9a8a', '#c4c1ae'],
    Survey: ['#e4dfcd', '#20262b', '#2f5468', '#a5432f', '#8d9a94', '#cfc6a6'],
    Testbed: ['#d3d6d0', '#15191a', '#45564f', '#b4482c', '#8b968d', '#bcc2b4'],
    Monograph: ['#e9e5d8', '#121212', '#c2371f', '#6c6c66', '#a3a198', '#d0cdbf'],
    Bulletin: ['#e2d9c3', '#23201c', '#32496b', '#8a7446', '#a89f88', '#cdbf9c'],
    Reactor: ['#d8dccb', '#161d18', '#2e6350', '#d0552b', '#93a08c', '#c3c9a5'],
    Offprint: ['#ece8e0', '#1d2433', '#3b5fa0', '#7d8490', '#a9aeb4', '#d1d0cb'],
    // the loud ones, now the exception
    Sunstroke: ['#f4e6cb', '#2b1420', '#8c2a48', '#e4472b', '#f08a24', '#f6c445'],
    Avocado: ['#f1e6c8', '#2a2417', '#b5451f', '#6f7a2b', '#d98324', '#e9c46a'],
    Lido: ['#f6ecd4', '#142a44', '#1c8f98', '#f2634a', '#8fd0c4', '#f9c74f'],
    Acid: ['#f8f0da', '#2b0a3d', '#ec2f78', '#10a898', '#ff8a00', '#ffd400'],
    Grape: ['#f5e5d2', '#24103a', '#6b2fa0', '#e0408a', '#f79a5b', '#f5d06f'],
    Airmail: ['#f3eee0', '#10203c', '#2f6fb5', '#d8332c', '#f1b52e', '#9cc5d8'],
    Uranium: ['#ebebd0', '#0f1f1a', '#2f8550', '#f0562a', '#c3d82c', '#f3d86a'],
    Basement: ['#eadcc0', '#1c1411', '#64392a', '#c65a1e', '#7f9288', '#e5a43e'],
    Cassette: ['#f0e9da', '#1b1c30', '#2a62a8', '#e4572e', '#22b5b0', '#ffc929'],
    Rosewater: ['#f7e4d6', '#3a1024', '#b81f5c', '#47798a', '#f0787a', '#f7b56a'],
    Rust: ['#efe3d2', '#1c0b0a', '#8f3222', '#3f8f88', '#cf7a54', '#e2bd92'],
  };
  const DRY = ['Manual', 'Survey', 'Testbed', 'Monograph', 'Bulletin', 'Reactor', 'Offprint'];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

  // ---- the pen. Six plates (0 key, 1-4 colours, 5 spare) sit in the colour channels of two
  // canvases. Drawing in one ink knocks the others out; `over` prints on top of them instead.
  // Ink -1 is bare paper.
  const plate = i => [i >= 0 && i < 3 ? ['#f00', '#0f0', '#00f'][i] : '#000', i >= 3 ? ['#f00', '#0f0', '#00f'][i - 3] : '#000'];
  // Lines have a weight on paper, not in the drawing: standing closer does not make them fatter.
  // Anything wider than HAIR is a shape, not a line, and keeps its size.
  const HAIR = .009; let thin = 1; const finer = (k, f) => { const g = p => { const was = thin; thin *= k; try { f(p); } finally { thin = was; } }; g.part = f.part; return g; };
  function pen(A, B, view) {
    const both = (i, over, go) => plate(i).forEach((c, n) => { const x = n ? B : A; x.globalCompositeOperation = over ? 'lighter' : 'source-over'; x.fillStyle = x.strokeStyle = c; go(x); });
    const p = {
      fill: (path, i, over, rule = 'nonzero') => both(i, over, x => x.fill(path, rule)),
      stroke: (path, i, w, over, cap = 'butt') => both(i, over, x => { const t = x.getTransform(); x.lineWidth = w < HAIR ? max(w * thin, .42 / hypot(t.a, t.b)) : w; // a preview still shows a line too fine for it
        x.lineCap = cap; x.lineJoin = 'round'; x.stroke(path); }),
      flood: i => both(i, false, x => x.fillRect(-12, -12, 25, 25)),
      clip: (path, go, rule = 'nonzero') => { for (const x of [A, B]) { x.save(); x.clip(path, rule); } go(); for (const x of [A, B]) x.restore(); },
      move: (m, go) => { for (const x of [A, B]) { x.save(); x.transform(...m); } go(); for (const x of [A, B]) x.restore(); },
      // The same drawing on a sheet of its own, then laid down with its ground made clear. `ink` prints
      // the whole layer in one color; 'solid' keeps the ground.
      layer(m, ground, ink, clip, go, through) { // through: only where the drawing so far is not its own ground
        const { W, H } = view, M = new DOMMatrix(m), sub = [A, B].map(x => { const s = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }); s.fillStyle = '#000'; s.fillRect(0, 0, W, H); s.setTransform(x.getTransform().multiply(M)); return s; }); go(pen(...sub, view));
        if (ink !== 'solid') { const D = sub.map(s => s.getImageData(0, 0, W, H)), [a, b] = D.map(d => d.data), g = ground < 0 ? -1 : ground % 3, gd = ground < 3 ? a : b, one = ink === undefined ? null : [0, 1].map(n => [0, 1, 2].map(c => ink === n * 3 + c ? 255 : 0));
          for (let k = 0; k < a.length; k += 4) { const v = g < 0 ? min(255, a[k] + a[k + 1] + a[k + 2] + b[k] + b[k + 1] + b[k + 2]) : 255 - gd[k + g]; if (one) for (let c = 0; c < 3; c++) { a[k + c] = one[0][c]; b[k + c] = one[1][c]; } else if (v && v < 255 && g < 0) { const z = 255 / v; for (let c = 0; c < 3; c++) { a[k + c] *= z; b[k + c] *= z; } } a[k + 3] = b[k + 3] = v; } sub.forEach((s, i) => s.putImageData(D[i], 0, 0)); }
        if (through) { const [a, b] = [A, B].map(x => x.getImageData(0, 0, W, H).data), g = through.ground, D = sub.map(s => s.getImageData(0, 0, W, H)), gd = g < 3 ? a : b; for (let k = 0; k < a.length; k += 4) D[0].data[k + 3] = D[1].data[k + 3] = g < 0 ? min(255, a[k] + a[k + 1] + a[k + 2] + b[k] + b[k + 1] + b[k + 2]) : 255 - gd[k + g % 3]; sub.forEach((s, i) => s.putImageData(D[i], 0, 0)); }
        [A, B].forEach((x, i) => { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.drawImage(sub[i].canvas, 0, 0); x.restore(); });
      },
      // One square, drawn once and laid down many times. Each place is a matrix from the unit square.
      tile(cell, places, go) {
        const t = A.getTransform(), n = max(2, Math.ceil(cell * hypot(t.a, t.b))), sub = [0, 1].map(() => { const x = new OffscreenCanvas(n, n).getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.setTransform(n, 0, 0, n, 0, 0); return x; }), o = .6 / n; go(pen(...sub, { W: n, H: n, x0: 0, y0: 0, S: n }));
        [A, B].forEach((x, i) => { x.globalCompositeOperation = 'source-over'; for (const m of places) { x.save(); x.transform(...m); x.drawImage(sub[i].canvas, -o, -o, 1 + 2 * o, 1 + 2 * o); x.restore(); } });
      },
      // A picture made of bands: f(x, y) gives a height, inks says which ink each whole step gets.
      field(f, inks) {
        const { W, H, x0, y0, S } = view, a = new ImageData(W, H), b = new ImageData(W, H), n = inks.length, t = A.getTransform().inverse(); let up = new Float32Array(W + 1), row = new Float32Array(W + 1);
        const line = (y, out) => { for (let x = 0; x <= W; x++) out[x] = f(t.a * (x + .5) + t.c * (y + .5) + t.e, t.b * (x + .5) + t.d * (y + .5) + t.f); };
        const put = (o, i, k) => { if (i >= 0 && k > 0) (i < 3 ? a : b).data[o + i % 3] += k * 255; };
        line(0, up);
        for (let y = 0; y < H; y++) {
          line(y + 1, row);
          for (let x = 0; x < W; x++) {
            const v = up[x], turn = u => abs(u - n * round(u / n)), g = max(turn(up[x + 1] - v), turn(row[x] - v), 1e-6), e = round(v), o = (y * W + x) * 4, at = k => inks[((k % n) + n) % n];
            a.data[o + 3] = b.data[o + 3] = 255;
            if (g > 1.2) { for (let k = 0; k < n; k++) put(o, inks[k], 1 / n); continue; } // too fine to resolve: the average
            const t = clamp((v - e) / g + .5); put(o, at(e), t); put(o, at(e - 1), 1 - t);
          }
          [up, row] = [row, up];
        }
        for (const [x, img] of [[A, a], [B, b]]) { const c = new OffscreenCanvas(W, H); c.getContext('2d').putImageData(img, 0, 0); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.drawImage(c, 0, 0); x.restore(); }
      },
    };
    return p;
  }

  // ---- shapes
  let Path = Path2D; // swapped for a Tracer while an SVG is made
  const poly = pts => { const p = new Path(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; };
  const open = pts => { const p = new Path(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); return p; };
  const rect = (x, y, w, h) => { const p = new Path(); p.rect(x, y, w, h); return p; };
  const disc = (x, y, r, ry = r, a = 0) => { const p = new Path(); p.ellipse(x, y, r, ry, a, 0, TAU); return p; };
  const join = (...ps) => { const p = new Path(); ps.forEach(q => p.addPath(q)); return p; };
  const ALL = () => rect(-.1, -.1, 1.2, 1.2);
  const spline = (pts, p = new Path(), start = true) => { if (start) p.moveTo(...pts[0]); for (let i = 0; i < pts.length - 1; i++) { const a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[min(pts.length - 1, i + 2)]; p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } return p; };

  // Tone the way a printer makes it: dots, or lines that swell. box is x, y, w, h.
  function screen([bx, by, bw, bh], tone, { pitch = .008, angle = PI / 4, kind = 'dot' } = {}) {
    const p = new Path(), cx = bx + bw / 2, cy = by + bh / 2, R = hypot(bw, bh) / 2 + pitch, ca = cos(angle), sa = sin(angle), n = Math.ceil(R / pitch), inside = (x, y) => x > bx - pitch && x < bx + bw + pitch && y > by - pitch && y < by + bh + pitch;
    for (let j = -n; j <= n; j++) {
      const v = j * pitch;
      if (kind === 'dot') for (let i = -n; i <= n; i++) { const u = i * pitch, x = cx + u * ca - v * sa, y = cy + u * sa + v * ca; if (!inside(x, y)) continue; const t = clamp(tone(x, y)); if (!(t >= .015)) continue; const r = pitch * (t < .785 ? sqrt(t / PI) : mix(.5, .74, (t - .785) / .215)); p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); }
      else {
        const step = pitch * 1.5, m = Math.ceil(R / step); let run = [];
        const flush = () => { if (run.length > 1) { run.forEach(([x, y, w], i) => { const X = x - w * -sa, Y = y - w * ca; i ? p.lineTo(X, Y) : p.moveTo(X, Y); }); run.reverse().forEach(([x, y, w]) => p.lineTo(x + w * -sa, y + w * ca)); p.closePath(); } run = []; };
        for (let i = -m; i <= m; i++) { const u = i * step, x = cx + u * ca - v * sa, y = cy + u * sa + v * ca, t = inside(x, y) ? clamp(tone(x, y)) : 0; if (t > .01) run.push([x, y, t * pitch / 2]); else flush(); }
        flush();
      }
    }
    return p;
  }

  // ---- liquid fields, shared by Freakout and by other styles that borrow a sky
  function wobble(r, amp, freq, layers = 3) {
    const w = []; for (let i = 0; i < layers; i++) w.push([r.range(-1, 1) * freq * (1 + i * .7), r.range(-1, 1) * freq * (1 + i * .7), r.range(0, TAU), amp / (1 + i * .8)]);
    return (x, y) => { let v = 0; for (const [a, b, c, k] of w) v += sin(a * x + b * y + c) * k; return v; };
  }
  function liquid(r, T, kind, c, cycle) { // cycle: how many bands before the inks repeat, so a swirl can close on itself
    const amp = mix(.03, .13, T.energy), fq = mix(5, 11, T.density), wx = wobble(r, amp, fq), wy = wobble(r, amp, fq), bands = mix(7, 20, T.density), ph = r.range(0, 8);
    if (kind === 'rings') { const sq = r.range(.75, 1.3); return (x, y) => { const u = x + wx(x, y) - c[0], v = y + wy(x, y) - c[1]; return hypot(u, v * sq) * bands * 1.5 + ph; }; }
    if (kind === 'swirl') { const arms = max(1, round(r.range(12, 26) / cycle)) * r.sign(), tw = r.range(3, 9), n = cycle; return (x, y) => { const u = x - c[0] + wx(x, y) * .35, v = y - c[1] + wy(x, y) * .35, d = hypot(u, v) + 1e-4; return (atan2(v, u) / TAU * arms + pow(d, .6) * tw * .5) * n; }; }
    if (kind === 'melt') { const dr = wobble(r, 1, 26, 4), a = r.range(.05, .16); return (x, y) => { const drip = pow(abs(dr(x, 0)), 1.5) * a * smooth(clamp(y * 1.4)); return (y - drip + wy(x, y * .3) * .8) * bands * 1.2 + ph; }; }
    if (kind === 'kaleido') { const k = r.pick([3, 4, 5, 6, 8]), w = PI / k, f = r.range(9, 18), g = r.range(5, 12), e = r.range(1.5, 3.4), q = r.range(0, TAU); return (x, y) => { const u = x - c[0], v = y - c[1], d = hypot(u, v); let a = ((atan2(v, u) + PI / 2) % (2 * w) + 2 * w) % (2 * w); a = abs(a - w); const X = d * cos(a), Y = d * sin(a); return (sin(X * f + q) + cos(Y * g * 2 - q) + sin((X + Y) * g)) * e * .6 + d * bands * .9 + ph; }; }
    /* pool */ const z = [...Array(r.int(3, 5))].map(() => [r.range(.05, .95), r.range(.05, .95), r.range(.6, 1.4) * r.sign()]); return (x, y) => { const u = x + wx(x, y) * .7, v = y + wy(x, y) * .7; let s = 0; for (const [a, b, m] of z) s += m * Math.log(hypot(u - a, v - b) + .06); return s * bands * .33 + ph; };
  }
  const there = a => [...a, ...a.slice(1, -1).reverse()]; // up the scale and back, so bands never jump

  // ---- curves for Spiro
  const trace = (n, f) => { const p = new Path(); for (let i = 0; i <= n; i++) { const [x, y] = f(i / n); i ? p.lineTo(x, y) : p.moveTo(x, y); } return p; };
  function lens(r, T, c) { // bend the plane so nothing looks like it came out of the toy
    const kind = r.pick(['none', 'twist', 'twist', 'twist', 'bulge', 'bulge', 'tilt', 'wave']), k = r.range(.4, 1) * r.sign(), a = r.range(0, TAU), ca = cos(a), sa = sin(a), q = r.range(6, 12);
    return (x, y) => { let u = x, v = y; const d = hypot(u, v);
      if (kind === 'twist') { const t = k * 2.2 * d, X = u * cos(t) - v * sin(t); v = u * sin(t) + v * cos(t); u = X; }
      if (kind === 'bulge') { const s = 1 + abs(k) * .9 * Math.exp(-((u - ca * .2) ** 2 + (v - sa * .2) ** 2) * 14); u *= s; v *= s; }
      if (kind === 'tilt') { const m = 1 / (1 + (u * ca + v * sa) * .9 * k); u *= m; v *= m; }
      if (kind === 'wave') { u += sin(y * q + a) * .035 * T.energy * 2; v += sin(x * q - a) * .035 * T.energy * 2; }
      return [c[0] + u, c[1] + v]; };
  }
  function figure(r, T, c, R, kind, wt = .0016) { // returns groups of curves, to be inked one group each
    const L = lens(r, T, c), groups = [], g = r.int(2, 3), many = T.density;
    kind ||= r.pick([...Array(12).fill('envelope'), ...Array(5).fill('rosette'), 'trochoid', 'trochoid', 'harmonograph']);
    if (kind === 'trochoid') for (let k = 0; k < g; k++) {
      const q = r.int(17, 41), pr = r.int(5, q - 5), t0 = r.range(0, TAU), out = r.chance(.35), a = R * r.range(.45, .62), b = R * r.range(.28, .42), s = out ? 1 : -1;
      const gcd = (m, n) => n ? gcd(n, m % n) : m, z = gcd(q, pr), turns = pr / z;
      groups.push([trace(9000, t => { const u = t * TAU * turns; return L(a * cos(u + t0) + b * cos(s * q / pr * u + t0), a * sin(u + t0) + b * sin(s * q / pr * u + t0)); })]);
    }
    else if (kind === 'rosette') { // banknote work: many sines sharing a pair of envelopes
      const rings = r.int(2, 4); let edge = R * r.range(.1, .34);
      for (let k = 0; k < rings; k++) {
        const to = k === rings - 1 ? R : mix(edge, R, r.range(.35, .62)), mid = (edge + to) / 2, half = (to - edge) / 2 * r.range(1, 1.25), n = r.int(5, 16) * (k + 1), long = hypot(1, n * half / mid * .64), lines = max(5, round(min(mix(16, 70, many), .7 * 2 * half / (wt * long)))), // never so many that the ring fills in
          m = r.pick([2, 3, 4, 5, 6]) * r.int(1, 2), am = r.range(.15, .5), set = [];
        for (let i = 0; i < lines; i++) { const ph = i / lines * TAU; set.push(trace(2200, t => { const a = t * TAU, w = 1 - am + am * cos(m * a), z = sin(n * a + ph), d = k ? mid + half * w * z : edge + (mid + half * w - edge) * (z + 1) / 2; return L(d * cos(a), d * sin(a)); })); }
        groups.push(set); edge = to * r.range(.88, 1);
      }
    }
    else if (kind === 'envelope') { // one closed curve sliding into another
      for (let k = 0; k < g; k++) {
        const n = r.int(2, 7), m = n + r.pick([1, 2, 3, 5]), lines = round(mix(50, 230, many) * sqrt(R / .5)), a1 = r.range(.14, .42), tw = r.range(.4, 1.7) * r.sign(), heart = r.range(.05, .28), fold = r.chance(.5) ? r.range(.1, .4) : 0, pleats = r.int(1, 3), t0 = r.range(0, TAU), set = [];
        for (let i = 0; i < lines; i++) { const s = i / (lines - 1), sc = R * mix(heart, 1, pow(s, .9)), t1 = t0 + tw * s * 1.6 + fold * sin(s * PI * 2 * pleats); set.push(trace(900, t => { const a = t * TAU, g1 = a1 * smooth(min(1, s * 2.2)), d = sc * (1 + g1 * mix(cos(n * a), cos(m * a), s)) / (1 + a1); return L(d * cos(a + t1), d * sin(a + t1)); })); }
        groups.push(set);
      }
    }
    else for (let k = 0; k < g; k++) { // harmonograph
      const fr = r.pick([[2, 3], [3, 4], [1, 2], [3, 5], [4, 5]]), de = r.range(.012, .03), e1 = r.range(-.02, .02), p1 = r.range(0, TAU), p2 = r.range(0, TAU), turns = round(mix(24, 60, many));
      groups.push([trace(12000, t => { const u = t * TAU * turns, d = Math.exp(-u * de * .4) * R * .55; return L(d * (sin(fr[0] * u * .5 + p1) + sin((fr[1] + e1) * u * .5)), d * (sin(fr[1] * u * .5 + p2) + cos((fr[0] - e1) * u * .5))); })]);
    }
    return { groups, fine: kind === 'trochoid' ? 1.5 : kind === 'harmonograph' ? .85 : 1 };
  }

  // Steps carry the name of the layer they belong to, for anyone taking the picture apart later.
  function stack(name) { const s = { steps: [], add: f => { f.part = name; s.steps.push(f); }, part: n => { name = n; } }; return s; }

  // ---- STYLES. Each returns a list of steps for the pen.
  const styles = {};

  styles.spiro = (r, T) => {
    // Contrast is a rule here, not luck: grounds come from one half of the palette, lines from the other.
    const { steps, add, part } = stack('Ground'), dark = r.chance(.62), deep = r.pick([[0, 1], [0, 1], [1, 0]]), pale = r.pick([[-1, 4], [4, -1], [-1, 3], [3, -1]]), [ground, second] = dark ? deep : pale;
    const plain = r.chance(.45), inks = plain ? (dark ? [-1] : [0]) : dark ? [-1, ...r.shuffle([3, 4]), 2] : [0, ...r.shuffle([1, 2])];
    add(p => p.flood(ground));
    const c = r.chance(.45) ? [.5, .5] : [r.range(.2, .8), r.range(.2, .8)], R = c[0] === .5 ? r.range(.4, .52) : r.range(.6, .95), W = mix(.0017, .0008, T.density);
    const kind = r.pick([...Array(7).fill('lines'), ...Array(5).fill('shell'), 'moire', 'whirl']);
    part(kind === 'moire' ? 'Rulings' : 'Whirl');
    if (kind === 'moire') { // two rulings interfering. The picture is in neither of them.
      const n = round(mix(26, 90, T.density)), two = r.chance(.5), off = r.range(.03, .12), a = r.range(0, TAU), rings = (x, y, s) => { const p = new Path(); for (let i = 0; i < n * 2.4; i++) { const d = (i + .5) / n * .62 * s; p.moveTo(x + d, y); p.arc(x, y, d, 0, TAU); } return p; }, rays = (x, y) => { const p = new Path(), m = n * 3; for (let i = 0; i < m; i++) { const t = i / m * TAU, h = PI / m / 2; p.moveTo(x, y); p.lineTo(x + 2 * cos(t - h), y + 2 * sin(t - h)); p.lineTo(x + 2 * cos(t + h), y + 2 * sin(t + h)); p.closePath(); } return p; };
      const w = .62 / n * .5, A = rings(...c, 1), B = two ? rings(c[0] + off * cos(a), c[1] + off * sin(a), r.range(1.02, 1.1)) : rays(c[0] + off * cos(a), c[1] + off * sin(a)), hole = disc(c[0] + off * 1.5 * cos(a + 2), c[1] + off * 1.5 * sin(a + 2), r.range(.16, .28));
      add(p => { p.stroke(A, inks[0], w, !dark); two ? p.stroke(B, (inks[1] ?? inks[0]), w, !dark) : p.fill(B, inks[1] ?? inks[0], !dark); });
      part('Window'); add(p => p.clip(hole, () => { p.flood(inks[1] ?? second); p.stroke(A, ground, w); two ? p.stroke(B, inks[2] ?? inks[0], w * .8) : p.fill(B, inks[2] ?? inks[0]); }));
      return steps;
    }
    if (kind === 'whirl') { // nested shapes, each turned a little inside the last
      const n = r.pick([3, 4, 5, 6, 8]), cnt = round(mix(18, 46, T.density)), tw = r.range(.05, .16) * r.sign(), sh = mix(.9, .955, T.density), cyc = there([ground, ...inks.slice(0, r.int(1, 3))]), dx = r.range(-.006, .006), dy = r.range(-.006, .006), soft = r.chance(.4), a0 = r.range(0, TAU), L = lens(r, T, c);
      for (let i = 0; i < cnt; i++) { const d = R * 1.5 * pow(sh, i), t = a0 + tw * i, m = 120; const q = trace(n * m, u => { const s = u * n, k = floor(s) % n, v = s - floor(s), A1 = t + k / n * TAU, A2 = A1 + TAU / n; let x = mix(cos(A1), cos(A2), v), y = mix(sin(A1), sin(A2), v); if (soft) { const h = hypot(x, y); const b = .5; x = mix(x, x / h, b); y = mix(y, y / h, b); } return L(x * d + dx * i, y * d + dy * i); }); add(p => p.fill(q, cyc[(i + 1) % cyc.length])); }
      return steps;
    }
    if (kind === 'shell') { // the same envelope, with pores where the lines were
      const q = shell(r, T, c, R * .74), line = inks[0], soft = inks[1] ?? (dark ? 3 : 2), spark = dark ? r.pick([1, 2, 3]) : r.pick([1, 2]); part('Halo'); add(p => p.stroke(q.halo, soft, W)); part('Spines'); add(p => { p.fill(q.S, line); p.stroke(q.fine, line, W); }); part('Shell'); add(p => p.fill(q.body, line)); part('Pores'); add(p => { p.fill(q.holes, ground); p.fill(q.hot, spark); p.stroke(q.body, line, W * 3.5); }); part('Eye'); add(p => { p.fill(q.eye, ground); p.stroke(q.eye, line, W * 3); }); return steps;
    }
    const pool = r.chance(.35), base = second;
    if (pool) { part('Disc'); const d = disc(...c, R * r.range(.55, .8)); add(p => p.fill(d, base)); }
    const { groups, fine } = figure(r, T, c, R, null, W);
    const laid = groups.map((g, k) => [g, k]); if (!dark) laid.sort((a, b) => inks[b[1] % inks.length] - inks[a[1] % inks.length]); // darkest on top
    laid.forEach(([g, k]) => { part('Curves ' + (k + 1)); const i = inks[k % inks.length]; const path = join(...g); add(p => p.stroke(path, i, W * fine * (k ? 1 : 1.15), !dark && i >= 0)); });
    if (r.chance(.35)) { part('Eye'); const d = disc(...c, R * r.range(.05, .12)), i = r.pick(inks); add(p => p.fill(d, i)); }
    return steps;
  };

  styles.freakout = (r, T) => {
    const { steps, add, part } = stack('Pattern'), kind = r.chance(.4) || want ? r.pick(['form', 'form', 'lock', 'nest']) : r.pick([...Array(8).fill('field'), 'check', 'ribbon']), order = r.shuffle([1, 2, 3, 4]);
    const scale = r.chance(.5) ? r.pick([[0, -1], [0, 4], [1, -1], [0, 2]]) : r.pick([[0, 1, 2, 3, 4, -1], [0, 2, 3, 4], [1, 2, 4, -1], [0, 1, 3, -1], [0, ...order.slice(0, 2), -1]]), c = [r.pick([.5, .5, r.range(.25, .75)]), r.pick([.5, r.range(.3, .7)])];
    if (kind === 'field') {
      const sort = r.pick(['rings', 'rings', 'swirl', 'melt', 'melt', 'kaleido', 'pool', 'pool', 'pool']), inks = there(scale), f = liquid(r, T, sort, sort === 'kaleido' ? [.5, .5] : c, inks.length); add(p => p.field(f, inks));
      if (r.chance(.12) && sort !== 'melt') { part('Eye'); const d = r.range(.1, .22), at = sort === 'kaleido' ? [.5, .5] : c, a = scale[0], b = scale.at(-1), m = order[0]; add(p => { p.fill(disc(...at, d * 1.12), a); p.fill(disc(...at, d), b); p.fill(disc(...at, d * .62), m); p.fill(disc(...at, d * .3), a); }); }
    }
    if (kind === 'form') { // echoes of a slice, bent
      const q = kit.hero(r), inks = there(scale), s = r.range(.7, 2.2), a = r.range(0, TAU), ca = cos(a) * s, sa = sin(a) * s, wx = wobble(r, mix(0, .09, T.energy), 7), wy = wobble(r, mix(0, .09, T.energy), 7), b = mix(18, 70, T.density) / s; add(p => p.field((x, y) => { const u = x + wx(x, y) - c[0], v = y + wy(x, y) - c[1]; return q.h(.5 + u * ca - v * sa, .5 + u * sa + v * ca) * b + .5; }, inks));
    }
    if (kind === 'lock') { // a board of slices, dark on light on dark
      const n = r.int(2, 7), i1 = scale[0], i2 = scale.at(-1), i3 = r.pick(order.filter(i => i !== i1 && i !== i2)), S = [0, 1, 2].map(() => kit.hero(r).path(0, 170)), rule = r.pick(['same', 'turn', 'turn', 'mixed']), boxes = new Path(), A = [], B = [], C = [], k = r.range(.9, 1.35), hot = r.chance(.5) ? r.int(2, 9) : 0;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (i + j) % 2; if (o) boxes.rect(i / n, j / n, 1 / n, 1 / n); (hot && (i * 3 + j * 5) % hot === 0 ? C : o ? A : B).push([rect(i / n, j / n, 1 / n, 1 / n), put(S[rule === 'mixed' ? (i + 2 * j) % 3 : 0], (i + .5) / n, (j + .5) / n, k / n, rule === 'turn' ? (i % 2 ? j % 2 ? 2 : 1 : j % 2 ? 3 : 0) * PI / 2 : 0)]); }
      add(p => { p.flood(i1); p.fill(boxes, i2); }); part('Shapes'); add(p => { for (const [set, ink] of [[A, i1], [B, i2], [C, i3]]) for (const [cell, q] of set) k > 1 ? p.clip(cell, () => p.fill(q, ink)) : p.fill(q, ink); });
    }
    if (kind === 'nest') { // one slice inside another, all from the same solid, each turned
      const n = round(mix(7, 22, T.density)), inks = there(scale), tw = r.range(-.5, .5), z0 = r.range(1.5, 2.6), S = [...Array(n)].map((_, i) => put(kit.cut(r.chance(.2) ? r.f() : mix(.2, .8, i / n), 190), ...c, z0 * pow(.86, i), tw * i)); add(p => p.flood(inks[0])); part('Shapes'); add(p => S.forEach((q, i) => p.fill(q, inks[(i + 1) % inks.length])));
    }
    if (kind === 'check') { // op-art board, pushed out of flat
      const n = mix(7, 16, T.density), wx = wobble(r, mix(.02, .07, T.energy), 8), wy = wobble(r, mix(.02, .07, T.energy), 8), b = [r.range(.25, .75), r.range(.25, .75), r.range(.25, .4), r.range(.4, .72)], a = r.range(-.5, .5), ca = cos(a), sa = sin(a), i1 = r.pick([0, 0, 1]), i2 = r.pick([-1, 4, 3]);
      const warp = (x, y) => { let u = x + wx(x, y) - b[0], v = y + wy(x, y) - b[1]; const d = hypot(u, v) / b[2]; if (d < 1) { const s = mix(1 - b[3], 1, d * d * (2 - d * d)); u *= s; v *= s; } return [(u * ca - v * sa) * n, (u * sa + v * ca) * n]; };
      const cell = (x, y) => { const [u, v] = warp(x, y); return sin(u * PI) * sin(v * PI); }; const board = (x, y) => 1 + .49 * cell(x, y); // sign gives the board, with true edges
      add(p => p.field(board, [i1, i2]));
      part('Lens'); const sun = disc(b[0], b[1], b[2] * 1.0), i3 = r.pick(order.filter(i => i !== i1 && i !== i2)); add(p => p.clip(sun, () => p.field(board, [i1, i3])));
    }
    if (kind === 'ribbon') { // supergraphics: one course, many widths
      const ground = r.pick([-1, 0, 4]); part('Ground'); add(p => p.flood(ground));
      for (let k = 0, m = r.int(1, 3); k < m; k++) { part('Ribbon ' + (k + 1));
        const n = r.int(4, 6), w = r.range(.36, .62) / sqrt(m), cyc = r.shuffle([0, 1, 2, 3, 4, -1]).filter(i => i !== ground), q = new Path(), g = w * .62; let x = r.range(.1, .9), y = -.4, dir = 1;
        // straights and half or quarter turns, like a road plan
        q.moveTo(x, y); y = r.range(.1, .45); q.lineTo(x, y); const side = x < .5 ? 1 : -1, form = r.pick(['u', 'elbow', 's']);
        if (form === 'elbow') { q.arc(x + side * g, y, g, side > 0 ? PI : 0, PI / 2, side > 0); q.lineTo(x + side * 3, y + g); }
        if (form === 'u') { q.arc(x + side * g, y, g, side > 0 ? PI : 0, side > 0 ? 0 : PI, side > 0); q.lineTo(x + side * 2 * g, -.4); }
        if (form === 's') { q.arc(x + side * g, y, g, side > 0 ? PI : 0, PI / 2, side > 0); const e = x + side * (g + r.range(.02, .2)); q.lineTo(e, y + g); q.arc(e, y + 2 * g, g, -PI / 2, side > 0 ? 0 : PI, side < 0); q.lineTo(e + side * g, 1.5); }
        const flip = r.chance(.5), M = flip ? new DOMMatrix([1, 0, 0, -1, 0, 1]) : r.chance(.5) ? new DOMMatrix([0, 1, 1, 0, 0, 0]) : new DOMMatrix(), path = new Path(); path.addPath(q, M);
        add(p => { p.stroke(path, ground, w * 1.1); for (let i = 0; i < n; i++) p.stroke(path, cyc[i % cyc.length], w * (1 - i / n) ); });
      }
      if (r.chance(.6)) { part('Target'); const at = [r.range(.2, .8), r.range(.2, .8)], d = r.range(.12, .24), n = r.int(3, 5), cyc = r.shuffle([0, 1, 2, 3, 4, -1]); add(p => { for (let i = 0; i < n; i++) p.fill(disc(...at, d * (1 - i / n)), cyc[i]); }); }
    }
    return steps;
  };

  /*FORMS*/
  /*VISTA*/
  /*PLATE*/
  /*CHART*/
  /*SPECIMEN*/

  // ---- how close to stand. Most pictures are better as a detail or a pattern than as a scene.
  const VIEWS = { vista: [.5, .32, .18], plate: [.62, .16, .22], chart: [.58, .2, .22], spiro: [.62, .2, .18], specimen: [.5, .28, .22], freakout: [.74, .14, .12] };
  function busy(steps, palette, side, r) { // of a dozen places to look, the one with most going on, or one of the quieter ones
    const n = 96, d = print({ steps, palette, finish: 'flat', slip: Array(6).fill([0, 0]), salt: 1 }, n).data, E = new Float32Array(n * n); for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const k = (y * n + x) * 4; E[y * n + x] = min(120, abs(d[k] - d[k + 4]) + abs(d[k + 1] - d[k + 5])) + min(120, abs(d[k] - d[k + n * 4]) + abs(d[k + 1] - d[k + n * 4 + 1])); }
    const seen = [], calm = r.chance(.45); const w = max(3, round(side * n)); for (let i = 0; i < 12; i++) { const x = r.f() * (1 - side), y = r.f() * (1 - side), X = floor(x * n), Y = floor(y * n); let s = 0; for (let b = Y; b < min(n, Y + w); b++) for (let a = X; a < min(n, X + w); a++) s += E[b * n + a]; seen.push([s, x, y]); } return seen.sort((a, b) => b[0] - a[0])[calm ? 5 : 0].slice(1);
  }
  function blank(steps, palette) { const d = print({ steps, palette, finish: 'flat', slip: Array(6).fill([0, 0]), salt: 1 }, 48).data; let far = 0; const lo = [255, 255, 255], hi = [0, 0, 0]; for (let k = 0; k < d.length; k++) if (k % 4 < 3) { lo[k % 4] = min(lo[k % 4], d[k]); hi[k % 4] = max(hi[k % 4], d[k]); } for (let c = 0; c < 3; c++) far = max(far, hi[c] - lo[c]); return far < 24; } // a close-up of nothing
  function look(steps, style, palette, r, moved) {
    const [w0, near] = VIEWS[style], whole = moved ? w0 * .3 : w0, v = r.f(), all = p => steps.forEach(f => f(p)); if (v < whole) return steps;
    if (v < whole + near) { const side = 1 / r.pick([1.4, 1.7, 2, 2.4, 3, 4.2]), [x, y] = busy(steps, palette, side, r), z = 1 / side, t = r.pick([0, 0, 0, 1]), M = t ? [0, z, -z, 0, z * (y + side), -z * x] : [z, 0, 0, z, -z * x, -z * y]; return steps.map(f => { const g = p => p.move(M, () => f(p)); g.part = f.part; return finer(pow(z, -.9), g); }); }
    const side = 1 / r.pick([1, 1, 1.6, 2.4, 3.4]), [x, y] = side === 1 ? [0, 0] : busy(steps, palette, side, r), n = r.pick([2, 3, 3, 4, 4, 5, 6]), rule = r.pick(['mirror', 'mirror', 'mirror', 'spin', 'spin', 'spin', 'half']), c = 1 / n, places = [], odd = r.int(0, n * n - 1), z = 1 / side;
    const turn = (a, X, Y) => a === 0 ? [c, 0, 0, c, X, Y] : a === 1 ? [0, c, -c, 0, X + c, Y] : a === 2 ? [-c, 0, 0, -c, X + c, Y + c] : [0, -c, c, 0, X, Y + c];
    for (let j = 0; j < n; j++) for (let i = rule === 'half' ? -1 : 0; i < n; i++) { const X = i * c + (rule === 'half' && j % 2 ? c / 2 : 0), Y = j * c; places.push(rule === 'mirror' ? [i % 2 ? -c : c, 0, 0, j % 2 ? -c : c, X + (i % 2 ? c : 0), Y + (j % 2 ? c : 0)] : turn(rule === 'spin' ? (i % 2 ? j % 2 ? 2 : 1 : j % 2 ? 3 : 0) : rule === 'lost' && j * n + i === odd ? 1 : 0, X, Y)); }
    const f = p => p.tile(c, places, q => q.move([z, 0, 0, z, -z * x, -z * y], () => steps.forEach(g => g(q)))); f.part = 'Repeat'; return [finer(min(1, pow(z * c, -.9)), f)];
  }

  // ---- plan and print
  const STYLES = ['plate', 'chart', 'specimen', 'vista', 'spiro', 'freakout'];
  // What a picture is made from. `traits` run 0 to 1 and come from the seed for now; a sound
  // file can supply them instead without the styles knowing the difference.
  function settle({ seed, style, palette }) { // the seed decides whatever was left open. Relatives keep the style; one in five changes its colors
    const { root, alts } = family(seed), kid = breed(root), r = stream(root, 'plan'); let a = r.pick(['plate', 'plate', 'plate', 'plate', 'plate', 'chart', 'chart', 'chart', 'chart', 'specimen', 'specimen', 'specimen', 'specimen', 'vista', 'spiro', 'spiro', 'freakout']); const inks = q => q.pick(q.chance(.78) ? DRY : Object.keys(PALETTES).slice(DRY.length)); let b = inks(r), trail = root; if (kid) { a = kid.P.style; b = kid.from.palette.palette; }
    for (const n of alts) { trail += ' alt ' + n; const q = stream(trail.replace(/ alt /g, ' kin '), 'inks'); if (q.chance(.25)) b = inks(q); if (n % 10 === 6 || n % 10 === 9) a = q.pick(STYLES.filter(s => s !== a)); } return { seed, style: keyOf(root) ? 'image' : styles[style] ? style : a, palette: PALETTES[palette] ? palette : b };
  }
  // The drawing itself, before anything is laid over it. A child of two pictures may be made of both.
  function drawing(seed, style, traits, T = {}) {
    const t = stream(seed, 'traits'); for (const k of ['energy', 'density', 'weight']) { const v = t.f(); T[k] = clamp(traits[k] ?? v); }
    const photo = photoPlan(seed); if (photo) return { steps: photo, T, made: true };
    kit = later(stream(seed, 'forms')); want = been(seed, [2, 7, 8], 'forms'); // a child bred for its shapes, or its crossing, has to show them
    const steps = styles[style](stream(seed, style), T), guest = breed(family(seed).root)?.guest; if (!guest) return { steps, T, made: false };
    const other = { style: guest.style, steps: null }; const hold = [kit, want]; other.steps = drawing(guest.seed, guest.style, traits).steps; [kit, want] = hold;
    const under = guest.style === 'vista' && style !== 'vista'; // scenes only ever go underneath
    return { steps: under ? cross(other.steps, 'vista', seed, T, { style, steps }) : cross(steps, style, seed, T, other), T, made: true };
  }
  function plan({ seed, style, palette, traits = {}, finish = 'print' }) {
    ({ style, palette } = settle({ seed, style, palette })); 
    const photo = photoPlan(seed); if (photo) return { seed, style, palette, finish: FINISHES.includes(finish) ? finish : 'print', traits, steps: photo, slip: [...Array(6)].map((_, i) => i ? [.0004 * cos(i), .0004 * sin(i)] : [0, 0]), salt: floor(dice(seed.toLowerCase() + '/press')() * 1e9) };
    const line = stream(seed, 'line').range(.32, .8); const { steps: first, T, made } = drawing(seed, style, traits), fresh = d => family(seed).alts.some(n => d.includes(n % 10)); let steps = first; const fr = stream(seed, 'frame'), frame = fr.f(), ac = stream(seed, 'accident'); const mixed = made ? fresh([4, 8]) : stream(seed, 'mixed').chance(.4) || been(seed, [4, 8], 'cross') || want && !['plate', 'specimen', 'freakout'].includes(style); const own = settle({ seed }).palette, unless = (was, now) => now === was || !blank(now, own) ? now : was; if (mixed) steps = unless(steps, cross(steps, style, seed, T)); if (ac.chance(mixed || made ? .16 : style === 'vista' ? .2 : .4) || (made ? fresh([5]) : been(seed, [5], 'over'))) steps = unless(steps, overlay(steps, ac)); steps = steps.map(f => finer(line, f)); steps = unless(steps, look(steps, style, own, stream(seed, 'view'), been(seed, [3, 7], 'view'))); // always judged in the seed's own colors, so a new palette never moves the crop
    if (frame < .1) { const m = fr.range(.035, .06), q = join(rect(-1, -1, 3, 3)); q.roundRect(m, m, 1 - 2 * m, 1 - 2 * m, 0); const f = p => p.fill(q, -1, false, 'evenodd'); f.part = 'Frame'; steps.push(f); }
    const pr = stream(seed, 'press'), slip = [...Array(6)].map((_, i) => { const a = pr.range(0, TAU), d = i ? pr.range(.0002, .0011) : 0; return [cos(a) * d, sin(a) * d]; });
    return { seed, style, palette, finish: FINISHES.includes(finish) ? finish : 'print', traits: T, steps, slip, salt: floor(pr.f() * 1e9) };
  }

  // Finishes are pixels only. An SVG has no use for them.
  //   print: grain and a slight misfit. flat: neither. copier: a copy of a copy.
  //   swap: each color is copied on its own, in the wrong toner. slab: the picture boiled down to a few huge masses.
  //   coarse: one screen of very large dots. edges: only the places where something changes.
  const FINISHES = ['print', 'flat', 'copier', 'swap', 'slab', 'coarse', 'edges'];

  // Prints one tile of a picture that is `size` pixels square.
  const plan_ = q => plan(q); // inside print, `plan` is the picture being printed
  function print(plan, size, x0 = 0, y0 = 0, w = size, h = size) {
    const kind = plan.finish, loose = kind === 'print' || kind === 'copier' ? 1 : 0, m = Math.ceil(size * (kind === 'swap' ? .13 : kind === 'slab' ? .006 : kind === 'coarse' ? .034 : .003)) + 2, W = w + 2 * m, H = h + 2 * m, ctx = [0, 1].map(() => { const x = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.setTransform(size, 0, 0, size, m - x0, m - y0); return x; });
    const p = pen(...ctx, { W, H, x0: x0 - m, y0: y0 - m, S: size }); for (const s of plan.steps) s(p);
    const src = ctx.map(x => x.getImageData(0, 0, W, H).data), out = new ImageData(w, h), o = out.data, [paper, ...inks] = PALETTES[plan.palette].map(rgb);
    const run = inks.map((c, i) => ({ i, c })).reverse().map(({ i, c }) => { // light inks first, key last
      const dx = plan.slip[i][0] * size * loose, dy = plan.slip[i][1] * size * loose, ix = floor(dx), iy = floor(dy), fx = dx - ix, fy = dy - iy;
      return { d: src[i < 3 ? 0 : 1], ch: i % 3 + ((iy * W + ix) * 4), c, a: (1 - fx) * (1 - fy) / 255, b: fx * (1 - fy) / 255, e: (1 - fx) * fy / 255, f: fx * fy / 255 };
    });
    // Grain is laid in the unit square too, so it does not shrink when the picture grows.
    const N = 1300, hash = (x, y, s) => { let v = Math.imul(x, 374761393) + Math.imul(y, 668265263) + s | 0; v = Math.imul(v ^ v >>> 13, 1274126177); return ((v ^ v >>> 16) >>> 0) / 4294967296; };
    const fleck = (x, y, gx, gy) => { const u = (x + x0 + .5) / size * N - gx - .35 - .3 * hash(gx, gy, 5), v = (y + y0 + .5) / size * N - gy - .35 - .3 * hash(gx, gy, 9); return .3 * clamp((.36 - sqrt(u * u + v * v)) * size / N + .5); }; // a round pinhole in the ink
    const R4 = W * 4, noise = (u, v, f, s) => { const X = u * f, Y = v * f, i = floor(X), j = floor(Y), a = smooth(X - i), b = smooth(Y - j); return mix(mix(hash(i, j, s), hash(i + 1, j, s), a), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), a), b); }, S = plan.salt;
    if (kind === 'coarse' || kind === 'edges') { // read the picture, then draw a different one from it
      const lum = new Float32Array(W * H), tone = inks.map(c => (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255), pale = (paper[0] * .3 + paper[1] * .59 + paper[2] * .11) / 255; for (let k = 0; k < lum.length; k++) { let L = pale; for (let i = inks.length - 1; i >= 0; i--) { const v = src[i < 3 ? 0 : 1][k * 4 + i % 3] / 255; if (v) L += v * (tone[i] - L); } lum[k] = L; }
      const key = inks[0], cell = [52, 64, 40][S % 3], a = [.262, .785, 1.309][(S >> 3) % 3], ca = cos(a), sa = sin(a), px = size / cell, seen = new Map(), t = max(1, size * .0012), dark = tone[0], span = pale - dark || 1;
      const at = (x, y) => lum[clamp(round(y), 0, H - 1) * W + clamp(round(x), 0, W - 1)], dot = (i, j) => { const id = i * 9973 + j; let v = seen.get(id); if (v !== undefined) return v; const u = (i + .5) * px, w2 = (j + .5) * px, X = u * ca - w2 * sa - x0 + m, Y = u * sa + w2 * ca - y0 + m; v = 0; for (const [p, q] of [[0, 0], [.28, 0], [-.28, 0], [0, .28], [0, -.28]]) v += at(X + p * px, Y + q * px); v = sqrt(clamp((pale - v / 5) / span * 1.05)) * .72 * px; seen.set(id, v); return v; };
      for (let y = 0, q = 0; y < h; y++) for (let x = 0; x < w; x++, q += 4) { let v = 0;
        if (kind === 'coarse') { const X = x + x0, Y = y + y0, u = (X * ca + Y * sa) / px, z = (Y * ca - X * sa) / px, i = floor(u), j = floor(z); for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) v = max(v, clamp(dot(i + b, j + c) - hypot(u - i - b - .5, z - j - c - .5) * px + .5)); }
        else { const X = x + m, Y = y + m, g = hypot(at(X + t, Y) - at(X - t, Y), at(X, Y + t) - at(X, Y - t)); v = clamp((g - .05) * 9); }
        for (let c = 0; c < 3; c++) o[q + c] = paper[c] + (key[c] - paper[c]) * v; o[q + 3] = 255; }
      return out;
    }
    if (kind === 'swap' || kind === 'slab') {
      const pic = new Uint8ClampedArray(W * H * 3), light = new Uint8ClampedArray(W * H); for (let k = 0; k < W * H; k++) { let r = paper[0], g = paper[1], b = paper[2]; for (let i = inks.length - 1; i >= 0; i--) { const v = src[i < 3 ? 0 : 1][k * 4 + i % 3] / 255; if (v) { r += v * (inks[i][0] - r); g += v * (inks[i][1] - g); b += v * (inks[i][2] - b); } } pic[k * 3] = r; pic[k * 3 + 1] = g; pic[k * 3 + 2] = b; light[k] = r * .3 + g * .59 + b * .11; }
      const get = (X, Y, c) => { X = clamp(X, 0, W - 1.001); Y = clamp(Y, 0, H - 1.001); const i = X | 0, j = Y | 0, a = X - i, b = Y - j, k = (j * W + i) * 3 + c, s = W * 3; return (pic[k] * (1 - a) + pic[k + 3] * a) * (1 - b) + (pic[k + s] * (1 - a) + pic[k + s + 3] * a) * b; }, see = (X, Y) => (get(X, Y, 0) * .3 + get(X, Y, 1) * .59 + get(X, Y, 2) * .11) / 255;
      const cloud = (u, v, f, s) => noise(u, v, f, s) * .65 + noise(u, v, f * 2.7, s + 7) * .35, tone = c => c[0] * .3 + c[1] * .59 + c[2] * .11, sheet = [238, 234, 224];
      if (kind === 'swap') { // each layer of color is copied on its own, in the wrong toner
        const low = tone(inks[0]) / 255, high = max(tone(paper) / 255, low + .3), soot = [[36, 32, 46], [44, 30, 32], [28, 38, 44]][(S >> 2) % 3], t = .006 * size, order = [[0, 1, 2], [1, 2, 0], [2, 0, 1]][(S >> 7) % 3], C = [0, 0, 0];
        const set = [[[24, 150, 165], [232, 92, 84], [240, 196, 92]], [[62, 82, 178], [240, 128, 160], [236, 214, 130]], [[46, 128, 92], [240, 130, 60], [190, 170, 222]], [[96, 160, 206], [150, 78, 52], [242, 170, 176]], [[120, 96, 170], [214, 180, 40], [130, 200, 180]]][(S >> 4) % 5];
        for (let y = 0, q = 0; y < h; y++) { const V = (y + y0) / size, Y = y + m; for (let x = 0; x < w; x++, q += 4) { const u = (x + x0) / size, X = x + m, gr = hash(u * 3000 | 0, V * 3000 | 0, S) - .5, streak = noise(u, 0, 240, S) > .86 ? .1 : 0, lines = clamp(((light[Y * W + X] / 255 - low) / (high - low) - .13 + (noise(u, V, 5, S) - .5) * .2) * 5 + .5 + gr * .7 + streak);
          let r = 1, g = 1, b = 1; for (let i = 0; i < 3; i++) { const from = i === 0 ? get(X + t, Y - t, 0) : i === 1 ? get(X - t * 1.5, Y + t * .4, 1) : get(X + t * .3, Y + t * 1.6, 2), v = clamp(([.62, .5, .5][i] - from / (paper[i] || 1) + (cloud(u, V, 2.6 + i * 1.1, S + 60 + i) - .5) * 1.5 + (hash(u * 2200 | 0, V * 2200 | 0, S + i * 9) - .5) * .5) * 3.4 + .3) * .92, c = set[order[i]]; r *= 1 - v + v * c[0] / 255; g *= 1 - v + v * c[1] / 255; b *= 1 - v + v * c[2] / 255; }
          C[0] = r * sheet[0]; C[1] = g * sheet[1]; C[2] = b * sheet[2]; const k = clamp(lines * 1.1 + .12); for (let c = 0; c < 3; c++) o[q + c] = C[c] * k + soot[c] * (1 - k) + .5; o[q + 3] = 255; } }
        return out;
      }
      // Slab. Seen from far away, detail is only darkness, and darkness has a shape. The whole picture is
      // read small, so every tile of a big export agrees on where the masses are.
      const F = dice('slab ' + S), pick = a => a[floor(F() * a.length)], between = (a, b) => a + (b - a) * F(), n = 320;
      const far = (p, r) => { const d = print({ ...p, finish: 'flat' }, n).data; let a = new Float32Array(n * n), b = new Float32Array(n * n); for (let k = 0; k < a.length; k++) a[k] = (d[k * 4] * .3 + d[k * 4 + 1] * .59 + d[k * 4 + 2] * .11) / 255; for (let go = 0; go < 6; go++) { const step = go % 2 ? n : 1; for (let j = 0; j < n; j++) { const at = go % 2 ? j : j * n; let s = 0; const g = i => a[at + clamp(i, 0, n - 1) * step]; for (let i = -r; i <= r; i++) s += g(i); for (let i = 0; i < n; i++) { b[at + i * step] = s / (2 * r + 1); s += g(i + r + 1) - g(i - r); } } [a, b] = [b, a]; } const q = Float32Array.from(a).sort(); return { under: v => { let a = 0, b = q.length; while (a < b) { const k = a + b >> 1; if (q[k] < v) a = k + 1; else b = k; } return a / q.length; }, cut: f => q[clamp(floor(f * n * n), 0, n * n - 1)], span: max(.06, q[floor(n * n * .95)] - q[floor(n * n * .05)]), at: (u, v) => { const fold = t => { t = abs(t) % 2; return (t > 1 ? 2 - t : t) * (n - 1.001); }; u = fold(u); v = fold(v); const i = u | 0, j = v | 0, x = u - i, y = v - j, k = j * n + i; return (a[k] * (1 - x) + a[k + 1] * x) * (1 - y) + (a[k + n] * (1 - x) + a[k + n + 1] * x) * y; } }; };
      const mass = far(plan, pick([1, 1, 2])), wide = F() < .3 ? far(plan_({ seed: plan.seed + ' alt ' + (10 * floor(1 + F() * 99) + 9) }), pick([2, 3, 5])) : far(plan, pick([2, 4, 6]));
      // Cut where the picture falls apart by itself: the emptiest tone within reach.
      const split = (m, a, b) => { let best = 0, few = 9; for (let k = 0; k <= 24; k++) { const v = m.cut(a + (b - a) * k / 24); for (const w of [v - m.span * .07, v + m.span * .07]) { const f = m.under(w + m.span * .06) - m.under(w - m.span * .06), c = m.under(w); if (c < a * .8 || c > 1 - (1 - b) * .8) continue; if (f + .1 * abs(c - (a + b) / 2) < few) { few = f + .1 * abs(c - (a + b) / 2); best = w; } } } return few < 9 ? best : m.cut((a + b) / 2); };
      const sets = [[232, 84, 56], [222, 178, 60], [60, 120, 104], [206, 72, 48], [74, 84, 160], [196, 120, 60], [236, 120, 140], [170, 176, 60], [110, 160, 190], [160, 60, 60], [240, 196, 60], [44, 110, 150], [150, 190, 176], [238, 140, 50], [150, 150, 146], [186, 168, 130], [128, 104, 150]], t1 = pick(sets), t2 = pick(sets), soot = pick([[24, 23, 28], [24, 23, 28], [30, 27, 26], [24, 34, 62], [70, 24, 30], [22, 48, 42]]);
      const cut0 = split(mass, .28, .66), z = pick([1.5, 2.2, 3, 4.2]), a = pick([0, 1, 1, 2, 3, .5]) * PI / 2, mirror = F() < .4 ? -1 : 1, ca = cos(a) / z, sa = sin(a) / z, cx = between(.25, .75), cy = between(.25, .75), tilt = F() < .5 ? -1 : 1, cut1 = split(wide, .25, .75), on = F() < .4, second = F() < .45, cut2 = split(mass, cut0 > 0 ? min(.8, mass.under(cut0) + .08) : .5, .93), say = on && (tilt > 0 ? wide.under(cut1) : 1 - wide.under(cut1)) > .55 ? -tilt : tilt; // an opaque shape may not bury the picture
      const press = (d, soft, gr) => clamp(d * soft + .5 + gr), e = .0016 * size;
      for (let y = 0, q = 0; y < h; y++) { const V = (y + y0) / size, Y = y + m; for (let x = 0; x < w; x++, q += 4) { const u = (x + x0) / size, X = x + m, i = u * 3000 | 0, j = V * 3000 | 0, g0 = hash(i, j, S) - .5, g1 = hash(i, j, S + 3) - .5, crumb = (noise(u, V, 260, S + 6) - .5) * .1 + (cloud(u, V, 5, S + 8) - .5) * .16, streak = noise(u, 0, 240, S) > .9 ? .06 : 0, pin = hash(i >> 1, j >> 1, S + 1);
        const p = (u - .5) * mirror, r2 = V - .5, M = mass.at(u, V), L = (see(X, Y) * 2 + see(X - e, Y) + see(X + e, Y) + see(X, Y - e) + see(X, Y + e)) / 6, D = M * .62 + L * .38;
        const v0 = press((cut0 - D) / mass.span + crumb * .8 - streak, 16, g0 * .8) * (pin > .9975 ? .3 : 1), v1 = press((cut1 - wide.at(cx + p * ca - r2 * sa, cy + p * sa + r2 * ca)) / wide.span * say + crumb * .7, 22, g1 * .7) * (pin < .002 ? .2 : .97), v2 = second ? press((cut2 - M) / mass.span + crumb * .6, 14, g1 * .8) * .95 : 0;
        for (let c = 0; c < 3; c++) { let C = sheet[c] * (1 - v2 + v2 * t2[c] / 255); if (!on) C *= 1 - v1 + v1 * t1[c] / 255; C += (soot[c] - C) * v0; if (on) C += (t1[c] * .97 - C) * v1; o[q + c] = C + .5 + g0 * 7; } o[q + 3] = 255; } }
      return out;
    }
    const flat = kind === 'flat', copier = kind === 'copier', GX = new Int32Array(w), G3 = new Int32Array(w), RX = new Int32Array(w), TX = new Float64Array(w), streaks = new Float64Array(w); // what depends on the column alone
    if (!flat) for (let x = 0; x < w; x++) { const u = (x + x0) / size, c = u * 90; GX[x] = u * N | 0; G3[x] = u * 3000 | 0; RX[x] = c | 0; TX[x] = smooth(c - RX[x]); if (copier) streaks[x] = noise(u, 0, 240, S) > .86 ? .16 : 0; }
    for (let y = 0, q = 0; y < h; y++) { const V = (y + y0) / size, gy = V * N | 0, g3 = V * 3000 | 0, cy = V * 90, ry = cy | 0, ty = smooth(cy - ry); let last = -1, c0 = 0, c1 = 0, c2 = 0, c3 = 0;
      for (let x = 0, k = ((y + m) * W + m) * 4; x < w; x++, q += 4, k += 4) {
        let hold = 1, g = 0, pin = 0, R = paper[0], G = paper[1], B = paper[2]; // hold: how much ink the paper took
        if (!flat) { const rx = RX[x], tx = TX[x]; if (rx !== last) { last = rx; c0 = hash(rx, ry, S); c1 = hash(rx + 1, ry, S); c2 = hash(rx, ry + 1, S); c3 = hash(rx + 1, ry + 1, S); } const cloud = mix(mix(c0, c1, tx), mix(c2, c3, tx), ty); g = hash(G3[x], g3, S); pin = hash(GX[x], gy, S + 1); hold = 1 - .035 * cloud - g * .05 - (pin > .994 - .012 * cloud ? fleck(x, y, GX[x], gy) : 0); }
        for (let i = 0; i < run.length; i++) { const l = run[i], d = l.d, n = k + l.ch, p0 = d[n], p1 = d[n + 4], p2 = d[n + R4], p3 = d[n + R4 + 4]; if (!(p0 | p1 | p2 | p3)) continue; let v = p0 * l.a + p1 * l.b + p2 * l.e + p3 * l.f; if (v < .004) continue; v *= hold; const c = l.c, t = .28, u = 1 - t; R += v * (c[0] * (u + t * R / 255) - R); G += v * (c[1] * (u + t * G / 255) - G); B += v * (c[2] * (u + t * B / 255) - B); }
        if (copier) { const L = (R * .3 + G * .59 + B * .11) / 255, z = clamp((L - .5 + (noise((x + x0) / size, V, 5, S) - .5) * .22) * 3 + .5 + (g - .5) * .75 + streaks[x] - (pin > .9965 ? .8 : 0)); R = 26 + z * 214; G = 25 + z * 212; B = 28 + z * 202; }
        o[q] = R + .5; o[q + 1] = G + .5; o[q + 2] = B + .5; o[q + 3] = 255;
      } }
    return out;
  }

  /*PHOTO*/
  /*SVG*/
  /*NAMES*/
  return { VERSION, STYLES, PALETTES, FINISHES, settle, breed: cross2, plan, print, svg, randomSeed, lend, borrows, KINDS };
})();
