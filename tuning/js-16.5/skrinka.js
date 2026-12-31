/* Černá skříňka: hra si průběžně zapisuje, co zrovna dělá. Když se jízda zasekne, po dalším otevření stránky je vidět, kde to bylo.
   Zapisuje se do paměti prohlížeče (přežije i zamrznutí) a odtud k účtu; drží se jen pár posledních jízd. */
export const VER = '16.5';
const K = 'rst.skrinka', KL = 'rst.skrinkaL', MOB = matchMedia('(pointer:coarse)').matches;
const g = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, s = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* bez paměti */ } };
let ted = null, doc = null, L = g(KL, []), poslano = 0, ceka = 0;
const cas = () => ted ? +((performance.now() - ted._0) / 1000).toFixed(1) : 0, cisty = q => { const { _0, ...o } = q; return o; };
const pis = () => { if (ted) s(K, ted); }, posli = hned => { if (!doc) return; if (!hned && Date.now() - poslano < 25000) return; clearTimeout(ceka); ceka = setTimeout(() => { poslano = Date.now(); doc.set(JSON.parse(JSON.stringify({ ted: ted && cisty(ted), L }))).catch(() => {}); }, hned ? 60 : 0); };
const archiv = q => { L = [cisty(q), ...L].slice(0, 6); s(KL, L); try { localStorage.removeItem(K); } catch { /* nic */ } };
/* jízda, která neskončila ani návratem do garáže, ani zavřením stránky, se zasekla */
const pred = g(K, null); let minula = null; if (pred) { pred.zaseklo = !pred.zavreno || pred.faze !== 'jede' ? 1 : 0; if (pred.zaseklo) minula = pred; archiv(pred); }
export const skrinka = {
  /* poslední jízda v téhle verzi se zasekla → příště opatrněji */ get minula() { return minula; }, zapomen() { minula = null; },
  zacni(o) { if (ted) archiv(ted); ted = { _0: performance.now(), ver: VER, kdy: new Date().toISOString().slice(0, 19), kde: MOB ? 'mobil' : 'pc', faze: 'start', ...o, faze_: [], tep: [], chyby: {}, udal: [] }; pis(); posli(1); },
  faze(n) { if (!ted || ted.faze === n) return; ted.faze = n; ted.faze_.push(n + ' ' + cas()); pis(); if (n === 'jede') posli(1); },
  tep(o) { if (!ted) return; ted.tep.push({ s: cas(), ...o }); if (ted.tep.length > 16) ted.tep.splice(4, 1); pis(); posli(); },
  /* chyba v některé části hry: poprvé se zapíše celá, pak se jen počítá */
  chyba(kde, e) { const t = String(e?.stack || e?.message || e).slice(0, 420); if (!ted) return; const q = ted.chyby[kde]; if (q) { q.n++; if (q.n % 200 === 0) pis(); } else { ted.chyby[kde] = { n: 1, s: cas(), t }; pis(); posli(1); } },
  udal(n) { if (!ted) return; if (ted.udal.length < 24) ted.udal.push(n + ' ' + cas()); pis(); },
  konec() { /* konec předchozí jízdy přichází až po začátku nové */ if (!ted || ted.faze !== 'jede') return; ted.faze_.push('konec ' + cas()); ted.faze = 'konec'; archiv(ted); ted = null; posli(1); },
  ucet(d) { doc = d; if (L.length) posli(1); } };
addEventListener('error', e => skrinka.chyba('stránka', e.error || e.message)); addEventListener('unhandledrejection', e => skrinka.chyba('slib', e.reason));
const zav = v => { if (ted) { ted.zavreno = v; pis(); } }; addEventListener('pagehide', () => { zav(1); posli(1); }); document.addEventListener('visibilitychange', () => { skrinka.udal(document.hidden ? 'skryto' : 'zpět'); zav(document.hidden ? 1 : 0); });
