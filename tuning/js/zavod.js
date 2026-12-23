/* Závody: trasa, soupeři, pořadí, body za drift, radary, honička. Čistá logika, vykreslení je v hra.js. */
import { trasa, nahoda } from './plzen.js';
import { vuz, krokVozu, vlastnosti, srazka, uhel, mez } from './jizda.js';
const { sin, cos, abs, hypot, atan2, min, max, sqrt, PI, sign } = Math;

/* nejvyšší rychlost v každém místě trasy podle křivosti, zpětně propočtené brzdění */
function profil(t, st, sk) { const n = t.R.length, v = new Float32Array(n), bok = st.bok * (.8 + .16 * sk), br = st.brzdy * .72; for (let i = 0; i < n; i++) { let k = 0; for (let j = -2; j <= 2; j++) k = max(k, abs(t.KR[(i + j + n) % n])); v[i] = min(st.vmax * .985, sqrt(bok / max(k * .94, 1e-4))); } for (let q = 0; q < (t.okruh ? 2 : 1); q++) for (let i = n - 1; i >= 0; i--) { const j = t.okruh ? (i + 1) % n : min(n - 1, i + 1); v[i] = min(v[i], sqrt(v[j] * v[j] + 8 * br)); } return v; }

/* čas a rychlosti, které zajede dobrý jezdec s danou výbavou: podle toho se nastaví medaile */
export function odhad(t, st, delka, radary = [], sk = .9) { const v = profil(t, st, sk), n = t.R.length; let s = 0, u = 0, c = 0, q = 0; const o = []; while (s < delka && c < 900) { const p = t.na(t.okruh ? s % t.d : s), vc = v[t.okruh ? (p.i + 1) % n : min(n - 1, p.i + 1)] * (.86 + .12 * sk); u += u < vc ? min(min(st.trakce * .96, st.P / max(4, u)) - st.P / st.vmax * (u / st.vmax) ** 3, 20) * .05 : -min(st.brzdy * .85 * .05, u - vc); s += u * .05; c += .05; while (q < radary.length && s >= radary[q].s) { o.push(u * 3.6); q++; } } return { cas: c, radary: o }; }

