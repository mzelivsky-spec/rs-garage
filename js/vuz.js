/* ===================== RS GARAGE – VŮZ =====================
   List s údaji vozu (nájezd, nejbližší servis, VIN a PR kódy), záloha dat a 3D model. Otáčení vozu je v garaz.js. */
'use strict';

/* ---------- list Vůz ---------- */
function najezdHTML() {
  const o = odoTed(), s = o == null ? null : String(o).padStart(6, '0'), nul = o == null ? 0 : s.length - String(o).length, odh = jeOdhad();
  const cif = (s || '––––––').split('').map((ch, i) => `<i${s && i < nul ? ' class="nul"' : ''}>${ch}</i>`).join('');
  return `<div class="odo"><button type="button" class="odo-b" data-act="najezd" aria-label="Nájezd ${o == null ? 'není zadaný' : (odh ? 'odhadem ' : '') + fmt(o) + ' kilometrů'}. Upravit.">${odh ? '<span class="odo-odh" aria-hidden="true">~</span>' : ''}<span class="odo-c" aria-hidden="true">${cif}</span><span class="odo-j" aria-hidden="true">km</span>${ui('tuzka')}</button><p class="odo-p">${o == null ? 'Zadej aktuální nájezd.' : odh ? 'Odhad · zapsáno ' + fmt(D.car.odo) + ' km ' + datum(D.car.odoD) : 'Nájezd' + (D.car.odoD ? ' · zapsáno ' + datum(D.car.odoD) : '')}</p></div>`;
}
AKCE.najezd = el => {
  const box = el.closest('.odo');
  box.innerHTML = `<form class="odo-f" data-form="najezd"><label class="pole" for="odo-in"><span>Aktuální nájezd (km)</span><input id="odo-in" inputmode="numeric" autocomplete="off" value="${D.car.odo != null ? fmt(odoTed()) : ''}" placeholder="např. 187 420"></label><button class="btn pri" type="submit">Uložit</button><button class="btn" type="button" data-act="najezdZrus">Zrušit</button></form>`;
  const i = $('#odo-in', box); i.focus(); i.select();
};
AKCE.najezdZrus = () => prekresli();
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
  if (f.dataset.form === 'najezd') { const km = cislo($('input', f).value); nastavNajezd(km); prekresli(); toast(km == null ? 'Nájezd smazán' : 'Nájezd ' + fmt(km) + ' km uložen'); }
  else if (FORMULARE[f.dataset.form]) FORMULARE[f.dataset.form](f);
});
const FORMULARE = {};
function vinHTML(v) { return `<span class="vin" aria-label="VIN ${esc(v)}">${esc(v).split('').map((ch, i) => `<i class="${i < 3 ? 'w' : i === 9 ? 'y' : i >= 11 ? 's' : ''}">${ch}</i>`).join('')}</span>`; }
/* rozbalovátko VIN a PR kódů si pamatuje stav, dokud je appka otevřená */
let vzRozb = false;
AKCE.vzRozb = el => { setTimeout(() => { vzRozb = el.parentElement.open; }); };
function kresliVuz() {
  const c = D.car, S = intervalyPodleNutnosti(), sz = soucetSeznamu(), vyk = vykonHTML(true);
  const pr = String(c.pr || '').split(/[,\s]+/).filter(Boolean), fakta = VUZ.fakta.filter(f => !(vyk && f[0] === 'Výkon'));
  const box = $('#vuz-info'); if (!box) return;
  box.innerHTML = `
  ${najezdHTML()}
  ${vyk}
  <section class="blok vz-b vz-kd"><div class="blok-h"><h2>Kondice vozu</h2><button type="button" class="lnk" data-act="jdi" data-kam="servis">Deník${ui('dal')}</button></div>
   ${S.some(x => x.s.u != null) ? kondiceHTML() : '<p class="prazdno">Zatím nic nezapsáno.</p>'}</section>
  ${sz.n ? `<button type="button" class="pruh" data-act="seznam">${ui('seznam')}<span><b>Seznam k nákupu</b><small>${sz.n} ${sklon(sz.n, 'položka', 'položky', 'položek')}${sz.kc ? ' · ' + cena(sz.kc) : ''}</small></span>${ui('dal')}</button>` : ''}
  <section class="blok vz-b"><div class="blok-h"><h2>Vůz</h2><button type="button" class="lnk" data-act="udaje">Upravit údaje${ui('dal')}</button></div>
   <dl class="vz-f">${fakta.map(f => `<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}${f[0] === 'Motor' && c.motor ? ' ' + esc(c.motor) : ''}${f[2] ? `<small>${esc(f[2])}</small>` : ''}</dd></div>`).join('')}<div><dt>SPZ</dt><dd>${esc(VUZ.spz)}</dd></div></dl>
   <details class="rozb"${vzRozb ? ' open' : ''}><summary data-act="vzRozb"><span class="rozb-t">VIN a PR kódy</span><span class="rozb-m">${pr.length ? esc(pr.join(' · ')) : ''}</span>${ui('dolu', 'rozb-s')}</summary>
    <div class="vinr"><span class="vinr-l">VIN</span>${vinHTML(c.vin || '—')}<button type="button" class="ibtn" data-act="kopie" data-t="${esc(c.vin || '')}" aria-label="Zkopírovat VIN">${ui('kopie')}</button></div>
    ${pr.length ? `<ul class="prl">${pr.map(k => `<li><code>${esc(k)}</code><span>${esc(VUZ.prPopis[k] || '')}</span></li>`).join('')}</ul>` : ''}</details></section>
  <section class="blok"><div class="menu"><button type="button" data-act="zaloha">${ui('stahnout')}<span>Záloha a data</span>${ui('dal')}</button>${sdileni ? `<button type="button" data-act="sdilet">${ui('ven')}<span>Sdílet appku${sdileni.description ? `<small>${esc(sdileni.description)}</small>` : ''}</span>${ui('dal')}</button>` : ''}</div>
   <p class="sync" data-sync></p></section>
  <p class="pata">RS GARAGE ${esc(VERZE)} · Ceny jsou orientační (${esc(CENY_K)}).<br>3D model: „2017 Skoda Octavia Combi“, BloxBloger (Sketchfab, CC BY-NC 4.0), upraveno na RS.</p>`;
  $$('#vuz-info [data-sync]').forEach(kresliSync);
}
AKCE.kopie = el => kopiruj(el.dataset.t, 'Zkopírováno: ' + el.dataset.t);
AKCE.sdilet = () => { if (sdileniCtl && sdileni) { try { Promise.resolve(sdileniCtl.set({ open: !sdileni.open })).catch(() => { }); } catch (e) { } } };
AKCE.jdi = el => jdi(el.dataset.kam);
AKCE.vuzInfo = () => { otevri('vuz', { nad: 'Škoda, ' + VUZ.popis.replace(/ · /g, ', '), titul: VUZ.model, telo: '<div class="vuz-info" id="vuz-info"></div>', kresli: () => kresliVuz() }); kresliVuz(); };

