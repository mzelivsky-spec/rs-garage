/* Drift, data a počty: uzavřené tratě a úseky ve volném městě. Body leží na skutečných ulicích, placák je na Karlově. */
import { trasa } from './plzen.js';
const { sin, cos, abs, hypot, atan2, min, max, PI, floor, round, sign, sqrt } = Math, mez = (v, a, b) => v < a ? a : v > b ? b : v;
import { PLACAK } from './dlazdice.js';
const telo = P => P.map(([x, z]) => [x + PLACAK[0], z + PLACAK[1]]);
/* [název, čtvrť, body po uzlech] */
const U = [
  ['Kruhák na Domažlické', 'Karlov', [[-2852.8,988.5],[-2852.8,987],[-2864,965.8],[-2886,966.5],[-2893.8,975],[-2891.6,998.4],[-2888.3,1002],[-2880.2,1033.6],[-2953.2,1038.6]]],
  ['Rondel', 'Na Jánské', [[-179.6,-763.7],[-185,-806.9],[-171.4,-827.4],[-166.5,-831.7],[-162.1,-834.3],[-157.2,-836.5],[-152,-838.2],[-146.4,-840.1],[-114,-835],[-87.8,-791.4],[-103.2,-754.4],[-109.8,-749],[-130.2,-741.3],[-135.3,-741.3],[-141.2,-741.3],[-146.5,-741.7],[-152.5,-743.2],[-158.8,-745.6]]],
  ['Studentská, obratiště', 'Berlín', [[-1997,-2864.7],[-1963.8,-2862],[-1944.5,-2874],[-1932.6,-2900.2],[-1938.4,-2927.6],[-1956.8,-2945.8],[-1973,-2950],[-1987.7,-2948.8],[-2013.6,-2931],[-2020.9,-2913.7],[-2020.5,-2894.4],[-2016.6,-2882.4],[-2055.6,-2816.1]]],
  ['Kolem sadů', 'Roudná', [[26.5,-320.4],[129.1,-350.3],[156.9,-325.8],[195.1,-321.1],[210.2,-314.2],[254.2,-290.6],[265.3,-285.6],[308.6,-267.8],[302.8,-249],[293.1,-216.9],[290,-203],[285.8,-180.6],[278,-175.2],[119.1,-227.4]]],
  ['Na Ryzlinku', 'Sylván', [[-2261.7,-1988],[-2254.3,-1983.4],[-2238.9,-1986.8],[-2234.7,-1993.8],[-2236.6,-2007.3],[-2264.8,-2004.6],[-2316.8,-1986.1],[-2724.3,-1930.2],[-2768.7,-1925.5],[-2776.1,-1929.8],[-2791.1,-1925.5],[-2794.9,-1918.6],[-2789.9,-1902.4],[-2765.2,-1909]]],
  ['Folmavská', 'Zelený trojúhelník', [[-1482.6,2022.6],[-1447.5,2027.6],[-1405.8,2008.4],[-1387.3,1978.6],[-1386.6,1937.8],[-1412.4,1899.9],[-1489.2,1894.9],[-1523.9,1940.4],[-1523.6,1975.6],[-1492.6,2017.6]]],
  ['U Planetária', 'Jikalka', [[-1119.9,910.6],[-1070.2,826.4],[-1059.4,775.2],[-1153.5,702.6]]],
  ['Lobezská', 'Petřín', [[2419.6,1026],[2403.8,1064.9],[2394.9,1068],[2377.2,1074.6],[2324.6,1136.3],[2317.4,1146.7],[2315,1149.8],[2270.2,1212],[2264.1,1220.8],[2233.2,1254.4],[2061.2,1302.2],[2052.2,1303.8],[2033.8,1316.1],[2014.8,1330]]],
  ['K Stráži', 'V Ráji', [[736.4,-2117.7],[711.4,-2029.3],[596,-1661.2]]],
  ['Gerská', 'Košutka', [[-497.2,-3360.2],[-563.9,-3371.4],[-527.6,-3132.9],[-411.8,-3217.4]]],
  ['Na Roudné', 'Bílá Hora', [[1976.3,-2486.2],[2098.2,-2486.2],[2111.6,-2779.8],[2179.2,-2818.8],[2190.4,-2829.2],[2224.8,-2940.7]]],
  ['Palackého náměstí', 'Vnitřní Město', [[-417.6,-296.8],[-400.3,-283.3],[-455.1,-112.8],[-450.4,-102.7],[-430.4,-90.4],[-335.8,-83.8],[-306.2,-81.5],[-269.1,-78.8],[-257.2,-81.1],[-244,-90.4],[-240.2,-111.2]]],
  ['Husova', 'Jikalka', [[-1197.8,129.6],[-1187,121.8],[-1177.8,135.8],[-1189.8,142.3],[-1246.8,125.7],[-1251.1,93.7],[-1227.6,83.3],[-1180.1,61.6],[-994.9,-18.2]]],
  ['K Prokopávce', 'Malý Bolevec', [[933.6,-3387.6],[934,-3414.2],[1067.2,-3631.1],[1005.8,-3655.4]]],
  ['Rabštejnská', 'Košutka', [[-1129.6,-3664.6],[-1126.8,-3651.8],[-1138,-3648.8],[-1143,-3659.2],[-996.4,-3783.8],[-854.7,-3733.9]]],
  ['Suvorovova', 'Slovany', [[1502.4,1773],[1451.4,1685.3],[1404.4,1624.8],[1311.8,1637.6],[1296.4,1636.4],[1287.4,1618.6],[1296.4,1605.1],[1314.1,1605.1]]],
  ['Pod Záhorskem', 'Záhorsko', [[475.6,-1576.7],[402.3,-1529.2],[393.8,-1523],[360.2,-1498.4],[328.6,-1486.8],[296.2,-1490.2],[267.2,-1559.7],[268,-1611.8]]],
  ['Hodonínská', 'Vinice', [[-1918.6,-1756.2],[-1851.5,-1748],[-1720,-1743.4],[-1607.2,-1691.7],[-1562.9,-1679.7]]],
];
const u = n => U.find(q => q[0] === n)[2];
/* tratě v nabídce: silnice je zavřená, bez provozu, s kužely a klipy */
export const DRIFTY = [
  { id: 'dt1', n: 'Cvičák na Karlově', p: 'Placák bez zdí. Tady se nedá nic zkazit', telo: telo([[-66, -6], [-52, -52], [-4, -64], [44, -56], [70, -14], [44, 18], [4, 2], [-30, 34]]), w: 6.5, kol: 3, kap: 0 },
  { id: 'dt2', n: 'Karlov, velký okruh', p: 'Dlouhé oblouky, vlásenky a dvě esíčka', telo: telo([[-122, 38], [-128, -30], [-108, -86], [-66, -98], [-38, -62], [-8, -28], [28, -38], [44, -84], [84, -102], [116, -74], [108, -22], [72, 8], [86, 46], [58, 76], [14, 58], [-14, 24], [-50, 16], [-72, 58], [-102, 72]]), w: 6.5, kol: 2, kap: 2 },
  { id: 'dt3', n: 'Z kopce ke Stráži', p: 'Zatáčky dolů lesem, 47 metrů převýšení', cesta: u('K Stráži'), kol: 1, kap: 1 },
  { id: 'dt4', n: 'Na Roudné', p: 'Široká silnice podél řeky', cesta: u('Na Roudné'), kol: 1, kap: 2 },
  { id: 'dt5', n: 'Kolem sadů', p: 'Krátké zatáčky mezi činžáky', cesta: u('Kolem sadů'), kol: 1, kap: 1 },
  { id: 'dt6', n: 'Lobezská', p: 'Do kopce a pod most', cesta: u('Lobezská'), kol: 1, kap: 2 },
  { id: 'dt7', n: 'Vinná stezka', p: 'Dvě točky a dlouhé esíčko', cesta: u('Na Ryzlinku'), kol: 1, kap: 3 },
  { id: 'dt8', n: 'Mezi paneláky', p: 'Rychlé oblouky na Košutce', cesta: u('Gerská'), kol: 1, kap: 3 },
  { id: 'dt9', n: 'Folmavská', p: 'Šířka jako na okruhu', cesta: u('Folmavská'), kol: 1, kap: 4 },
]; DRIFTY.forEach((z, i) => Object.assign(z, { typ: 'drift', okruh: !!z.telo, cis: 60 + i, trat: 1, uzly: null }));
export const USEKY = U.map(([n, c, b], i) => ({ id: 'u' + i, n, c, b, uzly: null }));

