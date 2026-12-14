/* ===================== RS GARAGE – PŘÍRUČKA =====================
   Všechno o voze bez internetu: známé závady a svolávací akce (zavady.js), rejstřík elektroschémat s překladem
   (elektro.js, načte se až při potřebě) a pojistky. Samotné PDF se schématy si majitel jednou načte z telefonu;
   uloží se jen v tomhle zařízení (IndexedDB) a appka ho otevře přímo na správné straně se zvýrazněnou součástkou. */
'use strict';

const ZAV_Z = { 3: ['over', 'Vážné'], 2: ['soon', 'Střední'], 1: ['drob', 'Drobnost'], 0: ['prev', 'Prevence'], 9: ['akce', 'Svolávací akce'] };
const ZAV_STAV = { sleduji: 'Sleduji', ok: 'Vyřešeno', ne: 'Netýká se' };
const URL_SVOLAVACKY = 'https://recallactions.skoda-auto.com/260/cs-CZ';
const VYROBA = [['?', 'Nevím'], ['2017-02', 'Do 4/2017'], ['2017-05', '5–10/2017'], ['2017-11', 'Od 11/2017']];
const M = { tab: LS.get('m.tab', 'zav'), filtr: 'vse', otv: null, q: '' };
const zavStav = id => (D.zav && D.zav[id]) || '';
const ZAV = {}; ZAVADY.forEach(z => { ZAV[z.id] = z; });

/* ---------- elektro: data se načtou až při potřebě ---------- */
let EL = null, elSlib = null;
function nactiElektro() {
  if (EL) return Promise.resolve(EL);
  if (elSlib) return elSlib;
  elSlib = new Promise((ok, ne) => {
    const s = document.createElement('script'); s.src = 'js/elektro.js';
    s.onload = () => {
      const E = window.ELEKTRO || (typeof ELEKTRO !== 'undefined' ? ELEKTRO : null); if (!E) { ne(new Error('data')); return; }
      E.cp = E.c.map(() => []);   // součástka → strany
      for (const p in E.p) E.p[p][3].forEach(i => { E.cp[i].push(+p); });
      E.sys = {}; E.s.forEach(s => { s.v.forEach(v => { E.sys[v.no] = s; }); });
      E.k = E.c.map(c => bezDia(c[0] + ' ' + c[1] + ' ' + c[2]));
      EL = E; ok(E);
    };
    s.onerror = () => { elSlib = null; ne(new Error('sit')); };
    document.head.appendChild(s);
  });
  return elSlib;
}
const vyroba = () => LS.get('m.vyroba', '?');
/* správná verze schématu podle data výroby (bez data: nejnovější) */
function verze(s) { const d = vyroba(); const ok = s.v.filter(v => d === '?' || v.od <= d); return (ok.length ? ok : s.v)[ok.length ? ok.length - 1 : 0] || s.v[s.v.length - 1]; }
function povoleneStrany() { const set = new Set(); EL.s.forEach(s => verze(s).pg.forEach(p => set.add(p))); return set; }
const stranaInfo = p => EL && EL.p[p] ? { no: EL.p[p][0], sub: EL.p[p][1], t: EL.p[p][2], c: EL.p[p][3], f: EL.p[p][4], s: EL.sys[EL.p[p][0]] } : null;

/* ---------- hledání ---------- */
function zavHledej(q) {
  const k = bezDia(q).trim(); if (k.length < 2) return [];
  const slova = k.split(/\s+/).filter(Boolean), K = kl(k);
  return ZAVADY.map(z => {
    if (K.length >= 4 && z.dtc.some(d => kl(d).startsWith(K))) return { z, sc: 100, proc: 'Kód ' + z.dtc.find(d => kl(d).startsWith(K)) };
    const t = bezDia(z.n); if (slova.every(w => t.includes(w))) return { z, sc: 80 };
    const pr = z.pr.find(x => slova.every(w => bezDia(x).includes(w))); if (pr) return { z, sc: 70, proc: 'Příznak: ' + pr };
    if (slova.every(w => bezDia([z.pri, z.res.join(' '), ZAV_SK[z.sk], z.dily.map(id => ASM[id] ? ASM[id].n : '').join(' ')].join(' ')).includes(w))) return { z, sc: 40 };
    return null;
  }).filter(Boolean).sort((a, b) => b.sc - a.sc);
}
function elHledej(q) {
  if (!EL) return { c: [], f: [], s: [] };
  const k = bezDia(q).trim(); if (k.length < 2) return { c: [], f: [], s: [] };
  const slova = k.split(/\s+/), K = k.replace(/\s+/g, ''), pov = povoleneStrany(), out = new Map();
  EL.c.forEach((c, i) => {
    const kod = bezDia(c[0]); let sc = 0;
    if (kod === K) sc = 100; else if (K.length >= 2 && /\d/.test(K) && kod.startsWith(K)) sc = 70; else if (k.length >= 3 && slova.every(w => EL.k[i].includes(w))) sc = 50;
    if (!sc) return;
    const pg = EL.cp[i].filter(p => pov.has(p)); if (!pg.length) return;
    const key = c[0] + '|' + c[1], o = out.get(key);
    if (o) { pg.forEach(p => { if (!o.pg.includes(p)) o.pg.push(p); }); } else out.set(key, { i, c, pg: pg.slice(), sc });
  });
  const c = [...out.values()].sort((a, b) => b.sc - a.sc || a.c[0].localeCompare(b.c[0])).slice(0, 30);
  const f = Object.keys(EL.f).filter(x => bezDia(x) === K || (K.length >= 3 && bezDia(x).startsWith(K) && /^s[abc]\d/.test(K)));
  const s = EL.s.filter(x => k.length >= 3 && slova.every(w => bezDia(x.n).includes(w)));
  return { c, f, s };
}

