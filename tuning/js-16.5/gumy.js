/* Gumy: každý typ má skutečný vzorek z bloků, žádná textura. Osa kola = Z, líc +Z. Ro = vnější poloměr. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Dil } from './prislus.js';
import { okraj, guma, DETAIL } from './kola.js';
const { sin, cos, PI, min, max, abs } = Math, mix = (a, b, t) => a + (b - a) * t;
export const GUMY = [[0, 'Silniční'], [1, 'Sportovní'], [2, 'Slick'], [3, 'Do deště'], [4, 'Terénní'], [5, 'Špunty'], [6, 'Zimní s hřeby'], [7, 'Retro s bílým bokem'], [8, 'Semislick'], [9, 'Šípový vzorek'], [10, 'Žebrovaná'], [11, 'Kostky'], [12, 'Tenký bílý proužek'], [13, 'Do bahna'], [14, 'Traktorová'], [15, 'Lopaty do písku']];
/* průřez kostry: [poloměr, z] od líce k rubu; w = polovina šířky */
const kostra = (Ro, Rb, w, wr, h, vyb) => { const v = Ro - Rb, L = [[Rb, wr - .004], [Rb + min(.006, v * .1), wr + .005], [mix(Rb, Ro, .30), mix(wr, w, .62) + .007 * vyb], [mix(Rb, Ro, .55), mix(wr, w, .92) + .007 * vyb], [mix(Rb, Ro, .74), w + .002], [Ro - h - .010, w - .009], [Ro - h - .001, w - .024], [Ro - h + .002, w * .5], [Ro - h + .003, 0]]; return [...L, ...L.slice(0, -1).reverse().map(([r, z]) => [r, -z])]; };
const bok = (K, r) => { for (let i = 0; i < 7; i++) if (r >= K[i][0] && r <= K[i + 1][0]) return mix(K[i][1], K[i + 1][1], (r - K[i][0]) / (K[i + 1][0] - K[i][0] || 1)); return K[5][1]; };
export function mezikruzi(K, r0, r1, d = .0016) { const pos = [], uv = [], idx = [], N = 96, M = 8; for (let i = 0; i <= N; i++) { const a = PI / 2 - i / N * PI * 2; for (let j = 0; j <= M; j++) { const r = mix(r0, r1, j / M); pos.push(r * cos(a), r * sin(a), bok(K, r) + d); uv.push(i / N, j / M); if (i && j) { const A = (i - 1) * (M + 1) + j - 1, B = A + 1, C = A + M + 1, E = C + 1; idx.push(A, C, B, B, C, E); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
/* vzorek: N = počet opakování, h = hloubka, b = bloky [u0, u1, z0, z1, šikmost, přesah přes bok (m), délka přesahu], z v poměru k polovině šířky */
const VZOR = {
  1: { N: 34, h: .006, vyb: .8, b: [[.03, .95, .56, 1, .5, 0], [.03, .97, .21, .52, 1.1], [0, 1, .0, .16, 0]] },
  2: { N: 0, h: .001, vyb: .5, b: [] },
  3: { N: 28, h: .009, vyb: .8, b: [[.05, .88, .52, 1, 1.5, 0], [.05, .88, .09, .48, 1.9]] },
  4: { N: 26, h: .012, vyb: 1, b: [[.04, .46, .56, 1, .3, .004, .032], [.54, .96, .62, 1, .3, .003, .022], [.03, .50, .28, .52, 1.0], [.55, .96, .30, .57, 1.0], [.02, .46, .03, .24, 1.4], [.52, .97, .03, .25, 1.4]] },
  5: { N: 22, h: .019, vyb: 1, b: [[.03, .42, .50, 1, .38, .010, .070], [.53, .92, .60, 1, .38, .010, .052], [.02, .50, .03, .26, 1.9], [.42, .95, .28, .48, 1.3]] },
  6: { N: 30, h: .010, vyb: 1, hreby: 1, b: [[.05, .92, .55, 1, .4, .002, .016], [.05, .47, .24, .51, 1.6], [.54, .95, .24, .51, 1.6], [.05, .93, .03, .20, 1.9]] },
  7: { N: 60, h: .006, vyb: 1.2, pas: [.16, .56], b: [[0, 1, .0, .13, 0], [0, 1, .19, .42, 0], [0, 1, .48, .70, 0], [.10, .90, .76, 1, .1, 0]] },
  8: { N: 22, h: .005, vyb: .6, b: [[.02, .985, .03, .60, 1.5], [0, 1, .63, 1, 0, 0]] },
  9: { N: 30, h: .008, vyb: .8, b: [[.05, .80, .54, 1, 1.5, 0], [.05, .80, .16, .50, 2.3], [0, 1, .0, .11, 0]] },
  10: { N: 48, h: .008, vyb: 1.1, b: [[0, 1, .0, .10, 0], [0, 1, .16, .32, 0], [0, 1, .38, .54, 0], [0, 1, .60, .76, 0], [.06, .94, .82, 1, 0, 0]] },
  11: { N: 38, h: .013, vyb: 1.1, b: [[.10, .90, .0, .15, 0], [.10, .90, .24, .44, 0], [.10, .90, .53, .73, 0], [.10, .90, .82, 1, 0, .002, .020]] },
  12: { N: 60, h: .006, vyb: 1.2, pas: [.34, .50], b: [[0, 1, .0, .13, 0], [0, 1, .19, .42, 0], [0, 1, .48, .70, 0], [.10, .90, .76, 1, .1, 0]] },
  13: { N: 18, h: .024, vyb: 1.1, b: [[.02, .36, .46, 1, .62, .012, .085], [.52, .82, .54, 1, .62, .012, .060], [.02, .34, .04, .40, 1.5], [.52, .86, .10, .48, 1.1]] },
  14: { N: 15, h: .036, vyb: 1.2, b: [[.04, .40, .02, 1, 1.35, .014, .100]] },
  15: { N: 11, h: .040, vyb: .8, b: [[.10, .30, .0, .94, -.35], [.10, .52, .86, 1, 0, .004, .040]] },
};
const pam = new Map();
export function pneu(typ, zdroj, palce, sirJ, mm, Ro) {
  if (!typ) return { g: guma(zdroj, palce, sirJ, mm, Ro), n: null, orig: 1 };
  const kl = [typ, palce, sirJ, mm, Ro, DETAIL.k].join('/'); if (pam.has(kl)) return pam.get(kl); const V = VZOR[typ], Rb = okraj(palce) - .0035, w = mm / 2000, wr = (sirJ * .0254 + .012) / 2, h = V.h, K = kostra(Ro, Rb, w, wr, h, V.vyb), s = new Dil(), hrub = DETAIL.k < .6, vys = Ro - Rb;
  { const g = new THREE.LatheGeometry([...K].reverse().map(([r, z]) => new THREE.Vector2(r, z)), hrub ? 44 : 88); g.rotateX(PI / 2); s.d('g', g); }
  if (V.N) { const N = hrub ? Math.round(V.N * .8) : V.N, p = 2 * PI / N, r0 = Ro - h - .002, pt = (a, [z, r], sk) => { const q = a + sk * z; return [r * cos(q), r * sin(q), z]; };
    const spal = (a0, a1, L, sk, cela) => { const sz = L.reduce((q, u) => q + u[0], 0) / L.length; for (let j = 0; j < L.length - 1; j++) { const A = L[j], B = L[j + 1], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; let n = [-(B[1] - A[1]), B[0] - A[0]]; if (n[0] * (m[0] - sz) + n[1] * (m[1] - (Ro - .05)) < 0) n = [-n[0], -n[1]]; const am = (a0 + a1) / 2 + sk * m[0]; s.q(pt(a0, A, sk), pt(a1, A, sk), pt(a1, B, sk), pt(a0, B, sk), [cos(am) * n[1], sin(am) * n[1], n[0]]); }
      if (!cela) for (const [a, sm] of [[a0, -1], [a1, 1]]) { const P = L.map(q => pt(a, q, sk)), t = [-sin(a) * sm, cos(a) * sm, 0]; for (let j = 1; j < P.length - 1; j++) s.q(P[0], P[j], P[j + 1], P[j + 1], t); } };
    s.start(); for (let i = 0; i < N; i++) for (const st of [1, -1]) { const a = (i + (st < 0 ? .5 : 0)) * p, z = q => st * q * w; for (const [u0, u1, z0, z1, sk, pr, dl] of V.b) { const cela = u0 === 0 && u1 === 1;
        if (z1 === 1) { const d = min(dl || .010, vys * .55), e = pr || 0; spal(a + u0 * p, a + u1 * p, [[z(z0), r0], [z(z0 + .02), Ro - .001], [z(.93), Ro - .002], [st * (w + e - .001), Ro - min(.022, d * .45 + .006)], [st * (w + e + .002), Ro - d], [st * (bok(K, Ro - d - .006) - .002), Ro - d - .006]], st * sk); }
        else spal(a + u0 * p, a + u1 * p, [[z(z0), r0], [z(z0 + (z0 ? .015 : 0)), Ro], [z(z1 - .015), Ro], [z(z1), r0]], st * sk, cela); } }
    s.konec('b', .3); }
  const g = s.geo(), o = { g: g.b ? mergeGeometries([g.g, g.b]) : g.g, n: mezikruzi(K, mix(Rb, Ro, .22), mix(Rb, Ro, V.h > .016 ? .60 : .70)) };
  if (V.hreby) { const L = [], N = 60; for (let i = 0; i < N; i++) for (const st of [1, -1]) { const a = (i + (st > 0 ? .3 : .7)) / N * 2 * PI, q = new THREE.CylinderGeometry(.0022, .0036, .0044, 6); q.rotateZ(a - PI / 2); q.translate(cos(a) * (Ro + .0008), sin(a) * (Ro + .0008), st * w * [.66, .80, .38][i % 3]); L.push(q); } o.hreby = mergeGeometries(L); }
  if (V.pas) o.pas = mezikruzi(K, mix(Rb, Ro, V.pas[0]), mix(Rb, Ro, V.pas[1]), .0009);
  if (pam.size > 14) { const [a, v] = pam.entries().next().value; for (const q of Object.values(v)) q?.dispose?.(); pam.delete(a); } pam.set(kl, o); return o; }
