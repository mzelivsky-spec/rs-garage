/* Kola: ráfky se skládají z paprsků, bubnu a středu podle průměru a šířky, guma se podle nich vytvaruje.
   Osa kola = Z, lícová strana = +Z, střed náboje v počátku. Materiály: 0 plocha, 1 lem, 2 boky a buben, 3 matice a střed. */
import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const mix = (a, b, t) => a + (b - a) * t, D = Math.PI / 180;
export const okraj = palce => palce * .0127 + .0115;   // poloměr viditelného okraje ráfku

/* límec: o kolik je střed ráfku zapuštěný proti lemu (ráfek se staví užší a buben se o to prodlouží) */
export const LIM = { v: 0 };
/* hrubší kola pro jízdu: menší k = méně trojúhelníků */
export const DETAIL = { k: 1 };
/* sběrač ploch podle materiálu; řez = [[x, y, z, mat], …], mat platí pro úsek k dalšímu bodu */
export class Stavba {
  constructor() { this.p = [[], [], [], []]; }
  ctyr(m, a, b, c, d) { for (const v of [a, b, c, a, c, d]) this.p[m].push(v[0], v[1], v[2]); }
  plast(rezy, zavrit) { for (let i = 0; i < rezy.length - 1; i++) { const A = rezy[i], B = rezy[i + 1], n = A.length; for (let j = 0; j < (zavrit ? n : n - 1); j++) { const k = (j + 1) % n; this.ctyr(A[j][3], A[j], A[k], B[k], B[j]); } } }
  rotace(profil, n = 72) { n = Math.max(12, Math.round(n * DETAIL.k)); const r = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); r.push(profil.map(([q, z, m]) => [q * c, q * s, z, m])); } this.plast(r); }
  hotovo(uhel = 32) { return this.p.map(p => { if (!p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return mergeVertices(toCreasedNormals(g, uhel * D), 1e-5); }); }
}

/* rameno: u = podél osy paprsku, v = napříč; s(t) → {u, v, w}, řez → [[posun napříč, dz, mat],…] */
export function rameno(S, uhel, body, rez, z) {
  const c = Math.cos(uhel), s = Math.sin(uhel);
  const r = body.map((b, i) => { const a = body[Math.max(0, i - 1)], e = body[Math.min(body.length - 1, i + 1)]; let tu = e.u - a.u, tv = e.v - a.v; const l = Math.hypot(tu, tv); tu /= l; tv /= l;
    const R = Math.hypot(b.u, b.v), zf = z(R); return rez(b.w, i / (body.length - 1), R).map(([o, dz, m]) => { let u = b.u - tv * o, v = b.v + tu * o; if (S.rm) { const q = Math.hypot(u, v); if (q > S.rm) { u *= S.rm / q; v *= S.rm / q; } } return [u * c - v * s, u * s + v * c, zf + dz, m]; }); });
  S.plast(r, true);
}
export const body = (n, f) => (n = Math.max(2, Math.round(n * DETAIL.k)), Array).from({ length: n + 1 }, (_, i) => f(i / n));
/* běžný průřez: plocha, sražené hrany, boky */
export const rezA = (hl, sr = .004, lem = 1) => (w, t, R) => [[-w, -hl, 2], [-w, -sr, lem], [-w + sr, 0, 0], [w - sr, 0, lem], [w, -sr, 2], [w, -hl, 2]].reverse();

export function buben(S, R, W, o = {}) {
  const f = W / 2 + LIM.v, dl = (o.lem ?? .018) + LIM.v, st = o.schod ?? .012, zad = -W / 2 + LIM.v * -1;
  S.rotace([[R - .002, f - .012, 1], [R, f - .004, 1], [R - .001, f + .003, 1], [R - .005, f + .005, 1], [R - .0095, f + .002, 1], [R - .013, f - .006, 1], [R - .015, f - dl, o.lemMat ?? 1], [R - .015 - st, f - dl - .006, 2], [R - .02 - st, f - dl - .05, 2], [R - .034, zad + .05, 2], [R - .02, zad + .012, 2], [R - .003, zad, 2], [R - .003, zad + .01, 2]]);
}
export function stred(S, r0, z0, o = {}) {
  const rs = .056, kr = o.krytka ?? .033;
  S.rotace([[.0001, z0 + .012, 3], [kr - .004, z0 + .012, 3], [kr, z0 + .009, 1], [kr + .002, z0 + .002, 0], [rs - .013, z0 + .001, 0], [r0 - .008, z0, 0], [r0, z0 - .006, 2], [r0 - .002, z0 - .05, 2]], 48);
  for (let i = 0; i < 5; i++) { const a = (o.natoc ?? 0) + i * 72 * D, cx = rs * Math.cos(a), cy = rs * Math.sin(a);
    const kr1 = [[.0125, .0022], [.0125, .0012], [.0001, .0012]], n = 16, r = []; for (let k = 0; k <= n; k++) { const b = k / n * Math.PI * 2; r.push(kr1.map(([q, z], j) => [cx + q * Math.cos(b), cy + q * Math.sin(b), z0 + z, 2])); } S.plast(r);
    const h = []; for (let k = 0; k <= 6; k++) { const b = k / 6 * Math.PI * 2; h.push([[.0088, .001], [.0088, .009], [.007, .0105], [.0001, .0105]].map(([q, z]) => [cx + q * Math.cos(b), cy + q * Math.sin(b), z0 + z, 3])); } S.plast(h); }
}
export const konkav = (R, W, zs, zo, k = 1.6, r0 = .06) => r => { const t = Math.min(1, Math.max(0, (r - r0) / (R - .02 - r0))); return mix(zs, W / 2 + zo, Math.pow(t, k)); };