/* body po uzlech najdou svoje křižovatky; trasa se pak staví jako u závodů */
export function pripravDrift(m) { if (DRIFTY[0].uzly) return; const X = [], n = m.pocetUzlu; for (let i = 0; i < n; i++) X.push(m.uzel(i)); /* na rozjezdech mostů leží dva uzly skoro na sobě: bere se ten, který navazuje na předchozí */ const cesta = B => { const C = B.map(([x, z]) => { const L = []; for (let i = 0; i < n; i++) { const d = abs(X[i][0] - x) + abs(X[i][1] - z); if (d < 3 && m.sous[i]?.length) L.push([d, i]); } return L.sort((a, b) => a[0] - b[0]).map(q => q[1]); }), jde = (a, b) => m.sous[a].some(q => q.a === b || q.b === b), O = [], hl = k => { if (k === C.length) return true; for (const c of C[k]) if (!k || jde(O[k - 1], c)) { O[k] = c; if (hl(k + 1)) return true; } return false; }; return hl(0) ? O.slice(0, C.length) : null; }; for (const z of DRIFTY) if (z.telo) { z.uzly = z.telo.slice(); z.uzly.telo = z.w; } else z.uzly = cesta(z.cesta); for (const q of USEKY) q.uzly = cesta(q.b); for (let i = DRIFTY.length; i--;) if (!DRIFTY[i].uzly) DRIFTY.splice(i, 1); for (let i = USEKY.length; i--;) if (!USEKY[i].uzly) USEKY.splice(i, 1); for (const z of DRIFTY) z.cile = cileDriftu(trasa(m, z.uzly, z.okruh), z.kol); }