/* ---------- údaje vozu ---------- */
const ROK = { F: 2015, G: 2016, H: 2017, J: 2018, K: 2019, L: 2020 };
const vinOk = v => /^[A-HJ-NPR-Z0-9]{17}$/.test(v || '');
AKCE.udaje = () => {
  const dek = () => { const v = D.car.vin || ''; return `<div class="vinbig">${vinHTML(v || '—')}</div><dl class="fakta dve"><div><dt>Výrobce</dt><dd>${v.startsWith('TMB') ? 'Škoda Auto' : '—'}</dd></div><div><dt>Model</dt><dd>${v.slice(6, 8) === 'NE' ? 'Octavia III (5E)' : '—'}</dd></div><div><dt>Modelový rok</dt><dd>${ROK[v[9]] || '—'}</dd></div><div><dt>Výrobní číslo</dt><dd>${esc(v.slice(11) || '—')}</dd></div></dl><p class="note" id="vin-st">${vinOk(v) ? '' : 'VIN má mít 17 znaků bez I, O a Q.'}</p>`; };
  otevri('udaje', {
    nad: 'Vůz', titul: 'Údaje vozu', telo: `<div id="vin-dek">${dek()}</div>
   <label class="pole" for="u-vin"><span>VIN</span><input id="u-vin" data-in="udaj" data-k="vin" maxlength="17" spellcheck="false" autocomplete="off" autocapitalize="characters" value="${esc(D.car.vin)}"></label>
   <label class="pole" for="u-pr"><span>PR kódy – štítek v kufru u rezervy</span><input id="u-pr" data-in="udaj" data-k="pr" autocomplete="off" autocapitalize="characters" value="${esc(D.car.pr)}" placeholder="1LG, 1KU"></label>
   <label class="pole" for="u-mot"><span>Kód motoru</span><input id="u-mot" data-in="udaj" data-k="motor" autocomplete="off" autocapitalize="characters" value="${esc(D.car.motor)}" placeholder="CUNA"></label>`,
    zavreno: () => prekresli()
  });
  VSTUP.udaj = el => { const k = el.dataset.k; let v = el.value.toUpperCase(); if (k === 'vin') v = v.replace(/[^A-HJ-NPR-Z0-9]/g, '').slice(0, 17); if (v !== el.value) el.value = v; D.car[k] = v; uloz('car'); if (k === 'vin') $('#vin-dek').innerHTML = dek(); };
};

