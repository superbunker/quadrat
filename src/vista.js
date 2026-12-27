  // Vista: one impossible building, a land for it, and a sky that has got out of hand.
  const SCHEMES = [ // ink slots: sky, second sky, sun, second sun, far land, near land, ground, stripe, lit face, shade
    { sky: 4, sky2: 3, sun: 2, sun2: -1, far: 3, near: 2, ground: 1, mark: 0, lit: -1, dark: 0, mid: 1 },
    { sky: 2, sky2: 3, sun: 4, sun2: -1, far: 1, near: 0, ground: 3, mark: 1, lit: -1, dark: 0, mid: 1 },
    { sky: 0, sky2: 1, sun: 4, sun2: 2, far: 1, near: 2, ground: 3, mark: 0, lit: -1, dark: 0, mid: 2 },
    { sky: 0, sky2: 1, sun: 2, sun2: 4, far: 1, near: 3, ground: 4, mark: 2, lit: -1, dark: 1, mid: 3 },
    { sky: -1, sky2: 3, sun: 2, sun2: 1, far: 3, near: 2, ground: 1, mark: 0, lit: 4, dark: 0, mid: 2 },
    { sky: 3, sky2: 4, sun: -1, sun2: 2, far: 2, near: 1, ground: 4, mark: 2, lit: -1, dark: 0, mid: 1 },
    { sky: 1, sky2: 2, sun: 4, sun2: 3, far: 0, near: 2, ground: 4, mark: 3, lit: -1, dark: 0, mid: 3 },
  ];

  const buildings = {
    // stacked saucers on one stem
    saucers(k) { const { r, x, g, w, h, add, C } = k, n = r.int(2, 4), st = w * r.range(.07, .11); k.column(x, g - h, st, h);
      for (let i = 0; i < n; i++) { const y = g - h * mix(.36, .97, n > 1 ? i / (n - 1) : 1), a = w * .5 * mix(1, .42, i / max(1, n - 1)) * (n === 2 && !i ? .8 : 1), b = a * .17; k.saucer(x, y, a, b); }
      k.mast(x, g - h - w * .09, h * .22); },
    // a stepped mass with a round hole clean through it
    ring(k) { const { r, x, g, w, h, add, C, s } = k, n = r.int(3, 6), d = min(w, h) * .23, hy = g - h * .5, hole = disc(x, hy, d), t = w * .09;
      const body = m => { const p = new Path(); p.moveTo(x - w / 2 + m, g); for (let i = 0; i < n; i++) { const e = w / 2 * (1 - i / n * .5), a = g - h * i / n, b = g - h * (i + 1) / n; p.lineTo(x - e + m, a); p.lineTo(x - e + m, b); } for (let i = n - 1; i >= 0; i--) { const e = w / 2 * (1 - i / n * .5), a = g - h * (i + 1) / n, b = g - h * i / n; p.lineTo(x + e + m, a); p.lineTo(x + e + m, b); } p.closePath(); return p; };
      const face = body(0), back = new Path(); for (let i = 0; i <= 12; i++) back.addPath(body(s * t * i / 12));
      const cut = join(ALL(), disc(x, hy, d)); const through = new Path(); through.addPath(disc(x, hy, d));
      add(p => p.clip(cut, () => { p.fill(back, C.dark); p.fill(face, C.lit); }, 'evenodd'));
      add(p => p.clip(through, () => { const o = join(ALL(), disc(x + s * t, hy, d)); p.fill(o, C.mid, false, 'evenodd'); }));
      const lines = new Path(); for (let i = 1; i < n; i++) { const e = w / 2 * (1 - i / n * .5); lines.moveTo(x - e, g - h * i / n); lines.lineTo(x + e, g - h * i / n); } add(p => p.clip(cut, () => p.stroke(lines, C.dark, .0016), 'evenodd')); },
    // arches within arches
    gate(k) { const { r, x, g, w, h, add, C } = k, n = r.int(4, 7), c = there([C.lit, C.mid, C.dark]), leg = h - w / 2;
      const arch = e => { const p = new Path(); p.moveTo(x - e, g); p.lineTo(x - e, g - leg); p.arc(x, g - leg, e, PI, 0); p.lineTo(x + e, g); p.closePath(); return p; };
      const inner = .3; for (let i = 0; i < n; i++) { const o = w / 2 * mix(1, inner, i / n), q = w / 2 * mix(1, inner, (i + 1) / n), p2 = join(arch(o), arch(q)); add(p => p.fill(p2, c[i % c.length], false, 'evenodd')); } },
    // a ball in a cradle
    orb(k) { const { r, x, g, w, h, add, C, s } = k, R = min(w * .42, h * .42), y = g - h + R, n = r.int(3, 5);
      for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, q = poly([[x + u * R * .62 - .006, y + R * .4], [x + u * R * .62 + .006, y + R * .4], [x + u * R * 1.12 + .012, g], [x + u * R * 1.12 - .012, g]]); add(p => p.fill(q, u * s > .1 ? C.dark : C.mid)); }
      k.ball(x, y, R); const band = disc(x, y, R * 1.32, R * .2), front = rect(x - R * 1.6, y, R * 3.2, R), ball = disc(x, y, R);
      const slab = join(disc(x, y, R * 1.34, R * .21), disc(x, y - R * .03, R * 1.04, R * .11)); add(p => p.clip(front, () => p.fill(slab, C.lit, false, 'evenodd'))); add(p => p.clip(front, () => p.stroke(band, C.dark, .0018))); },
    // slabs stacked wider as they rise
    inverted(k) { const { r, x, g, w, h, add, C, s } = k, n = r.int(4, 7), d = w * .13 * s, t = h / n;
      for (let i = 0; i < n; i++) { const e = w / 2 * mix(.2, 1, pow(i / (n - 1), 1.2)), y = g - t * i; k.box(x - e, y - t * .78, e * 2, t * .78, d * mix(.4, 1, i / n)); if (i < n - 1) { const f = e * .82; k.box(x - f, y - t, f * 2, t * .22, 0, C.dark); } } },
    // soft towers with portholes
    pills(k) { const { r, x, g, w, h, add, C, s } = k, n = r.int(3, 5), a = w / (n * .82), hs = r.shuffle([1, .8, .62, .9, .48]).slice(0, n);
      hs.map((v, i) => [v, i]).sort((p, q) => q[0] - p[0]).forEach(([v, i]) => { const X = x - w / 2 + a / 2 + i * (w - a) / (n - 1), H = h * v, q = new Path(); q.roundRect(X - a / 2, g - H, a, H + a, a / 2); const cut = rect(X - a, g - H - .1, a * 2, H + .1), side = X + s * a * .12;
        const dark = rect(min(side, side + s * a), g - H - .1, a, H + .2); add(p => p.clip(cut, () => { p.fill(q, C.lit); p.clip(q, () => p.fill(dark, C.dark)); }));
        const m = floor((H - a * .55) / (a * .5)), eyes = new Path(); for (let j = 0; j < m; j++) { const y = g - H + a * (.55 + j * .5); eyes.moveTo(X - s * a * .16 + a * .12, y); eyes.arc(X - s * a * .16, y, a * .12, 0, TAU); } if (v > .55) add(p => p.fill(eyes, C.mid)); }); },
    // three beams that cannot meet, and do. Corners in thirds of a triangle, one face turned twice.
    tribar(k) { const { x, g, w, h, add, C } = k, R = min(w, h) * .74, y = g - R * .5, e = .105;
      const at = q => { const p = [0, 0]; q.forEach((v, i) => { const a = -PI / 2 + i * TAU / 3; p[0] += v * R * cos(a); p[1] += v * R * sin(a); }); return [x + p[0], y + p[1]]; }, turn = (q, n) => n ? turn([q[2], q[0], q[1]], n - 1) : q;
      const face = [[1 - e, e, 0], [e, 1 - e, 0], [e, 2 * e, 1 - 3 * e], [2 * e, 2 * e, 1 - 4 * e], [2 * e, 1 - 3 * e, e], [1 - e, 0, e]];
      [0, 1, 2].forEach(n => { const q = poly(face.map(v => at(turn(v, n)))); add(p => p.fill(q, [C.lit, C.mid, C.dark][n])); }); },
  };

  // -- buildings nobody drew. One strong idea each, then exact symmetry and exact repeats.
  // Turned: a random outline spun on a lathe.
  buildings.turned = k => {
    const { r, x, g, w, h, add, C, s } = k, N = 220, idea = r.pick(['beads', 'beads', 'swell', 'swell', 'bulb', 'discs', 'spindle', 'steps']), rad = new Array(N + 1), hump = (t, c, b) => Math.exp(-(((t - c) / b) ** 2));
    const ratio = r.range(.62, 1.06), n = r.int(2, 5), neck = r.range(.1, .34), rise = r.chance(.3), pw = r.pick([.5, .5, 1, 2]), c1 = r.range(.3, .82), b1 = r.range(.1, .26), foot = r.range(.15, .8), tip = r.range(.03, .3), ks = [...Array(5)].map(() => r.range(.12, 1));
    const cuts = [0]; for (let i = 0; i < n; i++) cuts.push(cuts[i] + pow(ratio, i)); cuts.forEach((v, i) => cuts[i] = v / cuts[n]);
    for (let i = 0; i <= N; i++) { const t = i / N; let v = 0;
      if (idea === 'beads' || idea === 'discs' || idea === 'steps') { let j = 0; while (j < n - 1 && t > cuts[j + 1]) j++; const u = (t - cuts[j]) / (cuts[j + 1] - cuts[j]), z = pow(ratio, j); v = idea === 'beads' ? mix(neck, 1, pow(sin(PI * clamp(u, .02, .98)), pw)) * z : idea === 'discs' ? (neck * .5 + .92 * pow(max(0, 1 - abs(u - .62) / .3), .55)) * z : z * (pw > 1 ? 1 - u * .35 : 1); }
      if (idea === 'swell') { const q = t * 4, j = min(3, floor(q)), u = smooth(q - j); v = mix(ks[j], ks[j + 1], u); }
      if (idea === 'bulb') v = max(neck * .7 * mix(1, .6, t), sqrt(max(0, 1 - ((t - c1) / b1) ** 2)), foot * hump(t, 0, .12));
      if (idea === 'spindle') v = mix(tip, 1, pow(sin(PI * pow(t, rise ? 1.8 : .6)), pw));
      rad[i] = v; }
    if (idea !== 'steps' && idea !== 'discs' && r.chance(.6)) for (let i = 0; i <= N; i++) rad[i] *= sqrt(clamp((1 - i / N) / .1)); // rounded off
    if (rise && idea !== 'spindle') rad.reverse();
    const top = max(...rad), W = w * (idea === 'spindle' ? r.range(.3, .55) : idea === 'discs' ? 1 : r.range(.5, .9)) / 2 / top, R = t => { const q = clamp(t) * N, i = min(N - 1, floor(q)); return mix(rad[i], rad[i + 1], q - i) * W; };
    const side = a => rad.map((v, i) => [x + a * v * W, g - h * i / N]), body = poly([...side(-1), ...side(1).reverse()]), box = [x - w, g - h, 2 * w, h];
    const shade = screen(box, (X, Y) => { const q = R((g - Y) / h); if (q < 1e-5) return 0; const u = (X - x) / q * s; return u > 1.2 ? 1 : (u + .12) * 1.55; }, { pitch: .0072 });
    const skin = r.pick(['plain', 'plain', 'bands', 'ribs']), marks = new Path();
    if (skin === 'bands') { const m = r.pick([5, 7, 9, 12]); for (let i = 0; i < m; i++) { const y = g - h * (i + .5) / m, e = R((i + .5) / m) * .12, t = h / m * .42; marks.moveTo(x - w, y - e); marks.quadraticCurveTo(x, y + e, x + w, y - e); marks.lineTo(x + w, y - e - t); marks.quadraticCurveTo(x, y + e - t, x - w, y - e - t); marks.closePath(); } }
    if (skin === 'ribs') { for (let j = -5; j <= 5; j++) { const a = sin(j / 6 * PI / 2); side(a).forEach(([X, Y], i) => i ? marks.lineTo(X, Y) : marks.moveTo(X, Y)); } }
    add(p => { p.fill(body, C.lit); p.clip(body, () => { if (skin === 'bands') p.fill(marks, C.mid); if (skin === 'ribs') p.stroke(marks, C.dark, .0014); p.fill(shade, C.dark, true); }); });
    k.shape = body; k.foot = max(R(0), R(.02)) * 2; if (r.chance(.3) && !rise) k.mast(x, g - h - h * .02, h * .2);
  };

  // Carved: one plain solid, one kind of cut.
  buildings.carved = k => {
    const { r, x, g, w, h, add, C, s } = k, form = r.pick(['block', 'slab', 'dome', 'arch', 'disc', 'wedge', 'pylon', 'fin', 'keyhole']), t = w * r.range(.06, .16), body = new Path();
    let W = w, H = h, mid = .5; const line = (...q) => { q.forEach(([a, b], i) => i ? body.lineTo(x + a * W / 2, g - b * H) : body.moveTo(x + a * W / 2, g - b * H)); body.closePath(); };
    if (form === 'block') { H = min(h, w) * .85; line([-1, 0], [-1, 1], [1, 1], [1, 0]); }
    if (form === 'slab') { W = w * r.range(.38, .6); line([-1, 0], [-1, 1], [1, 1], [1, 0]); }
    if (form === 'dome') { W = w * 1.25; H = W / 2; mid = .45; body.arc(x, g, W / 2, PI, 0); body.closePath(); }
    if (form === 'arch') { W = w * r.range(.5, .8); body.moveTo(x - W / 2, g); body.lineTo(x - W / 2, g - H + W / 2); body.arc(x, g - H + W / 2, W / 2, PI, 0); body.lineTo(x + W / 2, g); body.closePath(); mid = .55; }
    if (form === 'disc') { W = min(w, h) * 1.05; H = W * .93; const a = Math.asin(.86); body.arc(x, g - W * .43, W / 2, PI - a, a); body.closePath(); mid = .46; }
    if (form === 'wedge') { line([-1, 0], [-s * 1 > 0 ? 1 : -1, 1], [1, 0]); mid = .3; }
    if (form === 'pylon') { const e = r.range(.25, .6); line([-1, 0], [-e, 1], [e, 1], [1, 0]); mid = .48; }
    if (form === 'fin') { body.moveTo(x - s * W / 2, g); body.quadraticCurveTo(x + s * W * .1, g - H * .1, x + s * W * .28, g - H); body.quadraticCurveTo(x + s * W * .36, g - H * .3, x + s * W / 2, g); body.closePath(); mid = .16; }
    if (form === 'keyhole') { const q = min(w, h) * .36; body.moveTo(x - q * 1.25, g); body.arc(x, g - H + q, q, PI * .66, PI * .34); body.lineTo(x + q * 1.25, g); body.closePath(); mid = 1 - q / H; W = q * 1.8; }
    const cx = form === 'wedge' ? x + (-s > 0 ? 1 : -1) * W * .2 : form === 'fin' ? x + s * W * .24 : x, cy = g - H * mid, m = min(W, H) * (form === 'wedge' || form === 'fin' ? .5 : 1), cuts = [], sort = form === 'keyhole' ? r.pick(['eye', 'rings']) : form === 'fin' ? 'eye' : r.pick(['eye', 'eye', 'grid', 'arches', 'slot', 'rings', 'column', 'bite', 'door']);
    if (sort === 'eye') cuts.push(disc(cx, cy, m * r.range(.16, .32)));
    if (sort === 'grid') { const n = r.int(3, 6), a = m * .62 / n, sq = r.chance(.5); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const u = cx + (i - (n - 1) / 2) * a, v = cy + (j - (n - 1) / 2) * a; cuts.push(sq ? rect(u - a * .3, v - a * .3, a * .6, a * .6) : disc(u, v, a * .33)); } }
    if (sort === 'arches' || sort === 'door') { const n = sort === 'door' ? 1 : r.int(3, 6), a = W * .8 / n, e = a * (n === 1 ? .22 : .33), H2 = H * (n === 1 ? .55 : .42); for (let i = 0; i < n; i++) { const u = (n === 1 ? cx : x) + (i - (n - 1) / 2) * a, q = new Path(); q.moveTo(u - e, g + .01); q.lineTo(u - e, g - H2 + e); q.arc(u, g - H2 + e, e, PI, 0); q.lineTo(u + e, g + .01); q.closePath(); cuts.push(q); } }
    if (sort === 'slot') { const e = m * r.range(.03, .08); cuts.push(rect(cx - e, g - H * .9, e * 2, H)); }
    if (sort === 'rings') cuts.push(disc(cx, cy, m * .3));
    if (sort === 'column') { const n = r.int(3, 6), a = H * .8 / n, e = min(a * .36, m * .16); for (let i = 0; i < n; i++) cuts.push(disc(cx, g - H * .1 - a * (i + .5), e)); }
    if (sort === 'bite') cuts.push(disc(x + s * W * .5, g - H * .98, m * r.range(.34, .52)));
    const hole = join(...cuts), keep = join(ALL(), hole), back = new Path(), wall = new Path(), D = -s * t; for (let i = 0; i <= 70; i++) back.addPath(body, new DOMMatrix([1, 0, 0, 1, s * t * i / 70, 0])); wall.addPath(ALL()); wall.addPath(hole, new DOMMatrix([1, 0, 0, 1, s * t, 0]));
    const outer = new Path(); outer.addPath(back); outer.addPath(body);
    add(p => { p.clip(keep, () => { p.fill(back, C.dark); p.fill(body, C.lit); }, 'evenodd'); p.clip(outer, () => p.clip(hole, () => p.fill(wall, C.mid, false, 'evenodd'))); });
    if (sort === 'rings') { const n = r.int(2, 4); for (let i = 0; i < n; i++) { const q = disc(cx, cy, m * (.33 + .045 * (i + 1))); add(p => p.clip(body, () => p.stroke(q, i % 2 ? C.mid : C.dark, m * .018))); } }
    if (r.chance(k.big ? .8 : .3)) { const n = r.pick([6, 8, 12]), q = new Path(); for (let i = 1; i < n; i++) { q.moveTo(x - w, g - H * i / n); q.lineTo(x + w, g - H * i / n); } add(p => p.clip(keep, () => p.clip(body, () => p.stroke(q, C.dark, .0014)), 'evenodd')); }
    k.shape = body; k.foot = W;
  };

  // How the scene is staged matters as much as what stands in it.
  const STAGES = ['stand', 'stand', 'stand', 'void', 'void', 'float', 'hang', 'giant', 'world', 'cave', 'rank', 'pool'];

  styles.vista = (r, T) => {
    let steps = [], name = 'Sky'; const add = f => { f.part = name; steps.push(f); }, part = n => { name = n; }, stage = r.pick(STAGES), C = r.pick(SCHEMES), s = r.sign(), hz = stage === 'giant' ? r.range(.84, .9) : stage === 'world' ? 1.02 : stage === 'pool' ? r.range(.6, .68) : r.range(.64, .82), night = C.sky === 0;
    const sx = r.chance(.45) ? .5 : r.range(.22, .78), sr = r.range(.15, .34), sy = r.range(.24, max(.3, min(hz, .8) - sr * .4));
    // -- sky
    add(p => p.flood(C.sky));
    const sky = r.pick(['flat', 'flat', 'flat', 'bands', 'halo', 'tone', 'tone', 'tone', 'liquid', ...(r.chance(.3) ? ['rays'] : [])]);
    if (sky === 'bands') { const n = r.int(4, 8), q = new Path(); for (let i = 0; i < n; i++) { const y = hz * pow((i + .5) / n, .8), t = hz / n * mix(.12, .85, i / n) * .7; q.rect(-.1, y, 1.2, t); } add(p => p.fill(q, C.sky2)); }
    if (sky === 'rays') { const n = r.pick([12, 16, 18, 24]), q = new Path(); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = a + PI / n; q.moveTo(sx, sy); q.lineTo(sx + 2 * cos(a), sy + 2 * sin(a)); q.lineTo(sx + 2 * cos(b), sy + 2 * sin(b)); q.closePath(); } add(p => p.fill(q, C.sky2)); }
    if (sky === 'halo') { const n = r.int(3, 6), g = r.range(.05, .1); for (let i = n; i > 0; i--) { const q = disc(sx, sy, sr + g * i); add(p => p.fill(q, i % 2 ? C.sky2 : C.sky)); } }
    if (sky === 'tone') { const up = r.chance(.5), q = screen([-.04, -.04, 1.08, hz + .06], (x, y) => pow(max(0, up ? 1 - y / hz : y / hz), 1.3) * .8, r.chance(.5) ? { pitch: .0085 } : { pitch: .011, angle: 0, kind: 'line' }); add(p => p.fill(q, C.sky2, true, 'nonzero', C.sky)); if (C.sky < 0 || night) { steps.pop(); add(p => p.fill(q, C.sky2)); } }
    if (sky === 'liquid') { const inks = r.chance(.5) ? [C.sky, C.sky2] : [C.sky, C.sky2, C.sky, C.far], f = liquid(r, { ...T, density: T.density * .5 }, r.pick(['rings', 'pool', 'swirl']), [sx, sy], inks.length); add(p => p.field(f, inks)); }
    if (night && sky !== 'liquid' && sky !== 'rays') { const q = new Path(), n = r.int(30, 90); part('Stars'); for (let i = 0; i < n; i++) { const x = r.f(), y = r.f() * hz, d = r.chance(.12) ? .0032 : r.range(.0009, .0018); q.moveTo(x + d, y); q.arc(x, y, d, 0, TAU); } add(p => p.fill(q, -1)); }

    // -- what hangs in it
    const ball = (x, y, R, lit, dark) => { const d = disc(x, y, R), q = screen([x - R, y - R, 2 * R, 2 * R], (u, v) => { const a = (u - x) / R, b = (v - y) / R, z = sqrt(max(0, 1 - a * a - b * b)); return clamp(.62 - (-s * a * .62 - b * .45 + z * .62)) * 1.5; }, { pitch: .0075, angle: PI / 4 }); add(p => { p.fill(d, lit); p.clip(d, () => p.fill(q, dark, true)); }); };
    const planet = (x, y, R, lit, dark, ring) => { const tilt = r.range(-.5, .5), a = R * r.range(1.6, 2), b = a * r.range(.16, .3), band = join(disc(x, y, a, b, tilt), disc(x, y, a * .74, b * .74, tilt)), front = poly([[-3, 0], [3, 0], [3, 3], [-3, 3]].map(([u, v]) => [x + u * cos(tilt) - v * sin(tilt), y + u * sin(tilt) + v * cos(tilt)])), gap = disc(x, y, a * .87, b * .87, tilt); add(p => { p.fill(band, ring, false, 'evenodd'); p.stroke(gap, dark, .0022); }); ball(x, y, R, lit, dark); add(p => p.clip(front, () => { p.fill(band, ring, false, 'evenodd'); p.stroke(gap, dark, .0022); })); };
    part('Sun'); const sun = r.pick(['plain', 'plain', 'plain', 'none', 'rings', 'sliced', 'planet', 'ball', 'ball', 'spiro']);
    if (sun === 'plain') { const q = disc(sx, sy, sr * .7); add(p => p.fill(q, C.sun)); }
    if (sun === 'rings') { const n = r.int(3, 6), c = there([C.sun, C.sun2, C.far === C.sun ? C.near : C.far].map(i => i === C.lit ? C.mid : i)); // a pale building would vanish against a pale ring
      for (let i = 0; i < n; i++) { const q = disc(sx, sy, sr * (1 - i / n)); add(p => p.fill(q, c[i % c.length])); } }
    if (sun === 'sliced') { const n = r.int(5, 8), d = disc(sx, sy, sr), q = new Path(); for (let i = 0; i < n; i++) q.rect(sx - sr, sy - sr * .15 + sr * 1.15 * i / n, sr * 2, sr * 1.15 / n * mix(.12, .72, i / n)); const cut = join(ALL(), q); add(p => p.clip(cut, () => p.fill(d, C.sun), 'evenodd')); }
    if (sun === 'planet') planet(sx, sy, sr * .72, C.sun, C.sky === 0 ? C.sky2 : 0, C.sun2);
    if (sun === 'ball') ball(sx, sy, sr, C.sun, C.sky === 0 ? C.sky2 : 0);
    if (sun === 'spiro') { const d = disc(sx, sy, sr * 1.08), { groups } = figure(r, { ...T, density: .35 }, [sx, sy], sr, r.pick(['rosette', 'envelope'])), a = join(...groups.flat()); add(p => { p.fill(d, C.sun); p.stroke(a, C.sun === 0 ? -1 : 0, .0016); }); }
    if (r.chance(.6)) { part('Moon'); const mx = clamp(sx + (sx > .5 ? -1 : 1) * r.range(.28, .5), .08, .92), my = r.range(.08, .3), mr = r.range(.022, .06); r.chance(.35) ? planet(mx, my, mr, C.sun2, C.sky === 0 ? C.sky2 : 0, C.sun) : ball(mx, my, mr, C.sun2, C.sky === 0 ? C.sky2 : 0); }

    // -- land behind
    part('Land'); const land = r.pick(['dunes', 'mesa', 'spires', 'peaks', 'none']), ridge = (y, amp, ink, sort) => { let pts = [];
      if (sort === 'dunes') { const n = r.int(3, 5); for (let i = 0; i <= n; i++) pts.push([-.1 + 1.2 * i / n, y - (i % 2 ? amp : amp * .15) * r.range(.6, 1)]); const q = spline(pts); q.lineTo(1.2, 1.2); q.lineTo(-.2, 1.2); q.closePath(); add(p => p.fill(q, ink)); return; }
      if (sort === 'mesa') { let x = -.1, up = r.chance(.5); while (x < 1.1) { const w = up ? r.range(.14, .34) : r.range(.1, .3), t = up ? amp * r.pick([1, 1, .55]) : 0; if (up) pts.push([x, y], [x + t * .5, y - t * .45], [x + t * .55, y - t], [x + w, y - t], [x + w + t * .05, y - t * .45], [x + w + t * .55, y]); x += w + t * .6; up = !up; } }
      if (sort === 'spires') { let x = -.05; while (x < 1.1) { const w = r.range(.018, .04), t = amp * r.range(.5, 1.7); pts.push([x - w * 1.7, y], [x - w * .55, y - t * .8], [x - w * .25, y - t], [x + w * .25, y - t], [x + w * .5, y - t * .75], [x + w * 1.6, y]); x += w * 3 + r.range(.02, .2); } }
      if (sort === 'peaks') { let x = -.1; while (x < 1.1) { const w = r.range(.12, .3); pts.push([x, y - amp * r.range(0, .25)], [x + w * r.range(.4, .6), y - amp * r.range(.7, 1.5)]); x += w; } }
      const q = poly([[-.2, 1.2], [-.2, y], ...pts, [1.2, y], [1.2, 1.2]]); add(p => p.fill(q, ink)); return q; };
    if (land !== 'none' && stage !== 'world') { ridge(hz + .002, r.range(.07, .13), C.far, land); if (r.chance(.6)) ridge(hz + .002, r.range(.02, .05), C.near, land === 'spires' ? 'dunes' : land); }

    // -- ground
    part('Floor'); const floorp = rect(-.1, hz, 1.2, 1); if (stage !== 'world') add(p => p.fill(floorp, C.ground));
    const gr = stage === 'world' || stage === 'pool' ? 'plain' : r.pick(['plain', 'plain', 'rays', 'board', 'board', 'dispute', 'dispute', 'strips', 'contour']), vx = r.range(.3, .7);
    if (gr === 'rays') { const q = new Path(), n = 13; for (let i = -n; i <= n; i++) { q.moveTo(vx + i * .012, hz); q.lineTo(vx + i * .24, 1.05); q.lineTo(vx + (i + .5) * .24, 1.05); q.lineTo(vx + (i + .5) * .012, hz); q.closePath(); } add(p => p.fill(q, C.mark)); }