/* ---------- vykreslení příručky ---------- */
function kresliPrirucku() {
  const box = $('#m-in'); if (!box) return;
  const q = M.q.trim();
  $('#mq-x').hidden = !q;
  if (q) { box.innerHTML = vysledkyHTML(q); if (!EL) nactiElektro().then(() => { if (M.q.trim() === q && pohled === 'manual') kresliPrirucku(); }).catch(() => { }); return; }
  const taby = `<div class="taby m-taby" role="tablist" aria-label="Části příručky">${[['zav', 'Závady'], ['el', 'Schémata'], ['poj', 'Pojistky']].map(([t, n]) => `<button type="button" role="tab" id="mt-${t}" data-act="mTab" data-t="${t}" aria-selected="${M.tab === t}" tabindex="${M.tab === t ? 0 : -1}">${n}</button>`).join('')}</div>`;
  box.innerHTML = taby + `<div role="tabpanel" aria-labelledby="mt-${M.tab}" id="m-panel">${M.tab === 'zav' ? zavadyHTML() : M.tab === 'el' ? elektroHTML() : pojistkyHTML()}</div>`;
  if ((M.tab === 'el' || M.tab === 'poj') && !EL) nactiElektro().then(() => { if (pohled === 'manual') kresliPrirucku(); }).catch(() => { const p = $('#m-panel'); if (p) p.innerHTML = '<p class="prazdno">Rejstřík schémat se nepodařilo načíst. Zkus to znovu.</p>'; });
  if (M.tab === 'el') pdfZjisti();
}
const tecka = z => `<i class="zv-t ${ZAV_Z[z][0]}" aria-hidden="true"></i>`;
function zavRadek(z, proc) {
  const st = zavStav(z.id);
  return `<li><button type="button" class="zv-r" data-act="zav" data-id="${z.id}">${tecka(z.z)}<span class="zv-x"><b>${esc(z.n)}</b><small>${esc(proc || (ZAV_Z[z.z][1] + (z.km ? ' · ' + z.km : '')))}</small></span>${st ? `<span class="zv-st ${st}">${ZAV_STAV[st]}</span>` : ''}${ui('dal')}</button></li>`;
}
function zavadyHTML() {
  const F = { vse: () => true, vazne: z => z.z >= 2 && z.z < 9, akce: z => z.z === 9, moje: z => !!zavStav(z.id) && zavStav(z.id) !== 'ne' };
  const pocet = k => ZAVADY.filter(F[k]).length;
  let h = `<p class="note m-uvod">Nejčastější závady a průšvihy Octavie III RS 2.0 TDI (CUNA, manuál) z dílen, fór a servisních bulletinů. U každé najdeš příznaky, co dělat, díly a zdroje.</p>
  <div class="m-filtr" role="group" aria-label="Filtr">${[['vse', 'Vše'], ['vazne', 'Vážné'], ['akce', 'Svolávací akce'], ['moje', 'Moje']].map(([k, n]) => `<button type="button" class="cip" data-act="mFiltr" data-f="${k}" aria-pressed="${M.filtr === k}">${n}<small>${pocet(k)}</small></button>`).join('')}</div>`;
  const vyb = ZAVADY.filter(F[M.filtr]);
  if (!vyb.length) return h + `<p class="prazdno">${M.filtr === 'moje' ? 'Zatím nic nesleduješ. U závady dej Sleduji nebo Vyřešeno a objeví se tady.' : 'Nic.'}</p>`;
  ZAV_SK.forEach((n, i) => {
    const zz = vyb.filter(z => z.sk === i).sort((a, b) => (b.z % 9) - (a.z % 9)); if (!zz.length) return;
    h += `<section class="blok"><div class="blok-h"><h2>${esc(n)}</h2><span class="souhrn">${zz.length}</span></div><ul class="zv-l">${zz.map(z => zavRadek(z)).join('')}</ul>${i === 7 ? `<p class="note m-akce">Jestli se akce týká tvého auta, řekne jen Škoda podle VIN. <button type="button" class="lnk" data-act="mVin">Ověřit VIN u Škody${ui('ven')}</button></p>` : ''}</section>`;
  });
  return h;
}
function elektroHTML() {
  const pdf = pdfKarta();
  const sel = `<label class="pole m-vyr" for="m-vyr"><span>Vůz vyroben</span><select id="m-vyr" data-ch="mVyroba">${VYROBA.map(([v, n]) => `<option value="${v}"${vyroba() === v ? ' selected' : ''}>${n}</option>`).join('')}</select><small>Podle data výroby appka vybere správnou verzi schémat. Datum najdeš v servisní knížce nebo v OBDeleven.</small></label>`;
  if (!EL) return pdf + sel + '<p class="prazdno">Načítám rejstřík schémat…</p>';
  let h = pdf + sel;
  EL.sk.forEach((n, i) => {
    const ss = EL.s.filter(s => s.sk === i); if (!ss.length) return;
    h += `<section class="blok"><div class="blok-h"><h2>${esc(n)}</h2></div><ul class="el-l">${ss.map(s => {
      const v = verze(s), otv = M.otv === s.id;
      return `<li class="el-s${otv ? ' otv' : ''}"><button type="button" class="el-h" data-act="mSys" data-id="${s.id}" aria-expanded="${otv}"><span class="zv-x"><b>${esc(s.n)}</b><small>${[s.pr ? 'PR ' + s.pr : '', s.pozn, v.pg.length + ' ' + sklon(v.pg.length, 'strana', 'strany', 'stran'), 'schéma č. ' + v.no].filter(Boolean).map(esc).join(' · ')}</small></span>${ui('dolu', 'el-sip')}</button>${otv ? `<ol class="el-pg">${v.pg.map(p => { const x = stranaInfo(p); return `<li><button type="button" data-act="mStrana" data-p="${p}"><span class="el-n">${x.sub}</span><span>${esc(x.t.join(', ') || 'Strana ' + p)}</span></button></li>`; }).join('')}</ol>` : ''}</li>`;
    }).join('')}</ul></section>`;
  });
  return h;
}
const DRZAKY = { SA: ['Držák A', 'velké pojistky přímo na baterii'], SB: ['Držák B', 'v motorovém prostoru vedle baterie, pod víkem'], SC: ['Držák C', 'v palubní desce vlevo za krytem (strana řidiče)'] };
function pojistkyHTML() {
  if (!EL) return '<p class="prazdno">Načítám pojistky…</p>';
  let h = `<p class="note m-uvod">Pojistky, které jsou ve schématech tvého vozu, s hodnotou a s tím, co je na stejné straně schématu. Obsazení se liší podle výbavy – rozhoduje štítek na víčku pojistkové skříňky.</p>`;
  Object.keys(DRZAKY).forEach(d => {
    const ff = Object.keys(EL.f).filter(f => f.startsWith(d)); if (!ff.length) return;
    h += `<section class="blok"><div class="blok-h"><h2>${DRZAKY[d][0]}</h2><span class="souhrn">${esc(DRZAKY[d][1])}</span></div><ul class="pj-l">${ff.map(pojRadek).join('')}</ul></section>`;
  });
  return h;
}
const pojA = f => { const a = EL.f[f].a; return (a.length > 1 ? a[0].replace('A', '') + '–' + a[a.length - 1] : a[0]).replace('A', ' A'); };
function pojRadek(f) {
  const x = EL.f[f];
  return `<li><button type="button" class="pj-r" data-act="mPoj" data-f="${f}"><span class="pj-k"><b>${f.slice(2)}</b><small>${pojA(f)}</small></span><span class="zv-x"><b>${esc(x.co.slice(0, 2).join(', ') || 'Pojistka ' + f)}</b><small>${esc(x.co.slice(2, 5).join(', ') || 'Strana ' + x.p[0])}</small></span>${ui('dal')}</button></li>`;
}
function vysledkyHTML(q) {
  const z = zavHledej(q), e = elHledej(q);
  let h = '';
  if (z.length) h += `<section class="blok"><div class="blok-h"><h2>Závady</h2><span class="souhrn">${z.length}</span></div><ul class="zv-l">${z.slice(0, 8).map(x => zavRadek(x.z, x.proc)).join('')}</ul></section>`;
  if (e.f.length) h += `<section class="blok"><div class="blok-h"><h2>Pojistky</h2></div><ul class="pj-l">${e.f.map(pojRadek).join('')}</ul></section>`;
  if (e.s.length) h += `<section class="blok"><div class="blok-h"><h2>Schémata</h2></div><ul class="el-l">${e.s.map(s => `<li><button type="button" class="el-h" data-act="mStrana" data-p="${verze(s).p0}"><span class="zv-x"><b>${esc(s.n)}</b><small>${esc((s.pr ? 'PR ' + s.pr + ' · ' : '') + 'schéma č. ' + verze(s).no)}</small></span>${ui('dal')}</button></li>`).join('')}</ul></section>`;
  if (e.c.length) h += `<section class="blok"><div class="blok-h"><h2>Součástky ve schématech</h2><span class="souhrn">${e.c.length}</span></div><ul class="sc-l">${e.c.map(x => slozkaRadek(x)).join('')}</ul></section>`;
  if (!EL) h += '<p class="note">Načítám rejstřík schémat…</p>';
  else if (!h) h = `<p class="prazdno">Nic. Zkus slovo z popisu (pumpa, zámek, kufr), kód chyby (P2453), označení součástky (J519, G450) nebo pojistku (SC18).</p>`;
  return h;
}
function slozkaRadek(x) {
  const pg = x.pg.slice(0, 6);
  return `<li><button type="button" class="sc-r" data-act="mStrana" data-p="${pg[0]}" data-k="${esc(x.c[0])}"><code>${esc(x.c[0])}</code><span class="zv-x"><b>${esc(x.c[1])}</b><small>${esc((EL.sys[EL.p[pg[0]][0]] || {}).n || '')} · str. ${pg.join(', ')}${x.pg.length > 6 ? '…' : ''}</small></span>${ui('dal')}</button></li>`;
}

