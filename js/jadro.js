/* ===================== RS GARAGE – JÁDRO =====================
   Pomůcky, ukládání dat (prohlížeč + účet), výpočty cen a intervalů, společné prvky (listy, toast, kopírování). */
'use strict';

/* ---------- pomůcky ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number(n).toLocaleString('cs-CZ');
const cena = n => fmt(n) + ' Kč';
const cislo = v => { const d = String(v ?? '').replace(/[^\d]/g, ''); return d === '' ? null : +d; };
const dve = n => String(n).padStart(2, '0');
const dnes = () => { const d = new Date(); return d.getFullYear() + '-' + dve(d.getMonth() + 1) + '-' + dve(d.getDate()); };
const datum = iso => { if (!iso) return ''; const [y, m, d] = String(iso).split('-').map(Number); return d + '. ' + m + '. ' + y; };
const bezDia = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const noveId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const klon = o => JSON.parse(JSON.stringify(o));
function stab(o) { if (o === null || typeof o !== 'object') return JSON.stringify(o) || 'null'; if (Array.isArray(o)) return '[' + o.map(stab).join(',') + ']'; return '{' + Object.keys(o).sort().filter(k => o[k] !== undefined).map(k => JSON.stringify(k) + ':' + stab(o[k])).join(',') + '}'; }
const stejne = (a, b) => stab(a) === stab(b);
const sklon = (n, a, b, c) => n === 1 ? a : n >= 2 && n <= 4 ? b : c;   // 1 díl, 2 díly, 5 dílů

/* ---------- úložiště v prohlížeči ---------- */
const LS = {
  get(k, d) { try { const v = localStorage.getItem('rsg2.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('rsg2.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem('rsg2.' + k); } catch (e) { } }
};

/* ---------- data appky ----------
   D = dokumenty (vůz, výběr variant, seznam, vlastní ceny, balíčky, fotky), H = historie servisů (id → záznam).
   Stejné dokumenty se ukládají do účtu, takže jsou stejné na mobilu i PC. */
const ZAKLAD = ['car', 'sel', 'list', 'shop', 'bun', 'fot', 'zav'];
const VYCHOZI = {
  car: () => ({ vin: VUZ.vin, pr: VUZ.pr, motor: VUZ.motor, odo: null, odoD: null }),
  sel: () => ({}), zav: () => ({}), list: () => ({ items: [] }), shop: () => ({}), bun: () => ({}), fot: () => ({ slots: {}, dily: {} })
};
function norm(k, v) {
  const o = Object.assign(VYCHOZI[k](), v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  if (k === 'list') o.items = (Array.isArray(o.items) ? o.items : []).filter(x => x && x.n).map(x => Object.assign({ st: 0, note: '', kc: null, oe: '' }, x));
  if (k === 'fot') { o.slots = o.slots || {}; o.dily = o.dily || {}; }
  return o;
}
const D = {}; ZAKLAD.forEach(k => { D[k] = norm(k, LS.get('d.' + k, null)); });
let H = LS.get('h', {}); if (!H || typeof H !== 'object' || Array.isArray(H)) H = {};
let FL = Object.assign({ slots: {}, dily: {} }, LS.get('fotL', {}));   // fotky uložené jen v tomhle prohlížeči
const U = Object.assign({ cat: -1, tip: false }, LS.get('ui', {}));
const ulozUI = () => LS.set('ui', U);

/* ---------- synchronizace s účtem ---------- */
const Sync = { stav: 'local', col: null, ready: false, dirty: LS.get('dirty', {}), ver: {}, casy: {}, bezi: {}, chyba: '' };
const STAV_TXT = { local: 'Data jsou uložená jen v tomhle prohlížeči', spoj: 'Připojuji se k účtu…', ok: 'Data jsou uložená v účtu a stejná na všech zařízeních', ceka: 'Účet se zatím neozval – změny se ukládají sem a odešlou se později', err: 'Ukládání do účtu teď nejde – změny zůstávají v tomhle prohlížeči' };
function nastavSync(s, chyba) { Sync.stav = s; Sync.chyba = chyba || ''; $$('[data-sync]').forEach(kresliSync); }
function kresliSync(el) { el.className = 'sync ' + Sync.stav; el.innerHTML = ui(Sync.stav === 'ok' ? 'mrakOk' : Sync.stav === 'local' || Sync.stav === 'err' ? 'mrakNe' : 'mrak') + '<span>' + esc(STAV_TXT[Sync.stav]) + '</span>'; }
const dokument = k => k.startsWith('h_') ? H[k.slice(2)] : D[k];
function spinave(k, smazat) {
  Sync.dirty[k] = smazat ? 'del' : 1; Sync.ver[k] = (Sync.ver[k] || 0) + 1; LS.set('dirty', Sync.dirty);
  if (Sync.ready) naplanuj(k);
}
function naplanuj(k, za) { clearTimeout(Sync.casy[k]); Sync.casy[k] = setTimeout(() => odesli(k), za || 700); }
async function odesli(k, znovu) {
  if (!Sync.ready || !Sync.dirty[k]) return;
  if (Sync.bezi[k]) { naplanuj(k, 400); return; }
  Sync.bezi[k] = 1; const v0 = Sync.ver[k] || 0, co = Sync.dirty[k];
  try {
    const ref = Sync.col.doc(k), d = dokument(k);
    if (co === 'del' || !d) await ref.delete(); else await ref.set(klon(d));
    if ((Sync.ver[k] || 0) === v0) { delete Sync.dirty[k]; LS.set('dirty', Sync.dirty); } else naplanuj(k);
    if (Sync.stav !== 'ok') nastavSync('ok');
  } catch (e) {
    const kod = e && e.code;
    if (kod === 'unavailable' && !znovu) { Sync.bezi[k] = 0; setTimeout(() => odesli(k, true), 1500 + Math.random() * 1500); return; }
    nastavSync('err', kod === 'quota_exceeded' ? 'Úložiště účtu je plné.' : '');
  } finally { Sync.bezi[k] = 0; }
}
function zeSnimku(snap) {
  const zCache = !!(snap.metadata && snap.metadata.fromCache), videt = new Set(); let zmena = false, zmenaH = false;
  snap.docs.forEach(d => {
    const k = d.id; videt.add(k); if (Sync.dirty[k]) return;
    const data = d.data(); if (!data) return;
    if (k.startsWith('h_')) { const id = k.slice(2); if (!stejne(H[id], data)) { H[id] = klon(data); zmenaH = true; } }
    else if (ZAKLAD.includes(k)) { const n = norm(k, klon(data)); if (!stejne(D[k], n)) { D[k] = n; LS.set('d.' + k, n); zmena = true; } }
  });
  if (!zCache) {
    for (const id in H) if (!videt.has('h_' + id) && !Sync.dirty['h_' + id]) { delete H[id]; zmenaH = true; }   // smazáno na jiném zařízení
    if (!Sync.ready) { Sync.ready = true; clearTimeout(Sync.limit); Object.keys(Sync.dirty).forEach(k => naplanuj(k, 50)); }
    nastavSync('ok');
  }
  if (zmenaH) LS.set('h', H);
  if (zmena || zmenaH) prekresliPozdeji();
}
async function spustSync() {
  if (!window.claude || typeof claude.use !== 'function') return;
  nastavSync('spoj');
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = db && user ? await user.id() : null;
    if (!id) { nastavSync('local'); return; }
    Sync.col = db.collection('data/users/' + id);
    Sync.limit = setTimeout(() => { if (!Sync.ready) nastavSync('ceka'); }, 10000);
    Sync.col.onSnapshot(zeSnimku, () => { clearTimeout(Sync.limit); Sync.ready = false; nastavSync('err'); });
  } catch (e) { nastavSync('local'); }
}
const schopnost = n => { try { return window.claude && typeof claude.use === 'function' ? Promise.resolve(claude.use(n)).catch(() => null) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } };

/* sdílení: appka si kreslí vlastní řádek „Sdílet appku“ (lištu Claude nahoře nemá) */
let sdileni = null, sdileniCtl = null;
async function spustSdileni() {
  const u = await schopnost('ui'); if (!u || typeof u.share !== 'function') return;
  try { sdileniCtl = await u.share({ change(st) { const bylo = !!sdileni; sdileni = st || null; if (bylo !== !!sdileni && pohled === 'vuz') prekresliPozdeji(); } }); } catch (e) { }
}

/* uložení změny: nejdřív do prohlížeče, pak (když to jde) do účtu */
function uloz(k) { LS.set('d.' + k, D[k]); spinave(k); }
function ulozH(id) { LS.set('h', H); spinave('h_' + id, !H[id]); }

/* ---------- díly, varianty, ceny ---------- */
const vyber = a => { const i = D.sel[a.id] | 0; return i >= 0 && i < a.v.length ? i : 0; };
const jeCislo = s => !/^(dle |služba|v sadě|cca |1 l|náhrada|pro |kit )/i.test(s || '');
const VAG = /\b([0-9][A-Z0-9]{2}\s?[0-9]{3}\s?[0-9]{3}(?:\s?[A-Z]{1,3})?)\b/;
/* co se dá poslat do vyhledávání: přesné číslo dílu, nebo značka + OE číslo originálu */
function hledani(a, v) {
  const s = v.oe || '';
  if (/^(dle VIN|dle PR|služba|v sadě|cca |1 l|dle rozměru|dle dél)/i.test(s)) return null;
  const m = s.match(VAG), znacka = v.n.replace(/\s*\(.*\)$/, '').replace(/\s[–-]\s.*$/, '').split(' / ')[0];
  if (/^(dle OE|náhrada|kit |pro )/i.test(s)) return m ? { q: znacka + ' ' + m[1].replace(/\s/g, ''), oe: m[1], odkaz: true } : null;
  const c = s.replace(/\s*\(.*\)$/, '').split(' / ')[0].trim();
  return { q: m && m.index === 0 ? c.replace(/\s/g, '') : c, oe: c, odkaz: false };
}
const urlZbozi = q => 'https://www.zbozi.cz/hledani/?q=' + encodeURIComponent(q);
const urlObchod = (dom, q) => dom === 'skoda-dily.cz' ? 'https://www.skoda-dily.cz/nahradni-dily/octavia-3/' + encodeURIComponent(q) + '.html' : 'https://www.google.com/search?q=' + encodeURIComponent('site:' + dom + ' ' + q);
const URL_7ZAP = 'https://7zap.com/en/garage/';
// ETKA (webautocats.com, katalog Octavia 2018–2021): přesná podskupina (6 číslic), jinak hlavní skupina (2 číslice)
const ETKA = { rozvody: '109070', drazkovy: '903055', lambda: '906010', spojka: '105060', pbrzdy: '615025', pdes: '615025', cepy: '615025', zbrzdy: '615062', trmeny: '615062', tlumice: '411005', ramena: '40', stab: '411005', loziska: '40',
  dpfjed: '253063', dpfsen: '906015', egr: '131050', koncovky: '253097', olej: '115060', vzduch: '01', palivo: '127010', kabina: '819040', brzdkap: '20',
  chladic: '11', termostat: '11', ventilator: '11', pumpa: '11', kondenzator: '260040', kompresor: '260020', baterie: '18', alternator: '903000', starter: '911010', zhaveni: '01', zhaveniS: '01', pdc: '19',
  svetla: '941020', svetlaP: '941020', mlhovky: '19', zadsvL: '945000', zadsvV: '945000', brzd3: '19', spz: '19', narpred: '25', narzad: '24', maska: '25', blatnik: '25', kapota: '25', dvere: '37', patedvere: '24', zrcatko: '37', spoiler: '24', podbehy: '807050', lapace: '25', krytmotor: '38',
  celni: '39', zadnisklo: '39', bocni: '39', sterace: '39', sterz: '39', tesneni: '37', pneu: '31', koberce: '15', mrizkufr: '15' };
/* pozice z originálního schématu ETKA: [pozice, název, číslo dílu] – jen kde jsou čísla přečtená z ETKA */
const ETKA_POZ = {};
/* přední brzda, ETKA 615-025 (PR 1ZA) – přečteno z webautocats.com 14. 12. 2026 */
ETKA_POZ.pbrzdy = ETKA_POZ.pdes = ETKA_POZ.cepy = [["1", "Těleso třmenu levé / pravé", "8V0 615 123 A / 124 A"], ["2", "Krytka ventilu", "4H0 611 483"], ["3", "Odvzdušňovací ventil", "1K0 615 273 B"], ["4", "Šroub držáku M14×1,5×55", "N 910 849 01"], ["5", "Sada těsnění třmenu", "5Q0 698 471"], ["6", "Držák třmenu levý / pravý", "8V0 615 125 A / 126 A"], ["7", "Sada manžet vodicích čepů", "7N0 698 647 A"], ["8", "Šroub M8×22 samojistný", "WHT 003 250"], ["10", "Sada destiček s čidlem", "5Q0 698 151 F"], ["11", "Kontakt čidla opotřebení", "8V0 615 437"], ["12", "Brzdový kotouč 312×25", "5Q0 615 301 F"], ["13", "Šroub kotouče M6×16", "N 106 483 01"], ["14", "Kryt kotouče levý / pravý", "5Q0 615 311 G / 312 G"], ["15", "Šroub krytu M6×12", "WHT 005 227"], ["16", "Tuhá mazací pasta 100 g", "G 000 650"], ["17", "Lithiový mazací tuk 180 g", "G 052 150 A2"]];
/* zadní brzda, ETKA 615-062 (PR 1KT – kotouč 272×10, červené třmeny) – přečteno 14. 12. 2026 */
ETKA_POZ.zbrzdy = ETKA_POZ.trmeny = [["1", "Těleso třmenu levé / pravé (červené)", "5Q0 615 423 C / 424 C"], ["2", "Držák třmenu levý / pravý", "5Q0 615 425 B / 426 B"], ["3", "Šroub M8×22 samojistný", "N 010 241 24"], ["4", "Odvzdušňovací ventil", "1K0 615 273 C"], ["5", "Krytka ventilu", "4H0 611 483"], ["7", "Brzdový kotouč 272×10", "5Q0 615 601 D"], ["8", "Kryt kotouče levý / pravý", "5Q0 615 611 R / 612 R"], ["10", "Sada destiček", "5Q0 698 451 AL"], ["11", "Sada manžet vodicích čepů (TRW)", "5Q0 698 470 A"], ["12", "Sada těsnění třmenu", "8D0 698 671"], ["14", "Šroub krytu M6×12", "WHT 005 227"], ["15", "Šroub kotouče M6×16", "N 106 483 01"], ["16", "Šroub držáku M12×1,5×65", "N 911 689 01"], ["17", "Pružina páky ruční brzdy L / P", "1K0 615 295 / 296"]];
const urlEtka = id => 'https://webautocats.com/etka/skoda/oct/805/' + (ETKA[id] || '');
const urlGoogle = q => 'https://www.google.com/search?q=' + encodeURIComponent(q);
const klicObchodu = dom => dom.split('.')[0];
function cenaVar(a, i) {
  const m = D.shop[a.id + ':' + i]; let best = null, kde = '';
  if (m) for (const s in m) { const p = m[s] && m[s].p; if (p != null && (best == null || p < best)) { best = p; kde = s; } }
  return best != null ? { kc: best, moje: true, kde } : { kc: a.v[i].kc, moje: false, kde: '' };
}
function polozkaBalicku(x) {
  if (!x.ref) return x;
  const r = ASM[x.ref]; if (!r) return { n: x.ref, oe: '', kc: null };
  const i = vyber(r), v = r.v[i];
  return { n: r.n + ' – ' + v.n, oe: v.oe, kc: cenaVar(r, i).kc, ref: x.ref, on: x.on };
}
const balicekVyber = a => { const u = D.bun[a.id]; return a.bundle.map((x, i) => u && u[i] != null ? !!u[i] : !!x.on); };
const vSeznamu = id => D.list.items.find(x => x.asm === id && !x.sub);
function doSeznamu(a) {
  const i = vyber(a), v = a.v[i], c = cenaVar(a, i);
  const nazevObchodu = c.kde ? (OBCHODY.find(o => klicObchodu(o[1]) === c.kde) || [c.kde])[0] : '';
  D.list.items = D.list.items.filter(x => x.asm !== a.id);
  D.list.items.push({ asm: a.id, n: a.n + ' – ' + v.n, oe: v.oe, kc: c.kc, note: nazevObchodu, st: 0 });
  const on = balicekVyber(a);
  a.bundle.forEach((x, k) => { if (on[k]) { const b = polozkaBalicku(x); D.list.items.push({ asm: a.id, n: b.n, oe: b.oe, kc: b.kc, note: '', st: 0, sub: 1 }); } });
  uloz('list');
}
function zeSeznamu(id) { D.list.items = D.list.items.filter(x => x.asm !== id); uloz('list'); }
const soucetSeznamu = () => { const L = D.list.items, ot = L.filter(x => x.st < 2); return { n: ot.length, kc: ot.reduce((s, x) => s + (x.kc || 0), 0), vse: L.reduce((s, x) => s + (x.kc || 0), 0), bez: L.filter(x => x.kc == null).length, hotovo: L.filter(x => x.st === 3).length }; };

/* ---------- historie servisů a intervaly ---------- */
/* záznam bez data (převod ze staré appky, kde byl jen nájezd) má d = '' a řadí se na konec */
const historie = () => Object.values(H).filter(r => r && Array.isArray(r.items)).sort((a, b) => (a.d || '') < (b.d || '') ? 1 : (a.d || '') > (b.d || '') ? -1 : (b.km || 0) - (a.km || 0));
/* novější z dvou záznamů: když oba mají nájezd, rozhodují kilometry, když oba datum, datum; jinak vyhraje ten s údajem, podle kterého se interval hlídá */
function novejsi(a, b, kmPrvni) {
  if (!b) return true;
  if (a.km != null && b.km != null && a.km !== b.km) return a.km > b.km;
  if (a.d && b.d && a.d !== b.d) return a.d > b.d;
  if (a.d && b.d) return (a.km || 0) > (b.km || 0);
  if (kmPrvni) return a.km != null && b.km == null ? true : a.km == null && b.km != null ? false : (a.d || '') > (b.d || '');
  return a.d && !b.d ? true : !a.d && b.d ? false : (a.km || 0) > (b.km || 0);
}
function posledni(ids, kmPrvni) { let best = null; for (const r of Object.values(H)) { if (!r || !r.items || !r.items.some(x => x.id && ids.includes(x.id))) continue; if (novejsi(r, best, kmPrvni)) best = r; } return best; }
/* vlastní interval (např. rozvody po 150 000 km místo 210 000) má přednost před výrobcem */
const ivEff = it => Object.assign({}, it, (D.car.iv || {})[it.id] || {});
const datumText = r => !r || !r.d ? '' : r.dp === 'm' ? +r.d.slice(5, 7) + '/' + r.d.slice(0, 4) : datum(r.d);
const mesRok = d => (d.getMonth() + 1) + '/' + d.getFullYear();
function stavIntervalu(it0) {
  const it = ivEff(it0), r = posledni([it.id], !!it.km), odo = D.car.odo; let uk = null, um = null, zbKm = null, kdy = null, zbMes = null;
  const dalsiKm = it.km && r && r.km != null ? r.km + it.km : null;
  if (it.km && r && r.km != null && odo != null) { zbKm = r.km + it.km - odo; uk = (odo - r.km) / it.km; }
  if (it.mo && r && r.d) { const d0 = new Date(r.d + 'T12:00:00'); kdy = new Date(d0); kdy.setMonth(kdy.getMonth() + it.mo); const ted = Date.now(); um = (ted - d0) / (kdy - d0); zbMes = (kdy - ted) / (30.44 * 864e5); }
  const znamo = uk !== null || um !== null, u = znamo ? Math.max(0, uk ?? 0, um ?? 0) : null, p = [];
  if (zbKm != null) p.push(zbKm < 0 ? 'přetaženo o ' + fmt(-zbKm) + ' km' : 'za ' + fmt(zbKm) + ' km');
  if (kdy) p.push((zbMes < 0 ? 'mělo být do ' : 'do ') + (kdy.getMonth() + 1) + '/' + kdy.getFullYear());
  let txt = p.join(' · ');
  if (!znamo) txt = !r ? 'zatím nezapsáno' : it.km && r.km != null && odo == null ? 'zadej aktuální nájezd' : it.km && r.km == null ? 'chybí nájezd výměny' : 'chybí datum výměny';
  return { r, u, uk, um, zbKm, zbMes, kdy, dalsiKm, c: !znamo ? 'na' : u >= 1 ? 'over' : u >= .8 ? 'soon' : 'ok', txt };
}
const STAV_SLOVO = { ok: 'v pořádku', soon: 'brzy', over: 'po termínu', na: 'nezapsáno' };
const intervalyPodleNutnosti = () => INTERVALY.map(it => ({ it: ivEff(it), s: stavIntervalu(it) })).sort((a, b) => (b.s.u ?? -1) - (a.s.u ?? -1));
const popisIntervalu = it => [it.km ? fmt(it.km) + ' km' : '', it.mo ? (it.mo % 12 === 0 ? it.mo / 12 + ' ' + sklon(it.mo / 12, 'rok', 'roky', 'let') : it.mo + ' měs.') : ''].filter(Boolean).join(' / ');
function zapisServis(rec) {
  const id = rec.id || noveId(); H[id] = Object.assign({}, rec, { id }); ulozH(id);
  if (rec.km != null && (D.car.odo == null || rec.km > D.car.odo)) { D.car.odo = rec.km; D.car.odoD = rec.d || dnes(); uloz('car'); }
  return id;
}
function smazServis(id) { const r = H[id]; delete H[id]; ulozH(id); return r; }
function nastavNajezd(km) { D.car.odo = km; D.car.odoD = km == null ? null : dnes(); uloz('car'); }

/* ---------- fotky ---------- */
const bezpecnyObr = u => typeof u === 'string' && /^(data:image\/|blob:|\/_blob\/|assets\/)/.test(u) ? u : null;
const fotoSlotu = i => bezpecnyObr(D.fot.slots[i]) || bezpecnyObr(FL.slots[i]) || FOTKY[i].def;
const vlastniSlot = i => !!(bezpecnyObr(D.fot.slots[i]) || bezpecnyObr(FL.slots[i]));
const fotoDilu = id => bezpecnyObr(D.fot.dily[id]) || bezpecnyObr(FL.dily[id]) || null;
function zmensi(file, W, H2, vypln) {
  return new Promise((ok, ne) => {
    const im = new Image(), url = URL.createObjectURL(file);
    im.onload = () => {
      let w, h, c = document.createElement('canvas'), x = c.getContext('2d');
      if (vypln) { c.width = W; c.height = H2; const s = Math.max(W / im.width, H2 / im.height); x.drawImage(im, (W - im.width * s) / 2, (H2 - im.height * s) / 2, im.width * s, im.height * s); }
      else { const s = Math.min(1, W / Math.max(im.width, im.height)); w = Math.round(im.width * s); h = Math.round(im.height * s); c.width = w; c.height = h; x.drawImage(im, 0, 0, w, h); }
      URL.revokeObjectURL(url);
      const data = c.toDataURL('image/jpeg', .82); c.toBlob(b => ok({ blob: b, data }), 'image/jpeg', .82);
    };
    im.onerror = () => { URL.revokeObjectURL(url); ne(new Error('obrazek')); }; im.src = url;
  });
}
/* fotku zkusí nahrát do účtu (pak je vidět všude); když to nejde, zůstane v tomhle prohlížeči */
async function ulozFoto(kam, klic, o) {
  const assets = await Promise.race([schopnost('assets'), new Promise(r => setTimeout(() => r(null), 4000))]);
  if (assets && o.blob) { try { const r = await assets.upload(o.blob); const url = r && (r.url || (r.id && '/_blob/' + r.id)); if (url) { delete FL[kam][klic]; LS.set('fotL', FL); D.fot[kam][klic] = url; uloz('fot'); return 'ucet'; } } catch (e) { } }
  const stare = FL[kam][klic]; FL[kam][klic] = o.data;
  if (!LS.set('fotL', FL)) { if (stare) FL[kam][klic] = stare; else delete FL[kam][klic]; return null; }
  return 'tady';
}
function smazFoto(kam, klic) {
  const u = D.fot[kam][klic];
  if (u) { delete D.fot[kam][klic]; uloz('fot'); const m = /^\/_blob\/(.+)$/.exec(u); if (m) schopnost('assets').then(a => a && a.delete && a.delete(m[1])).catch(() => { }); }
  if (FL[kam][klic]) { delete FL[kam][klic]; LS.set('fotL', FL); }
}
function vyberFoto(kam, klic, rozmer, hotovo) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    try { const o = await zmensi(f, rozmer[0], rozmer[1], rozmer[2]); const kde = await ulozFoto(kam, klic, o); if (!kde) { toast('Fotka se nevešla do paměti prohlížeče'); return; } toast(kde === 'ucet' ? 'Fotka uložena' : 'Fotka uložena v tomhle prohlížeči'); hotovo && hotovo(); }
    catch (e) { toast('Fotku se nepodařilo načíst'); }
  };
  inp.click();
}

