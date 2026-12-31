/* Přestavby verze 16.1: Kabrio (karo 4). Lowrider a Monster truck jsou v prestavby6.js.
   Osy vozu: předek −X, nahoru Y, levý bok +Z. */
import { dil, rada } from './prislus.js';
import { PB, P2 } from './kity.js';
import { REZ, kvadr, trub, valec, krouz, srub, mix, mez, hl, G } from './prestavby.js';
const { sin, cos, PI, min, max, abs, pow, hypot, sqrt, sign, floor, round } = Math;

/* řez střechy: za rovinou rovnoběžnou s čelním sklem (rám skla zůstane) a nad pasem */
const R = [-.538, .843, 0], C = 1.316, PAS = .972, xR = (y, c = C) => (R[1] * y - c) / -R[0];
const rez = (c, ...L) => [[...R, c], ...L], jen = (o, re) => Object.assign(o, { jen: re }), mimo = (o, re) => Object.assign(o, { mimo: re });
const VNITREK = /^(kab_|interier)/;
REZ.karo_4 = [mimo(rez(C, [0, -1, 0, -PAS], [0, 0, 1, .87], [0, 0, -1, .87]), VNITREK),
  /* z interiéru jen strop, sloupky a kufr, sedačky a palubka zůstanou celé */ jen(rez(1.19, [0, -1, 0, -1.300]), VNITREK), jen(rez(C, [0, -1, 0, -.992], [0, 0, -1, -.60]), VNITREK), jen(rez(C, [0, -1, 0, -.992], [0, 0, 1, -.60]), VNITREK), jen([[-1, 0, 0, -1.09], [0, -1, 0, -.985]], VNITREK), /* zjednodušený vnitřek do jízdy má sloupky blíž k sedačkám */ ...[1, -1].map(z => jen(rez(C, [0, -1, 0, -.992], [0, 0, z, -.545]), /^interier/))];
/* zadní hrana rámu čelního skla: [y, z] změřené na modelu */
const RAM = [[.975, .762], [1.02, .745], [1.08, .724], [1.14, .702], [1.20, .679], [1.25, .657], [1.29, .640], [1.32, .620], [1.345, .588], [1.362, .530], [1.374, .440], [1.383, .330], [1.390, .200], [1.394, .080], [1.395, 0]];
const hrana = (o = 0) => { const P = RAM.map(([y, z]) => [xR(y) + o, y, z]); return [...P, ...P.slice(0, -1).reverse().map(([x, y, z]) => [x, y, -z])]; };
const XD = 1.055, bokZ = (x, y) => PB(x, y, 1)[2];
/* obrys zádi ve výšce pasu zleva dozadu a doprava */
const OBR = (() => { const o = []; for (let x = XD; x < 1.70; x += .05) o.push([x, bokZ(x, .962)]); for (let a = 62; a >= 0; a -= 2) { const p = P2(a, .962); o.push([p[0], p[2]]); } const z = o.slice(0, -1).reverse().map(([x, q]) => [x, -q]); return [...o, ...z]; })();
const naObr = v => { const i = (v + 1) / 2 * (OBR.length - 1), k = min(OBR.length - 2, floor(i)), f = i - k; return [mix(OBR[k][0], OBR[k + 1][0], f), mix(OBR[k][1], OBR[k + 1][1], f)]; };
const SED = .365, hrb = (x, z) => { const q = abs(abs(z) - SED), t = mez((x - XD) / .86, 0, 1); return .118 * pow(1 - t, 1.25) * (1 + .35 * t) * hl(.235, .075, q); };
/* paluba za sedadly: vějíř od přepážky k obrysu zádi, dva hrby za opěrkami */
const PAL = (u, v) => { const [ox, oz] = naObr(-v), z0 = -.80 * v * -1, x = mix(XD, ox, u), z = mix(-z0 * -1, oz, u), kr = hypot((x - ox) * 1, z - oz); return [x, .9865 + hrb(x, z) - .016 * (1 - hl(0, .035, kr)) ** 2, z]; };