/* rovný plech s otvory (mnohoúhelníky) mezi poloměry r0 a r1; výška z, hloubka stěn hl */
export function plato(S, r0, r1, diry, z, hl = .02, mat = 0) {
  const sh = new THREE.Shape(), n = Math.max(24, Math.round(72 * DETAIL.k)), kr = (t, r, o) => { for (let i = 0; i <= n; i++) { const a = o * i / n * Math.PI * 2; i ? t.lineTo(r * Math.cos(a), r * Math.sin(a)) : t.moveTo(r, 0); } }; kr(sh, r1, 1); const h0 = new THREE.Path(); kr(h0, r0, -1); sh.holes.push(h0);
  for (const d of diry) { const p = new THREE.Path(); d.forEach(([a, b], i) => i ? p.lineTo(a, b) : p.moveTo(a, b)); p.closePath(); sh.holes.push(p); }
  const g = new THREE.ShapeGeometry(sh), P = g.attributes.position, I = g.index.array; for (const i of I) S.p[mat].push(P.getX(i), P.getY(i), z);
  for (const d of diry) { let pl = 0; for (let i = 0; i < d.length; i++) { const a = d[i], b = d[(i + 1) % d.length]; pl += a[0] * b[1] - b[0] * a[1]; } const L = pl > 0 ? d : [...d].reverse(); /* sražená hrana a stěna, normála do otvoru */ for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; S.ctyr(2, [a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z - hl], [a[0], a[1], z - hl]); } }
}
export const ovalD = (cr, ca, a, b, nat = 0, n = 18) => Array.from({ length: Math.max(8, Math.round(n * Math.sqrt(DETAIL.k))) }, (_, i, ) => { const m = Math.max(8, Math.round(n * Math.sqrt(DETAIL.k))), t = i / m * Math.PI * 2, u = a * Math.cos(t), v = b * Math.sin(t), c = Math.cos(ca + nat), s = Math.sin(ca + nat); return [cr * Math.cos(ca) + u * c - v * s, cr * Math.sin(ca) + u * s + v * c]; });

