/* Pásy místo kol: čtyři samostatné jednotky na nábojích. Střed = osa kola, dole y = −Ro; lamely se posouvají po obvodu podle ujeté dráhy. */
import * as THREE from 'three';
import { Dil } from './prislus.js';
import { valec, krouz, srub, plech, trub, G } from './prestavby.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const { sin, cos, PI, hypot, atan2 } = Math; export const RO_PAS = .42; const SIR = .30, N = 34;
/* obvod pásu: hnací kolo nahoře, dvě napínací dole; kruhy [x, y, r] po směru hodin */
const KR = [[0, .085, .205], [.405, -.255, .125], [-.405, -.255, .125]];
/* vnější tečny mezi kruhy → body obvodu */
const OBV = (() => { const o = [], n = KR.length, T = KR.map((a, i) => { const b = KR[(i + 1) % n], d = hypot(b[0] - a[0], b[1] - a[1]), f = atan2(b[1] - a[1], b[0] - a[0]), g = Math.acos((a[2] - b[2]) / d); return f + g; }); for (let i = 0; i < n; i++) { const [cx, cy, r] = KR[i], a0 = T[(i + n - 1) % n]; let a1 = T[i]; while (a1 > a0) a1 -= 2 * PI; const m = Math.max(3, Math.round((a0 - a1) / .13)); for (let k = 0; k <= m; k++) { const a = a0 + (a1 - a0) * k / m; o.push([cx + cos(a) * r, cy + sin(a) * r]); } } return o; })();
const DL = [0]; for (let i = 1; i <= OBV.length; i++) { const a = OBV[i - 1], b = OBV[i % OBV.length]; DL.push(DL[i - 1] + hypot(b[0] - a[0], b[1] - a[1])); } export const OBVOD = DL.at(-1);
const naObv = s => { s = (s % OBVOD + OBVOD) % OBVOD; let i = 0; while (DL[i + 1] < s) i++; const a = OBV[i], b = OBV[(i + 1) % OBV.length], t = (s - DL[i]) / (DL[i + 1] - DL[i] || 1), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, tx, ty]; };
let hot = null; /* pevné části podle materiálu */
export function pasTvar() { if (hot) return hot; const s = new Dil(), w = SIR / 2; /* pás */ s.start(); const v = .022, m = OBV.length; const nrm = i => { const a = OBV[(i + m - 1) % m], b = OBV[(i + 1) % m], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }; for (let i = 0; i < m; i++) { const j = (i + 1) % m, a = OBV[i], b = OBV[j], na = nrm(i), nb = nrm(j), A = [a[0] + na[0] * v, a[1] + na[1] * v], B = [b[0] + nb[0] * v, b[1] + nb[1] * v]; s.q([...A, -w], [...B, -w], [...B, w], [...A, w], [na[0], na[1], 0]).q([...a, -w], [...b, -w], [...b, w], [...a, w], [-na[0], -na[1], 0]); for (const z of [w, -w]) s.q([...a, z], [...b, z], [...B, z], [...A, z], [0, 0, z]); } s.konec('guma', .9);
  /* hnací kolo se zuby, napínací a pojezdová kola */ for (const z of [-.085, .085]) { valec(s, 'oc', [0, .085, z - .012], [0, .085, z + .012], .188, 40); for (let i = 0; i < 6; i++) { const a = i * 60 * G; valec(s, 'tma', [cos(a) * .115, .085 + sin(a) * .115, z + Math.sign(z) * .0125], [cos(a) * .115, .085 + sin(a) * .115, z + Math.sign(z) * .0140], .038, 20); } } valec(s, 'hl', [0, .085, .097], [0, .085, .150], .060, 26); for (let i = 0; i < 5; i++) { const a = i * 72 * G; srub(s, [cos(a) * .042, .085 + sin(a) * .042, .151], [0, 0, 1], .009, 'crn', .010); }
  for (const [x, y, r] of [[.405, -.255, .118], [-.405, -.255, .118], [.215, -.295, .078], [.072, -.295, .078], [-.072, -.295, .078], [-.215, -.295, .078]]) for (const z of [-.078, .078]) { valec(s, 'guma', [x, y, z - .030], [x, y, z + .030], r, 30); valec(s, 'hl', [x, y, z - .033], [x, y, z + .033], r * .62, 24); valec(s, 'crn', [x, y, z - .037], [x, y, z + .037], r * .22, 12); }
  /* rám */ for (const z of [.128, -.128]) plech(s, z > 0 ? 'ac' : 'crn', [[-.43, -.285], [.43, -.285], [.44, -.235], [.10, -.02], [.075, .10], [-.075, .10], [-.10, -.02], [-.44, -.235]], .012, [0, 0, z], [0, 0, 0], [[-.21, -.205, .045], [.21, -.205, .045], [0, -.13, .055], [0, -.245, .024]]); valec(s, 'hl', [-.405, -.255, .134], [-.405, -.255, .145], .030, 18); valec(s, 'hl', [.405, -.255, .134], [.405, -.255, .145], .030, 18); trub(s, 'hl', [[.11, -.215, .142], [.33, -.250, .142]], .013, 0, 12);
  hot = {}; const g = s.geo(); for (const k in g) hot[k] = g[k]; return hot; }
/* lamela */
let lam = null; export const lamela = () => lam ??= (() => { const b = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); g.deleteAttribute('uv'); return g; }; return mergeGeometries([b(.040, .030, SIR * .46, 0, .033, SIR * .255), b(.040, .030, SIR * .46, .012, .033, -SIR * .255), b(.024, .022, .05, 0, -.010, 0)]); })();
const M4 = new THREE.Matrix4(); export const lamely = mat => { const m = new THREE.InstancedMesh(lamela(), mat, N); m.frustumCulled = false; posun(m, 0); return m; };
/* s = ujetá dráha; lamely se rozmístí po obvodu */
export function posun(m, s) { for (let i = 0; i < N; i++) { const [x, y, tx, ty] = naObv(s + i * OBVOD / N); /* osa y lamely míří ven */ M4.set(tx, -ty, 0, x, ty, tx, 0, y, 0, 0, 1, 0, 0, 0, 0, 1); m.setMatrixAt(i, M4); } m.instanceMatrix.needsUpdate = true; }
/* kladná dráha = jízda vpřed (vpředu dolů) */
export const POCET = N;