export function novyZavod(def, m, W, hrac, o = {}) {
  const t = def.uzly ? trasa(m, def.uzly, !!def.okruh) : null, r = nahoda(def.sem || 11), kol = def.kol || 1, delka = t ? t.d * (def.okruh ? kol : 1) : 0;
  const z = { def, typ: def.typ, t, stav: 'odpocet', odp: 3.6, cas: 0, auta: [], delka, kol, ud: [], h: { s: 0, kolo: 0, pr: 0, l: 0, mimo: 0, cil: 0, kolaT: [], nej: 0 }, skore: 0, vyrazeni: 0, radary: [], body: null, zbyva: def.limit || 0 };
  const start = def.okruh ? 0 : 14, rozestav = (i, n) => { const s = start - Math.floor(i / 2) * 9 - (i % 2) * 4.5, p = t.na(def.okruh ? s : max(1, s + Math.ceil(n / 2) * 9)); return { s: def.okruh ? s : max(1, s + Math.ceil(n / 2) * 9), l: (i % 2 ? 1 : -1) * min(3.3, p.w * .44), p }; };
  const S = def.souperi || [], n = S.length + 1;
  if (t) { S.forEach((q, i) => { const g = rozestav(i, n), st = vlastnosti(q.u || {}); const c = vuz(st), a = { ...q, c, st, v: 0, s: g.s, l: g.l, lv: 0, kolo: g.s < 0 ? -1 : 0, pr: g.s, prof: profil(t, st, q.sk ?? .8), cil: 0, y: 0, vy: 0, lc: g.l, lt: 0, nit: 0, nz: 3 + r() * 9, out: 0, kvalt: 1, i }; z.auta.push(a); if (t.okruh && a.s < 0) a.s += t.d; poloha(a); });
    const g = rozestav(def.typ === 'drag' ? 1 : n - 1, n), p = t.na(g.s); if (def.typ === 'drag') { z.auta.forEach(a => { a.s = a.pr = 14; a.l = a.lc = -3.6; poloha(a); }); g.s = 14; g.l = 3.6; } if (n === 1) g.l = 0; const q = t.na(g.s); Object.assign(hrac, { x: q.x - q.tz * g.l, z: q.z + q.tx * g.l, h: atan2(q.tz, q.tx), vx: 0, vz: 0, v: 0, y: 0, vy: 0, drift: 0, kvalt: 1, nitro: 1, rejd: 0, voda: 0 }); z.h.s = g.s; z.h.kolo = g.s < 0 ? -1 : 0; z.h.pr = g.s; if (t.okruh && g.s < 0) z.h.s += t.d; }
  function poloha(a) { const p = t.na(a.s), c = a.c; c.x = p.x - p.tz * a.l; c.z = p.z + p.tx * a.l; const b = atan2(p.tz, p.tx) + mez(a.lv / max(6, a.v), -.35, .35) + mez(p.k * a.v * .24, -.42, .42) * min(1, max(0, a.v - 13) / 12) * (a.sm ?? .6); c.h = uhel(b); c.vx = p.tx * a.v - p.tz * a.lv; c.vz = p.tz * a.v + p.tx * a.lv; c.v = a.v; c.y = a.y; c.rejd = mez(p.k * 9, -1, 1); c.klop = mez(-p.k * a.v * a.v * .0045, -.07, .07); }
  z.poloha = poloha;
  /* radary na rovinkách */
  if (def.typ === 'radar') { const c = []; for (let i = 0; i < t.R.length; i++) { let k = 0; for (let j = -14; j <= 6; j++) k = max(k, abs(t.KR[mez(i + j, 0, t.R.length - 1)])); c.push([k, i]); } c.sort((a, b) => a[0] - b[0]); for (const [, i] of c) { const s = t.S[i]; if (s < 160 || s > t.d - 30 || z.radary.some(q => abs(q.s - s) < t.d / ((def.radaru || 4) + 1.6))) continue; z.radary.push({ s, v: 0 }); if (z.radary.length >= (def.radaru || 4)) break; } z.radary.sort((a, b) => a.s - b.s); }
  if ((def.typ === 'casovka' || def.typ === 'radar') && !def.cile) { const e = odhad(t, vlastnosti(o.vzor || {}), delka, z.radary); if (def.typ === 'casovka') { def.cile = [1.24, 1.1, 1.0].map(k => Math.ceil(e.cas * k)); } else { const q = e.radary.reduce((a, b) => a + b, 0); def.cile = [.74, .88, .98].map(k => Math.round(q * k / 5) * 5); } }
  /* body k objetí ve volném městě */
  if (def.typ === 'kuryr' || def.typ === 'unik') { if (def.body) z.body = def.body.map(b => { const u = m.misto(b); return { x: u.x, z: u.z, n: u.n, mam: 0 }; }); const p = m.misto(def.odkud); Object.assign(hrac, { x: p.x, z: p.z, h: atan2(p.tz, p.tx), vx: 0, vz: 0, v: 0, y: 0, drift: 0, kvalt: 1, nitro: 1, voda: 0 }); }
  const V = o.hracMax || hrac.st.vmax, zp = (k, ...a) => z.ud.push([k, ...a]);

  const krokAI = (a, dt) => { const c = a.c, st = a.st, p0 = t.na(a.s); a.kl = 0; if (a.out) { a.v = max(0, a.v - 9 * dt); a.s += a.v * dt; a.l += (sign(a.l || 1) * (p0.w + 1.5) - a.l) * dt; poloha(a); return; }
    /* gumička: kdo je napřed, trochu povolí, kdo ztrácí, přidá */
    const roz = z.h.pr - a.pr, G = def.guma ?? 1, gm = 1 + mez(roz / 210, -.13, .15) * G; const n = t.R.length, i0 = p0.i, na = i => a.prof[t.okruh ? (i + n) % n : min(n - 1, i)]; let vc = min(na(i0 + 1), na(i0 + 2 + Math.floor(a.v / 14))) * (.86 + .12 * (a.sk ?? .8)) * gm;
    a.nz -= dt; if (a.nz < 0 && abs(t.na(a.s + 40).k) < .006 && a.v > 20) { a.nit = 1.4 + r(); a.nz = 9 + r() * 12; } a.nit = max(0, a.nit - dt); const tah = min(st.trakce * .96, st.P / max(4, a.v)) * gm + (a.nit > 0 ? st.nsila * .7 : 0) - st.P / st.vmax * (a.v / st.vmax) ** 3; c.brzdi = a.v > vc + 1.5;
    if (a.cil) vc = min(vc, 14); a.v += a.v < vc ? min(tah * dt, vc - a.v) : max(-st.brzdy * .85 * dt, vc - a.v); a.v = max(0, a.v);
    /* stopa: dovnitř zatáčky, vyhýbání ostatním */
    a.lt -= dt; if (a.lt < 0) { a.lt = .8 + r() * 1.6; a.lr = (r() - .5) * 3.4; } const kA = t.na(a.s + 10 + a.v * .55).k; let cil = mez(kA * 210, -1, 1) * (p0.w - 1.9) * .8 + (a.lr || 0); for (const q of [...z.auta, null]) { if (q === a) continue; const ds = (q ? q.pr : z.h.pr) - a.pr, ql = q ? q.l : z.h.l, qv = q ? q.v : hrac.v; if (ds > 0 && ds < 7 + max(0, a.v - qv) * 1.3 && abs(ql - a.l) < 2.5) { cil = ql + (ql > 0 ? -3.1 : 3.1); if (ds < 6 && abs(ql - a.l) < 1.9) a.v = min(a.v, qv + .5); } } cil = mez(cil, -p0.w + 1.3, p0.w - 1.3);
    a.lv += (mez((cil - a.l) * 1.5, -5.2, 5.2) * min(1, a.v / 9) - a.lv) * min(1, dt * 3.4); a.l += a.lv * dt; a.l = mez(a.l, -p0.w - 1.8, p0.w + 1.8); a.s += a.v * dt; if (t.okruh && a.s >= t.d) { a.s -= t.d; a.kolo++; } a.pr = a.kolo * t.d + a.s;
    const y1 = W.vyska(c.x, c.z); if (a.y > y1 + .05) { a.vy -= 15 * dt; a.y = max(y1, a.y + a.vy * dt); } else { a.vy = max(0, min(9, (y1 - a.y) / dt)); a.y = y1; }
    poloha(a); /* převody kvůli zvuku */ const pom = [.2, .34, .5, .67, .84, 1.03]; while (a.kvalt < 6 && a.v > st.vmax * pom[a.kvalt - 1] * .97) a.kvalt++; while (a.kvalt > 1 && a.v < st.vmax * pom[a.kvalt - 2] * .8) a.kvalt--; c.ot = max(900, a.v / (st.vmax * pom[a.kvalt - 1]) * st.cerv); };

  z.krok = (dt, inp) => { z.ud.length = 0;
    if (z.stav === 'odpocet') { const a = Math.ceil(z.odp); z.odp -= dt; const b = Math.ceil(z.odp); if (b !== a && b > 0 && b <= 3) zp('odpocet', b); if (z.odp <= 0) { z.stav = 'jede'; zp('start'); } return; }
    if (z.stav === 'hotovo') { for (const a of z.auta) if (t) krokAI(a, dt); return; } z.cas += dt;
    if (def.typ === 'kuryr' || def.typ === 'unik') { if (z.body) { const b = z.body.find(q => !q.mam); if (b && hypot(b.x - hrac.x, b.z - hrac.z) < 13) { b.mam = 1; const zb = z.body.filter(q => !q.mam).length; zp('bod', zb); if (def.pridat) z.zbyva += def.pridat; if (!zb) return konec(1); } } z.zbyva -= dt; if (def.typ === 'kuryr' && z.zbyva <= 0) return konec(0); return; }
    /* ---- hráč na trase ---- */
    const h = z.h, k = t.kde(hrac.x, hrac.z, h.s); let s = k.s; if (t.okruh) { const ds = s - h.s; if (ds < -t.d / 2) { h.kolo++; if (h.kolo > 0 && h.kolo >= h.nej + 1) { h.nej = h.kolo; const lt = z.cas - (h.t0 || 0); h.t0 = z.cas; h.kolaT.push(lt); if (h.kolo < kol) zp('kolo', h.kolo + 1, lt); } } else if (ds > t.d / 2) h.kolo--; } h.s = s; h.l = k.l; h.d = k.d; h.pr = h.kolo * (t.okruh ? t.d : 0) + s;
    const p = t.na(s), proti = cos(hrac.h) * p.tx + sin(hrac.h) * p.tz < -.4 && hrac.v > 4; h.proti = proti ? (h.proti || 0) + dt : 0; const venku = abs(k.l) > p.w + 9 || k.d > p.w + 16; h.mimo = venku ? h.mimo + dt : 0; if (h.mimo > 2.6) { zp('zpet'); h.mimo = 0; }
    /* ---- soupeři ---- */
    for (const a of z.auta) krokAI(a, dt); for (let i = 0; i < z.auta.length; i++) for (let j = i + 1; j < z.auta.length; j++) { const a = z.auta[i], b = z.auta[j], ds = a.pr - b.pr, dl = a.l - b.l; if (abs(ds) < 4.6 && abs(dl) < 1.95) { const u = (1.95 - abs(dl)) * .5 * (dl >= 0 ? 1 : -1); a.l += u; b.l -= u; if (abs(ds) > 3.6) { const v = (a.v + b.v) / 2; (ds < 0 ? a : b).v = min(v, (ds < 0 ? b : a).v - .3); } } }
    for (const a of z.auta) { const c = a.c, vx = c.vx, vz = c.vz, x = c.x, zz = c.z, f = srazka(hrac, c, 1.1, 1); if (f || c.x !== x || c.z !== zz) { const q = t.na(a.s), dv = (c.vx - vx) * q.tx + (c.vz - vz) * q.tz, dl = -(c.vx - vx) * q.tz + (c.vz - vz) * q.tx; a.v = max(0, a.v + dv); a.lv += dl; a.l += -(c.x - x) * q.tz + (c.z - zz) * q.tx; a.s += (c.x - x) * q.tx + (c.z - zz) * q.tz; if (f > 1.5) zp('auto', f, a); } }
    /* ---- cíl ---- */
    for (const a of z.auta) if (!a.cil && !a.out && a.pr >= delka) { a.cil = z.cas; zp('souperCil', a); }
    if (def.typ === 'vyrazovacka') { const per = def.interval || 25; z.dalsi = per - (z.cas - z.vyrazeni * per); if (z.dalsi <= 0) { z.vyrazeni++; const L = z.poradi().filter(q => q === h ? 1 : !q.out), po = L.at(-1); if (po === h) return konec(0); po.out = z.cas; zp('vyrazen', po); if (!z.auta.some(a => !a.out)) return konec(1); } if (t.okruh) return; }
    if (def.typ === 'radar') { const q = z.radary.find(q => !q.v); if (q && h.s >= q.s) { q.v = max(1, hrac.v * 3.6); z.skore += q.v; zp('radar', q.v, z.radary.filter(q => !q.v).length); } }
    if (def.typ === 'souboj' && z.auta[0]) { const a = z.auta[0]; z.naskok = h.pr - a.pr; if (def.naskok && z.cas > 12) { if (z.naskok > def.naskok) return konec(1); if (z.naskok < -def.naskok) return konec(0); } }
    if (def.limit && (def.typ === 'drift' || def.typ === 'casovka')) { z.zbyva -= dt; if (z.zbyva <= 0) return konec(z.typ === 'drift' && z.skore >= def.cile[0] ? 1 : 0); }
    if (h.pr >= delka) { h.cil = z.cas; konec(1); } };
  z.poradi = () => [...z.auta, z.h].sort((a, b) => (a.out ? 1 : 0) - (b.out ? 1 : 0) || (a.out && b.out ? b.out - a.out : 0) || (a.cil && b.cil ? a.cil - b.cil : a.cil ? -1 : b.cil ? 1 : b.pr - a.pr));
  z.misto = () => z.poradi().indexOf(z.h) + 1;
  /* medaile: 0 nic, 1 bronz … 3 zlato */
  const konec = ok => { if (z.stav === 'hotovo') return; z.stav = 'hotovo'; const c = def.cile || []; let med = 0; switch (def.typ) {
      case 'okruh': case 'sprint': med = max(0, 4 - z.misto()); break; case 'vyrazovacka': med = ok ? 3 : max(0, 4 - z.misto()); break; case 'souboj': case 'drag': med = z.misto() === 1 && ok ? 3 : 0; break;
      case 'casovka': med = ok ? 1 + (z.cas <= c[1]) + (z.cas <= c[2]) : 0; if (z.cas > c[0]) med = 0; break; case 'drift': case 'radar': med = (z.skore >= c[0]) + (z.skore >= c[1]) + (z.skore >= c[2]); break; case 'kuryr': med = ok ? 1 + (z.zbyva >= c[1]) + (z.zbyva >= c[2]) : 0; break; case 'unik': med = ok ? 3 : 0; } z.med = med; z.ok = med > 0; zp('konec', med); };
  z.konec = konec; if (def.typ === 'casovka') z.zbyva = def.limit = def.cile[0]; if (def.typ === 'drift') z.zbyva = def.limit = Math.round(delka / 11.5); z.cile = def.cile; return z;
}