export const VZORY = {
  sestka(S, R, W) { const z = konkav(R, W, W / 2 - .05, -.006, 1.25); buben(S, R, W, { lem: .016, schod: .012 }); stred(S, .08, W / 2 - .052, { natoc: 0 }); for (let i = 0; i < 6; i++) rameno(S, (90 + i * 60) * D, body(9, t => ({ u: mix(.045, R - .014, t), v: 0, w: mix(.021, .0265, t * t) })), (w, t) => [[w, -.036, 2], [w, -.006, 1], [w - .007, 0, 0], [w * .34, 0, 2], [w * .24, -.0035, 2], [-w * .24, -.0035, 2], [-w * .34, 0, 0], [-w + .007, 0, 1], [-w, -.006, 2], [-w, -.036, 2]], z); },
  dvanact(S, R, W) { const z = konkav(R, W, W / 2 - .036, -.004, 1.5); buben(S, R, W, { lem: .012, schod: .008 }); stred(S, .076, W / 2 - .038, {}); for (let i = 0; i < 12; i++) rameno(S, i * 30 * D, body(9, t => ({ u: mix(.06, R - .013, t), v: 0, w: mix(.0085, .0115, t) })), rezA(.03, .003), z); },
  trojka(S, R, W) { const z = konkav(R, W, W / 2 - .028, -.01, 1.1); buben(S, R, W, { lem: .03, schod: .012 }); stred(S, .082, W / 2 - .03, { natoc: 90 * D }); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) rameno(S, (90 + i * 120) * D, body(12, t => { const u = mix(.04, R - .024, t); return { u: Math.min(u, Math.sqrt((R - .024) ** 2 - (.02 + .075 * t * t) ** 2)), v: s * mix(.024, .088, t ** 1.7), w: mix(.021, .0135, t) }; }), rezA(.034, .0045), z); },
  vlocka(S, R, W) { const z = konkav(R, W, W / 2 - .034, -.006, 1.3); buben(S, R, W, { lem: .02, schod: .008 }); stred(S, .072, W / 2 - .036, { natoc: 30 * D }); for (let i = 0; i < 6; i++) { const a = (90 + i * 60) * D; rameno(S, a, body(9, t => ({ u: mix(.05, R - .017, t), v: 0, w: mix(.0088, .0072, t) })), rezA(.028, .0022), z); for (const [u0, l] of [[.40, .30], [.62, .40]]) for (const s of [-1, 1]) rameno(S, a, body(5, t => { let u = R * (u0 + l * t * .62), v = s * R * l * t * .80; const r = Math.hypot(u, v), m = R - .015; if (r > m) { u *= m / r; v *= m / r; } return { u, v, w: mix(.0066, .0052, t) }; }), rezA(.024, .002), r => z(r) - .0008); } for (let i = 0; i < 6; i++) rameno(S, (60 + i * 60) * D, body(4, t => ({ u: mix(R * .80, R - .015, t), v: 0, w: .0058 })), rezA(.024, .002), z); },
  telefon(S, R, W) { const z0 = W / 2 - .024, rc = R * .715, rd = rc * Math.sin(18 * D) * .80; buben(S, R, W, { lem: .02, schod: .006 }); stred(S, .082, z0 + .012, { natoc: 18 * D }); S.rotace([[.078, z0 + .010, 0], [.092, z0 + .006, 0], [R * .5, z0, 0]]); plato(S, R * .5, R * .925, Array.from({ length: 10 }, (_, i) => ovalD(rc, (18 + i * 36) * D, rd, rd * 1.04, 0, 26)), z0, .03); S.rotace([[R * .925, z0, 0], [R * .945, z0 - .003, 1], [R - .014, z0 - .012, 2]]); },
  plech(S, R, W) { const z0 = W / 2 - .062; buben(S, R, W, { lem: .012, schod: .01, lemMat: 0 }); S.rotace([[.0001, z0 + .040, 3], [.030, z0 + .039, 3], [.036, z0 + .034, 3], [.037, z0 + .016, 0], [.050, z0 + .014, 0], [.082, z0 + .014, 0], [.098, z0 + .022, 0], [R * .50, z0 + .024, 0], [R * .57, z0 + .014, 0], [R * .60, z0 + .012, 0]], 60); for (let i = 0; i < 5; i++) { const a = i * 72 * D, cx = .056 * Math.cos(a), cy = .056 * Math.sin(a), h = []; for (let k = 0; k <= 6; k++) { const b = k / 6 * Math.PI * 2; h.push([[.0092, .012], [.0092, .023], [.0072, .0245], [.0001, .0245]].map(([q, z]) => [cx + q * Math.cos(b), cy + q * Math.sin(b), z0 + z, 3])); } S.plast(h); } plato(S, R * .60, R * .83, Array.from({ length: 16 }, (_, i) => ovalD(R * .72, i * 22.5 * D, .0145, .0105, 0, 18)), z0 + .012, .012); S.rotace([[R * .83, z0 + .012, 0], [R * .865, z0 + .006, 0], [R * .885, z0 - .012, 2], [R * .89, z0 - .03, 2]], 60); },
  aero(S, R, W) { const z0 = W / 2 - .004, d = []; buben(S, R, W, { lem: .006, schod: .004 }); stred(S, .070, z0 + .002, { natoc: 0 }); for (let i = 0; i < 5; i++) for (const [o, r0, r1, w0, w1, sk] of [[0, .40, .90, .010, .024, .42], [31, .60, .90, .007, .015, .30]]) { const A = [], B = [], n = Math.max(4, Math.round(10 * Math.sqrt(DETAIL.k))); for (let k = 0; k <= n; k++) { const t = k / n, r = R * mix(r0, r1, t), a = (i * 72 + o) * D + sk * (t ** 1.3), w = mix(w0, w1, t) * Math.sin(Math.PI * Math.min(1, .16 + t * .80)) ** .6; const x = r * Math.cos(a), y = r * Math.sin(a), nx = -Math.sin(a), ny = Math.cos(a); A.push([x + nx * w, y + ny * w]); B.push([x - nx * w, y - ny * w]); } d.push([...A, ...B.reverse()]); } plato(S, .066, R - .010, d, z0, .024); S.rotace([[R - .010, z0, 0], [R - .008, z0 - .004, 1], [R - .009, z0 - .02, 2]]); },
  cepele(S, R, W) { const z = konkav(R, W, W / 2 - .046, -.006, 1.4); buben(S, R, W, { lem: .018, schod: .01 }); stred(S, .078, W / 2 - .048, { natoc: 0 }); for (let i = 0; i < 5; i++) for (const [o, w] of [[0, .017], [23, .0095], [40, .0065]]) rameno(S, 0, body(13, t => { const r = mix(.058, R - .016, t), a = (i * 72 + o * Math.pow(t, .8) + 24 * Math.pow(t, 1.6)) * D; return { u: r * Math.cos(a), v: r * Math.sin(a), w: w * mix(.75, 1.15, t) }; }), (w, t) => [[w, -.034, 2], [w, -.013, 0], [-w * .5, .001, 1], [-w, -.004, 2], [-w, -.034, 2]], z); },
  /* třídílné kolo: hluboký leštěný lem, zapuštěná hvězda a věnec šroubů */
  skladana(S, R, W) { const zs = W / 2 - .072, z = konkav(R - .02, W, zs, -.060, 1.2); buben(S, R, W, { lem: .062, schod: .004 }); stred(S, .078, zs - .002, { natoc: 90 * D, krytka: .036 }); for (let i = 0; i < 5; i++) { const a = (90 + i * 72) * D; for (const s of [-1, 1]) rameno(S, a, body(10, t => ({ u: Math.min(mix(.05, R - .017, t), Math.sqrt((R - .017) ** 2 - (.018 + .050 * t ** 1.4) ** 2)), v: s * mix(.017, .068, t ** 1.4), w: mix(.0125, .0095, t) })), rezA(.028, .0032), z); } S.rotace([[R - .042, W / 2 - .0665, 0], [R - .040, W / 2 - .0635, 0], [R - .016, W / 2 - .0635, 0], [R - .015, W / 2 - .067, 0]]); for (let i = 0; i < 30; i++) { const a = i * 12 * D, r = R - .027, cx = r * Math.cos(a), cy = r * Math.sin(a), z0 = W / 2 - .0635, h = []; for (let k = 0; k <= 6; k++) { const b = k / 6 * Math.PI * 2; h.push([[.0050, -.001], [.0050, .0042], [.0032, .0052], [.0001, .0040]].map(([q, dz]) => [cx + q * Math.cos(b), cy + q * Math.sin(b), z0 + dz, 3])); } S.plast(h); } },
  /* závodní větrák: kužel s lopatkami, které ženou vzduch na brzdy */
  vetrak(S, R, W) { const z0 = W / 2 - .010, z = r => z0 + .020 * (1 - Math.max(0, (r - .05) / (R - .05)) ** 1.6); buben(S, R, W, { lem: .010, schod: .004 }); S.rotace([[.0001, z0 + .034, 3], [.034, z0 + .033, 3], [.040, z0 + .026, 1], [.042, z(.046) - .004, 0], ...Array.from({ length: 7 }, (_, i) => { const r = mix(.046, R * .80, i / 6); return [r, z(r) - .008, 0]; }), [R * .81, z(R * .8) - .016, 2], [R * .82, z0 - .03, 2]], 72); S.rotace([[R * .905, z0 - .02, 2], [R * .91, z(R * .91) - .004, 0], [R - .012, z0 - .004, 0], [R - .010, z0 - .012, 2]], 72); const n = 28; for (let i = 0; i < n; i++) rameno(S, 0, body(9, t => { const r = mix(.050, R - .016, t), a = (i * 360 / n + 26 * t ** 1.2) * D; return { u: r * Math.cos(a), v: r * Math.sin(a), w: mix(.0016, .0036, t) }; }), (w, t) => [[w, -.012, 2], [w, .004, 1], [-w, .006, 1], [-w * 1.4, -.012, 0]], z); },
  /* monoblok: plný odlitek s pěti velkými otvory */
  monoblok(S, R, W) { const z0 = W / 2 - .030, rc = R * .60, a = R * .155; buben(S, R, W, { lem: .026, schod: .006 }); stred(S, .070, z0 + .006, { natoc: 36 * D }); S.rotace([[.068, z0 + .005, 0], [.080, z0 + .001, 0], [R * .33, z0, 0]]); plato(S, R * .33, R * .90, Array.from({ length: 5 }, (_, i) => ovalD(rc, (90 + i * 72) * D, a, a * 1.24, 0, 36)), z0, .034); for (let i = 0; i < 5; i++) { /* sražená hrana kolem otvoru */ const c = (90 + i * 72) * D, r = []; for (let k = 0; k <= 36; k++) { const b = -k / 36 * Math.PI * 2, u = q => { const x = (a + q) * Math.cos(b), y = (a * 1.24 + q) * Math.sin(b); return [rc * Math.cos(c) + x * Math.cos(c) - y * Math.sin(c), rc * Math.sin(c) + x * Math.sin(c) + y * Math.cos(c)]; }; r.push([[.0065, .0002], [.0005, -.0035]].map(([q, dz]) => [...u(q), z0 + dz + .0004, 1])); } S.plast(r); } S.rotace([[R * .90, z0, 0], [R * .925, z0 - .003, 1], [R - .014, z0 - .014, 2]]); },
  /* vějíř: deset ramen, každé se u lemu rozdvojí */
  vejir(S, R, W) { const z = konkav(R, W, W / 2 - .058, -.006, 1.7); buben(S, R, W, { lem: .014, schod: .010 }); stred(S, .074, W / 2 - .060, { natoc: 0 }); for (let i = 0; i < 10; i++) { const a = (90 + i * 36) * D; rameno(S, a, body(7, t => ({ u: mix(.052, R * .66, t), v: 0, w: mix(.0085, .0100, t) })), rezA(.030, .0028), z); for (const s of [-1, 1]) rameno(S, a, body(8, t => { const r = mix(R * .58, R - .015, t), v = s * mix(.0015, .0300, t ** 1.15); return { u: Math.sqrt(r * r - v * v), v, w: mix(.0072, .0062, t) }; }), rezA(.028, .0024), z); } },
  /* podle fotek Milanova vozu: pět dvojic ramen, okno do U s leštěnou hranou */
  serie(S, R, W) {
    const z = konkav(R, W, W / 2 - .03, -.004, 1.4); buben(S, R, W, { lem: .01, schod: .006 }); stred(S, R * .3, W / 2 - .032, { natoc: 90 * D });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const okno = u => mix(.105, .222, Math.pow(Math.max(0, (u / R - .33) / .67), .85)) * R;
      rameno(S, (90 + i * 72) * D, body(12, t => { const u = mix(.2 * R, .985 * R, t), v = u < .36 * R ? mix(.05 * R, okno(.36 * R), Math.max(0, (u / R - .2) / .16)) : okno(u); const uu = Math.min(u, Math.sqrt(R * R - v * v) - .006); return { u: uu, v: s * v, w: 1 }; }),
        (w, t, r) => { const a = mix(.14, .175, t) * R; const q = [[0, -.045, 2], [0, -.004, 1], [.0015, 0, 1], [.0072, .0003, 0], [a * .55, -.003, 0], [a, -mix(.011, .021, t), 2], [a - .004, -.05, 2]].map(([o, dz, m]) => [o * s, dz, m]); return s > 0 ? q.reverse().map((p, k, arr) => [p[0], p[1], arr[(k + 1) % arr.length][2]]) : q; }, z);
    }
  },
  petka(S, R, W) {
    const z = konkav(R, W, W / 2 - .055, -.012, 1.5); buben(S, R, W, { lem: .03, schod: .012 }); stred(S, .078, W / 2 - .056, { natoc: 54 * D });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) rameno(S, (90 + i * 72) * D, body(10, t => { const u = mix(.045, R - .024, t); return { u, v: s * mix(.012, .034, t), w: mix(.0145, .0125, t) }; }), rezA(.034, .0035), z);
  },
  mrizka(S, R, W) {
    const z = konkav(R - .02, W, W / 2 - .036, -.03, 1.3); buben(S, R, W, { lem: .034, schod: .004 }); stred(S, .07, W / 2 - .034, { natoc: 0 });
    const n = 14; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a0 = i * 360 / n, sk = s * 31;
      rameno(S, 0, body(12, t => { const r = mix(.06, R - .011, t), a = (a0 + sk * Math.pow(t, .9)) * D; return { u: r * Math.cos(a), v: r * Math.sin(a), w: mix(.0058, .0048, t) }; }), rezA(.022, .0022), r => z(r) + (s > 0 ? .0012 : 0)); }
    /* šroubky v lemu */
    for (let i = 0; i < n * 2; i++) { const a = i * 180 / n * D, r = R - .0235, cx = r * Math.cos(a), cy = r * Math.sin(a), z0 = W / 2 - .0365, h = []; for (let k = 0; k <= 6; k++) { const b = k / 6 * Math.PI * 2; h.push([[.0042, -.004], [.0042, .0035], [.0001, .0042]].map(([q, dz]) => [cx + q * Math.cos(b), cy + q * Math.sin(b), z0 + dz, 3])); } S.plast(h); }
  },
  turbina(S, R, W) {
    const z = konkav(R, W, W / 2 - .034, -.01, 1.8); buben(S, R, W, { lem: .022, schod: .008 }); stred(S, .074, W / 2 - .036, {});
    const n = 18; for (let i = 0; i < n; i++) rameno(S, 0, body(12, t => { const r = mix(.066, R - .018, t), a = (i * 360 / n + 34 * Math.pow(t, 1.25)) * D; return { u: r * Math.cos(a), v: r * Math.sin(a), w: mix(.0075, .0125, t) }; }), (w, t) => [[w, -.036, 2], [w, -.016, 0], [-w + .003, 0, 1], [-w, -.003, 2], [-w, -.036, 2]], z);
  },
  multi(S, R, W) {
    const z = konkav(R, W, W / 2 - .02, -.006, 1.2); buben(S, R, W, { lem: .014, schod: .006 }); stred(S, .076, W / 2 - .022, {});
    const n = 11; for (let i = 0; i < n; i++) for (const s of [-1, 1]) rameno(S, i * 360 / n * D, body(8, t => ({ u: mix(.066, R - .017, t), v: s * mix(.006, .021, t), w: mix(.0056, .0062, t) })), rezA(.026, .0022), z);
  },
  ypsilon(S, R, W) {
    const z = konkav(R, W, W / 2 - .05, -.008, 1.35); buben(S, R, W, { lem: .02, schod: .01 }); stred(S, .076, W / 2 - .052, { natoc: 90 * D });
    const n = 7; for (let i = 0; i < n; i++) { const a = (90 + i * 360 / n) * D; rameno(S, a, body(6, t => ({ u: mix(.05, R * .62, t), v: 0, w: mix(.0165, .0125, t) })), rezA(.032, .003), z);
      for (const s of [-1, 1]) rameno(S, a, body(7, t => ({ u: mix(R * .53, R - .026, t), v: s * mix(.002, .044, Math.pow(t, .85)), w: mix(.0098, .0085, t) })), rezA(.03, .003), z); }
  },
  lopatky(S, R, W) { const z = konkav(R, W, W / 2 - .05, -.006, 1.5); buben(S, R, W, { lem: .024, schod: .01 }); stred(S, .078, W / 2 - .052, {}); const n = 9; for (let i = 0; i < n; i++) rameno(S, 0, body(14, t => { const r = mix(.066, R - .018, t), a = (i * 360 / n + 46 * Math.pow(t, 1.4)) * D; return { u: r * Math.cos(a), v: r * Math.sin(a), w: mix(.011, .026, t) }; }), (w, t) => [[w, -.034, 2], [w, -.012, 0], [-w * .2, .002, 0], [-w, -.004, 1], [-w, -.034, 2]], z); },
  pavouk(S, R, W) { const z = konkav(R, W, W / 2 - .042, -.008, 1.3); buben(S, R, W, { lem: .018, schod: .008 }); stred(S, .076, W / 2 - .044, {}); const n = 10; for (let i = 0; i < n; i++) { const a = i * 360 / n * D; rameno(S, a, body(5, t => ({ u: mix(.05, R * .5, t), v: 0, w: mix(.0105, .0075, t) })), rezA(.028, .0022), z); for (const s of [-1, 1]) rameno(S, a, body(8, t => ({ u: mix(R * .44, R - .022, t), v: s * mix(.001, .036, t), w: mix(.0062, .0056, t) })), rezA(.026, .002), z); } },
  spinner(S, R, W) { VZORY.disk(S, R, W); }, svitici(S, R, W) { VZORY.petka(S, R, W); },
  hvezda(S, R, W) { const z = konkav(R, W, W / 2 - .045, -.004, 1.4); buben(S, R, W, { lem: .02, schod: .008 }); stred(S, .08, W / 2 - .047, { natoc: 54 * D }); for (let i = 0; i < 5; i++) { const a = (90 + i * 72) * D; for (const s of [-1, 1]) rameno(S, a, body(12, t => { const u = mix(R - .02, .09, t), v = s * mix(.0, .098, Math.pow(t, .9)); return { u, v, w: mix(.012, .0165, t) }; }), rezA(.034, .004), z); rameno(S, a, body(5, t => ({ u: mix(.05, R * .5, t), v: 0, w: mix(.02, .006, t) })), rezA(.03, .003), r => z(r) - .008); } },
  /* dráťák: dvě řady výpletu do kříže a křídlová matice */
  dratak(S, R, W) { const f = W / 2; buben(S, R, W, { lem: .026, schod: .010 }); S.rotace([[.0001, f - .012, 3], [.018, f - .013, 3], [.024, f - .022, 3], [.030, f - .050, 1], [.046, f - .056, 1], [.050, f - .062, 1], [.046, f - .070, 1], [.040, f - .11, 1], [.058, f - .118, 1], [.060, f - .13, 2]], 40); const dr = (p, q, r) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d), t = d.map(v => v / l), a = Math.hypot(t[1], t[0]) || 1, u = [-t[1] / a, t[0] / a, 0], v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], n = DETAIL.k < .6 ? 3 : 5, K = b => Array.from({ length: n }, (_, i) => { const g = i / n * Math.PI * 2; return b.map((c, k) => c + r * (Math.cos(g) * u[k] + Math.sin(g) * v[k])).concat(1); }); S.plast([K(p), K(q)], true); }; const n = DETAIL.k < .6 ? 20 : 36; for (let i = 0; i < n; i++) for (const [r0, z0, z1, sk] of [[.047, f - .060, f - .052, 1], [.057, f - .122, f - .040, -1]]) for (const s of [1, -1]) { const a = (i + (sk > 0 ? 0 : .5)) / n * Math.PI * 2, b = a + s * sk * .42; dr([r0 * Math.cos(a), r0 * Math.sin(a), z0], [(R - .024) * Math.cos(b), (R - .024) * Math.sin(b), z1], .0016); } for (let i = 0; i < 3; i++) rameno(S, (90 + i * 120) * D, body(5, t => ({ u: mix(.006, .056, t), v: 0, w: mix(.012, .006, t) })), (w, t) => [[w, -.012, 3], [w, -.002, 3], [0, .004, 3], [-w, -.002, 3], [-w, -.012, 3]], () => f - .006); },
  /* miska: hladký leštěný talíř s hlubokým lemem */
  miska(S, R, W) { const f = W / 2; buben(S, R, W, { lem: .070, schod: .004 }); S.rotace([[.0001, f - .022, 3], [.030, f - .025, 3], [.052, f - .038, 3], [.060, f - .054, 3], [.061, f - .060, 0], [.080, f - .062, 0], [R * .46, f - .058, 0], [R * .62, f - .062, 0], [R * .78, f - .074, 0], [R - .020, f - .076, 1]], 80); for (let i = 0; i < 5; i++) { const a = i * 72 * D, cx = .070 * Math.cos(a), cy = .070 * Math.sin(a), h = []; for (let k = 0; k <= 6; k++) { const b = k / 6 * Math.PI * 2; h.push([[.0082, -.062], [.0082, -.046], [.006, -.044], [.0001, -.044]].map(([q, z]) => [cx + q * Math.cos(b), cy + q * Math.sin(b), f + z, 3])); } S.plast(h); } },
  /* terénní kolo se zámkem patky: osm ramen a přišroubovaný věnec */
  zamek(S, R, W) { const f = W / 2, z = konkav(R - .03, W, f - .050, -.040, 1.3); buben(S, R, W, { lem: .042, schod: .006 }); stred(S, .080, f - .052, { natoc: 22.5 * D, krytka: .038 }); for (let i = 0; i < 8; i++) { const a = i * 45 * D; rameno(S, a, body(8, t => ({ u: mix(.05, R - .028, t), v: 0, w: mix(.0165, .0235, t ** 1.6) })), (w, t) => [[w, -.036, 2], [w, -.007, 0], [w - .006, 0, 0], [w * .30, 0, 2], [w * .22, -.006, 2], [-w * .22, -.006, 2], [-w * .30, 0, 0], [-w + .006, 0, 0], [-w, -.007, 2], [-w, -.036, 2]], z); }
    S.rotace([[R - .047, f - .012, 1], [R - .046, f + .003, 1], [R - .041, f + .010, 1], [R + .001, f + .010, 1], [R + .008, f + .004, 1], [R + .008, f - .008, 1]], 96); for (let i = 0; i < 24; i++) { const a = (i + .5) * 15 * D, r = R - .020, cx = r * Math.cos(a), cy = r * Math.sin(a), z0 = f + .010, h = []; for (let k = 0; k <= 6; k++) { const b = k / 6 * Math.PI * 2; h.push([[.0072, -.001], [.0072, .0055], [.0055, .0070], [.0001, .0066]].map(([q, dz]) => [cx + q * Math.cos(b), cy + q * Math.sin(b), z0 + dz, 3])); } S.plast(h); } },
  disk(S, R, W) {
    const z = konkav(R, W, W / 2 - .02, -.004, .8); buben(S, R, W, { lem: .012, schod: .004 }); stred(S, .08, W / 2 - .021, { natoc: 0 });
    const n = 10; for (let i = 0; i < n; i++) rameno(S, (i + .5) * 360 / n * D, body(10, t => { const r = mix(.07, R - .016, t); return { u: r, v: 0, w: Math.max(.012, r * Math.tan(180 / n * D) - mix(.004, .0105, t)) }; }), (w, t, r) => { const e = .01; const q = []; const m = 6; q.push([w, -.022, 2], [w, -.004, 1]); for (let k = 0; k <= m; k++) { const o = mix(w - .0035, -w + .0035, k / m); q.push([o, mix(0, -.0, 1) - (1 - Math.cos(o / r)) * 0, k === m ? 1 : 0]); } q.push([-w, -.004, 2], [-w, -.022, 2]); return q; }, z);
  },
};
export const DESIGNY = [['serie', 'Sériová'], ['orig', 'Klasika'], ['petka', 'Pětka'], ['ypsilon', 'Ypsilon'], ['multi', 'Multi'], ['mrizka', 'Mřížka'], ['turbina', 'Turbína'], ['disk', 'Disk'], ['lopatky', 'Lopatky'], ['pavouk', 'Pavouk'], ['spinner', 'Protáčky'], ['hvezda', 'Hvězda'], ['svitici', 'Svítící'], ['sestka', 'Šestka'], ['dvanact', 'Dvanáctka'], ['trojka', 'Trojka'], ['cepele', 'Čepele'], ['vlocka', 'Vločka'], ['telefon', 'Telefon'], ['aero', 'Aero'], ['plech', 'Plechovka'], ['skladana', 'Skládaná'], ['vetrak', 'Větrák'], ['monoblok', 'Monoblok'], ['vejir', 'Vějíř'], ['zamek', 'Zámek'], ['dratak', 'Dráťák'], ['miska', 'Miska']];
/* otočná hvězdice protáček */
const spin = (R, W) => { const S = new Stavba(), z0 = W / 2 + .012; S.rotace([[.0001, z0 + .022, 1], [.03, z0 + .02, 1], [.042, z0 + .008, 1], [.046, z0 - .004, 1]], 32); for (let i = 0; i < 3; i++) rameno(S, i * 120 * D, body(10, t => { const r = mix(.03, R - .02, t), a = .5 * t * t; return { u: r * Math.cos(a), v: r * Math.sin(a), w: mix(.02, .034, Math.sin(Math.PI * Math.min(1, t * .8 + .2))) * (1 - .5 * t ** 5) }; }), (w, t) => [[w, -.006, 1], [w * .4, .006, 1], [0, .011, 1], [-w * .4, .006, 1], [-w, -.006, 1], [0, -.008, 1]], () => z0); return S.hotovo(28)[1]; };