const lista = (s, x0, x1, st, n, zk0 = 0, zk1 = 0) => { const W = [[-.001, .945, 1, 0], [.0018, .968, 1, .15], [.007, .982, .7, .7], [.020, .9895, .15, 1], [.052, .9905, 0, 1], [.074, .987, -.3, .95], [.083, .976, -1, .2], [.084, .930, -1, 0]];
  s.plat('karos', n, W.length - 1, (u, w) => { const x = mix(x0, x1, u), q = W[round(w * (W.length - 1))], k = min(hl(0, .010, x - x0) + (1 - zk0), hl(0, .010, x1 - x) + (1 - zk1), 1); return [x, q[1] - .006 * (1 - k), st * (bokZ(x, .962) - q[0])]; }, (u, w) => { const q = W[round(w * (W.length - 1))]; return [0, q[3], st * q[2]]; }, .85); };

dil('kit_karo_4', '', s => {
  /* rám čelního skla: silný oblouk v barvě vozu, uvnitř těsnění a dvě západky */ trub(s, 'karos', hrana(.004), .0195, .03, 16); trub(s, 'guma', hrana(.021), .0085, .03, 8); for (const z of [.34, -.34]) { s.box('hl', .030, .010, .045, [xR(1.383) + .030, 1.372, z], [0, 0, -.2], .003); s.box('tma', .012, .004, .022, [xR(1.383) + .034, 1.3785, z], [0, 0, -.2], .001); }
  /* horní lišty zadních boků */ for (const st of [1, -1]) lista(s, .124, XD + .01, st, 24, 1);
  /* paluba s hrby a její přední stěna */ s.plat('karos', 26, 120, (u, v) => PAL(u, v * 2 - 1), [0, 1, 0], .9); s.plat('karos', 70, 6, (u, v) => { const z = mix(-.80, .80, u), y1 = PAL(0, u * 2 - 1)[1]; return [XD - .012 * sin(v * PI / 2), mix(y1, .80, v), z]; }, [-1, 0, 0], .9);
  /* sací mřížky v hrbech a spáry víka */ for (const st of [1, -1]) { s.plat('tma', 14, 5, (u, v) => { const z = st * SED + mix(-.105, .105, u), h = 1 - pow(abs(2 * u - 1), 3.5), y = mix(1.015, 1.015 + .066 * h, v); return [XD - .0135, y, z]; }, [-1, 0, 0]); for (let i = 0; i < 5; i++) s.box('hl', .005, .0035, .19 - .012 * i, [XD - .016, 1.022 + i * .0125, st * SED], [0, 0, 0], .001); }
  { const L = (P, k, r) => s.tr(k, P, r, P.length * 2), pal = (x, z) => { /* výška paluby v místě */ return .9868 + hrb(x, z); }; L(rada(34, u => { const z = mix(-.60, .60, u), x = 1.70 - .045 * pow(abs(z) / .6, 3); return [x, pal(x, z), z]; }), 'tma', .0016); for (const st of [1, -1]) L(rada(16, u => { const x = mix(1.075, 1.656, u); return [x, pal(x, st * .60), st * .60]; }), 'tma', .0016); }
  /* třetí brzdové světlo v hraně víka */ s.plat('cz', 24, 2, (u, v) => { const a = mix(13, -13, u), p = P2(a, .962); return [p[0] - .060 + .014 * v, .9885 + .002 * sin(v * PI), p[2] * .97]; }, [.2, 1, 0]);
  /* leštěné oblouky za opěrkami */ for (const st of [1, -1]) { trub(s, 'koncovka', [[XD - .030, .90, st * (SED - .125)], [XD - .040, 1.16, st * (SED - .118)], [XD - .040, 1.205, st * (SED - .070)], [XD - .040, 1.205, st * (SED + .070)], [XD - .040, 1.16, st * (SED + .118)], [XD - .030, .90, st * (SED + .125)]], .0155, .055, 16); } });
/* lišty na předních dveřích se otevírají s nimi */
dil('kit_karo_4', 'lp', s => lista(s, xR(.975) - .005, .116, 1, 26, 0, 1)); dil('kit_karo_4', 'pp', s => lista(s, xR(.975) - .005, .116, -1, 26, 0, 1));