/* ---- počítadlo driftu a kousků ---- */
export function skoreJizdy() { const s = { drift: 0, nas: 1, cas: 0, akt: 0, celkem: 0, ud: [] };
  s.krok = (c, dt) => { s.ud.length = 0; const b = abs(c.uhelS); if (c.drift && c.v > 8 && b > .14) { s.akt += c.v * b * dt * 26; s.cas = 0; s.trva = (s.trva || 0) + dt; const n = 1 + min(4, Math.floor(s.trva / 2.4) * .5); if (n > s.nas) { s.nas = n; s.ud.push(['nasobek', n]); } } else if (s.akt) { s.cas += dt; if (c.naraz > 6) { s.ud.push(['pokazeno', s.akt * s.nas]); nul(); } else if (s.cas > 1.15) { const v = Math.round(s.akt * s.nas); if (v > 60) { s.celkem += v; s.ud.push(['drift', v]); } nul(); } } return s.ud; };
  const nul = () => { s.akt = 0; s.nas = 1; s.trva = 0; s.cas = 0; }; s.nuluj = nul; s.uzavri = () => { const v = Math.round(s.akt * s.nas); if (v > 60) s.celkem += v; nul(); return v; }; return s; }

/* ---- policejní hlídka: jede po stopě hráče, zblízka přímo na něj ---- */
export function hlidka(m, W, st) { const c = vuz(st); c.stopa = 0; const inp = { plyn: 1, brzda: 0, rejd: 0, rucni: false, nitro: false, tah: 0 }; let vaz = 0; return { c, inp,
    postav(x, z, h) { Object.assign(c, { x, z, h, vx: 0, vz: 0, v: 0, y: 0, drift: 0, voda: 0 }); },
    krok(dt, h, stopa) { const d = hypot(h.x - c.x, h.z - c.z); let tx = h.x + h.vx * .35, tz = h.z + h.vz * .35; if (d > 26 && stopa.length > 2) { let nj = 1e9, ni = 0; for (let i = max(0, c.stopa - 2); i < stopa.length; i++) { const q = hypot(stopa[i][0] - c.x, stopa[i][1] - c.z); if (q < nj) { nj = q; ni = i; } if (i > c.stopa + 40) break; } c.stopa = ni; const q = stopa[min(stopa.length - 1, ni + 2 + Math.floor(c.v / 9))]; tx = q[0]; tz = q[1]; if (nj > 60) c.ztracen = (c.ztracen || 0) + dt; else c.ztracen = 0; } else c.stopa = max(0, stopa.length - 3);
      const u = uhel(atan2(tz - c.z, tx - c.x) - c.h); inp.rejd = mez(u * 2.6, -1, 1); const vt = abs(u) > .7 ? 11 : abs(u) > .35 ? 20 : 99; inp.plyn = c.v < vt ? 1 : 0; inp.brzda = c.v > vt + 4 ? 1 : 0; if (d < 9 && c.v > h.v + 5) { inp.plyn = 0; } if (c.v < 1.5) { vaz += dt; if (vaz > 1.3) { inp.plyn = 0; inp.brzda = 1; inp.rejd = -inp.rejd; if (vaz > 2.6) vaz = 0; } } else if (vaz <= 1.3) vaz = 0; krokVozu(c, inp, dt, W, { prokluz: 1.15 }); return d; } }; }
