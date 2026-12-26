// Yo'l generatori. Bir xil bosqich va masofa hamma kompyuterda bir xil yo'l beradi (onlayn uchun shart).
// s - yo'l bo'ylab masofa (metr), u - yo'l o'rtasidan yonga siljish (o'ngga musbat).
(function (root) {
  // w: yarim eni, bw: qor devori eni, bh: devor balandligi, g: qiyalik, turn: burilish kuchi (0..1)
  const ZONES = {
    c: { id: 'city',   w: 14,   bw: 8,   bh: 6,   g: 0.24, turn: 0.55 },
    t: { id: 'tunnel', w: 9.5,  bw: 4.5, bh: 3.2, g: 0.21, turn: 0.35 },
    o: { id: 'old',    w: 11,   bw: 6,   bh: 4.5, g: 0.27, turn: 1 },
    b: { id: 'bridge', w: 9.5,  bw: 2.2, bh: 1.3, g: 0.14, turn: 0 },
    f: { id: 'forest', w: 15,   bw: 9,   bh: 6,   g: 0.31, turn: 0.9 },
    k: { id: 'fork',   w: 17.5, bw: 6,   bh: 5,   g: 0.25, turn: 0.2 },
    z: { id: 'bazaar', w: 11,   bw: 5,   bh: 3.5, g: 0.21, turn: 0.6 },
  };
  const PLANS = [
    ['c330 t190 o300 c180', 'c360 t200 o460 b240 o260 t160 c320', 'c360 t220 o420 b260 f640 k320 z380 c400'],
    ['o300 b200 f300 o200', 'o340 f420 t220 o340 b220 z260 o200', 'o360 b240 o300 f600 t240 z420 k340 o500'],
    ['c250 b190 t200 c360', 'c320 t260 k320 c360 b240 c500', 'c340 b240 c320 t300 z400 k360 o440 t200 c400'],
  ];
  const S0 = -120, TAIL = 260;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function rng(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Yugurma o'rtacha: keskin o'zgarishlarni silliqlaydi
  function smooth(a, rad) {
    const n = a.length, p = new Float64Array(n + 1), out = new Float64Array(n);
    for (let i = 0; i < n; i++) p[i + 1] = p[i] + a[i];
    for (let i = 0; i < n; i++) {
      const lo = Math.max(0, i - rad), hi = Math.min(n, i + rad + 1);
      out[i] = (p[hi] - p[lo]) / (hi - lo);
    }
    return out;
  }

  function make(level, km) {
    const segs = [];
    let L = 0;
    for (const p of PLANS[level][km - 1].split(' ')) {
      const z = ZONES[p[0]], len = +p.slice(1);
      segs.push({ z, id: z.id, a: L, b: L + len });
      L += len;
    }
    const segAt = s => segs.find(g => s < g.b) || segs[segs.length - 1];
    const N = L + TAIL - S0 + 1;
    const raw = k => Float64Array.from({ length: N }, (_, i) => segAt(S0 + i).z[k]);
    const w = smooth(smooth(raw('w'), 16), 10), bw = smooth(raw('bw'), 18), bh = smooth(raw('bh'), 18);
    const r = rng(9000 + level * 97 + km * 13);

    // Burilishlar: tekis bo'laklar va har xil radiusli egriliklar. Yo'nalish 63 darajadan oshmaydi.
    const curv = new Float64Array(N);
    let s = 70, th = 0;
    while (s < L - 70) {
      s += 15 + r() * 55;
      const z = segAt(s).z, len = 55 + r() * 85;
      let k = z.turn * (0.006 + r() * 0.0075) * (r() < 0.5 ? -1 : 1);
      if (Math.abs(th + k * len) > 0.95 || (Math.abs(th) > 0.5 && k * th > 0 && r() < 0.7)) k = -k;
      if (Math.abs(th + k * len) > 1.1) k = 0;
      const end = Math.min(s + len, L - 50);
      for (let q = Math.floor(s); q < end; q++) { if (segAt(q).z.turn === 0) continue; curv[q - S0] = k; th += k; }
      s = end;
    }
    const kap = smooth(smooth(curv, 12), 12);
    const slope = raw('g');
    const wob = r() * 6;
    for (let i = 0; i < N; i++) slope[i] += segAt(S0 + i).id === 'bridge' ? 0 : 0.035 * Math.sin((S0 + i) / 37 + wob) + 0.03 * Math.sin((S0 + i) / 17);
    const sl = smooth(smooth(slope, 22), 10);
    const X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N), T = new Float64Array(N);
    const o = -S0;
    for (let i = o + 1; i < N; i++) {
      T[i] = T[i - 1] + kap[i - 1];
      X[i] = X[i - 1] + Math.sin(T[i]); Z[i] = Z[i - 1] - Math.cos(T[i]); Y[i] = Y[i - 1] - sl[i];
    }
    for (let i = o - 1; i >= 0; i--) { Z[i] = Z[i + 1] + 1; Y[i] = Y[i + 1] + sl[i]; }

    const at = (a, q) => { const f = clamp(q - S0, 0, N - 1.001), i = Math.floor(f), t = f - i; return a[i] + (a[i + 1] - a[i]) * t; };
    const forks = segs.filter(g => g.id === 'fork').map(g => ({ a: g.a + 45, b: g.b - 45 }));
    // Ayrilgan joydagi orolcha: uchi o'tkir, o'rtasi 4 m yarim enli
    const isl = q => { for (const f of forks) if (q > f.a && q < f.b) return Math.min(1, (q - f.a) / 34, (f.b - q) / 34) * 4; return 0; };
    const R = {
      L, segs, forks, isl, S0, end: L + TAIL,
      zone: q => segAt(q).id,
      w: q => at(w, q), bw: q => at(bw, q), kap: q => at(kap, q), th: q => at(T, q), cy: q => at(Y, q), slope: q => -at(sl, q),
      x: (q, u) => at(X, q) + u * Math.cos(at(T, q)),
      z: (q, u) => at(Z, q) + u * Math.sin(at(T, q)),
      lim: q => at(w, q) + at(bw, q) * 0.95,
      bank(q, u) {
        const a = Math.abs(u) - at(w, q); if (a <= 0) return 0;
        const t = Math.min(a / at(bw, q), 1); return at(bh, q) * t * t * (3 - 2 * t);
      },
      bankSlope(q, u) {
        const b = at(bw, q), a = Math.abs(u) - at(w, q); if (a <= 0 || a >= b) return 0;
        const t = a / b; return at(bh, q) * 6 * t * (1 - t) / b * Math.sign(u);
      },
      H: (q, u) => at(Y, q) + R.bank(q, u),
      // 0..1: shu nuqta hududning qanchalik ichida
      inside(id, q, fade) {
        let m = 0;
        for (const g of segs) if (g.id === id) m = Math.max(m, clamp(Math.min(q - g.a, g.b - q) / fade, 0, 1));
        return m;
      },
    };
    return R;
  }
  const api = { make, rng, KMS: [1, 2, 3] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Road = api;
})(typeof self !== 'undefined' ? self : this);