/* ---------- záloha ---------- */
function zalohaText() { return JSON.stringify({ app: 'rs-garage', verze: 2, ulozeno: new Date().toISOString(), docs: D, hist: H, fotL: FL }); }
/* přijme novou zálohu i data ze staré appky (klíče rsg.car, rsg.recs, rsg.list, rsg.shopP, …) */
function nactiZalohu(text) {
  let o; try { o = JSON.parse(text); } catch (e) { return 'Tohle není platná záloha (nejde přečíst).'; }
  if (!o || typeof o !== 'object') return 'Tohle není platná záloha.';
  let docs = null, hist = null, fl = null;
  if (o.app === 'rs-garage' && o.docs) { docs = o.docs; hist = o.hist || {}; fl = o.fotL || null; }
  else {
    const stare = {}; let n = 0;
    for (const k in o) { const m = /^(?:rsg\.)?(car|sel|list|recs|shopP|bun|photos|img)$/.exec(k); if (!m) continue; let v = o[k]; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { continue; } } stare[m[1]] = v; n++; }
    if (!n) return 'V souboru nejsou data RS GARAGE.';
    docs = {}; hist = {}; fl = { slots: {}, dily: {} };
    if (stare.car) docs.car = { vin: stare.car.vin, pr: stare.car.pr === '1LG, 1KU' ? VUZ.pr : stare.car.pr, motor: stare.car.motor, odo: stare.car.odo ?? null, odoD: null };
    if (stare.sel) docs.sel = stare.sel;
    if (Array.isArray(stare.list)) docs.list = { items: stare.list.map(x => ({ asm: x.asm, n: x.n, oe: x.oe || '', kc: x.kc ?? null, note: x.note || '', st: x.st ?? (x.done ? 2 : 0), ...(x.sub ? { sub: 1 } : {}) })) };
    if (stare.bun) docs.bun = stare.bun;
    if (stare.shopP) { docs.shop = {}; for (const k in stare.shopP) { const m = {}; for (const jm in stare.shopP[k]) { const ob = OBCHODY.find(x => x[0] === jm); const p = stare.shopP[k][jm]; if (ob && p != null) m[klicObchodu(ob[1])] = { p, d: null }; } if (Object.keys(m).length) docs.shop[k] = m; } }
    if (stare.recs) for (const id in stare.recs) { const r = stare.recs[id] || {}; if (!r.d && r.km == null) continue; const it = INTERVALY.find(x => x.id === id), a = ASM[id]; const rid = 'st_' + id; hist[rid] = { id: rid, d: r.d || '', km: r.km ?? null, items: [{ t: it ? 'iv' : 'dil', id, n: it ? it.n : a ? a.n : id }], kc: null, kde: '', note: 'Převedeno ze staré appky' }; }
    if (stare.photos) for (const i in stare.photos) if (bezpecnyObr(stare.photos[i])) fl.slots[i] = stare.photos[i];
    if (stare.img) for (const i in stare.img) if (bezpecnyObr(stare.img[i])) fl.dily[i] = stare.img[i];
  }
  ZAKLAD.forEach(k => { if (docs[k]) { D[k] = norm(k, docs[k]); uloz(k); } });
  const stareId = Object.keys(H); H = {};
  for (const id in hist) { const r = hist[id]; if (r && Array.isArray(r.items)) H[id] = Object.assign({}, r, { id, d: r.d || '' }); }
  LS.set('h', H); new Set([...stareId, ...Object.keys(H)]).forEach(id => spinave('h_' + id, !H[id]));
  if (fl) { FL = Object.assign({ slots: {}, dily: {} }, fl); LS.set('fotL', FL); }
  return null;
}
function smazVse() {
  ZAKLAD.forEach(k => { D[k] = VYCHOZI[k](); uloz(k); });
  const ids = Object.keys(H); H = {}; LS.set('h', H); ids.forEach(id => spinave('h_' + id, true));
  FL = { slots: {}, dily: {} }; LS.set('fotL', FL);
}

