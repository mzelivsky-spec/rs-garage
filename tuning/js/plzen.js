/* Skutečná Plzeň: ulice, domy, voda a výšky z OpenStreetMap a výškového modelu. Dotazy pro fyziku, závody a provoz; vykreslení je v plzen3d.js.
   © přispěvatelé OpenStreetMap (ODbL). */
import { rozbal, postav, rastr, bodHrany, nahoda, D } from './dlazdice.js';
const { floor, min, max, abs, hypot, sin, cos, atan2, PI, sign, round } = Math;
export { nahoda, D };
export const CHODNIK = 2.7;
/* místa, kam se jezdí: [název, x, z] */
export const MISTA = { namesti: ['náměstí Republiky', 20, 118], plaza: ['Plzeň Plaza', -560, -190], stadion: ['Doosan Arena', 470, -290], nadrazi: ['Hlavní nádraží', 690, 430], prazdroj: ['Prazdroj', 640, 60], techmania: ['Techmania', -1090, 830], borskaPole: ['Borská pole', -2300, 2130], borskyPark: ['Borský park', -900, 2420], zoo: ['Zoo', -1390, -1020], rondel: ['Rondel', -60, -760], kosutka: ['Košutka', -1180, -3080], bolevec: ['Bolevec', 160, -3420], rybnik: ['Velký rybník', 1100, -2830], doubravka: ['Doubravka', 2760, -480], lobzy: ['Lobzy', 2420, 640], slovany: ['Slovany', 1380, 2060], svetovar: ['Světovar', 1960, 2090], doudlevce: ['Doudlevce', 620, 2560], skvrnany: ['Skvrňany', -2000, 380], lochotin: ['Lochotín', -640, -2210], chodske: ['Chodské náměstí', -480, 1080], vinice: ['Vinice', -1900, -1560] };