const board = (at, u) => { const q = new Path(), z = v => hz + (1.02 - hz) / v; for (let j = 0; j < 16; j++) for (let i = -30; i <= 30; i++) if ((i + j) % 2 === 0) { const a = z(1 + j * .55), b = z(1 + (j + 1) * .55), ka = (a - hz) / (1.02 - hz), kb = (b - hz) / (1.02 - hz); q.moveTo(at + i * u * ka, a); q.lineTo(at + (i + 1) * u * ka, a); q.lineTo(at + (i + 1) * u * kb, b); q.lineTo(at + i * u * kb, b); q.closePath(); } return q; };
    if (gr === 'board') { const q = board(vx, .17); add(p => p.fill(q, C.mark)); }
    if (gr === 'dispute') { // two floors, each with its own idea of where the distance is
      const a = board(r.range(-.4, .1), .13), b = board(r.range(.9, 1.5), .3), m = r.range(.3, .7), L = poly([[-1, 0], [m, 0], [m + r.range(-.3, .3), 1.1], [-1, 1.1]]), other = join(rect(-1, -1, 3, 3), L); add(p => { p.clip(L, () => p.fill(a, C.mark)); p.clip(other, () => p.fill(b, C.mark), 'evenodd'); }); }
    if (gr === 'strips') { const q = new Path(); for (let i = 1; i < 7; i++) { const y = hz + (1 - hz) * pow(i / 7, 1.8); q.rect(-.1, y, 1.2, (1 - hz) * .02 * i); } add(p => p.fill(q, C.mark)); }
    if (gr === 'contour') { for (let i = 0; i < 4; i++) { const y = hz + (1 - hz) * (.22 + i * .24), a = r.range(.01, .035) * (i + 1) * .6; const q = spline([-.1, .2, .5, .8, 1.1].map((x, j) => [x, y + (j % 2 ? a : -a) * (i % 2 ? 1 : -1)])); q.lineTo(1.2, 1.2); q.lineTo(-.2, 1.2); q.closePath(); const ink = [C.near, C.ground, C.mark, C.ground][i]; add(p => p.fill(q, ink)); } }

    if (stage !== 'world' && stage !== 'pool' && r.chance(.4)) { // the shadow of something you cannot see
      part('Uninvited shadow'); const x = s > 0 ? 1.08 : -.08, y = r.range(hz + (1 - hz) * .5, .97), l = -s * r.range(.45, .95), t = r.range(.02, .06), rise = -(y - hz) * r.range(.3, .8), end = [x + l, y + rise], q = r.pick([() => join(poly([[x, y - t], [x, y + t], [end[0], end[1] + t * .4], [end[0], end[1] - t * .4]]), disc(end[0], end[1], t * 1.9, t * .8)), () => poly([[x, y - t * 2.5], [x, y + t * 2.5], [end[0], end[1] + t * .1], [end[0], end[1] - t * .1]]), () => { const g = new Path(); g.moveTo(x, y - t * 3); g.lineTo(end[0], end[1] - t * 1.6); g.lineTo(end[0], end[1] + t * 1.6); g.lineTo(x, y + t * 3); g.lineTo(x, y + t * 1.6); g.lineTo(end[0] - l * .2, end[1] - rise * .2 + t * .7); g.lineTo(end[0] - l * .2, end[1] - rise * .2 - t * .7); g.lineTo(x, y - t * 1.6); g.closePath(); return g; }])(), ink = C.ground === 0 ? 1 : 0; add(p => p.clip(floorp, () => p.fill(q, ink))); }

    // -- the building
    const base = mix(.34, .6, T.weight) * r.range(.9, 1.1), h = stage === 'giant' ? r.range(.78, 1) : stage === 'world' ? min(base, .4) : stage === 'float' || stage === 'hang' ? min(base * .85, .42) : stage === 'rank' ? min(base * 1.1, .62) : base, w = h * r.range(.75, 1.05) * (stage === 'rank' ? .55 : 1), x = stage === 'world' || stage === 'hang' ? .5 : stage === 'rank' ? .5 - s * .24 : abs(sx - .5) < .08 && r.chance(.5) ? .5 : clamp(1 - sx + r.range(-.08, .08), .3, .7);
    const wr = r.range(.2, .27), g = stage === 'world' ? 1.06 - wr * 1.6 : stage === 'float' ? hz - r.range(.06, .14) : stage === 'pool' ? hz + .004 : hz + (1 - hz) * r.range(.16, .4);
    const k = { r, x, g, w, h, s, add, C, big: stage === 'giant',
      box(x, y, w, h, d = 0, ink = C.lit) { const f = rect(x, y, w, h), X = d > 0 ? x + w : x, e = abs(d) * .42, side = poly([[X, y], [X + d, y - e], [X + d, y + h - e], [X, y + h]]), top = poly([[x, y], [x + d, y - e], [x + w + d, y - e], [x + w, y]]); add(p => { if (d) { p.fill(side, C.dark); p.fill(top, C.mid); } p.fill(f, ink); }); },
      column(x, y, w, h) { const f = rect(x - w / 2, y, w, h), q = rect(s > 0 ? x + w * .08 : x - w / 2, y, w * .42, h); add(p => { p.fill(f, C.lit); p.fill(q, C.dark); }); },
      ball: (x, y, R) => ball(x, y, R, C.lit, C.dark),
      mast(x, y, h) { const q = poly([[x - .003, y + h * .6], [x - .0008, y - h * .4], [x + .0008, y - h * .4], [x + .003, y + h * .6]]), e = disc(x, y - h * .4, .006); add(p => { p.fill(q, C.dark === C.sky ? C.lit : C.dark); p.fill(e, C.sun); }); },
      saucer(x, y, a, b) { // a lens: lit roof, dark belly, a strip of windows between
        const top = new Path(), low = new Path(); top.moveTo(x - a, y); top.bezierCurveTo(x - a * .5, y - b * .5, x - a * .4, y - b * 1.9, x, y - b * 1.9); top.bezierCurveTo(x + a * .4, y - b * 1.9, x + a * .5, y - b * .5, x + a, y); top.closePath(); low.moveTo(x - a, y); low.bezierCurveTo(x - a * .5, y + b * .3, x - a * .25, y + b * 1.6, x, y + b * 1.6); low.bezierCurveTo(x + a * .25, y + b * 1.6, x + a * .5, y + b * .3, x + a, y); low.closePath();
        const n = max(6, round(a / .012)), q = new Path(); for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1; q.rect(x + u * a * .62 - a * .22 / n, y - b * .32, a * .44 / n * 1.6, b * .3); }
        const sh = rect(s > 0 ? x + a * .15 : x - a, y - 2 * b, a * .85, 2 * b), hat = screen([x - a, y - 2 * b, 2 * a, 2 * b], (u) => clamp(((u - x) / a * s - .05) * 1.3), { pitch: .0062 });
        add(p => { p.fill(low, C.dark === C.sky ? C.mid : C.dark); p.fill(top, C.lit); p.clip(top, () => p.fill(hat, C.mid, true)); p.fill(q, C.dark); }); } };
    const named = Object.keys(buildings).filter(n => n !== 'turned' && n !== 'carved'), kind = stage === 'void' ? r.pick(['turned', 'carved']) : r.pick(['turned', 'turned', 'turned', 'carved', 'carved', 'carved', ...r.shuffle(named).slice(0, 2)]);
    // Draw the building into a list of its own, so it can be turned over, repeated or reflected.
    const scene = steps; steps = []; k.foot = w * ({ orb: .8, saucers: .16, inverted: .3, tribar: .8 }[kind] ?? 1); buildings[kind](k); const tower = steps; steps = scene;
    part('Building'); const put = (m, ink) => add(p => p.move(m, () => tower.forEach(f => f(p)))), si = C.ground === 0 ? 1 : 0, L = (1 - hz) * r.range(.35, .6), wide = max(k.foot, w * .12) / 2, over = (y, sc = 1, cx = x) => [sc, 0, 0, sc, cx - x * sc, y - g * sc];
    const shadow = (cx, y, sc) => { part('Shadow'); const q = poly([[cx - wide * sc, y], [cx + wide * sc, y], [cx + (wide * .9 + s * w * 1.1) * sc, y + L * .55 * sc], [cx + (-wide * .9 + s * w * 1.1) * sc, y + L * .55 * sc]]); add(p => p.fill(q, si)); part('Building'); };
    if (stage === 'void') { // not a building. A hole the shape of one, with other weather in it
      shadow(x, g, 1); part('Hole'); const D = r.pick(SCHEMES.filter(q => q.sky !== C.sky)), y = g - h * r.range(.12, .4), q = r.range(.08, .2), u = x + r.range(-.15, .15) * w, t = y - r.range(.05, .5) * h, low = rect(-.1, y, 1.2, 1.2), moon = disc(u, t, q * .8), rim = r.chance(.5), tone = screen([x - w, g - h, 2 * w, h], (X, Y) => (Y - g + h) / h * .8, { pitch: .0085 }), dotted = r.chance(.5);
      add(p => { p.clip(k.shape, () => { p.flood(D.sky); if (dotted) p.fill(tone, D.sky2); p.fill(moon, D.sun === D.sky ? D.sun2 : D.sun); p.fill(low, D.ground); }); if (rim) p.stroke(k.shape, C.dark, .002); }); }
    if (stage === 'stand' || stage === 'giant' || stage === 'cave') { shadow(x, g, 1); put([1, 0, 0, 1, 0, 0]); }
    if (stage === 'float') { // the ground came with it
      const d = h * r.range(.3, .6), e = max(wide * 1.25, w * .3), sharp = r.chance(.5), root = new Path(), dark = disc(x, hz + (1 - hz) * .5, e * 1.1, (1 - hz) * .07); root.moveTo(x - e, g); if (sharp) { root.lineTo(x, g + d); root.lineTo(x + e, g); } else { root.bezierCurveTo(x - e, g + d * .8, x - e * .3, g + d, x, g + d); root.bezierCurveTo(x + e * .3, g + d, x + e, g + d * .8, x + e, g); } root.closePath();
      const tone = screen([x - e, g, 2 * e, d], (X, Y) => ((X - x) / (e * (1 - (Y - g) / d * .8)) * s + .3) * 1.1, { pitch: .0072 }), lip = rect(x - e, g - .004, 2 * e, .012); add(p => { p.fill(dark, si); p.fill(root, C.mid); p.clip(root, () => p.fill(tone, C.dark, true)); p.fill(lip, C.lit); }); put([1, 0, 0, 1, 0, 0]); }
    if (stage === 'hang') { // the ceiling is somebody's floor
      const y = r.range(.07, .14), roof = rect(-.1, -.1, 1.2, y + .1), lip = rect(-.1, y - .012, 1.2, .012), e = disc(x, hz + (1 - hz) * .45, max(wide, w * .3), (1 - hz) * .08), ink = C.dark === C.sky ? C.mid : C.dark; add(p => { p.fill(e, si); p.fill(roof, ink); p.fill(lip, C.lit); }); put([1, 0, 0, -1, 0, y + g]); }
    if (stage === 'world') { // a planet with room for one
      const cy = g + sqrt(max(wr * wr - min(wide, wr * .8) ** 2, 0)) - .004; put([1, 0, 0, 1, 0, 0]); ball(x, cy, wr, C.ground === C.sky ? C.mid : C.ground, C.sky === 0 ? C.sky2 : 0); }
    if (stage === 'rank') { const n = r.int(4, 8), f = r.range(.62, .78), all = []; let sc = 1, X = x; const vx2 = .5 + s * .3; for (let i = 0; i < n; i++) { all.push([X, sc]); X = mix(X, vx2, 1 - f); sc *= f; } all.reverse().forEach(([X, sc]) => { const y = hz + (g - hz) * sc; shadow(X, y, sc); put(over(y, sc, X)); }); }
    if (stage === 'pool') { part('Reflection'); // still water: the same thing upside down, cut by ripples
      const n = 13, rip = new Path(), q = r.range(.72, 1); for (let i = 0; i < n; i++) { const u = i / n; rip.rect(-.1, g + (1 - g) * pow(u, 1.25), 1.2, (1 - g) / n * mix(.95, .5, u)); } const M = [1, 0, 0, -q, 0, g + g * q], sunny = [disc(sx, 2 * hz - sy, sr, sr)]; add(p => p.clip(rip, () => { if (C.sun !== C.ground) p.clip(floorp, () => p.fill(sunny[0], C.sun)); p.move(M, () => tower.forEach(f => f(p))); })); part('Building'); put([1, 0, 0, 1, 0, 0]); }
    if (stage !== 'world' && stage !== 'pool' && r.chance(.55)) { part('Figure'); // someone, for scale
      const px = clamp(x - s * w * r.range(.75, 1.1), .08, .92), py = g + (1 - g) * r.range(.25, .55), m = .02, q = new Path(), ink = C.ground === 0 || (C.mark === 0 && gr !== 'plain') ? -1 : 0; q.moveTo(px + m * .13, py - m); q.arc(px, py - m, m * .13, 0, TAU); q.roundRect(px - m * .16, py - m * .84, m * .32, m * .84, m * .12); add(p => p.fill(q, ink)); }
    if (stage === 'cave') { part('Cave'); // seen from inside something
      const edge = night ? 1 : 0, form = r.pick(['arch', 'round', 'mouth', 'mouth', 'eye']), n = r.int(1, 4), inks = [edge, C.near === edge ? C.far : C.near, C.sky2 === edge ? C.sun : C.sky2, C.mid], cut = i => { const m = .05 + i * .035, q = new Path(), a = .5 - m;
        if (form === 'round') q.arc(.5, .5, a * 1.02, 0, TAU);
        if (form === 'arch') { q.moveTo(.5 - a, 1.2); q.lineTo(.5 - a, .5); q.arc(.5, .5, a, PI, 0); q.lineTo(.5 + a, 1.2); q.closePath(); }
        if (form === 'eye') { q.moveTo(-.12 + m * 2, .5); q.quadraticCurveTo(.5, -.62 + m * 2.4, 1.12 - m * 2, .5); q.quadraticCurveTo(.5, 1.62 - m * 2.4, -.12 + m * 2, .5); q.closePath(); }
        if (form === 'mouth') for (let j = 0; j <= 300; j++) { const b = j / 300 * TAU, d = (a + .05) * (1 + wob(cos(b), sin(b))) * pow(pow(abs(cos(b)), 3.2) + pow(abs(sin(b)), 3.2), -1 / 3.2); const X = .5 + d * cos(b), Y = .5 + d * sin(b); j ? q.lineTo(X, Y) : q.moveTo(X, Y); }
        return q; }, wob = wobble(r, .07, 3.4);
      for (let i = n - 1; i >= 0; i--) { const q = join(rect(-1, -1, 3, 3), cut(i)); add(p => p.fill(q, inks[i], false, 'evenodd')); } }
    return steps;
  };