/* body, které zajede slušný řidič: podle délky a zatáček */
export function cileDriftu(t, kol = 1, f = 1) { let o = 0; for (let i = 0; i < t.KR.length; i++) { const k = abs(t.KR[i]); o += k > .008 ? 4 * (.35 + min(.65, k * 16)) : k > .003 ? .8 : .2; } o *= kol; return [11, 31, 68].map(k => max(100, round(o * k * f / 500) * 500)); }

/* klipy: vnitřní okraj v nejostřejším místě každé zatáčky */
export function klipy(t) { const n = t.R.length, L = []; for (let i = 2; i < n - 2; i++) { const k = abs(t.KR[i]); if (k < .014) continue; let v = 1; for (let j = -5; j <= 5; j++) { const q = t.okruh ? (i + j + n) % n : mez(i + j, 0, n - 1), kq = abs(t.KR[q]); if (kq > k || kq === k && j < 0) { v = 0; break; } } if (!v) continue; const s = t.S[i], p = t.na(s), st = sign(t.KR[i]); if (s < 30 && !t.okruh || L.some(q => abs(q.s - s) < 26)) continue; const o = p.w - .4; L.push({ s, x: p.x - p.tz * st * o, z: p.z + p.tx * st * o, st, hot: 0 }); } return L; }

/* kudy kužely: po obou krajích dráhy, v zatáčkách hustěji a na vnější straně dvojitě */
export function mistaKuzelu(t, W, m) { const L = []; for (const st of [1, -1]) { let ns = 0; for (let s = 0; s < t.d; s += 1) { if (s < ns) continue; const p = t.na(s), o = p.w + .5, x = p.x - p.tz * st * o, z = p.z + p.tx * st * o; ns = s + (abs(p.k) > .02 ? 4.2 : abs(p.k) > .006 ? 6 : 10); if (t.R.length > 60 && t.kde(x, z).d < p.w - .3) continue; L.push([x, z]); } } return L; }