export async function nactiPlzen(post = () => {}) {
  const o = await fetch('plzen.bin'); if (!o.ok) throw new Error('mapa ' + o.status); let ab; const cel = +o.headers.get('content-length') || 2.3e6; { const c = o.body.getReader(), K = []; let n = 0; for (;;) { const { done, value } = await c.read(); if (done) break; K.push(value); n += value.length; post(min(1, n / cel)); } const bl = new Blob(K), hl = new Uint8Array(await bl.slice(0, 2).arrayBuffer()); ab = hl[0] === 0x1f && hl[1] === 0x8b ? await new Response(bl.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : await bl.arrayBuffer(); }
  return svetPlzen(ab);
}
export function svetPlzen(ab) {
  const S = rozbal(ab), { hl, hr, uz, X0, Z0 } = S, W = hl.W, m = { S, hl, W, hrany: hr, sous: S.sous, H: S.vys, sklon: S.sklon, ab };
  m.uzel = i => [uz[i * 2], uz[i * 2 + 1]]; m.bod = bodHrany; m.nazev = e => hl.jm[e.n] || '';
  m.trasy = { ...hl.okruhy, ...hl.trate };
  /* ---- úseky ulic v mřížce ---- */
  const B = 40, gx = Math.ceil((W[2] - X0) / B) + 1, gz = Math.ceil((W[3] - Z0) / B) + 1, sg = [], bun = Array.from({ length: gx * gz }, () => null); for (const e of hr) for (let k = 0; k < e.P.length - 1; k++) { const a = e.P[k], b = e.P[k + 1], q = sg.length; sg.push([a[0], a[1], b[0], b[1], e, e.S[k]]); const r = 12, i0 = max(0, floor((min(a[0], b[0]) - r - X0) / B)), i1 = min(gx - 1, floor((max(a[0], b[0]) + r - X0) / B)), j0 = max(0, floor((min(a[1], b[1]) - r - Z0) / B)), j1 = min(gz - 1, floor((max(a[1], b[1]) + r - Z0) / B)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) (bun[j * gx + i] ||= []).push(q); }
  const usek = (q, x, z) => { const s = sg[q], dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1, t = max(0, min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)); return [hypot(s[0] + dx * t - x, s[1] + dz * t - z), t, l2]; };
  /* vzdálenost od okraje nejbližší silnice (záporná = na silnici) */
  m.pole = (x, z) => { const L = bun[floor((z - Z0) / B) * gx + floor((x - X0) / B)]; if (!L) return 40; let n = 40; for (const q of L) { const d = usek(q, x, z)[0] - sg[q][4].w; if (d < n) n = d; } return n; };
  /* nejbližší ulice: {e, s, d}; f = filtr hran, kol = o kolik buněk dál hledat */
  m.nejbliz = (x, z, f = null, kol = 1) => { let nj = 1e9, o = null; const i = floor((x - X0) / B), j = floor((z - Z0) / B); for (let a = -kol; a <= kol; a++) for (let b = -kol; b <= kol; b++) { if (i + b < 0 || i + b >= gx || j + a < 0 || j + a >= gz) continue; const L = bun[(j + a) * gx + i + b]; if (L) for (const q of L) { if (f && !f(sg[q][4])) continue; const [d, t, l2] = usek(q, x, z), v = d - sg[q][4].w * .5; if (v < nj) { nj = v; o = { e: sg[q][4], s: sg[q][5] + t * Math.sqrt(l2), d }; } } } return o; };
  m.hranyOkolo = (x, z, r, f) => { const V = new Set(), i0 = max(0, floor((x - r - X0) / B)), i1 = min(gx - 1, floor((x + r - X0) / B)), j0 = max(0, floor((z - r - Z0) / B)), j1 = min(gz - 1, floor((z + r - Z0) / B)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const q of bun[j * gx + i] || []) if (!f || f(sg[q][4])) V.add(sg[q][4]); return [...V]; };
  /* ---- povrch po metru, načítá se podle potřeby ---- */
  const ras = new Map(); m.povrch = (x, z) => { const i = floor((x - X0) / D), j = floor((z - Z0) / D); if (i < 0 || j < 0 || i >= hl.NX || j >= hl.NZ) return 3; const k = j * hl.NX + i; let r = ras.get(k); if (!r) { r = rastr(S, i, j); ras.set(k, r); if (ras.size > 24) ras.delete(ras.keys().next().value); } return r[floor(z - Z0 - j * D) * D + floor(x - X0 - i * D)]; };
  m.voda = (x, z) => m.povrch(x, z) === 5 ? -4 : 6;
  /* ---- pevné překážky: stěny domů ve sloupcích po 16 m, plní se s dlaždicemi ---- */
  const st = new Map(); m.kolize = { pridej(i, j, k) { const G = Array.from({ length: 256 }, () => null), ox = X0 + i * D, oz = Z0 + j * D, ven = []; for (let q = 0; q < k.length; q += 4) { const a0 = floor((min(k[q], k[q + 2]) - 1.6 - ox) / 16), a1 = floor((max(k[q], k[q + 2]) + 1.6 - ox) / 16), b0 = floor((min(k[q + 1], k[q + 3]) - 1.6 - oz) / 16), b1 = floor((max(k[q + 1], k[q + 3]) + 1.6 - oz) / 16); for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) a >= 0 && b >= 0 && a < 16 && b < 16 ? (G[b * 16 + a] ||= []).push(q) : ven.push([a, b, q]); } st.set(j * hl.NX + i, { k, G, ven, ox, oz }); }, uber(i, j) { st.delete(j * hl.NX + i); }, ma: (i, j) => st.has(j * hl.NX + i) };
  m.steny = (x, z, f) => { const i = floor((x - X0) / D), j = floor((z - Z0) / D); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const t = st.get((j + b) * hl.NX + i + a); if (!t) continue; const u = floor((x - t.ox) / 16), v = floor((z - t.oz) / 16); if (u >= 0 && v >= 0 && u < 16 && v < 16) { const L = t.G[v * 16 + u]; if (L) for (const q of L) f(t.k, q); } else if (u >= -3 && v >= -3 && u < 19 && v < 19) for (const w of t.ven) if (w[0] === u && w[1] === v) f(t.k, w[2]); } };
  /* ---- čtvrti ---- */
  m.ctvrt = (x, z) => { let n = 1e12, o = ''; for (const c of hl.mista) { const d = (c[1] - x) ** 2 + (c[2] - z) ** 2; if (d < n) { n = d; o = c[0]; } } return o; };
  m.misto = k => { const q = MISTA[k]; if (!q) return null; const n = m.nejbliz(q[1], q[2], e => e.k <= 5, 4), p = bodHrany(n.e, max(4, min(n.e.d - 4, n.s))); return { n: q[0], x: p[0], z: p[1], tx: p[2], tz: p[3], e: n.e }; };
  /* skokánky ve volné jízdě: rovné úseky širokých ulic, pokaždé stejné */
  { const r = nahoda(2026), L = hr.filter(e => e.k >= 4 && e.k <= 5 && e.d > 130 && e.w > 3.9 && !e.one), o = []; let k = 0; while (o.length < 26 && k++ < 3000) { const e = L[floor(r() * L.length)], [x, z, tx, tz] = bodHrany(e, e.d * (.4 + r() * .2)); if (o.some(q => hypot(q.x - x, q.z - z) < 420)) continue; const a = atan2(tz, tx) + (r() < .5 ? PI : 0); o.push({ x, z, a, l: 9, w: 3.4, h: 1.55 }); } m.rampy = o; }
  return m;
}