/* ---------- toast ---------- */
let toastT = 0;
function toast(text, akce, fn) {
  const t = $('#toast'); clearTimeout(toastT);
  t.innerHTML = '<span>' + esc(text) + '</span>' + (akce ? '<button type="button">' + esc(akce) + '</button>' : '');
  if (akce) t.querySelector('button').onclick = () => { t.classList.remove('on'); fn(); };
  t.classList.add('on'); toastT = setTimeout(() => t.classList.remove('on'), akce ? 6000 : 2200);
}
function kopiruj(text, hlaska) {
  const zalozni = () => otevri('kopie', { nad: 'Kopírování', titul: 'Označ text a zkopíruj ho', telo: '<p class="note">Automatické kopírování tady nejde. Podrž prst na textu a dej Kopírovat.</p><textarea class="ta" rows="12" readonly id="kopie-ta"></textarea>', po: sh => { const ta = $('#kopie-ta', sh); ta.value = text; ta.focus(); ta.select(); } });
  try { navigator.clipboard.writeText(text).then(() => toast(hlaska || 'Zkopírováno'), zalozni); } catch (e) { zalozni(); }
}

/* ---------- listy (vysouvací panely) ---------- */
const zasobnik = [];
let posledniFokus = null;
function otevri(id, o) {
  let sh = $('#sh-' + id);
  if (!sh) {
    sh = document.createElement('aside'); sh.className = 'sheet'; sh.id = 'sh-' + id; sh.hidden = true;
    sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-labelledby', 'sh-' + id + '-t');
    sh.innerHTML = `<header class="sh-h"><div class="sh-tt"><small class="sh-o"></small><h2 id="sh-${id}-t" tabindex="-1"></h2></div><button type="button" class="ibtn sh-x" data-act="zavrit" aria-label="Zavřít">${ui('zavrit')}</button></header><div class="sh-b"></div><footer class="sh-f" hidden></footer>`;
    $('#listy').appendChild(sh);
  }
  sh.classList.toggle('velky', !!o.velky);
  $('.sh-o', sh).textContent = o.nad || ''; $('.sh-o', sh).hidden = !o.nad;
  $('h2', sh).textContent = o.titul || '';
  if (o.telo != null) $('.sh-b', sh).innerHTML = o.telo;
  const f = $('.sh-f', sh); f.hidden = !o.pata; if (o.pata != null) f.innerHTML = o.pata;
  const uz = zasobnik.findIndex(z => z.id === id); if (uz >= 0) zasobnik.splice(uz, 1); else if (!zasobnik.length) posledniFokus = document.activeElement;
  zasobnik.push({ id, sh, kresli: o.kresli || null, zavreno: o.zavreno || null });
  zasobnik.forEach((z, i) => { z.sh.style.zIndex = 41 + i; });
  sh.hidden = false; $('.sh-b', sh).scrollTop = 0;
  requestAnimationFrame(() => { sh.classList.add('on'); $('#scrim').classList.add('on'); });
  document.documentElement.classList.add('zamek');
  if (o.po) o.po(sh);
  if (!o.bezFokusu) setTimeout(() => { if (zasobnik.length && zasobnik[zasobnik.length - 1].sh === sh && !sh.contains(document.activeElement)) $('h2', sh).focus({ preventScroll: true }); }, 80);
  return sh;
}
const otevreny = id => zasobnik.some(z => z.id === id);
const listEl = id => { const z = zasobnik.find(x => x.id === id); return z ? z.sh : null; };
function zavri(id, tise) {
  const i = id ? zasobnik.findIndex(z => z.id === id) : zasobnik.length - 1; if (i < 0) return;
  const z = zasobnik.splice(i, 1)[0]; z.sh.classList.remove('on');
  setTimeout(() => { if (!otevreny(z.id)) z.sh.hidden = true; }, 280);
  if (!zasobnik.length) { $('#scrim').classList.remove('on'); document.documentElement.classList.remove('zamek'); if (posledniFokus && posledniFokus.focus) { try { posledniFokus.focus({ preventScroll: true }); } catch (e) { } } }
  if (z.zavreno && !tise) z.zavreno();
}
function prekresliListy() { zasobnik.forEach(z => { if (z.kresli) z.kresli(z.sh); }); }
document.addEventListener('keydown', e => {
  if (!zasobnik.length) return;
  const sh = zasobnik[zasobnik.length - 1].sh;
  if (e.key === 'Escape') { e.preventDefault(); AKCE.zavrit(); return; }
  if (e.key !== 'Tab') return;
  const f = $$('button,a[href],input,select,textarea,[tabindex="0"]', sh).filter(x => !x.disabled && x.offsetParent !== null); if (!f.length) return;
  const prvni = f[0], posl = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === prvni || !sh.contains(document.activeElement))) { e.preventDefault(); posl.focus(); }
  else if (!e.shiftKey && document.activeElement === posl) { e.preventDefault(); prvni.focus(); }
});

/* ---------- akce: jedno místo pro všechna kliknutí a změny ---------- */
const AKCE = {}, ZMENA = {}, VSTUP = {};
document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return; const f = AKCE[el.dataset.act]; if (f) f(el, e); });
document.addEventListener('change', e => { const el = e.target.closest('[data-ch]'); if (el && ZMENA[el.dataset.ch]) ZMENA[el.dataset.ch](el, e); });
document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && VSTUP[el.dataset.in]) VSTUP[el.dataset.in](el, e); });
AKCE.zavrit = () => { const z = zasobnik[zasobnik.length - 1]; if (!z) return; if (z.id === 'dil') zavriDil(); else zavri(); };

/* překreslení po změně dat z jiného zařízení – nikdy pod rukama při psaní */
let cekaKresleni = false;
function prekresliPozdeji() {
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { cekaKresleni = true; return; }
  prekresli();
}
document.addEventListener('focusout', () => { if (cekaKresleni) setTimeout(() => { const a = document.activeElement; if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { cekaKresleni = false; prekresli(); } }, 60); });
