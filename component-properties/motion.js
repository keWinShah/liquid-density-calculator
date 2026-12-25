// Moving pictures for the page. Nothing here changes a number.
// Vessel: a small tank of the chosen molecule, arranged and moving the way its phase does.
const Vessel = (() => {
  const COL = { H: '#ffffff', C: '#4a4556', O: '#ea4335', N: '#5b82ff', S: '#f2c62e', F: '#5fd17a', Cl: '#43c463', Br: '#c4633a', I: '#a261dc', P: '#ff9838', Na: '#b48cf2', K: '#b48cf2', Li: '#b48cf2', Ca: '#8fd6a0', Mg: '#8fd6a0', Fe: '#e08a4f', Cu: '#e0935f', Au: '#f0c64a', Si: '#e3c59a', B: '#f2b3a4', He: '#a8ecf5', Ne: '#a8ecf5', Ar: '#a8ecf5', Kr: '#a8ecf5', Xe: '#a8ecf5', Rn: '#a8ecf5' };
  const BIG = new Set(['H']), TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
  let cv, cx, W = 0, H = 0, D = 1, sp = [], P = [], mode = '', heat = .5, speed = 90, want = 0, rc = 8, surf = 0, ink = '#fff', tick = 0, last = 0, raf = 0, seen = true, on = true, swap = 0, bub = [];

  // ---- molecules: every separate fragment of the structure becomes one sprite, hydrogens included
  function parts(d) {
    if (!d) return [[[['', 0, 0]], []]];
    const [A, B] = d, nb = A.map(() => []), out = [], done = new Set(); B.forEach(b => { nb[b[0]].push(b[1]); nb[b[1]].push(b[0]); });
    A.forEach((_, s) => {
      if (done.has(s) || out.length > 5) return; const q = [s], f = []; done.add(s);
      while (q.length) { const i = q.pop(); f.push(i); for (const j of nb[i]) if (!done.has(j)) { done.add(j); q.push(j); } }
      const at = f.map(i => [A[i][0] || 'C', A[i][1], A[i][2]]), bd = B.filter(b => f.includes(b[0])).map(b => [f.indexOf(b[0]), f.indexOf(b[1])]);
      if (f.length < 13) f.forEach((i, n) => {
        const h = A[i][3] || 0; if (!h) return; const an = nb[i].map(j => Math.atan2(A[j][2] - A[i][2], A[j][1] - A[i][1])).sort((a, b) => a - b); let a0 = .6, gap = TAU;
        an.forEach((a, k) => { const g = (k + 1 < an.length ? an[k + 1] : an[0] + TAU) - a; if (!k || g > gap) { gap = g; a0 = a; } });
        for (let k = 1; k <= h; k++) { const a = a0 + gap * k / (an.length ? h + 1 : h); bd.push([n, at.length]); at.push(['H', A[i][1] + 105 * Math.cos(a), A[i][2] + 105 * Math.sin(a)]); }
      });
      out.push([at, bd]);
    });
    return out;
  }
  function sprite([at, bd]) {
    const mx = (Math.min(...at.map(a => a[1])) + Math.max(...at.map(a => a[1]))) / 2, my = (Math.min(...at.map(a => a[2])) + Math.max(...at.map(a => a[2]))) / 2;
    const one = at.length == 1, far = Math.max(0, ...at.map(a => Math.hypot(a[1] - mx, a[2] - my))), k = Math.min(.092, 21 / (far + 60)), ra = e => one ? 9.5 : (e == 'H' ? 50 : 72) * k;
    const R = far * k + (one ? 9.5 : 72 * k), z = 2 * Math.ceil(R + 3), c = document.createElement('canvas'); c.width = c.height = z * D; const g = c.getContext('2d'); g.scale(D, D); g.translate(z / 2, z / 2);
    const X = a => (a[1] - mx) * k, Y = a => (a[2] - my) * k, dot = (a, r) => { g.beginPath(); g.arc(X(a), Y(a), r, 0, TAU); g.fill(); };
    g.lineCap = 'round'; for (const [w, s] of [[56 * k + 2.4, '#fff'], [34 * k, '#8d8799']]) { if (s == '#fff') { g.fillStyle = s; at.forEach(a => dot(a, ra(a[0]) + 1.3)); } g.strokeStyle = s; g.lineWidth = w; for (const [i, j] of bd) { g.beginPath(); g.moveTo(X(at[i]), Y(at[i])); g.lineTo(X(at[j]), Y(at[j])); g.stroke(); } }
    // light from the upper left: base, shaded rim, small highlight
    for (const a of [...at].sort((p, q) => (q[0] == 'H') - (p[0] == 'H'))) {
      const r = ra(a[0]), x = X(a), y = Y(a), s = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.fillStyle = COL[a[0]] || '#cfc9da'; dot(a, r);
      s.addColorStop(0, 'rgba(255,255,255,.55)'); s.addColorStop(.45, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(20,10,40,.34)'); g.fillStyle = s; dot(a, r);
    }
    return { c, z, R, r: one ? R * .95 : Math.max(R * .74, 5) };
  }

  // ---- particles
  const born = o => ({ x: rnd(rc, W - rc), y: rnd(rc, H - rc), vx: rnd(-1, 1), vy: rnd(-1, 1), a: rnd(0, TAU), w: rnd(-1, 1), s: 0, q: rnd(.55, 1.45), k: 0, g: false, ...o });
  const fly = p => { const a = rnd(0, TAU), v = speed * p.q; p.g = true; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; };
  const room = f => Math.max(4, Math.min(130, Math.floor(W * H * f / (3.9 * rc * rc))));
  function sites() {
    const sq = sp.length > 1, dx = rc * 2.06, dy = sq ? dx : dx * .866, cols = Math.max(2, Math.floor((W - dx * .5) / dx)), rows = Math.max(2, Math.min(Math.floor(H * .86 / dy), Math.floor(150 / cols))), x0 = (W - (cols - .5) * dx) / 2 + dx * .25, o = [];
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) o.push([x0 + q * dx + (sq ? 0 : r % 2 ? dx / 4 : -dx / 4), H - 3 - rc - r * dy, (r + q) % sp.length, r]);
    return o;
  }
  function count(n) {
    let live = P.filter(p => !p.die); while (live.length > n) { const p = live.splice(Math.random() * live.length | 0, 1)[0]; p.die = true; }
    for (let i = live.length; i < n; i++) P.push(born({ k: i % sp.length, y: mode == 'gas' || mode == 'super' ? rnd(rc, H - rc) : rnd(-H * .3, H * .5) }));
  }
  function arrange() {
    if (!W || !sp.length) return;
    if (mode == 'solid') {
      const s = sites(); count(s.length); const l = P.filter(p => !p.die).sort((a, b) => b.y - a.y), row = {};
      l.forEach((p, i) => { p.g = false; (row[s[i][3]] ||= []).push(p); }); let i = 0; for (const r in row) for (const p of row[r].sort((a, b) => a.x - b.x)) { [p.hx, p.hy, p.k] = s[i++]; }
    } else {
      count(mode == 'liquid' ? room(.62) : mode == 'both' ? room(.4) + 9 : want);
      const l = P.filter(p => !p.die).sort((a, b) => a.y - b.y); l.forEach((p, i) => { const g = mode == 'gas' || mode == 'super' || mode == 'both' && i < 9; if (g && !p.g) fly(p); else if (!g) p.g = false; });
    }
  }
  function step(dt) {
    const pool = mode == 'liquid' || mode == 'both', L = P.filter(p => !p.g);
    for (const p of P) {
      p.s += ((p.die ? 0 : 1) - p.s) * Math.min(1, dt * (p.die ? 7 : 5)); p.ox = p.x; p.oy = p.y;
      if (p.g) {
        const v = Math.hypot(p.vx, p.vy) || 1, f = 1 + (speed * p.q / v - 1) * Math.min(1, dt * 3); p.vx *= f; p.vy *= f; p.a += p.w * dt * speed / 38;
      } else if (mode == 'solid') {
        const j = 60 + 520 * heat; p.vx += (p.hx - p.x) * 95 * dt + rnd(-j, j) * Math.sqrt(dt) * .5; p.vy += (p.hy - p.y) * 95 * dt + rnd(-j, j) * Math.sqrt(dt) * .5; const d = Math.exp(-7 * dt); p.vx *= d; p.vy *= d;
        const t = Math.round(p.a / TAU) * TAU; p.a += (t - p.a) * Math.min(1, dt * 5) + rnd(-1, 1) * heat * .05;
      } else {
        const j = 60 + 240 * heat; p.vy += 420 * dt; p.vx += rnd(-j, j) * Math.sqrt(dt) * 1.6; p.vy += rnd(-j, j) * Math.sqrt(dt) * 1.3; const d = Math.exp(-2.6 * dt); p.vx *= d; p.vy *= d; p.w += rnd(-4, 4) * Math.sqrt(dt); p.w *= Math.exp(-dt); p.a += p.w * dt * (1 + heat);
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (mode == 'solid' && !p.die) { p.x = Math.min(W - rc * .9, Math.max(rc * .9, p.x)); p.y = Math.min(H - rc * .9, p.y); }
    }
    if (mode != 'solid' && L.length) {
      const m = 2 * rc;
      for (let it = 0; it < 4; it++) {
        for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) { const a = L[i], b = L[k], dx = b.x - a.x, dy = b.y - a.y; if (dx > m || dx < -m || dy > m || dy < -m) continue; const d = Math.hypot(dx, dy) || .01, o = (m * Math.min(1, (a.s + b.s) / 2) - d) / d * .42; if (o > 0) { a.x -= dx * o; a.y -= dy * o; b.x += dx * o; b.y += dy * o; } }
        for (const p of L) { p.x = Math.min(W - rc, Math.max(rc, p.x)); p.y = Math.min(H - rc, p.y); }
      }
      for (const p of L) { p.vx = (p.x - p.ox) / dt * .98; p.vy = (p.y - p.oy) / dt * .98; const v = Math.hypot(p.vx, p.vy); if (v > 260) { p.vx *= 260 / v; p.vy *= 260 / v; } }
    }
    const ys = pool ? L.filter(p => !p.die).map(p => p.y).sort((a, b) => a - b) : [], top = ys.length ? ys[ys.length * .1 | 0] - rc * 1.1 : H + 12; surf += (top - surf) * Math.min(1, dt * 4);
    const G = P.filter(p => p.g);
    for (const p of G) {
      const r = rc; if (p.x < r) { p.x = r; p.vx = Math.abs(p.vx); } else if (p.x > W - r) { p.x = W - r; p.vx = -Math.abs(p.vx); } if (p.y < r && !p.die) { p.y = r; p.vy = Math.abs(p.vy); }
      const f = mode == 'both' ? surf : H - r; if (p.y > f && p.vy > 0) { if (mode == 'both' && swap < 0) { p.g = false; swap++; } else if (mode != 'liquid' && mode != 'solid') { p.y = f; p.vy = -Math.abs(p.vy); } }
    }
    for (let i = 0; i < G.length; i++) for (let k = i + 1; k < G.length; k++) { const a = G[i], b = G[k], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 > 4 * rc * rc || !d2) continue; const v = ((b.vx - a.vx) * dx + (b.vy - a.vy) * dy) / d2; if (v < 0) { a.vx += v * dx; a.vy += v * dy; b.vx -= v * dx; b.vy -= v * dy; const w = a.w; a.w = b.w; b.w = w; } }
    if (mode == 'both') {
      if (Math.random() < dt * 2.4 && swap > -3) { const p = L.filter(p => !p.die).sort((a, b) => a.y - b.y)[Math.random() * 6 | 0]; if (p) { p.g = true; p.vx = rnd(-.5, .5) * speed; p.vy = -speed; swap--; } }
      if (Math.random() < dt * 5) bub.push({ x: rnd(10, W - 10), y: H + 4, r: rnd(2.5, 7), f: rnd(0, TAU) });
    }
    for (const b of bub) { b.y -= (38 + b.r * 9) * dt; b.f += dt * 5; b.x += Math.sin(b.f) * 14 * dt; b.r += dt * 1.5; } bub = bub.filter(b => pool && b.y - b.r > surf);
    P = P.filter(p => !(p.die && p.s < .04)); tick += dt;
  }
  function draw() {
    cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, H);
    if (surf < H + 2) {
      const f = x => surf + Math.sin(x / 34 + tick * 1.7) * 2.2 + Math.sin(x / 15 - tick * 2.3) * 1.1, line = () => { cx.moveTo(0, f(0)); for (let x = 8; x <= W + 8; x += 8) cx.lineTo(x, f(x)); };
      cx.fillStyle = ink; cx.globalAlpha = .15; cx.beginPath(); line(); cx.lineTo(W + 8, H); cx.lineTo(0, H); cx.fill(); cx.globalAlpha = .75; cx.strokeStyle = ink; cx.lineWidth = 1.5; cx.beginPath(); line(); cx.stroke();
      cx.globalAlpha = .7; for (const b of bub) { cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, TAU); cx.stroke(); } cx.globalAlpha = 1;
    }
    for (const p of P) { const s = sp[p.k % sp.length], z = s.z * p.s, a = Math.cos(p.a) * p.s * D, b = Math.sin(p.a) * p.s * D; if (z < 1) continue; cx.setTransform(a, b, -b, a, p.x * D, p.y * D); cx.drawImage(s.c, -s.z / 2, -s.z / 2, s.z, s.z); }
  }
  // a frame can be stamped before the wake-up that asked for it, so the step is never allowed below zero
  function loop(t) { raf = 0; const dt = Math.min(.032, Math.max(.004, (t - last) / 1000)); last = t; step(dt); draw(); go(); }
  const go = () => { if (!raf && on && seen && W && sp.length && mode && !document.hidden) { raf = requestAnimationFrame(loop); } };
  const settle = n => { for (let i = 0; i < n; i++) step(.02); draw(); };
  function size() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || w == W && h == H) return; const d = Math.min(2, devicePixelRatio || 1); D = d; W = w; H = h; cv.width = w * d; cv.height = h * d; P = []; bub = []; surf = H + 12; if (src) load(src, true); 
  }
  let src = null, key = '';
  function load(c, force) {
    src = c; const k = c.c || c.n; if (k == key && !force) return false; key = k;
    // air is a blend: 78 N2, 21 O2 and 1 Ar in every 100
    const N2 = [[['N', 75, 0], ['N', -75, 0]], [[0, 1]]], O2 = [[['O', 75, 0], ['O', -75, 0]], [[0, 1]]];
    sp = (/^N2 78/.test(c.mix || '') ? [N2, N2, O2, N2, N2] : parts(c.d)).map(sprite); rc = Math.max(...sp.map(s => s.r)); P = []; bub = []; swap = 0; surf = H + 12; if (mode) { arrange(); settle(60); } return true;
  }
  return {
    init(el) {
      cv = el; cx = cv.getContext('2d'); size(); new ResizeObserver(() => { size(); go(); }).observe(cv);
      new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; last = performance.now(); go(); }).observe(cv); document.addEventListener('visibilitychange', () => { last = performance.now(); go(); });
    },
    // m: phase, h: 0..1 how lively a solid or liquid is, v: mean molecular speed in m/s, r: kmol/m3
    show(c, m, h, v, r) {
      size(); ink = getComputedStyle(cv).color; const old = mode, fresh = load(c); mode = m; heat = Math.max(0, Math.min(1, h)); speed = Math.max(26, Math.min(270, v * .17));
      const n = m == 'super' ? Math.min(room(.42), 46) : Math.max(5, Math.min(26, Math.round(13 + 5 * Math.log10((r || .04) / .04)))); if (fresh || m != old || n != want) { want = n; arrange(); if (fresh) settle(m == 'liquid' || m == 'both' ? 110 : 40); }
      if (!on) { settle(m == old && !fresh ? 1 : 150); } go();
    },
    run(v) { on = v; last = performance.now(); if (v) go(); else { cancelAnimationFrame(raf); raf = 0; } },
    peek: () => ({ mode, n: P.length, rc, W, H, surf, raf: !!raf, bad: P.some(p => !isFinite(p.x + p.y)), out: P.filter(p => !p.die && (p.x < -2 || p.x > W + 2 || p.y > H + 2)).length, sp: sp.length })
  };
})();

// Draw: short entrances for SVG drawings. A drawing starts when it first comes into view, and survives a redraw half way.
const Draw = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), A = {};
  const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) for (const k in A) if (A[k].box == e.target && A[k].t == null) { A[k].t = performance.now(); A[k].f(); } });
  const seen = b => { const r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  return {
    calm,
    // paint(el => at) runs now and again after every redraw until the entrance is over
    on(k, key, box, ms, paint) {
      if (calm.matches) return; let a = A[k]; if (!a || a.key !== key) { a = A[k] = { key, box, t: seen(box) ? performance.now() : null }; io.observe(box); }
      a.f = () => { const at = performance.now() - a.t; if (at < ms) paint(at); }; if (a.t != null) a.f();
    },
    line(el, at, delay, ms) { el.setAttribute('pathLength', 1); this.go(el, [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], at, delay, ms); },
    go(el, f, at, delay, ms, ease = 'cubic-bezier(.3,.7,.2,1)') { if (at >= delay + ms) return; const n = el.animate(f, { duration: ms, delay, easing: ease, fill: 'backwards' }); n.currentTime = at; }
  };
})();