/* ================= trasy ================= */
/* seznam uzlů → vyhlazená osa trasy s délkami a křivostí */
export function trasa(m, uzly, okruh) {
  if (typeof uzly === 'string') uzly = m.trasy[uzly]; const P = [], n = uzly.length - (okruh ? 0 : 1);
  for (let i = 0; i < n; i++) { const a = uzly[i], b = uzly[(i + 1) % uzly.length], L = m.sous[a].filter(q => q.a === b || q.b === b).sort((x, y) => x.d - y.d), h = L.find(q => q.a === a || !q.one) || L[0]; if (!h) throw new Error('trasa ' + a + '-' + b); const Q = h.a === a ? h.P : h.P.slice().reverse(); for (let k = 0; k < Q.length - 1; k++) P.push([Q[k][0], Q[k][1], h.w]); }
  if (!okruh) { const u = m.uzel(uzly.at(-1)); P.push([u[0], u[1], P.at(-1)[2]]); }
  /* převzorkovat po 4 m a vyhladit rohy */
  let R = []; const L = okruh ? [...P, P[0]] : P; let zb = 0; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], d = hypot(b[0] - a[0], b[1] - a[1]); let t = zb; while (t < d) { R.push([a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d, a[2]]); t += 4; } zb = t - d; } if (!okruh) R.push(L.at(-1).slice());
  const k = R.length, ig = okruh ? i => (i + k) % k : i => min(k - 1, max(0, i)); for (let q = 0; q < 12; q++) R = R.map((p, i) => { const a = R[ig(i - 1)], b = R[ig(i + 1)]; return !okruh && (i === 0 || i === k - 1) ? p : [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4, (a[2] + 2 * p[2] + b[2]) / 4]; });
  /* ostré zlomy na malých křižovatkách: dohladit jen tam, kde je oblouk užší než 9 m */
  for (let v = 0; v < 30; v++) { const K = dopocti(R, okruh).KR, os = new Set(); K.forEach((q, i) => { if (abs(q) > .108) for (let j = -4; j <= 4; j++) os.add(ig(i + j)); }); if (!os.size) break; R = R.map((p, i) => { if (!os.has(i) || !okruh && (i === 0 || i === k - 1)) return p; const a = R[ig(i - 1)], b = R[ig(i + 1)]; return [(a[0] + p[0] + b[0]) / 3, (a[1] + p[1] + b[1]) / 3, p[2]]; }); }
  if (okruh) { const q = dopocti(R, true).KR.map(abs); let nej = 9, ni = 0; for (let i = 0; i < k; i++) { let a = 0; for (let j = -13; j <= 13; j++) a = max(a, q[ig(i + j)] + abs(j) * 1e-6); if (a < nej - 1e-4) { nej = a; ni = i; } } R = [...R.slice(ni), ...R.slice(0, ni)]; }
  const t = dopocti(R, okruh); t.uzly = uzly; return t;
}
export function dopocti(R, okruh) { const k = R.length, S = [0]; for (let i = 1; i < k; i++) S.push(S[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1])); const d = S[k - 1] + (okruh ? Math.hypot(R[0][0] - R[k - 1][0], R[0][1] - R[k - 1][1]) : 0), ig = okruh ? i => (i + k) % k : i => Math.min(k - 1, Math.max(0, i));
  const KR = R.map((p, i) => { const a = R[ig(i - 2)], b = R[ig(i + 2)], u = Math.atan2(p[1] - a[1], p[0] - a[0]), v = Math.atan2(b[1] - p[1], b[0] - p[0]); let q = v - u; q = ((q + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return q / 8; });
  const na = s => { if (okruh) s = ((s % d) + d) % d; else s = Math.min(d - .001, Math.max(0, s)); let a = 0, b = k - 1; while (a < b) { const m = (a + b + 1) >> 1; S[m] <= s ? a = m : b = m - 1; } const j = ig(a + 1), l = (a === k - 1 ? d : S[a + 1]) - S[a] || 1, t = (s - S[a]) / l, p = R[a], q = R[j], dl = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return { x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, tx: (q[0] - p[0]) / dl, tz: (q[1] - p[1]) / dl, w: p[2], k: KR[a] * (1 - t) + KR[j] * t, i: a }; };
  /* nejbližší místo na trase poblíž odhadu */
  const kde = (x, z, od) => { let nej = 1e9, ni = 0; const hl = i => { const q = R[ig(i)], e = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (e < nej) { nej = e; ni = ig(i); } }; if (od == null) for (let i = 0; i < k; i++) hl(i); else { const c = na(od).i; for (let i = c - 14; i <= c + 22; i++) hl(i); } const p = R[ni], q = na(S[ni]), dx = x - p[0], dz = z - p[1]; return { s: S[ni] + dx * q.tx + dz * q.tz, l: -dx * q.tz + dz * q.tx, d: Math.sqrt(nej) }; };
  return { R, S, d, KR, na, kde, okruh }; }
