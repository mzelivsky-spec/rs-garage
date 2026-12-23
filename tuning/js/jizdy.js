/* Spojka mezi garáží a městem: menu, načítání, uložený postup, přechody. */
import { ik } from './ikony.js';
import { menu } from './menu.js';
import { nactiHru, mesto, nactiMesto } from './hra.js';
import { hud } from './hud.js';
import * as K from './kariera.js';

/* o: { LS, sc, stav(): nastavení vozu, zv, pohledyZpet(), panel() } */
export function jizdy(o) {
  const { LS, sc, zv } = o; let kar = K.slozStav(LS.g('rst.kar', null)), hra = null, nacitam = false, doc = null, docM = null, poslT = 0, posledni = null, kreslic = null; zv.hl.hudba = kar.nast.hudba; zv.hl.efekty = kar.nast.efekty;
  const dom = null;
  const uloz = hned => { kar.t = Date.now(); LS.s('rst.kar', kar); if (doc && (hned || Date.now() - poslT > 25000)) { poslT = Date.now(); doc.set(JSON.parse(JSON.stringify(kar))).catch(() => {}); } };
  const tlac = document.createElement('button'); tlac.type = 'button'; tlac.id = 'vyjet'; tlac.className = 'tl'; tlac.innerHTML = ik('mesto') + 'Do města'; document.querySelector('#ovl').prepend(tlac);
  const odznak = () => { const n = K.ZPRAVY.filter(z => kar.zpr[z[0]] && !kar.cteno[z[0]]).length; tlac.dataset.n = n || ''; };
  const nac = document.createElement('div'); nac.id = 'nacti'; nac.hidden = true; nac.innerHTML = '<span>Nahazuju motor</span><div class="mer"><i></i></div>'; document.body.append(nac);
  const mn = menu({ stav: () => kar, uloz: () => uloz(), mesto, nactiMesto, kresliMapu: () => (kreslic ??= hra ? hra.H.vykresli : (h => { h.el.remove(); return h.vykresli; })(hud(mesto()))), domov: () => dom, kde: () => hra?.bezi ? { x: hra.hrac.x, z: hra.hrac.z, h: hra.hrac.h } : null, klik: () => { zv.odemkni(); zv.klik(); }, koupeno: () => { zv.cvak(); K.kontrola(kar).forEach(mn.oznam); uloz(true); }, nastaveno: k => { if (k === 'hudba' || k === 'efekty') zv.hlasitost(k, kar.nast[k]); if (hra?.bezi) { hra.H.el.dataset.riz = kar.nast.ovl; hra.H.el.classList.toggle('autoplyn', !!kar.nast.plyn); if (k === 'kval') sc.rezimKvality(kar.nast.kval); if (k === 'doba') hra.doba(kar.nast.doba); } uloz(); }, smazPostup: () => { const n = kar.nast; kar = K.NOVY(); kar.nast = n; if (hra) hra.nastav(kar, o.stav()); K.kontrola(kar); uloz(true); },
    volna: kde => jed(kde ? { kam: kde } : 'volna'), zavod: z => jed(z), znovu: () => jed(posledni), jede: () => hra?.Z, foto: () => hra.foto(1), doMenu: t => { ven(); mn.ote(t || 'zavody'); }, doGaraze: () => { ven(); mn.zavri(); mn.skryj(); odznak(); o.zpet(); }, pokracuj: s => { hra.pauza = false; if (s) hra.naSilnici(); } });
  const ven = () => { if (hra?.bezi) { hra.konec(); document.body.classList.remove('hra'); uloz(true); } };
  async function jed(co) { if (nacitam || !co) return; nacitam = true; posledni = co; zv.odemkni(); zv.hlasitost('hudba', kar.nast.hudba); try { nac.hidden = false; const mer = nac.querySelector('i'); mer.style.transform = 'scaleX(.02)'; await new Promise(r => setTimeout(r, 40)); if (!hra) hra = await nactiHru(sc, zv, { nast: kar.nast, uloz: () => uloz(), oznam: q => mn.oznam(q), vysledek: v => { mn.vysledek(v); uloz(true); }, pauza: () => mn.pauza(), pokracuj: () => { mn.skryj(); hra.pauza = false; }, chceZavod: z => { hra.pauza = true; mn.detail(z); cekej(); }, duch: id => LS.g('rst.duch3.' + id, null), ulozDucha: (id, d) => d && LS.s('rst.duch3.' + id, d), ohen: () => o.ohen?.(), kokpit: () => o.kokpit?.() || null, mereni: m => { if (m.sekund < 8) return; const L = [{ d: new Date().toISOString().slice(0, 16), co: posledni?.id || 'volna', ...m }, ...LS.g('rst.mer', [])].slice(0, 12); LS.s('rst.mer', L); docM?.set({ L: JSON.parse(JSON.stringify(L)) }).catch(() => {}); }, fotka: c => o.ulozFotku(c) }, p => mer.style.transform = `scaleX(${p})`);
      if (hra.bezi) hra.konec(); const S = o.stav(); hra.nastav(kar, S); hra.naNacteni = p => mer.style.transform = `scaleX(${.86 + p * .12})`; hra.H.el.classList.remove('konec'); document.body.classList.add('hra'); mn.zavri(); mn.skryj(); o.pryc(); sc.drz = 1; try { if (co.kam) posledni = 'volna'; await (co === 'volna' || co.kam ? hra.volna(co.kam) : hra.zavod(co)); await sc.preloz(hra.M.sc, hra.cam); } finally { sc.drz = 0; } } catch (e) { console.error(e); document.body.classList.remove('hra'); mn.ote('zavody'); } nac.hidden = true; nacitam = false; }
  /* detail otevřený z města: po zavření bez startu se jede dál */
  const cekej = () => { const t = setInterval(() => { if (!mn.vr.hidden) return; clearInterval(t); if (hra?.bezi && hra.pauza && !nacitam) hra.pauza = false; }, 120); };
  tlac.addEventListener('click', () => { zv.odemkni(); zv.klik(); o.pryc(); K.kontrola(kar).forEach(q => { if (q[0] !== 'zprava') mn.oznam(q); }); uloz(); mn.ote(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !hra?.bezi && mn.je) { if (!mn.vr.hidden) mn.skryj(); else { mn.zavri(); odznak(); o.zpet(); } } });
  addEventListener('pagehide', () => uloz(true)); K.denni(kar); K.kontrola(kar); odznak();
  return { get kar() { return kar; }, get hra() { return hra; }, mn, jed, K, uloz, stat(k, v = 1, max) { kar.stat[k] = max ? Math.max(kar.stat[k] || 0, v) : (kar.stat[k] || 0) + v; K.kontrola(kar).forEach(mn.oznam); uloz(); }, odemceno: (s, k) => K.odemceno(kar, s, k),
    /* postup z účtu: vyhrává ten, kde je najeto víc */
    ucet(d, data, m) { doc = d; docM = m; if (data && K.vaha(data) > K.vaha(kar)) { const n = kar.nast; kar = K.slozStav(data); kar.nast = n; if (hra) hra.nastav(kar, o.stav()); LS.s('rst.kar', kar); odznak(); mn.kresli(); } else if (!data || K.vaha(kar) > K.vaha(data)) uloz(true); } };
}
