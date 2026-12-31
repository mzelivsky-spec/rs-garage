/* Závody na terénní trati V Ráji a vzhled soupeřů, kteří na ni patří. */
import { osaTrati, bodS } from './trat-teren.js';
import { osaSprintu, CIL, START, TX, TZ, bodSp } from './trat-sprint.js';
import { HOTOVE } from './stavy.js';
export const TERENY = [
  { id: 'te1', n: 'První bahno', p: 'Jedno kolo na čas', typ: 'casovka', kol: 1, cile: [102, 90, 80], kap: 0 },
  { id: 'te2', n: 'Motokros V Ráji', p: 'Dvě kola, čtyři auta', typ: 'okruh', kol: 2, so: 3, kap: 1 },
  { id: 'te3', n: 'Pozpátku', p: 'Skoky z druhé strany', typ: 'casovka', kol: 1, cile: [98, 86, 77], kap: 2, zpet: 1 },
  { id: 'te4', n: 'Poslední zůstane čistý', p: 'Každých 40 sekund jeden končí', typ: 'vyrazovacka', kol: 9, so: 3, interval: 40, kap: 3 },
]; TERENY.forEach((z, i) => Object.assign(z, { uzly: osaTrati(z.zpet), okruh: true, teren: 1, cis: 80 + i }));
/* čtvrt míle na sprintové dráze */
export const SPRINTY = [{ id: 'sp1', n: 'Čtvrt míle', p: '402 metrů, dvě auta, jeden stromek', kap: 0 }, { id: 'sp2', n: 'Noční sprint', p: 'Silnější soupeř', kap: 2 }, { id: 'sp3', n: 'Kdo déle nebrzdí', p: 'Nejrychlejší dragster ve městě', kap: 5 }]; SPRINTY.forEach((z, i) => Object.assign(z, { typ: 'drag', so: 1, sprint: 1, uzly: osaSprintu(), okruh: false, delka: CIL - START + 14, cis: 90 + i }));
export const VJEZD_S = () => { const [x, z] = bodSp(8, 3.6); return [x, z, Math.atan2(TZ, TX)]; };
/* soupeř na sprintu: dragster v jiné barvě */
export const vzhledSprint = i => { const z = structuredClone(HOTOVE.find(h => h[0] === 'dragster')[2]), [a, b, v] = [['#c0121a', '#ffd400', 'plameny'], ['#0b6b4a', '#f2f3f1', 'blesky'], ['#0c0d10', '#ff2f8e', 'plameny']][i % 3]; z.lak = { ...z.lak, typ: 'metal', c: a }; z.polep = { ...z.polep, v, a: b, b }; z.kit = { ...z.kit, a: b, b }; z.pre = ''; return z; };
/* odkud se na trať vyjíždí ve volné jízdě */
export const VJEZD = () => { const [x, z, tx, tz] = bodS(8); return [x, z, Math.atan2(tz, tx)]; };
/* soupeři: jednodušší offroad v různých barvách */
const BAR = [['#7d1f16', '#e8e2d2'], ['#1f3b2c', '#d8a13a'], ['#2b4a6b', '#e9e9e4'], ['#c96a1a', '#16181c'], ['#d9d4c4', '#8a1c14']];
export const vzhledTeren = i => { const z = structuredClone(HOTOVE.find(h => h[0] === 'offroad')[2]), [a, b] = BAR[i % BAR.length]; z.lak = { ...z.lak, typ: 'mat', c: a, sp: 45 }; z.pre = ''; z.polep = { ...z.polep, v: '', a: b, b, n: String(17 + i * 24), nb: 1, s: 0, j: '' }; z.kit = { ...z.kit, nosic: i % 3 === 1 ? 7 : 0, boky: 0, rezer: i % 2, snor: i % 2 ? 0 : 1, zast: 0, lanka: 0, a: b }; if (z.kola) z.kola = { ...z.kola, c: b }; delete z.det?.spz; return z; };