/* otočné vršky a designy s plochým lícem */
export const SPIN = { spinner: spin }, PLOCHE = new Set(['disk', 'spinner', 'aero', 'telefon', 'plech']);
const pamet = new Map();
/* zdroj = geometrie původního ráfku z modelu (pro „Desítku“) */
/* kola se šroubovaným věncem na kraji mají lem daný */ export const BEZ_LIM = new Set(['zamek', 'monstr', 'kryt']);
export const limMax = sirka => Math.max(0, (sirka * .0254 + .012) / 2 - .088);
export function rafek(vzor, palce, sirka, zdroj, lim = 0) {
  const zap = BEZ_LIM.has(vzor) ? 0 : Math.min(limMax(sirka), (lim || 0) / 1000), k = [vzor, palce, sirka, DETAIL.k, Math.round(zap * 1e4)].join('/'); if (pamet.has(k)) return pamet.get(k);
  const R = okraj(palce), W = sirka * .0254 + .012 - 2 * zap; let g; LIM.v = zap;
  if (vzor === 'orig') {
    const s = new Stavba(); buben(s, R, W, { lem: .01, schod: .005 }); g = s.hotovo(); const q = R / .2645, pos = (x, dz) => { const c = x.clone(), p = c.attributes.position, o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { o[i * 3] = p.getX(i) * q; o[i * 3 + 1] = p.getY(i) * q; o[i * 3 + 2] = p.getZ(i) + dz; } c.setAttribute('position', new THREE.BufferAttribute(o, 3)); return c; };
    const dz = W / 2 + .003 - zdroj.max; g[0] = pos(zdroj.raf, dz); g[3] = pos(zdroj.stred, dz);
  } else { const s = new Stavba(); VZORY[vzor](s, R, W); g = s.hotovo(PLOCHE.has(vzor) ? 25 : 32); if (SPIN[vzor]) g[4] = SPIN[vzor](R, W); }
  LIM.v = 0;
  if (pamet.size > 22) { const [a, v] = pamet.entries().next().value; v.forEach(x => x && x.dispose()); pamet.delete(a); }
  pamet.set(k, g); return g;
}

