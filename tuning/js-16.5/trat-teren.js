/* Terénní trať na poli mezi Boleveckým rybníkem a čtvrtí V Ráji: tvar dráhy, skoky, hrboly, klopené zatáčky a louže.
   Zapisuje se rovnou do výškové mřížky města, takže ji stejně vidí obraz, fyzika i soupeři. Bez vykreslování, běží i ve workeru. */
const { floor, ceil, min, max, abs, hypot, sin, PI, sign, round } = Math, hl = (a, b, v) => { v = (v - a) / (b - a); v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
/* body dráhy po směru jízdy: x na východ, z na jih */
const BODY = [[640, -2560], [700, -2576], [775, -2582], [855, -2576], [925, -2556], [962, -2508], [944, -2456], [888, -2440], [828, -2462], [772, -2462], [738, -2422], [766, -2378], [832, -2368], [898, -2384], [948, -2356], [946, -2306], [888, -2284], [800, -2296], [716, -2302], [642, -2332], [612, -2400], [624, -2476], [604, -2530]];
export const SIRKA = 5.2, DOSAH = 13.5;
/* osa po 4 m */
const osa = (() => { const n = BODY.length, J = []; for (let i = 0; i < n; i++) { const q = [-1, 0, 1, 2].map(j => BODY[(i + j + n) % n]); for (let k = 0; k < 24; k++) { const t = k / 24, f = [-.5 * t ** 3 + t * t - .5 * t, 1.5 * t ** 3 - 2.5 * t * t + 1, -1.5 * t ** 3 + 2 * t * t + .5 * t, .5 * t ** 3 - .5 * t * t]; J.push([0, 1].map(o => f[0] * q[0][o] + f[1] * q[1][o] + f[2] * q[2][o] + f[3] * q[3][o])); } }
  let d = 0; const S = [0]; for (let i = 1; i <= J.length; i++) S.push(d += hypot(J[i % J.length][0] - J[i - 1][0], J[i % J.length][1] - J[i - 1][1])); const m = round(d / 4), kr = d / m, R = []; let a = 0; for (let i = 0; i < m; i++) { const s = i * kr; while (S[a + 1] < s) a++; const t = (s - S[a]) / (S[a + 1] - S[a]), p = J[a % J.length], q = J[(a + 1) % J.length]; R.push([mix(p[0], q[0], t), mix(p[1], q[1], t)]); }
  let P = R; for (let k = 0; k < 3; k++) P = P.map((p, i) => { const a = P[(i + m - 1) % m], b = P[(i + 1) % m]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; }); return P; })();
const N = osa.length, SS = [0]; for (let i = 1; i <= N; i++) SS.push(SS[i - 1] + hypot(osa[i % N][0] - osa[i - 1][0], osa[i % N][1] - osa[i - 1][1]));
export const DELKA = SS[N];
/* zakřivení, kladné doprava */
const KR = osa.map((p, i) => { const a = osa[(i + N - 3) % N], b = osa[(i + 3) % N], u = Math.atan2(p[1] - a[1], p[0] - a[0]), v = Math.atan2(b[1] - p[1], b[0] - p[0]); let q = v - u; q -= 2 * PI * round(q / (2 * PI)); return q / 12; }), KH = KR.map((_, i) => { let s = 0; for (let j = -3; j <= 3; j++) s += KR[(i + j + N) % N]; return s / 7; });
/* mřížka úseků pro rychlé hledání */
const B = 16, MR = new Map(); osa.forEach((p, i) => { const q = osa[(i + 1) % N], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2; for (let a = floor((x - 34) / B); a <= floor((x + 34) / B); a++) for (let b = floor((z - 34) / B); b <= floor((z + 34) / B); b++) { const k = a * 8192 + b + 4096; let L = MR.get(k); if (!L) MR.set(k, L = []); L.push(i); } });
export const OBAL = [min(...osa.map(p => p[0])) - 34, min(...osa.map(p => p[1])) - 34, max(...osa.map(p => p[0])) + 34, max(...osa.map(p => p[1])) + 34];
/* nejbližší místo dráhy: l = kolik metrů vpravo od osy, s = ujeto od startu */
const o0 = { l: 0, d: 99, s: 0, i: 0, t: 0 };
export function kdeTrat(x, z) { if (x < OBAL[0] || z < OBAL[1] || x > OBAL[2] || z > OBAL[3]) return null; const L = MR.get(floor(x / B) * 8192 + floor(z / B) + 4096); if (!L) return null; let nj = 1e9; for (const i of L) { const a = osa[i], b = osa[(i + 1) % N], ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez; let t = ((x - a[0]) * ex + (z - a[1]) * ez) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - a[0] - ex * t, dz = z - a[1] - ez * t, d = dx * dx + dz * dz; if (d < nj) { nj = d; o0.i = i; o0.t = t; o0.l = dz * ex - dx * ez >= 0 ? 1 : -1; } } o0.d = Math.sqrt(nj); o0.l *= o0.d; o0.s = SS[o0.i] + (SS[o0.i + 1] - SS[o0.i]) * o0.t; return o0; }
/* ---- co je na dráze: [od, tvar(u = metry od začátku)] ---- */
const stul = (na, pl, dolu, v) => ({ d: na + pl + dolu, f: u => u < na ? v * (u / na) ** 2 * (1.45 - .45 * u / na) : u < na + pl ? v : v * (1 - hl(0, 1, (u - na - pl) / dolu)) }), vlny = (n, l, v) => ({ d: n * l, f: u => v * sin(PI * (u / l % 1)) ** 2 }), hrb = (l, v) => ({ d: l, f: u => v * sin(PI * u / l) ** 2 });
export const PRVKY = [[62, vlny(7, 8.4, .42)], [166, stul(13, 9, 17, 1.75)], [462, vlny(5, 9.5, .50)], [728, stul(11, 5, 15, 1.30)], [786, stul(11, 5, 15, 1.30)], [1030, stul(14, 12, 20, 2.1)], [1118, vlny(6, 10, .55)], [1196, hrb(22, 1.1)], [1338, stul(12, 7, 16, 1.5)], [1402, hrb(24, 1.1)]];
/* louže: [s, l, poloměr] */
const LOUZE = [[252, 1.0, 5.2], [264, -1.6, 4.4], [545, .4, 5.0], [655, -1.4, 5.4], [668, 1.6, 4.6], [860, 0, 5.6], [1290, 1.0, 5.2], [1452, -1.0, 4.8]];
const bodS = (s, l = 0) => { s = (s % DELKA + DELKA) % DELKA; let i = min(N - 1, floor(s / DELKA * N)); while (SS[i] > s) i--; while (SS[i + 1] < s) i++; const a = osa[i], b = osa[(i + 1) % N], d = SS[i + 1] - SS[i], t = (s - SS[i]) / d, tx = (b[0] - a[0]) / d, tz = (b[1] - a[1]) / d; return [a[0] + (b[0] - a[0]) * t - tz * l, a[1] + (b[1] - a[1]) * t + tx * l, tx, tz]; };
export { bodS };
export const KALUZE = LOUZE.map(([s, l, r]) => { const [x, z] = bodS(s, l); return [x, z, r]; });

/* do čeho auto jede: 0 mimo dráhu, 1 hlína, 2 louže */
export const bahno = (x, z) => { const q = kdeTrat(x, z); if (!q || q.d > SIRKA + .6) return 0; for (const [a, b, r] of KALUZE) if (hypot(x - a, z - b) < r * .92) return 2; return 1; };

/* zapíše trať do výškové mřížky: M = { X0, Z0, nx, cx, cz, jn, jo, JF, vys } → nové JF */
export function zapisTrat(M) {
  const { X0, Z0, cx, cz, jn, jo, JF, vys } = M; if (OBAL[0] < X0 || OBAL[1] < Z0 || OBAL[2] > X0 + cx * 16 || OBAL[3] > Z0 + cz * 16) return JF;
  /* podélný profil: vyhlazená skutečná výška pod osou */ let P = osa.map(p => vys(p[0], p[1])); for (let k = 0; k < 26; k++) P = P.map((v, i) => (P[(i + N - 1) % N] + 2 * v + P[(i + 1) % N]) / 4);
  const HK = LOUZE.map(([s]) => { const u = s / DELKA * N, i = floor(u); return mix(P[i % N], P[(i + 1) % N], u - i) - .05; });
  const vyska = (x, z) => { const n = vys(x, z), q = kdeTrat(x, z); if (!q || q.d >= DOSAH) return n; const { i, t, s, l, d } = q, j = (i + 1) % N, k = mix(KH[i], KH[j], t); let h = mix(P[i], P[j], t); for (const [od, p] of PRVKY) if (s > od && s < od + p.d) h += p.f(s - od);
    /* klopení: vnější strana zatáčky se zvedá do valu */ const e = -l * sign(k), b = min(1, max(0, abs(k) - .006) * 26); h += b * (1.55 * hl(-2, 7.6, e) - .25 * hl(1, 6, -e)); for (let u = 0; u < KALUZE.length; u++) { /* louže leží vodorovně v mělké míse */ const [a, b2, r] = KALUZE[u], w = hypot(x - a, z - b2) / r; if (w < 1.5) h = mix(h, HK[u] - .20 * (1 - hl(.5, 1.05, w)), 1 - hl(.95, 1.5, w)); } /* mezi vyjetými kolejemi a po krajích zůstává hřebínek */ h += .13 * hl(4.0, 6.0, d) * (1 - b);
    return mix(h, n, hl(6.6, DOSAH, d)); };
  const V = []; for (let r = floor((OBAL[1] - Z0) / 16); r <= floor((OBAL[3] - Z0) / 16); r++) for (let c = floor((OBAL[0] - X0) / 16); c <= floor((OBAL[2] - X0) / 16); c++) { const x0 = X0 + c * 16, z0 = Z0 + r * 16; let b = 0; for (let a = 0; a <= 8 && !b; a++) for (let e = 0; e <= 8; e++) { const q = kdeTrat(x0 + a * 2, z0 + e * 2); if (q && q.d < DOSAH + 1.5) { b = 1; break; } } if (!b) continue; const F = new Float32Array(81); for (let e = 0; e <= 8; e++) for (let a = 0; a <= 8; a++) F[e * 9 + a] = vyska(x0 + a * 2, z0 + e * 2); V.push([r * cx + c, F]); }
  const J = new Float32Array(JF.length + V.length * 81); J.set(JF); let n = JF.length; for (const [k, F] of V) { jn[k] = 8; jo[k] = n; J.set(F, n); n += 81; } return J;
}
/* pro závody: hotová osa (pozpátku i popředu), start na začátku rovinky */
export function osaTrati(zpet) { const L = osa.map(p => [p[0], p[1], SIRKA, 0]); if (zpet) { L.reverse(); L.unshift(L.pop()); } const u = osa.filter((_, i) => i % 6 === 0).map(p => p.slice()); if (zpet) u.reverse(); u.telo = SIRKA; u.R = L; return u; }