/* ---------- akce v příručce ---------- */
VSTUP.mq = el => { M.q = el.value; kresliPrirucku(); };
AKCE.mqSmaz = () => { M.q = ''; $('#mq').value = ''; kresliPrirucku(); $('#mq').focus(); };
AKCE.mTab = el => { M.tab = el.dataset.t; LS.set('m.tab', M.tab); kresliPrirucku(); const b = $('#mt-' + M.tab); if (b) b.focus({ preventScroll: true }); };
document.addEventListener('keydown', e => { const t = e.target; if (!t.closest || !t.closest('.m-taby') || !/^Arrow(Left|Right)$/.test(e.key)) return; const k = ['zav', 'el', 'poj'], i = (k.indexOf(M.tab) + (e.key === 'ArrowRight' ? 1 : 2)) % 3; AKCE.mTab({ dataset: { t: k[i] } }); e.preventDefault(); });
AKCE.mFiltr = el => { M.filtr = el.dataset.f; kresliPrirucku(); };
AKCE.mSys = el => { M.otv = M.otv === el.dataset.id ? null : el.dataset.id; kresliPrirucku(); const b = $(`.el-h[data-id="${el.dataset.id}"]`); if (b) b.focus({ preventScroll: true }); };
ZMENA.mVyroba = el => { LS.set('m.vyroba', el.value); kresliPrirucku(); toast(el.value === '?' ? 'Ukazuju nejnovější verze schémat' : 'Schémata pro výrobu ' + VYROBA.find(v => v[0] === el.value)[1].toLowerCase()); };
AKCE.mStrana = el => otevriSchema(+el.dataset.p, el.dataset.k ? [el.dataset.k] : []);
AKCE.mPoj = el => { const f = el.dataset.f, x = EL.f[f], pov = povoleneStrany(); otevriSchema(x.p.find(p => pov.has(p)) || x.p[0], [f]); };
AKCE.mVin = () => { const vin = D.car.vin || VUZ.vin; try { navigator.clipboard.writeText(vin).then(() => toast('VIN zkopírován, vlož ho na stránce Škody')); } catch (e) { } window.open(URL_SVOLAVACKY, '_blank', 'noopener'); };
AKCE.prirucka = el => { if (el && el.dataset.q) { M.q = el.dataset.q; } jdi('manual'); const i = $('#mq'); if (i) { i.value = M.q; kresliPrirucku(); } };

