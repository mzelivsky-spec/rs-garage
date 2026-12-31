/* Zóny města: hřbitovy (obrysy z mapy OpenStreetMap), náměstí beze změn a hustota provozu podle druhu ulice. Bez vykreslování, běží i ve workeru. */
const { abs, min, max, hypot } = Math;
export const HRBITOVY = [[440, -3822, 409, -3716, 572, -3670, 613, -3724, 626, -3768, 604, -3775, 591, -3861, 541, -3882, 520, -3799], [2568, -1782, 2579, -1760, 2594, -1756, 2639, -1778, 2609, -1847, 2581, -1846, 2571, -1816], [-436, -1649, -385, -1626, -373, -1678, -419, -1694],
  [22, -1238, 61, -1227, 65, -1195, 117, -1197, 123, -1206, 142, -1189, 170, -1228, 155, -1310, 35, -1305], [543, 925, 649, 951, 631, 896, 621, 758, 572, 758, 580, 875, 574, 888, 548, 898], [457, 3835, 404, 3743, 304, 3852, 392, 3920]];
const OBAL = HRBITOVY.map(P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < P.length; i += 2) { a = min(a, P[i]); c = max(c, P[i]); b = min(b, P[i + 1]); d = max(d, P[i + 1]); } return [a, b, c, d]; });
/* vzdálenost od nejbližšího hřbitova (uvnitř 0), nejvýš do 200 m */
export function kHrbitovu(x, z) { let n = 200; HRBITOVY.forEach((P, q) => { const o = OBAL[q]; if (x < o[0] - n || x > o[2] + n || z < o[1] - n || z > o[3] + n) return; let uv = false; for (let i = 0, k = P.length, j = k - 2; i < k; j = i, i += 2) { const ax = P[j], az = P[j + 1], bx = P[i], bz = P[i + 1]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) uv = !uv; const dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); n = min(n, hypot(ax + dx * t - x, az + dz * t - z)); } if (uv) n = 0; }); return n; }
/* náměstí Republiky: domy a dlažba zůstávají, jak jsou */
export const naNamesti = (x, z) => abs(x - 20) < 125 && abs(z - 118) < 130;
/* městské třídy, které mapa vede jako menší ulice */
const TRIDY = new Set(['Americká', 'Klatovská třída', 'Tylova', 'Sady Pětatřicátníků', 'Mikulášská', 'Slovanská třída', 'Karlovarská', 'Rokycanská', 'Skvrňanská', 'Borská']);
const ZAKLAD = [1, 1, 1, .85, .55, .15, .05];
/* 0–1: jak moc se po ulici jezdí */
export function provozUlice(m, e) { if (e.vaha !== undefined) return e.vaha; let v = TRIDY.has(m.nazev(e)) && e.k <= 5 ? 1 : ZAKLAD[e.k] ?? .05; const slepa = u => !m.sous[u] || m.sous[u].filter(q => q.k <= 5).length < 2; if (e.k >= 5 && (slepa(e.a) || slepa(e.b))) v = min(v, .10); const [x, z] = m.bod(e, e.d / 2); if (min(kHrbitovu(x, z), ...[.1, .9].map(t => kHrbitovu(...m.bod(e, e.d * t)))) < 60) v = min(v, .13); return e.vaha = v; }
/* šířka okenního pole činžáku se dům od domu liší (stejný vzorec má domy.js); na náměstí původní */
export const pole = (s, z) => z & 16 ? 2.75 : 2.5 + .25 * (s & 3);
/* příznaky stěny pro domy.js: 1 průčelí do ulice, 2 bez obchodů, 4–12 popínavá zeleň, 16 náměstí (beze změn) */