/* ---------- záloha a data ---------- */
AKCE.zaloha = () => {
  otevri('zaloha', {
    nad: 'Data', titul: 'Záloha a data', telo: `<p class="sync" data-sync></p>
   <section class="blok"><h3>Záloha do souboru</h3><div class="radek"><button type="button" class="btn pri" data-act="export">${ui('stahnout')}Stáhnout zálohu</button><button type="button" class="btn" data-act="exportKopie">${ui('kopie')}Zkopírovat</button></div></section>
   <section class="blok"><h3>Obnovit ze zálohy</h3><div class="radek"><button type="button" class="btn" data-act="importSoubor">${ui('nahrat')}Vybrat soubor</button></div><label class="pole" for="imp-ta"><span>Nebo sem vlož text zálohy</span><textarea id="imp-ta" class="ta" rows="4" spellcheck="false"></textarea></label><div class="radek"><button type="button" class="btn" data-act="importText">Obnovit z textu</button></div></section>
   <section class="blok"><h3>Začít znovu</h3><div class="radek"><button type="button" class="btn nebezp" data-act="smazVse">${ui('kos')}Smazat všechna data</button></div></section>`,
    po: sh => $$('[data-sync]', sh).forEach(kresliSync)
  });
};
AKCE.export = async () => {
  const d = await schopnost('downloads'), txt = zalohaText(), jm = 'rs-garage-zaloha-' + dnes() + '.json';
  if (!d) { kopiruj(txt, 'Stahování tady nejde – záloha je zkopírovaná do schránky'); return; }
  try { await d.save({ filename: jm, data: txt }); toast('Záloha uložena'); }
  catch (e) { if (e && e.code === 'declined') return; kopiruj(txt, 'Soubor uložit nešel – záloha je zkopírovaná do schránky'); }
};
AKCE.exportKopie = () => kopiruj(zalohaText(), 'Záloha zkopírována do schránky');
function obnov(text) { const ch = nactiZalohu(text); if (ch) { toast(ch); return; } zavri('zaloha'); prekresli(); toast('Data obnovena ze zálohy'); }
AKCE.importSoubor = () => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json,text/plain'; inp.onchange = () => { const f = inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => potvrd('Obnovit data ze souboru „' + f.name + '“? Současná data v appce se přepíšou.', 'Obnovit', () => obnov(String(r.result))); r.readAsText(f); }; inp.click(); };
AKCE.importText = () => { const t = $('#imp-ta').value.trim(); if (!t) { toast('Nejdřív vlož text zálohy'); $('#imp-ta').focus(); return; } potvrd('Obnovit data z vloženého textu? Současná data v appce se přepíšou.', 'Obnovit', () => obnov(t)); };
AKCE.smazVse = () => potvrd('Opravdu smazat nájezd, historii servisů, seznam i vlastní ceny? Nejde to vrátit.', 'Smazat všechno', () => { smazVse(); zavri('zaloha'); prekresli(); toast('Všechna data smazána'); }, true);
/* potvrzení důležité akce (prohlížečové okno confirm tady nefunguje) */
function potvrd(text, ano, fn, nebezp) {
  otevri('potvrd', { titul: 'Potvrzení', telo: `<p class="potvrd-t">${esc(text)}</p>`, pata: `<div class="radek"><button type="button" class="btn" data-act="zavrit">Zrušit</button><button type="button" class="btn ${nebezp ? 'nebezp plna' : 'pri'}" data-act="potvrdAno">${esc(ano)}</button></div>` });
  AKCE.potvrdAno = () => { zavri('potvrd'); fn(); };
}