/* ---------- detail závady ---------- */
function otevriZavadu(id) {
  const z = ZAV[id]; if (!z) return;
  const kresli = sh => {
    const st = zavStav(z.id), b = $('.sh-b', sh);
    const dily = z.dily.map(i => ASM[i]).filter(Boolean);
    b.innerHTML = `<div class="zv-meta"><span class="zv-b ${ZAV_Z[z.z][0]}">${tecka(z.z)}${ZAV_Z[z.z][1]}</span>${z.km ? `<span class="zv-km">${esc(z.km)}</span>` : ''}</div>
    <section class="zv-sek"><h3>Příznaky</h3><ul class="zv-ul">${z.pr.map(p => `<li>${esc(p)}</li>`).join('')}</ul></section>
    <section class="zv-sek"><h3>Proč to dělá</h3><p>${esc(z.pri)}</p></section>
    <section class="zv-sek"><h3>Co dělat</h3><ol class="zv-ol">${z.res.map(p => `<li>${esc(p)}</li>`).join('')}</ol></section>
    ${z.kc ? `<section class="zv-sek"><h3>Kolik to stojí</h3><p>${esc(z.kc)}</p></section>` : ''}
    ${z.prev ? `<section class="zv-sek"><h3>Jak předejít</h3><p>${esc(z.prev)}</p></section>` : ''}
    ${z.dtc.length ? `<section class="zv-sek"><h3>Možné kódy chyb</h3><div class="zv-dtc">${z.dtc.map(d => `<code>${esc(d)}</code>`).join('')}</div></section>` : ''}
    ${z.z === 9 ? `<section class="zv-sek"><h3>Ověř svůj vůz</h3><p>VIN ${esc(D.car.vin || VUZ.vin)} zadej na stránce svolávacích akcí Škoda, nebo zavolej na linku 800 600 000.</p><div class="radek zv-btn"><button type="button" class="btn sm" data-act="mVin">${ui('ven')}Ověřit VIN</button><a class="btn sm" href="tel:800600000">Zavolat Škodě</a></div></section>` : ''}
    ${dily.length ? `<section class="zv-sek"><h3>Díly v katalogu</h3><ul class="rows">${dily.map(a => radekDilu(a)).join('')}</ul></section>` : ''}
    ${z.el.length ? `<section class="zv-sek"><h3>Ve schématech</h3><ul class="sc-l" id="zv-el"></ul></section>` : ''}
    <section class="zv-sek"><h3>Zdroje</h3><ul class="zv-zdr">${z.zdroje.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}${ui('ven')}</a></li>`).join('')}</ul><p class="note">Stav 12/2026. Ceny jsou orientační.</p></section>`;
    if (z.el.length) nactiElektro().then(() => kresliZavEl(z, sh)).catch(() => { const u = $('#zv-el', sh); if (u) u.innerHTML = '<li class="note">Rejstřík schémat se nepodařilo načíst.</li>'; });
    $('.sh-f', sh).hidden = false; $('.sh-f', sh).innerHTML = `<div class="zv-pata"><div class="seg" role="group" aria-label="Můj stav">${Object.keys(ZAV_STAV).map(k => `<button type="button" class="cip" data-act="zavStav" data-id="${z.id}" data-s="${k}" aria-pressed="${st === k}">${ZAV_STAV[k]}</button>`).join('')}</div><button type="button" class="btn sm" data-act="zavPoradna" data-id="${z.id}">${ui('poradna')}Poradna</button></div>`;
  };
  const sh = otevri('zavada', { velky: true, nad: ZAV_SK[z.sk], titul: z.n, telo: '', pata: '', kresli });
  kresli(sh);
}
function kresliZavEl(z, sh) {
  const u = $('#zv-el', sh); if (!u) return;
  const pov = povoleneStrany(); let el = z.el.filter(([p]) => pov.has(p));
  if (!el.length) el = z.el;
  u.innerHTML = el.map(([p, kody]) => { const x = stranaInfo(p); return `<li><button type="button" class="sc-r" data-act="mStrana" data-p="${p}" data-k="${esc(kody[0])}"><code>${esc(kody[0])}</code><span class="zv-x"><b>${esc(x.s ? x.s.n : 'Schéma')}</b><small>str. ${p} · ${esc(x.t.slice(0, 3).join(', '))}</small></span>${ui('dal')}</button></li>`; }).join('');
}
AKCE.zav = el => otevriZavadu(el.dataset.id);
AKCE.zavStav = el => {
  const id = el.dataset.id, s = el.dataset.s;
  if (D.zav[id] === s) delete D.zav[id]; else D.zav[id] = s;
  uloz('zav'); const sh = listEl('zavada'); if (sh) { const k = zasobnik.find(x => x.id === 'zavada'); if (k && k.kresli) k.kresli(sh); }
  if (pohled === 'manual') kresliPrirucku();
  toast(D.zav[id] ? 'Stav: ' + ZAV_STAV[s] : 'Stav zrušen');
};
AKCE.zavPoradna = el => {
  const z = ZAV[el.dataset.id]; if (!z) return;
  AKCE.poradna();
  setTimeout(() => { const q = $('#por-q'); if (q) { q.value = 'Řeším: ' + z.n + '. '; q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 120);
};

/* ---------- PDF se schématy: uložené jen v tomhle zařízení ---------- */
const PDF = { stav: null, doc: null, lib: null };
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';   // pdf.js (Mozilla, Apache 2.0) z jsDelivr, stejně jako three.js
function idb() { return new Promise((ok, ne) => { try { const r = indexedDB.open('rsg-pdf', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => ne(r.error); } catch (e) { ne(e); } }); }
async function idbGet() { const db = await idb(); return new Promise((ok, ne) => { const t = db.transaction('f', 'readonly').objectStore('f').get('schemata'); t.onsuccess = () => ok(t.result || null); t.onerror = () => ne(t.error); }); }
async function idbPut(v) { const db = await idb(); return new Promise((ok, ne) => { const t = db.transaction('f', 'readwrite'); if (v) t.objectStore('f').put(v, 'schemata'); else t.objectStore('f').delete('schemata'); t.oncomplete = () => ok(); t.onerror = () => ne(t.error); }); }
async function pdfZjisti() {
  if (PDF.stav !== null) return;
  PDF.stav = 'zjistuji';
  try { const b = await idbGet(); PDF.stav = b ? 'ok' : 'neni'; PDF.blob = b; } catch (e) { PDF.stav = 'neni'; PDF.bezDb = true; }
  if (pohled === 'manual' && M.tab === 'el') { const k = $('#m-pdf'); if (k) k.outerHTML = pdfKarta(); }
}
function pdfKarta() {
  if (PDF.stav === 'ok') return `<div class="m-pdf ok" id="m-pdf">${ui('ok')}<span><b>PDF se schématy je v telefonu</b><small>${fmt(EL ? EL.pdf.stran : 3467)} stran · otevře se na správné straně</small></span><button type="button" class="lnk" data-act="pdfPryc">Odebrat</button></div>`;
  if (PDF.stav === 'nacitam') return `<div class="m-pdf" id="m-pdf"><span class="por-pis" aria-hidden="true"><i></i><i></i><i></i></span><span><b>Načítám PDF…</b><small>Kontroluju, že jde o schémata Octavie III</small></span></div>`;
  return `<div class="m-pdf" id="m-pdf">${ui('blesk')}<span><b>Načti si PDF se schématy</b><small>Wiring diagrams Octavia 3 A7 from February 2017 (27 MB). Uloží se jen v tomhle zařízení, appka ho pak otevře přímo na hledané straně.</small></span><button type="button" class="btn sm pri" data-act="pdfVyber">Načíst PDF</button></div>`;
}
async function pdfLib() {
  if (PDF.lib) return PDF.lib;
  const lib = await import(PDFJS + 'pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  PDF.lib = lib; return lib;
}
async function pdfOtevri(blob) {
  const lib = await pdfLib(), data = new Uint8Array(await blob.arrayBuffer());
  return lib.getDocument({ data, isEvalSupported: false, disableFontFace: false }).promise;
}
AKCE.pdfVyber = () => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf,.pdf';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    const prev = PDF.stav; PDF.stav = 'nacitam'; prekresliPdf();
    try {
      const doc = await pdfOtevri(f);
      if (doc.numPages !== 3467) { doc.destroy(); PDF.stav = prev === 'ok' ? 'ok' : 'neni'; prekresliPdf(); toast('Tohle není PDF se schématy Octavie III od 02/2017 (má ' + doc.numPages + ' stran, čekám 3 467)'); return; }
      PDF.doc = doc; PDF.stav = 'ok'; PDF.blob = f;
      try { await idbPut(f); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); toast('PDF uloženo v telefonu'); }
      catch (e) { toast('PDF je otevřené, ale uložit do telefonu ho tady nejde – příště ho načti znovu'); }
      prekresliPdf(); prekresliSchema();
    } catch (e) { PDF.stav = prev === 'ok' ? 'ok' : 'neni'; prekresliPdf(); toast('PDF se nepodařilo otevřít'); }
  };
  inp.click();
};
AKCE.pdfPryc = async () => { try { await idbPut(null); } catch (e) { } if (PDF.doc) PDF.doc.destroy(); PDF.doc = null; PDF.blob = null; PDF.stav = 'neni'; prekresliPdf(); toast('PDF odebráno z telefonu'); };
function prekresliPdf() { const k = $('#m-pdf'); if (k) k.outerHTML = pdfKarta(); }
async function pdfDoc() {
  if (PDF.doc) return PDF.doc;
  if (PDF.stav === null) await pdfZjisti();
  if (!PDF.blob) { try { PDF.blob = await idbGet(); } catch (e) { } }
  if (!PDF.blob) return null;
  PDF.doc = await pdfOtevri(PDF.blob); PDF.stav = 'ok'; return PDF.doc;
}

/* ---------- prohlížeč strany schématu ---------- */
const SCH = { p: 0, kody: [], zoom: 1, tok: 0, hity: [], auto: false };
async function otevriSchema(p, kody) {
  await nactiElektro().catch(() => null); if (!EL || !EL.p[p]) { toast('Tuhle stranu v rejstříku nemám'); return; }
  SCH.p = p; SCH.kody = (kody || []).filter(Boolean); SCH.zoom = 1; SCH.auto = SCH.kody.length > 0;
  const x = stranaInfo(p);
  otevri('schema', { velky: true, nad: x.s ? x.s.n : 'Schéma', titul: 'Strana ' + p, telo: '<div id="sch"></div>', pata: '', kresli: () => prekresliSchema() });
  prekresliSchema();
}
function prekresliSchema() {
  const sh = listEl('schema'); if (!sh || !EL) return;
  const p = SCH.p, x = stranaInfo(p), v = x.s ? x.s.v.find(v => v.no === x.no) : null, pg = v ? v.pg : [p], i = pg.indexOf(p);
  $('.sh-o', sh).textContent = (x.s ? x.s.n : 'Schéma') + ' · č. ' + x.no; $('h2', sh).textContent = 'Strana ' + p;
  const leg = x.c.map(ci => EL.c[ci]).filter((c, k, a) => a.findIndex(y => y[0] === c[0]) === k);
  $('#sch', sh).innerHTML = `<p class="sch-t">${esc(x.t.join(', '))}</p>
   <div class="sch-pl" id="sch-pl"><div class="sch-in" id="sch-in"><canvas id="sch-c"></canvas><div class="sch-hl" id="sch-hl"></div></div><div class="sch-stav" id="sch-stav"></div></div>
   <div class="sch-z" role="group" aria-label="Přiblížení"><button type="button" class="ibtn sklo" data-act="schZoom" data-z="-1" aria-label="Oddálit"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button><button type="button" class="ibtn sklo" data-act="schZoom" data-z="0" aria-label="Na šířku">${ui('roztahnout')}</button><button type="button" class="ibtn sklo" data-act="schZoom" data-z="1" aria-label="Přiblížit">${ui('plus')}</button></div>
   ${x.f.length ? `<div class="sch-poj">${x.f.map(([f, a]) => `<span><b>${f}</b> ${a.replace('A', ' A')}</span>`).join('')}</div>` : ''}
   <section class="blok"><div class="blok-h"><h2>Na této straně</h2><span class="souhrn">ťukni = ukázat ve schématu</span></div><ul class="sch-leg">${leg.map(c => `<li><button type="button" data-act="schKod" data-k="${esc(c[0])}" aria-pressed="${SCH.kody.includes(c[0])}"><code>${esc(c[0])}</code><span><b>${esc(c[1])}</b>${c[1] !== c[2] ? `<small lang="en">${esc(c[2])}</small>` : ''}</span></button></li>`).join('')}</ul></section>`;
  $('.sh-f', sh).hidden = false;
  $('.sh-f', sh).innerHTML = `<div class="sch-nav"><button type="button" class="btn sm" data-act="schJdi" data-p="${pg[i - 1] || ''}" ${i > 0 ? '' : 'disabled'} aria-label="Předchozí strana">${ui('zpet')}</button><span><b>${i + 1} / ${pg.length}</b><small>schéma č. ${x.no}</small></span><button type="button" class="btn sm" data-act="schJdi" data-p="${pg[i + 1] || ''}" ${i < pg.length - 1 ? '' : 'disabled'} aria-label="Další strana">${ui('dal')}</button></div>`;
  kresliStranu();
}
async function kresliStranu() {
  const tok = ++SCH.tok, stav = $('#sch-stav'), pl = $('#sch-pl'); if (!pl) return;
  let doc = null;
  try { stav.innerHTML = '<span class="por-pis" aria-label="Načítám"><i></i><i></i><i></i></span>'; doc = await pdfDoc(); }
  catch (e) { doc = null; }
  if (tok !== SCH.tok) return;
  if (!doc) {
    pl.classList.add('bez');
    stav.innerHTML = `<p><b>Schéma ti ukážu z tvého PDF</b>Načti si jednou PDF se schématy (Wiring diagrams Octavia 3 A7 from February 2017). Bez něj vidíš jen seznam součástek na téhle straně.</p><button type="button" class="btn sm pri" data-act="pdfVyber">Načíst PDF</button>`;
    return;
  }
  pl.classList.remove('bez');
  try {
    const page = await doc.getPage(SCH.p); if (tok !== SCH.tok) return;
    const w = pl.clientWidth || 360, v1 = page.getViewport({ scale: 1 });
    const css = w * SCH.zoom / v1.width, dpr = Math.min(window.devicePixelRatio || 1, 3);
    let r = css * dpr; const max = Math.sqrt(14e6 / (v1.width * v1.height)); if (r > max) r = max;
    const vp = page.getViewport({ scale: r }), vc = page.getViewport({ scale: css }), cv = $('#sch-c');
    cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height); cv.style.width = vc.width + 'px'; cv.style.height = vc.height + 'px';
    $('#sch-in').style.width = vc.width + 'px'; $('#sch-in').style.height = vc.height + 'px';
    await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise; if (tok !== SCH.tok) return;
    stav.innerHTML = '';
    const tc = await page.getTextContent(); if (tok !== SCH.tok) return;
    SCH.items = tc.items.filter(it => it.str && it.str.trim()).map(it => { const t = PDF.lib.Util.transform(vc.transform, it.transform), h = Math.hypot(t[2], t[3]) || 6; return { s: it.str.trim(), x: t[4], y: t[5] - h, w: it.width * css, h }; });
    zvyrazni(SCH.auto);
  } catch (e) { if (tok === SCH.tok) stav.innerHTML = '<p>Stranu se nepodařilo vykreslit.</p>'; }
}
/* najde v textu strany označení součástky (i rozdělené „SB“ + „18“) a zakroužkuje ho */
function zvyrazni(posun) {
  const hl = $('#sch-hl'); if (!hl || !SCH.items) return;
  const it = SCH.items, hity = [];
  SCH.kody.forEach(k => {
    it.forEach((a, i) => {
      if (a.s === k) hity.push(a);
      else if (k.startsWith(a.s) && a.s.length < k.length) { const b = it[i + 1]; if (b && a.s + b.s === k && Math.abs(b.y - a.y) < a.h && b.x - (a.x + a.w) < a.h) hity.push({ x: a.x, y: Math.min(a.y, b.y), w: b.x + b.w - a.x, h: Math.max(a.h, b.h) }); }
    });
  });
  hl.innerHTML = hity.map(h => { const p = 5, r = Math.max(h.w, h.h) / 2 + p; return `<i style="left:${(h.x + h.w / 2 - r).toFixed(1)}px;top:${(h.y + h.h / 2 - r).toFixed(1)}px;width:${(2 * r).toFixed(1)}px;height:${(2 * r).toFixed(1)}px"></i>`; }).join('');
  SCH.hity = hity;
  if (posun && hity.length) {
    const pl = $('#sch-pl'), h = hity.reduce((a, b) => (a.x < b.x ? a : b));
    if (SCH.zoom < 2) { SCH.zoom = 2.2; kresliStranu(); return; }
    SCH.auto = false;
    pl.scrollTo({ left: Math.max(0, h.x + h.w / 2 - pl.clientWidth / 2), top: Math.max(0, h.y + h.h / 2 - pl.clientHeight / 2), behavior: 'auto' });
  } else if (posun) SCH.auto = false;
  const st = $('#sch-stav'); if (st && SCH.kody.length && !hity.length) st.innerHTML = '<p class="sch-mini">Označení na výkresu nenacházím – je jen v legendě vpravo.</p>';
}
AKCE.schKod = el => {
  const k = el.dataset.k, i = SCH.kody.indexOf(k);
  if (i >= 0) SCH.kody.splice(i, 1); else SCH.kody = [k];
  $$('.sch-leg [data-k]').forEach(b => b.setAttribute('aria-pressed', String(SCH.kody.includes(b.dataset.k))));
  SCH.auto = SCH.kody.length > 0; zvyrazni(SCH.auto); if (SCH.kody.length) $('#sch-pl').scrollIntoView({ block: 'start', behavior: klidne() ? 'auto' : 'smooth' });
};
AKCE.schZoom = el => {
  const d = +el.dataset.z, pl = $('#sch-pl'); if (!pl) return;
  const cx = (pl.scrollLeft + pl.clientWidth / 2) / (SCH.zoom), cy = (pl.scrollTop + pl.clientHeight / 2) / (SCH.zoom);
  const Z = [1, 1.6, 2.2, 3, 4], i = Z.findIndex(z => z >= SCH.zoom - .01);
  SCH.zoom = d === 0 ? 1 : Z[Math.max(0, Math.min(Z.length - 1, (i < 0 ? 0 : i) + d))];
  kresliStranu().then(() => { pl.scrollTo(cx * SCH.zoom - pl.clientWidth / 2, cy * SCH.zoom - pl.clientHeight / 2); });
};
AKCE.schJdi = el => { const p = +el.dataset.p; if (!p) return; SCH.p = p; SCH.kody = []; SCH.zoom = 1; SCH.auto = false; prekresliSchema(); const b = $('.sh-b', listEl('schema')); if (b) b.scrollTop = 0; };
/* dvojité ťuknutí přiblíží místo pod prstem */
document.addEventListener('dblclick', e => {
  const pl = e.target.closest && e.target.closest('#sch-pl'); if (!pl || pl.classList.contains('bez')) return;
  const r = $('#sch-in').getBoundingClientRect(), fx = (e.clientX - r.left) / SCH.zoom, fy = (e.clientY - r.top) / SCH.zoom;
  SCH.zoom = SCH.zoom < 2 ? 2.2 : SCH.zoom < 3 ? 3.5 : 1;
  kresliStranu().then(() => pl.scrollTo(fx * SCH.zoom - pl.clientWidth / 2, fy * SCH.zoom - pl.clientHeight / 2));
});
/* dva prsty: přiblížení gestem (během gesta se strana jen zvětší, po puštění se překreslí ostře) */
{
  const P = new Map(); let d0 = 0, z0 = 1, st = null;
  document.addEventListener('pointerdown', e => { const pl = e.target.closest && e.target.closest('#sch-pl'); if (!pl || pl.classList.contains('bez')) return; P.set(e.pointerId, e); if (P.size === 2) { const [a, b] = [...P.values()]; d0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); z0 = SCH.zoom; st = { cx: (a.clientX + b.clientX) / 2, cy: (a.clientY + b.clientY) / 2 }; } });
  document.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, e); if (P.size !== 2 || !d0) return; const [a, b] = [...P.values()], k = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / d0, ins = $('#sch-in'); if (ins) { ins.style.transformOrigin = '0 0'; ins.style.transform = 'scale(' + Math.max(.5, Math.min(4, k)).toFixed(3) + ')'; } e.preventDefault(); }, { passive: false });
  const konec = e => {
    if (!P.has(e.pointerId)) return; const bylo = P.size === 2 && d0; const [a, b] = [...P.values()]; P.delete(e.pointerId);
    if (!bylo) return; const k = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / d0, pl = $('#sch-pl'), ins = $('#sch-in'); d0 = 0;
    if (ins) ins.style.transform = '';
    const r = ins.getBoundingClientRect(), fx = (st.cx - r.left) / z0, fy = (st.cy - r.top) / z0;
    SCH.zoom = Math.max(1, Math.min(4.5, z0 * k));
    kresliStranu().then(() => pl.scrollTo(fx * SCH.zoom - (st.cx - pl.getBoundingClientRect().left), fy * SCH.zoom - (st.cy - pl.getBoundingClientRect().top)));
  };
  document.addEventListener('pointerup', konec); document.addEventListener('pointercancel', konec);
}

/* ---------- vazby do zbytku appky ---------- */
/* závady k dílu (pro detail dílu) */
const zavadyDilu = id => ZAVADY.filter(z => z.dily.includes(id));
/* do hledání v garáži: pár nejlepších závad a součástek */
function hledaniPrirucka(q) {
  const z = zavHledej(q).slice(0, 3), e = EL ? elHledej(q) : { c: [], f: [], s: [] };
  if (!EL && bezDia(q).trim().length >= 2) nactiElektro().then(() => { if ($('#q').value === q) kresliHledani(); }).catch(() => { });
  let h = '';
  if (z.length) h += `<h3 class="vys-h">Známé závady</h3><ul class="zv-l">${z.map(x => zavRadek(x.z, x.proc)).join('')}</ul>`;
  const c = e.c.filter(x => x.sc >= 70).slice(0, 3);
  if (e.f.length || c.length) h += `<h3 class="vys-h">Elektro</h3><ul class="sc-l">${e.f.slice(0, 2).map(f => `<li><button type="button" class="sc-r" data-act="mPoj" data-f="${f}"><code>${f}</code><span class="zv-x"><b>Pojistka ${f.slice(2)} · ${pojA(f)}</b><small>${esc(EL.f[f].co.slice(0, 3).join(', '))}</small></span>${ui('dal')}</button></li>`).join('')}${c.map(slozkaRadek).join('')}</ul>`;
  if (h) h += `<button type="button" class="lnk vys-vse" data-act="prirucka" data-q="${esc(q)}">Vše v příručce${ui('dal')}</button>`;
  return h;
}