/* guma: původní pneumatika z modelu natvarovaná na nový ráfek (průměr, šířka, natažení) */
export function guma(zdroj, palce, sirka, pneu, Ro = .32) {
  const g = zdroj.clone(), p = zdroj.attributes.position, n = p.count, o = new Float32Array(n * 3); const m = zdroj.userData;
  const Rb = okraj(palce) - .0035, wr = (sirka * .0254 + .012) / 2, wt = pneu / 2000 + .004;
  for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, y), t = Math.min(1, Math.max(0, (r - m.rb) / (m.ro - m.rb))), r2 = Rb + t * (Ro - Rb), q = r2 / r;
    /* bok: u patky podle ráfku, k běhounu podle šířky gumy */
    const e = t * t * (3 - 2 * t), h = mix(wr / m.wr, wt / m.wt, e); o[i * 3] = x * q; o[i * 3 + 1] = y * q; o[i * 3 + 2] = z * h; }
  g.setAttribute('position', new THREE.BufferAttribute(o, 3)); return g;
}
/* nápis na bok gumy: mezikruží těsně nad bokem */
export function napisGumy(gumaG, palce, Ro = .32) {
  const Rb = okraj(palce), r0 = mix(Rb, Ro, .3), r1 = mix(Rb, Ro, .8), p = gumaG.attributes.position, tab = new Float32Array(60).fill(-1);
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < 0) continue; const k = Math.floor((Math.hypot(p.getX(i), p.getY(i)) - Rb) / (Ro - Rb) * 59); if (k >= 0 && k < 60) tab[k] = Math.max(tab[k], z); }
  const zz = r => { const k = Math.round((r - Rb) / (Ro - Rb) * 59); let m = 0; for (let j = Math.max(0, k - 5); j <= Math.min(59, k + 5); j++) m = Math.max(m, tab[j]); return m + .0016; };
  const pos = [], uv = [], idx = [], N = 96, M = 4; for (let i = 0; i <= N; i++) { const a = Math.PI / 2 - i / N * Math.PI * 2; for (let j = 0; j <= M; j++) { const r = mix(r0, r1, j / M); pos.push(r * Math.cos(a), r * Math.sin(a), zz(r)); uv.push(i / N, j / M); if (i && j) { const A = (i - 1) * (M + 1) + j - 1, B = A + 1, C = A + M + 1, E = C + 1; idx.push(A, C, B, B, C, E); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* větší brzdy: 1 vrtané, 2 velká sada (drážky, šest pístů), 3 keramika. Vrací kotouč, otvory a drážky, třmen a střed kotouče. */
const pamB = new Map(); export function brzda(typ, zadni) {
  const kl = typ + '/' + zadni + '/' + DETAIL.k; if (pamB.has(kl)) return pamB.get(kl); const S = new Stavba(), R = (typ === 1 || typ === 6 ? .163 : .173) - (zadni ? .008 : 0), rv = .082, dr = new Stavba();
  S.rotace([[.0001, .014, 3], [.064, .014, 3], [.071, .010, 3], [.073, -.001, 3], [rv, -.0012, 0], [R - .0015, -.001, 0], [R, -.0025, 1], [R, -.010, 1], [R - .006, -.0105, 2], [R - .006, -.0175, 2], [R, -.018, 1], [R, -.026, 1], [rv, -.027, 0]], 64);
  const kol = (x, y, r) => { const n = 8; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; dr.p[0].push(x, y, -.0004, x + r * Math.cos(a), y + r * Math.sin(a), -.0004, x + r * Math.cos(b), y + r * Math.sin(b), -.0004); } };
  if (DETAIL.k > .3) { if (typ !== 2 && typ !== 5) for (let i = 0; i < 40; i++) for (let k = 0; k < 3; k++) { const r = mix(rv + .012, R - .012, (k + (i % 2) * .5) / 2.5), a = (i * 9 + k * 7) * D; kol(r * Math.cos(a), r * Math.sin(a), typ === 3 ? .0036 : .0032); } else for (let i = 0; i < 12; i++) { const P = Array.from({ length: 7 }, (_, k) => { const t = k / 6, r = mix(rv + .008, R - .006, t), a = i * 30 * D + t * .42; return [r * Math.cos(a), r * Math.sin(a), a]; }); for (let k = 0; k < 6; k++) { const [a, b, u] = P[k], [c, d, w] = P[k + 1], h = .0016; dr.ctyr(0, [a - Math.sin(u) * -h, b + Math.cos(u) * -h, -.0004], [c - Math.sin(w) * -h, d + Math.cos(w) * -h, -.0004], [c - Math.sin(w) * h, d + Math.cos(w) * h, -.0004], [a - Math.sin(u) * h, b + Math.cos(u) * h, -.0004]); } } }
  /* třmen: oblouk kolem kotouče */ const T = new Stavba(), A = (zadni ? 25 : typ === 1 ? 31 : 37) * D, st = (zadni ? 163 : 17) * D, r0 = R - .062, r1 = Math.min(.1885, R + .016), zp = .0385, n = Math.max(5, Math.round(14 * DETAIL.k)), rezy = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, a = st + t * A, k = 1 - .16 * Math.abs(t) ** 4, ra = mix(R - .03, r0, k), zz = zp * (1 - .20 * t ** 6), zs = -.050 * (1 - .15 * t ** 6); rezy.push([[ra, zz - .006], [ra + .006, zz], [r1 - .010, zz], [r1 - .002, zz - .007], [r1, zz - .016], [r1, zs + .012], [r1 - .006, zs], [ra, zs]].map(([r, z]) => [r * Math.cos(a), r * Math.sin(a), z, 0])); } T.plast(rezy, true); for (const [q, o] of [[rezy[0], 1], [rezy.at(-1), -1]]) for (let k = 1; k < q.length - 1; k++) T.p[0].push(...(o > 0 ? [q[0], q[k], q[k + 1]] : [q[0], q[k + 1], q[k]]).flatMap(p => p.slice(0, 3)));
  if (DETAIL.k > .4) { const np = typ === 1 || zadni ? 2 : 3; for (let i = 0; i < np; i++) { const a = st + (np === 2 ? (i - .5) * 1.0 : (i - 1) * .82) * A * 1.08, r = (r0 + R) / 2 + .006, cx = r * Math.cos(a), cy = r * Math.sin(a), h = []; for (let k = 0; k <= 20; k++) { const b = k / 20 * 6.28319, q = np === 3 ? .0135 : .0165; h.push([[q, zp - .004], [q, zp + .0018], [q - .0025, zp + .0034], [q - .005, zp + .0012], [.0001, zp + .0012]].map(([u, z]) => [cx + u * Math.cos(b), cy + u * Math.sin(b), z, 0])); } T.plast(h); } for (const s of [-1, 1]) for (const u of [.5, .9]) { const a = st + s * A * u, h = []; for (let k = 0; k <= 6; k++) { const b = k / 6 * 6.28319; h.push([[.0045, zp - .01], [.0045, zp + .0026], [.0001, zp + .0032]].map(([q, z]) => [(r1 - .015) * Math.cos(a) + q * Math.cos(b), (r1 - .015) * Math.sin(a) + q * Math.sin(b), z, 1])); } T.plast(h); } }
  /* druhý třmen pro hydraulickou ručku */ if (typ === 5) { const c = Math.cos(1.95), q = Math.sin(1.95); T.p = T.p.map(p => { const o = p.slice(); for (let i = 0; i < p.length; i += 3) o.push(p[i] * c - p[i + 1] * q, p[i] * q + p[i + 1] * c, p[i + 2]); return o; }); }
  if (typ === 6) { /* žebrovaný buben */ const B = new Stavba(); B.rotace([[.0001, .012, 1], [.070, .012, 1], [.078, .006, 1], [.150, .004, 0], [.160, -.004, 0], [.162, -.020, 0], [.162, -.070, 0], [.150, -.074, 1]], 64); for (let i = 0; i < 36; i++) { const g = i * 10 * D, K = r => [[-.0016, .002], [.0016, .002], [.0016, -.068], [-.0016, -.068]].map(([o, z]) => [r * Math.cos(g) - o * Math.sin(g), r * Math.sin(g) + o * Math.cos(g), z, 0]); B.plast([K(.158), K(.172)], true); } const q = B.hotovo(30), v = { kotouc: q[0], hrana: null, vetr: null, stred: q[1], diry: null, trmen: null, srouby: null, pis: [0, 0, -.12] }; pamB.set(kl, v); return v; }
  const a = S.hotovo(30), t = T.hotovo(34), v = { kotouc: a[0], hrana: a[1], vetr: a[2], stred: a[3], diry: dr.hotovo(1)[0], trmen: t[0], srouby: t[1], pis: [st, R - .012, zp + .0042] }; if (typ === 4) for (const g of [v.kotouc, v.hrana, v.vetr]) if (g) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y); if (r < R - .03) continue; const k = 1 + (.0048 * Math.sin(Math.atan2(y, x) * 11) - .003) / r * Math.min(1, (r - R + .03) / .02); p.setXY(i, x * k, y * k); } p.needsUpdate = true; } pamB.set(kl, v); return v; }