/* ---------- 3D model vozu ---------- */
let M3 = null, m3Bezi = false;
const m3Url = n => new URL(n, document.baseURI).href;
AKCE.model = async () => {
  const box = $('#m3'); box.hidden = false; document.documentElement.classList.add('zamek'); $('#m3 .m3-x').focus();
  if (M3) { M3.start(); return; }
  if (m3Bezi) return; m3Bezi = true; const st = $('#m3-s'); st.textContent = 'Načítám 3D model…';
  try {
    const B = await import(m3Url('js/b3.js'));
    M3 = await B.carViewer($('#m3-c'), m3Url(soubor('octavia_rs.glb')), { onProgress: p => { st.textContent = 'Načítám 3D model… ' + p + ' %'; } });
    $$('#m3 [data-co]').forEach(b => { b.hidden = !M3.parts.includes(b.dataset.co); });
    st.textContent = '2.0 TDI ' + (D.car.motor || '') + ' · 157 kW'; $('#m3').classList.add('hotovo');
    if (box.hidden) M3.stop(); else M3.start();
  } catch (e) { console.warn(e); st.textContent = 'Model se nepodařilo načíst. Zkontroluj připojení a zkus to znovu.'; }
  m3Bezi = false;
};
AKCE.m3Zavri = () => { $('#m3').hidden = true; if (!zasobnik.length) document.documentElement.classList.remove('zamek'); if (M3) M3.stop(); const b = $('.g-3d'); if (b) b.focus(); };
AKCE.m3Dil = el => { if (!M3) return; el.setAttribute('aria-pressed', String(M3.toggle(el.dataset.co))); };
AKCE.m3Otacet = el => { if (!M3) return; const on = el.getAttribute('aria-pressed') !== 'true'; M3.auto(on); el.setAttribute('aria-pressed', String(on)); };
AKCE.m3Domu = () => M3 && M3.home();
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#m3').hidden) { e.stopPropagation(); AKCE.m3Zavri(); } }, true);

/* ---------- úvod ---------- */
/* startovací tlačítko: rysky se rozsvítí dokola, bliknou světla, auto se otřese a jede se do garáže */
AKCE.start = () => {
  const u = $('#uvod'); if (!u || u.classList.contains('pryc') || u.classList.contains('startuje')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { AKCE.vstup(); return; }
  u.classList.add('startuje'); try { if (navigator.vibrate) navigator.vibrate([25, 60, 90]); } catch (e) { }
  setTimeout(AKCE.vstup, 1100);
};
AKCE.vstup = () => { const u = $('#uvod'); if (!u || u.classList.contains('pryc')) return; u.classList.add('pryc'); try { sessionStorage.setItem('rsg.in', '1'); } catch (e) { } document.documentElement.classList.add('bez-uvodu'); setTimeout(() => u.remove(), 450); };
document.addEventListener('keydown', e => { const u = $('#uvod'); if (u && !u.classList.contains('pryc') && !document.documentElement.classList.contains('bez-uvodu') && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); if (e.key === 'Enter') AKCE.start(); else AKCE.vstup(); } });
