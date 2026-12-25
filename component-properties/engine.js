// Property engine. SI units throughout: K, Pa, mol, J, kg. Runs in the browser and in Node.
// A component record `c` holds constants (c.k) and fitted property curves (c.p).
// `h` is an optional reference equation of state (multi-parameter Helmholtz form).
const Engine = (() => {
  const R = 8.314462618, ATM = 101325, T0 = 298.15;
  const { exp, log, sqrt, pow, min, max, abs, PI } = Math;
  const cbrt = Math.cbrt;

  // ---- fitted curves: ln(value) as a Chebyshev series in T, (1-T/Tc)^(1/3) or 1/T
  const X = (v, T, Tc) => v == 1 ? cbrt(max(0, 1 - T / Tc)) : v == 2 ? 1 / T : T;
  const cheb = (a, lo, hi, v, c, T, Tc) => {
    if (c.length == 1) return exp(c[0]);
    const xa = X(v, lo, Tc), xb = X(v, hi, Tc), z = (2 * X(v, T, Tc) - xa - xb) / (xb - xa);
    let b1 = 0, b2 = 0;
    for (let i = c.length - 1; i > 0; i--) { const b = 2 * z * b1 - b2 + c[i]; b2 = b1; b1 = b; }
    return exp(z * b1 - b2 + c[0]);
  };
  const split = s => { // [method, lo, hi, var, c0, c1, ..., [check]?]
    let q = s.slice(4), chk = null;
    if (Array.isArray(q[q.length - 1])) chk = q.pop();
    return { m: s[0], lo: s[1], hi: s[2], v: s[3], c: q, chk };
  };
  const at = (s, T, Tc) => cheb(0, s.lo, s.hi, s.v, s.c, T, Tc);
  const slope = (s, T, Tc, end) => { // d ln(y)/dT at an end of the range
    const d = (s.hi - s.lo) * 0.01, a = end ? T - d : T, b = end ? T : T + d;
    return (log(at(s, b, Tc)) - log(at(s, a, Tc))) / d;
  };
  // value at T from the first curve that covers it, else a short extrapolation
  function curve(c, name, T, reach = 0.1) {
    const L = c._s[name]; if (!L) return null;
    const Tc = c._Tc;
    for (const s of L) if (s.c.length == 1 && s.lo == s.hi ? abs(T - s.lo) < 5 : T >= s.lo - 0.2 && T <= s.hi + 0.2)
      return { v: at(s, min(max(T, s.lo), s.hi), Tc), m: s.m, chk: s.chk };
    let best = null, gap = 1e9;
    for (const s of L) { const g = T < s.lo ? s.lo - T : T - s.hi; if (g < gap) { gap = g; best = s; } }
    if (best.lo == best.hi) return gap <= 60 ? { v: at(best, best.lo, Tc), m: best.m, x: 'at', t: best.lo } : null;
    if (gap > reach * T) return null;
    const e = T > best.hi, Te = e ? best.hi : best.lo;
    const v = at(best, Te, Tc) * exp(min(2, max(-2, slope(best, Te, Tc, e) * (T - Te))));
    return { v, m: best.m, x: 'ext', t: Te };
  }
  const prep = (c, h) => {
    if (c._s) return c;
    c._s = {}; for (const p in c.p) c._s[p] = c.p[p].map(split);
    const g = k => c.k[k] ? c.k[k][0] : null;
    c._Tc = g('Tc'); c._K = g;
    if (h && !h._s) { h._s = {}; for (const q of ['ps', 'pv', 'rl', 'rv', 'sg', 'cp0']) if (h[q]) h._s[q] = { lo: h[q][0], hi: h[q][1], v: h[q][2], c: h[q].slice(3) }; }
    return c;
  };
  const hs = (h, q, T) => { const s = h._s[q]; return s ? cheb(0, s.lo, s.hi, s.v, s.c, min(max(T, s.lo), s.hi), h.Tc) : null; };

  // ---- vapour pressure over the whole liquid range
  function psat(c, h, T) {
    if (h) {
      const s = h._s.ps;
      if (T > h.Tc) return null;
      if (T >= s.lo && T <= s.hi) return { v: hs(h, 'ps', T), m: 'EOS' };
      if (T > s.hi) { const a = 1 / s.hi, b = 1 / h.Tc; return { v: exp(log(hs(h, 'ps', s.hi)) + (1 / T - a) / (b - a) * log(h.Pc / hs(h, 'ps', s.hi))), m: 'EOS' }; }
      const d = 0.02 * s.lo, k = (log(hs(h, 'ps', s.lo + d)) - log(hs(h, 'ps', s.lo))) / (1 / (s.lo + d) - 1 / s.lo);
      return { v: hs(h, 'ps', s.lo) * exp(k * (1 / T - 1 / s.lo)), m: 'EOS', x: 'ext', t: s.lo };
    }
    const Tc = c._Tc, Pc = c._K('Pc'), Tb = c._K('Tb'), L = c._s.ps;
    if (Tc && T > Tc) return null;
    const line = (T1, p1, T2, p2) => exp(log(p1) + (1 / T - 1 / T1) / (1 / T2 - 1 / T1) * log(p2 / p1));
    if (L) {
      for (const s of L) if (T >= s.lo && T <= s.hi) return { v: at(s, T, Tc), m: s.m, chk: s.chk };
      let up = null, dn = null;
      for (const s of L) { if (s.hi < T && (!up || s.hi > up.hi)) up = s; if (s.lo > T && (!dn || s.lo < dn.lo)) dn = s; }
      if (up) {
        const p1 = at(up, up.hi, Tc), A = [];
        if (Tb && Tb > up.hi + 3 && p1 < ATM) A.push([Tb, ATM]);
        if (Tc && Pc && Pc > p1) A.push([Tc, Pc]);
        let T1 = up.hi, q1 = p1;
        for (const [t, p] of A) { if (T <= t) return { v: line(T1, q1, t, p), m: up.m, x: 'ext', t: up.hi }; T1 = t; q1 = p; }
        if (dn) return { v: line(up.hi, p1, dn.lo, at(dn, dn.lo, Tc)), m: up.m, x: 'ext', t: up.hi };
        const d = (up.hi - up.lo) * .02, k = log(at(up, up.hi, Tc) / at(up, up.hi - d, Tc)) / (1 / up.hi - 1 / (up.hi - d));
        return { v: q1 * exp(k * (1 / T - 1 / T1)), m: up.m, x: 'ext', t: up.hi };
      }
      if (dn) {
        const d = max((dn.hi - dn.lo) * .02, 1e-3), k = log(at(dn, dn.lo + d, Tc) / at(dn, dn.lo, Tc)) / (1 / (dn.lo + d) - 1 / dn.lo);
        return { v: at(dn, dn.lo, Tc) * exp(min(k, 0) * (1 / T - 1 / dn.lo)), m: dn.m, x: 'ext', t: dn.lo };
      }
    }
    if (Tb && Tc && Pc && Tc > Tb && Pc > ATM) return { v: line(Tb, ATM, Tc, Pc), m: 'TWO_POINT' };
    if (Tb) return { v: ATM * exp(10.5 * (1 - Tb / T)), m: 'TROUTON' };
    return null;
  }
  function tsat(c, h, P) {
    const Tc = h ? h.Tc : c._Tc, Pc = h ? h.Pc : c._K('Pc');
    if (Pc && P >= Pc) return null;
    const f = T => { const p = psat(c, h, T); return p ? p.v : null; };
    let hi = Tc ? Tc * .99999 : (c._K('Tb') || 300) * 2.5, lo = hi * .12;
    if (f(hi) == null || f(hi) < P) return null;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; f(m) > P ? hi = m : lo = m; }
    return (lo + hi) / 2;
  }
  const tmelt = (c, h, P) => {
    const Tm = c._K('Tm') || c._K('Tt');
    if (h && h.ml && P > 2 * ATM) {
      const L = h.ml, x = log(P);
      if (x > L[0][0]) { for (let i = 1; i < L.length; i++) if (x <= L[i][0]) { const [a, b] = [L[i - 1], L[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return L[L.length - 1][1]; }
    }
    return Tm;
  };
  function psub(c, h, T) {
    const Tm = c._K('Tm') || c._K('Tt'); if (!Tm || T > Tm) return null;
    const L = c._s.psub;
    if (L) for (const s of L) if (T >= s.lo && T <= s.hi) return { v: at(s, T, c._Tc), m: s.m };
    const p = psat(c, h, T); if (!p) return null;
    const Hf = c._K('Hfus') || (c.x ? 0 : 56.5 * Tm);
    return { v: p.v * exp(-Hf / R * (1 / T - 1 / Tm)), m: 'CLAPEYRON', x: 'est' };
  }

  // ---- reference equation of state: reduced residual Helmholtz energy and derivatives
  function alphar(h, d, t) {
    let A = 0, Ad = 0, Add = 0, At = 0, Att = 0, Adt = 0;
    const ld = log(d), lt = log(t);
    for (const q of h.t) {
      const k = q[0], n = q[1];
      if (k == 4) { nonan(q); continue; }
      let ex = q[2] * ld + q[3] * lt, a = q[2], a1 = 0, b = q[3], b1 = 0; // a = d*dlnA/dd, a1 = d*da/dd
      if (k == 0) { if (q.length > 4) { const l = q[4], u = pow(d, l); ex -= u; a -= l * u; a1 -= l * l * u; } }
      else if (k == 1) {
        const x = d - q[5], y = t - q[7]; ex -= q[4] * x * x + q[6] * y * y;
        a -= 2 * q[4] * d * x; a1 -= 2 * q[4] * d * (2 * d - q[5]); b -= 2 * q[6] * t * y; b1 -= 2 * q[6] * t * (2 * t - q[7]);
      } else if (k == 2) {
        const u = q[4] * pow(d, q[5]), w = q[6] * pow(t, q[7]); ex -= u + w;
        a -= q[5] * u; a1 -= q[5] * q[5] * u; b -= q[7] * w; b1 -= q[7] * q[7] * w;
      } else {
        const x = d - q[5], y = t - q[7], D = q[6] * y * y + q[8]; ex += q[4] * x * x + 1 / D;
        a += 2 * q[4] * d * x; a1 += 2 * q[4] * d * (2 * d - q[5]);
        const v1 = -2 * q[6] * y / (D * D), v2 = -2 * q[6] / (D * D) + 8 * q[6] * q[6] * y * y / (D * D * D);
        b += t * v1; b1 += t * v1 + t * t * v2;
      }
      const v = n * exp(ex);
      A += v; Ad += v * a; Add += v * (a * a - a + a1); At += v * b; Att += v * (b * b - b + b1); Adt += v * a * b;
    }
    function nonan([, n, a, b, be, AA, B, C, D]) {
      let dd = d - 1; if (abs(dd) < 1e-9) dd = 1e-9; const x = dd * dd, tt = t - 1;
      const th = -tt + AA * pow(x, 1 / (2 * be)), De = th * th + B * pow(x, a), ps = exp(-C * x - D * tt * tt);
      const dDe = dd * (AA * th * 2 / be * pow(x, 1 / (2 * be) - 1) + 2 * B * a * pow(x, a - 1));
      const d2De = dDe / dd + x * (4 * B * a * (a - 1) * pow(x, a - 2) + 2 * AA * AA / (be * be) * pow(pow(x, 1 / (2 * be) - 1), 2) + AA * th * 4 / be * (1 / (2 * be) - 1) * pow(x, 1 / (2 * be) - 2));
      const Db = pow(De, b), D1 = b * pow(De, b - 1), D2 = b * (b - 1) * pow(De, b - 2);
      const Dbd = D1 * dDe, Dbdd = D1 * d2De + D2 * dDe * dDe, Dbt = -2 * th * D1, Dbtt = 2 * D1 + 4 * th * th * D2;
      const Dbdt = -AA * b * 2 / be * pow(De, b - 1) * dd * pow(x, 1 / (2 * be) - 1) - 2 * th * D2 * dDe;
      const pd = -2 * C * dd * ps, pdd = (2 * C * x - 1) * 2 * C * ps, pt = -2 * D * tt * ps, ptt = (2 * D * tt * tt - 1) * 2 * D * ps, pdt = 4 * C * D * dd * tt * ps;
      A += n * Db * d * ps;
      Ad += d * n * (Db * (ps + d * pd) + Dbd * d * ps);
      Add += d * d * n * (Db * (2 * pd + d * pdd) + 2 * Dbd * (ps + d * pd) + Dbdd * d * ps);
      At += t * n * d * (Dbt * ps + Db * pt);
      Att += t * t * n * d * (Dbtt * ps + 2 * Dbt * pt + Db * ptt);
      Adt += d * t * n * (Db * (pt + d * pdt) + d * Dbd * pt + Dbt * (ps + d * pd) + Dbdt * d * ps);
    }
    return { A, Ad, Add, At, Att, Adt };
  }
  const eosP = (h, r, T) => { const a = alphar(h, r / h.rr, h.Tr / T); return { p: r * h.R * T * (1 + a.Ad), dp: h.R * T * (1 + 2 * a.Ad + a.Add), a }; };
  function eosRho(h, T, P, phase) {
    let lo, hi, r;
    if (T < h.Tc && phase == 'l') { r = hs(h, 'rl', T); lo = r * (T > .98 * h.Tc ? .8 : .97); hi = r * 2; }
    else if (T < h.Tc) { hi = max(hs(h, 'rv', T), 1e-9) * 1.08; lo = 0; r = min(P / (h.R * T), hi * .95); }
    else { lo = 0; hi = hs(h, 'rl', h.Tmin) * 1.6; r = P / (h.R * T); if (r > h.rc) r = min(h.rc * 1.2, hi / 2); }
    for (let i = 0; i < 100; i++) {
      const { p, dp } = eosP(h, r, T);
      if (p > P) hi = r; else lo = r;
      let n = r - (p - P) / dp;
      if (!(n > lo && n < hi) || !(dp > 0)) n = (lo + hi) / 2;
      if (abs(n / r - 1) < 1e-11) return n;
      r = n;
    }
    return r;
  }
  const integ = (f, a, b) => { // Simpson
    if (a == b) return 0; const n = 48, H = (b - a) / n; let s = 0;
    for (let i = 0; i <= n; i++) { const v = f(a + i * H); if (v == null || !isFinite(v)) return null; s += v * (i == 0 || i == n ? 1 : i % 2 ? 4 : 2); }
    return s * H / 3;
  };
  function eosProps(h, T, rho) {
    const { p, dp, a } = eosP(h, rho, T), t = h.Tr / T, Rg = h.R, cp0 = hs(h, 'cp0', T);
    const cv = cp0 - Rg - Rg * a.Att, x = 1 + a.Ad - a.Adt, y = 1 + 2 * a.Ad + a.Add, cp = cv + Rg * x * x / y;
    const H = integ(q => hs(h, 'cp0', q), T0, T) + Rg * T * (a.At + a.Ad);
    const S = integ(q => hs(h, 'cp0', q) / q, T0, T) - Rg * log(rho * Rg * T / ATM) + Rg * (a.At - a.A);
    const dpT = rho * Rg * x; // dP/dT at constant volume
    return { p, dp, cv, cp, w: sqrt(max(0, cp / cv * dp / (h.mw / 1000))), h: H, s: S, jt: (T * dpT / (rho * rho * dp) - 1 / rho) / cp, Z: p / (rho * Rg * T) };
  }
  function osw(h, T, rho, cp, cv, mu) { // critical enhancement of thermal conductivity
    const o = h.os, f = T => h.Pc / (h.rc * h.rc) * rho / eosP(h, rho, T).dp, x = f(T), n = x - f(o.Tref) * o.Tref / T;
    if (x < 0 || !(n > 0)) return 0;
    const z = o.zeta0 * pow(n / o.GAMMA, .63 / 1.239), q = z * o.qD, dl = rho / h.rc;
    const O = 2 / PI * ((cp - cv) / cp * Math.atan(q) + cv / cp * q), O0 = 2 / PI * (1 - exp(-1 / (1 / q + q * q / 3 / (dl * dl))));
    return rho * cp * o.R0 * 1.380649e-23 * T / (6 * PI * mu * z) * (O - O0);
  }
  const cub = (y0, y1, y2, y3, f) => y1 + f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0))) / 2;
  function bicubic(G, n, m, x, y) { // n x m grid, linear ghost points at the edges
    x = min(n - 1.000001, max(0, x)); y = min(m - 1.000001, max(0, y)); const i = x | 0, j = y | 0;
    const g = (a, b) => {
      if (a < 0) return 2 * g(0, b) - g(1, b); if (a >= n) return 2 * g(n - 1, b) - g(n - 2, b);
      if (b < 0) return 2 * G[a * m] - G[a * m + 1]; if (b >= m) return 2 * G[a * m + m - 1] - G[a * m + m - 2]; return G[a * m + b]; };
    const row = a => cub(g(a, j - 1), g(a, j), g(a, j + 1), g(a, j + 2), y - j);
    return exp(cub(row(i - 1), row(i), row(i + 1), row(i + 2), x - i));
  }
  function table(h, key, T, rho, liq) { // transport properties stored as ln(value)
    const tr = h.tr; if (!tr) return null; const [rm, m] = tr.r;
    if (liq && tr.fit && T < tr.fit[key]) return null; // table is poor here, so the measured fit is used
    if (liq && tr[key + 'l'] && T <= tr.L[1]) { // compressed liquid: 1/T by distance above saturation
      const [a, b, n, k] = tr.L, r0 = hs(h, 'rl', T); if (T < a - 1 || rho > rm * 1.02) return null;
      return bicubic(tr[key + 'l'], n, k, (1 / T - 1 / a) / (1 / b - 1 / a) * (n - 1), (rho - r0) / (rm - r0) * (k - 1));
    }
    const G = tr[key], [Ta, Tb, n] = tr.T; if (!G || T < Ta * .995 || T > Tb * 1.02 || rho > rm * 1.02) return null;
    return bicubic(G, n, m, log(T / Ta) / log(Tb / Ta) * (n - 1), sqrt(rho / rm) * (m - 1));
  }

  // ---- Peng-Robinson for everything without a reference equation
  function pr(c, T, P) {
    const Tc = c._Tc, Pc = c._K('Pc'), w = c._K('w') ?? 0; if (!Tc || !Pc) return null;
    const m = w > .491 ? .379642 + 1.48503 * w - .164423 * w * w + .016666 * w ** 3 : .37464 + 1.54226 * w - .26992 * w * w;
    const ac = .45723553 * R * R * Tc * Tc / Pc, b = .07779607 * R * Tc / Pc, sr = sqrt(T / Tc), q = 1 + m * (1 - sr);
    const a = ac * q * q, a1 = -ac * m * q / sqrt(T * Tc), a2 = ac * m * (1 + m) / (2 * T * sqrt(T * Tc));
    const A = a * P / (R * R * T * T), B = b * P / (R * T);
    // largest real root of Z^3 - (1-B)Z^2 + (A-2B-3B^2)Z - (AB-B^2-B^3)
    const c2 = -(1 - B), c1 = A - 2 * B - 3 * B * B, c0 = -(A * B - B * B - B ** 3);
    const Q = (c2 * c2 - 3 * c1) / 9, S = (2 * c2 ** 3 - 9 * c2 * c1 + 27 * c0) / 54;
    let Z; if (S * S < Q ** 3) { const th = Math.acos(S / sqrt(Q ** 3)); Z = max(-2 * sqrt(Q) * Math.cos(th / 3), -2 * sqrt(Q) * Math.cos((th + 2 * PI) / 3), -2 * sqrt(Q) * Math.cos((th - 2 * PI) / 3)) - c2 / 3; }
    else { const u = -Math.sign(S) * cbrt(abs(S) + sqrt(S * S - Q ** 3)); Z = u + (u ? Q / u : 0) - c2 / 3; }
    const V = Z * R * T / P, L = log((Z + 2.414213562 * B) / (Z - .414213562 * B)) / (2.828427125 * b), D = V * V + 2 * b * V - b * b;
    const dT = R / (V - b) - a1 / D, dV = -R * T / (V - b) ** 2 + 2 * a * (V + b) / (D * D), cvr = T * a2 * L;
    return { Z, V, h: R * T * (Z - 1) + (T * a1 - a) * L, s: R * log(Z - B) + a1 * L, cvr, cpr: cvr - T * dT * dT / dV - R, dT, dV };
  }

  // ---- pressure corrections
  function squeeze(c, T, P, Ps) { // Hankinson-Brobst-Thomson: V/Vsat for a compressed liquid
    const Tc = c._Tc, Pc = c._K('Pc'), w = c._K('w'); if (!Tc || !Pc || w == null || P <= Ps || T > .98 * Tc) return 1;
    const x = cbrt(1 - T / Tc), e = exp(4.79594 + .250047 * w + 1.14188 * w * w);
    const B = Pc * (-1 - 9.070217 * x + 62.45326 * x * x - 135.1102 * x ** 3 + e * x ** 4), C = .0861488 + .0344483 * w;
    const f = 1 - C * log((B + P) / (B + Ps)); return B > 0 && f > .5 && f <= 1 ? f : 1;
  }
  function lucas(c, T, P, Ps) { // liquid viscosity ratio
    const Tc = c._Tc, Pc = c._K('Pc'), w = c._K('w'); if (!Tc || !Pc || w == null || P <= Ps) return 1;
    const r = T / Tc; if (r < .4 || r > .97) return 1; const d = (P - Ps) / Pc;
    const A = .9991 - 4.674e-4 / (1.0523 * pow(r, -.03877) - 1.0513), D = .3257 / pow(1.0039 - pow(r, 2.573), .2906) - .2086;
    const C = -.07921 + r * (2.1616 + r * (-13.404 + r * (44.1706 + r * (-84.8291 + r * (96.1209 + r * (-59.8127 + r * 15.6719))))));
    const f = (1 + D * pow(d / 2.118, A)) / (1 + C * w * d); return f > .9 && f < 20 ? f : 1;
  }
  function denseMu(c, h, mw, rr) { // Stiel-Thodos / Jossi residual, Pa.s
    const Tc = h ? h.Tc : c._Tc, Pc = h ? h.Pc : c._K('Pc'), xi = pow(Tc, 1 / 6) / (sqrt(mw) * pow(Pc / ATM, 2 / 3));
    const lo = r => r <= .1 ? 1.656 * pow(r, 1.111) : .0607 * pow(9.045 * r + .63, 1.739), J = r => pow(1.023 + r * (.23364 + r * (.58533 + r * (-.40758 + r * .093324))), 4) - 1;
    const f = min(1, max(0, (rr - .1) / .4)); rr = min(rr, 3);
    return max(0, (1 - f) * lo(rr) + f * J(rr)) / xi * 1e-7;
  }
  function denseK(c, h, mw, rr) {
    const Tc = h ? h.Tc : c._Tc, Pc = h ? h.Pc : c._K('Pc'), Vc = h ? 1 / h.rc : c._K('Vc'), Zc = Pc * Vc / (R * Tc);
    const G = 210 * pow(Tc * mw ** 3 / pow(Pc / 1e5, 4), 1 / 6); rr = min(rr, 2.8);
    const y = rr < .5 ? 1.22e-2 * (exp(.535 * rr) - 1) : rr < 2 ? 1.14e-2 * (exp(.67 * rr) - 1.069) : 2.6e-3 * (exp(1.155 * rr) + 2.016);
    return max(0, y) / (G * Zc ** 5);
  }

  // ---- phase
  function phase(c, h, T, P) {
    prep(c, h);
    const Tc = h ? h.Tc : c._Tc, Pc = h ? h.Pc : c._K('Pc'), Tm = tmelt(c, h, P), ps = psat(c, h, T);
    if (Tm && T < Tm - .011) { const s = psub(c, h, T); return s && P < s.v ? { id: 'gas', sub: true } : { id: 'solid' }; }
    if (Tc && T >= Tc) return { id: Pc && P >= Pc ? 'super' : 'gas' };
    if (!ps) return { id: Tm ? 'liquid' : 'unknown', guess: true };
    if (h && h.pp && h._s.pv) { const pv = hs(h, 'pv', T); return { id: P > ps.v ? 'liquid' : P < pv ? 'gas' : 'both' }; }
    const r = P / ps.v; return { id: r > 1.005 ? 'liquid' : r < .995 ? 'gas' : 'both' };
  }

  // ---- all properties of one phase. Each entry: {v, m: method, x: how it was stretched, chk}
  function props(c, h, T, P, id) {
    const mw = h ? h.mw : c.m, M = mw / 1000, o = {}, put = (k, v, m, e = {}) => { if (v != null && isFinite(v)) o[k] = { v, m, ...e }; };
    const from = (k, q, f = x => x) => { if (q) put(k, f(q.v), q.m, { x: q.x, t: q.t, chk: q.chk }); };
    const ps = psat(c, h, T), Psv = ps ? ps.v : 0;
    if (id == 'solid') {
      const L = c._s.rhoS; if (L) put('rho', at(L[0], L[0].lo, c._Tc), L[0].m, abs(T - L[0].lo) > 40 ? { x: 'at', t: L[0].lo } : {});
      from('cp', curve(c, 'cpS', T));
      const s = psub(c, h, T); if (s) put('psat', s.v, s.m, { x: s.x, sub: 1 });
    } else if (h && T <= h.Tmax * 1.001 && T >= h.Tmin - 1 && P <= h.pmax * 1.001) {
      const liq = id == 'liquid', d = id == 'super' || P >= h.Pc;
      const rho = eosRho(h, T, P, liq || (T < h.Tc && d) ? 'l' : 'v'), e = eosProps(h, T, rho), E = 'EOS';
      put('rho', rho * M, E); put('Z', e.Z, E); put('cp', e.cp, E); put('cv', e.cv, E); put('g', e.cp / e.cv, E); put('w', e.w, E); put('h', e.h, E); put('s', e.s, E); put('jt', e.jt, E);
      const rr = rho / h.rc; let mu = table(h, 'mu', T, rho, rho > h.rc && T < h.Tc), k = table(h, 'k', T, rho, rho > h.rc && T < h.Tc);
      if (mu) put('mu', mu, 'REFT');
      else if (liq) from('mu', curve(c, 'muL', T), v => v * lucas(c, T, P, Psv)); else from('mu', curve(c, 'muG', T), v => v + denseMu(c, h, mw, rr));
      if (k) put('k', k + (h.os && mu ? osw(h, T, rho, e.cp, e.cv, mu) : 0), 'REFT');
      else if (liq) from('k', curve(c, 'kL', T)); else from('k', curve(c, 'kG', T), v => v + denseK(c, h, mw, rr));
      if (liq && !d || liq) { const s = hs(h, 'sg', T); s && T <= h._s.sg.hi ? put('sig', s, 'REFT') : from('sig', curve(c, 'sig', T)); }
    } else if (id == 'liquid') {
      const f = squeeze(c, T, P, Psv); from('rho', curve(c, 'rhoL', T), v => v / f);
      from('cp', curve(c, 'cpL', T)); from('mu', curve(c, 'muL', T), v => v * lucas(c, T, P, Psv)); from('k', curve(c, 'kL', T)); from('sig', curve(c, 'sig', T));
      const hv = curve(c, 'hv', T), g = Psv && pr(c, T, Psv), ig = ideal(c, T);
      if (hv && g && ig) { put('h', ig.h + g.h - hv.v, 'PATH'); put('s', ig.s - R * log(Psv / ATM) + g.s - hv.v / T, 'PATH'); }
      if (o.rho) put('Z', P * M / (o.rho.v * R * T), o.rho.m);
    } else if (id == 'gas' || id == 'super') {
      const e = pr(c, T, P), cp = curve(c, 'cpG', T), low = P < 2 * ATM;
      if (e) {
        put('rho', M / e.V, 'PR'); put('Z', e.Z, 'PR'); const rr = c._K('Vc') ? c._K('Vc') / e.V : 0;
        if (cp) { const CP = cp.v + e.cpr, CV = cp.v - R + e.cvr, x = { x: cp.x, t: cp.t, chk: cp.chk }; put('cp', CP, cp.m, x); put('cv', CV, cp.m, x); put('g', CP / CV, cp.m, x); put('w', sqrt(max(0, -e.V * e.V * CP / CV * e.dV / M)), 'PR'); put('jt', (T * -e.dT / e.dV - e.V) / CP, 'PR'); }
        from('mu', curve(c, 'muG', T, .25), v => v + (rr ? denseMu(c, null, mw, rr) : 0)); from('k', curve(c, 'kG', T, .25), v => v + (rr ? denseK(c, null, mw, rr) : 0));
        const ig = ideal(c, T); if (ig) { put('h', ig.h + e.h, 'PR'); put('s', ig.s - R * log(P / ATM) + e.s, 'PR'); }
      } else {
        put('rho', P * M / (R * T), 'IDEAL'); put('Z', 1, 'IDEAL'); if (cp) { from('cp', cp); put('cv', cp.v - R, cp.m); put('g', cp.v / (cp.v - R), cp.m); }
        from('mu', curve(c, 'muG', T)); from('k', curve(c, 'kG', T));
      }
    }
    if (o.rho) put('vm', M / o.rho.v, o.rho.m, o.rho);
    if (o.vm) o.vm.v = M / o.rho.v;
    const worst = (...q) => q.find(a => a.x) || q[0];
    if (o.mu && o.rho) put('nu', o.mu.v / o.rho.v, 'DERIVED');
    if (o.k && o.rho && o.cp) put('al', o.k.v / (o.rho.v * o.cp.v / M), 'DERIVED');
    if (o.mu && o.k && o.cp) put('pr', o.cp.v / M * o.mu.v / o.k.v, 'DERIVED');
    return o;
  }
  function ideal(c, T) { // ideal gas relative to 25 °C, 1 atm
    const f = q => { const v = curve(c, 'cpG', q, .25); return v && v.v; };
    const a = integ(f, T0, T), b = integ(q => { const v = f(q); return v && v / q; }, T0, T); return a == null || b == null ? null : { h: a, s: b };
  }
  function hvap(c, h, T) {
    if (h) { if (T >= h.Tc * .9995 || T < h.Tmin - 1) return null; if (h.pp) return null; const a = eosProps(h, T, hs(h, 'rl', T)), b = eosProps(h, T, hs(h, 'rv', T)); return { v: b.h - a.h, m: 'EOS' }; }
    if (c._Tc && T > c._Tc) return null; return curve(c, 'hv', T);
  }
  function state(c, h, T, P) {
    prep(c, h);
    const ph = phase(c, h, T, P), ids = ph.id == 'both' ? ['liquid', 'gas'] : ph.id == 'unknown' ? [] : [ph.id];
    const list = ids.map(id => ({ id, p: props(c, h, T, P, id) }));
    const solid = ph.id == 'solid', ps = solid ? null : psat(c, h, T);
    return { ...ph, list, psat: ps, tsat: tsat(c, h, P), tmelt: tmelt(c, h, P), hv: solid ? null : hvap(c, h, T), Tc: h ? h.Tc : c._Tc, Pc: h ? h.Pc : c._K('Pc'), out: !!h && (T > h.Tmax || P > h.pmax) };
  }
  return { state, phase, props, psat, psub, tsat, tmelt, hvap, curve, prep, eosRho, eosProps, R, ATM };
})();
if (typeof module != 'undefined') module.exports = Engine;
