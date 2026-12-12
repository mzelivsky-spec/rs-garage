/* ===================== RS GARAGE – SERVIS =====================
   Intervaly (počítají se z historie), historie servisů a zápis záznamu (jeden záznam = víc položek). */
'use strict';

let ivOtv = null;
function intervalHTML(x) {
  const it = x.it, s = x.s, otv = ivOtv === it.id, r = s.r;
  return `<li class="iv ${s.c}${otv ? ' otv' : ''}"><button type="button" class="iv-h" data-act="ivOtevri" data-id="${it.id}" aria-expanded="${otv}"><span class="iv-n"><b>${esc(it.n)}</b><small>${esc(popisIntervalu(it))}${it.sp ? ' · ' + esc(it.sp) : ''}</small></span><span class="iv-s"><i class="tecka" aria-hidden="true"></i><span>${esc(s.txt)}</span></span><span class="bar" aria-hidden="true"><i style="width:${s.u != null ? Math.max(3, Math.min(100, s.u * 100)).toFixed(0) : 0}%"></i></span>${ui('dolu', 'iv-sip')}</button>${otv ? `<div class="iv-d"><p>${r ? 'Naposledy ' + (r.d ? datum(r.d) : '') + (r.km != null ? ' při ' + fmt(r.km) + ' km' : '') + (s.u != null ? ' · využito ' + Math.round(s.u * 100) + ' %' : '') : 'Poslední výměna zatím není zapsaná.'}</p><div class="radek"><button type="button" class="btn pri sm" data-act="ivHotovo" data-id="${it.id}">${ui('ok')}Hotovo dnes</button><button type="button" class="btn sm" data-act="ivZapis" data-id="${it.id}">Zapsat s jiným datem</button>${it.dily.length ? `<button type="button" class="btn sm" data-act="ivDily" data-id="${it.id}">Díly${ui('dal')}</button>` : ''}</div></div>` : ''}</li>`;
}
function zaznamHTML(r) {
  const [, m, d] = (r.d || '--').split('-').map(Number), pod = [r.km != null ? fmt(r.km) + ' km' : '', r.kde || '', r.kc != null ? cena(r.kc) : ''].filter(Boolean).join(' · ');
  return `<li class="hz"><button type="button" data-act="zaznam" data-id="${esc(r.id)}"><span class="hz-d">${r.d ? d + '.\u00a0' + m + '.' : '—'}</span><span class="hz-t"><b>${esc(r.items.map(x => x.n).join(', '))}</b>${pod ? `<small>${esc(pod)}</small>` : ''}${r.note ? `<small class="hz-p">${esc(r.note)}</small>` : ''}</span>${ui('tuzka')}</button></li>`;
}
function kresliServis() {
  const S = intervalyPodleNutnosti(), HI = historie(), poc = { over: 0, soon: 0 }; S.forEach(x => { if (poc[x.s.c] != null) poc[x.s.c]++; });
  let rok = null, hist = '';
  HI.forEach(r => { const y = r.d ? r.d.slice(0, 4) : 'Bez data'; if (y !== rok) { rok = y; hist += `<li class="rok">${y}</li>`; } hist += zaznamHTML(r); });
  $('#servis-in').innerHTML = `
  <div class="serv-top">${najezdHTML()}<button type="button" class="btn pri" data-act="zaznamNovy">${ui('plus')}Zapsat servis</button></div>
  <section class="blok"><div class="blok-h"><h2>Intervaly</h2><span class="souhrn">${poc.over ? `<span class="stav over"><i class="tecka" aria-hidden="true"></i>${poc.over} po termínu</span>` : ''}${poc.soon ? `<span class="stav soon"><i class="tecka" aria-hidden="true"></i>${poc.soon} brzy</span>` : ''}</span></div><ul class="ivs">${S.map(intervalHTML).join('')}</ul></section>
  <section class="blok"><div class="blok-h"><h2>Historie</h2><span class="souhrn">${HI.length ? HI.length + ' ' + sklon(HI.length, 'záznam', 'záznamy', 'záznamů') : ''}</span></div>${HI.length ? `<ol class="hist">${hist}</ol>` : `<p class="prazdno">Historie je zatím prázdná. Zapiš první servis – třeba poslední výměnu oleje – a intervaly se z ní začnou počítat.</p>`}</section>`;
}
AKCE.ivOtevri = el => { ivOtv = ivOtv === el.dataset.id ? null : el.dataset.id; kresliServis(); const b = $(`.iv-h[data-id="${ivOtv || el.dataset.id}"]`); if (b) b.focus({ preventScroll: true }); };
AKCE.ivHotovo = el => {
  const it = INTERVALY.find(x => x.id === el.dataset.id);
  if (it.km && D.car.odo == null) { toast('Nejdřív zadej aktuální nájezd'); const b = $('#servis-in .odo-b'); if (b) { b.scrollIntoView({ block: 'center' }); b.click(); } return; }
  const id = zapisServis({ d: dnes(), km: D.car.odo, items: [{ t: 'iv', id: it.id, n: it.n }], kc: null, kde: '', note: '' });
  prekresli(); toast(it.n + ': zapsáno dnes' + (D.car.odo != null ? ' při ' + fmt(D.car.odo) + ' km' : ''), 'Vrátit', () => { smazServis(id); prekresli(); });
};
AKCE.ivZapis = el => { const it = INTERVALY.find(x => x.id === el.dataset.id); otevriZaznam({ items: [{ t: 'iv', id: it.id, n: it.n }] }); };
AKCE.ivDily = el => otevriDilyIntervalu(INTERVALY.find(x => x.id === el.dataset.id));

/* ---------- zápis / úprava záznamu ---------- */
let ZZ = null;
function otevriZaznam(pred, po) {
  const r = pred || {}; ZZ = { id: r.id || null, items: klon(r.items || []), po: po || null };
  otevri('zaznam', {
    nad: 'Servis', titul: ZZ.id ? 'Upravit záznam' : 'Zapsat servis', telo: `<form id="zz-f" data-form="zaznam" novalidate>
   <div class="dvoj"><label class="pole" for="zz-d"><span>Datum</span><input type="date" id="zz-d" value="${esc(r.d || dnes())}" max="${dnes()}"></label><label class="pole" for="zz-km"><span>Nájezd (km)</span><input id="zz-km" inputmode="numeric" autocomplete="off" value="${r.km != null ? fmt(r.km) : !ZZ.id && D.car.odo != null ? fmt(D.car.odo) : ''}"></label></div>
   <p class="chyba" id="zz-chd" hidden>Vyplň datum servisu.</p>
   <fieldset class="pole"><legend>Co se dělalo</legend><div class="volby" id="zz-iv"></div><ul class="zz-pol" id="zz-pol"></ul>
    <div class="zz-add"><label class="sr" for="zz-q">Další díl nebo vlastní položka</label><input id="zz-q" data-in="zzQ" autocomplete="off" placeholder="Další díl nebo vlastní položka" enterkeyhint="done"><button type="button" class="btn sm" data-act="zzText">Přidat</button></div>
    <ul class="zz-nav" id="zz-nav" hidden></ul><p class="chyba" id="zz-ch" hidden>Vyber nebo přidej aspoň jednu položku.</p></fieldset>
   <div class="dvoj"><label class="pole" for="zz-kc"><span>Cena celkem (Kč)</span><input id="zz-kc" inputmode="numeric" autocomplete="off" value="${r.kc != null ? fmt(r.kc) : ''}"></label><label class="pole" for="zz-kde"><span>Kde</span><input id="zz-kde" autocomplete="off" placeholder="servis, doma…" value="${esc(r.kde || '')}"></label></div>
   <label class="pole" for="zz-note"><span>Poznámka</span><textarea id="zz-note" class="ta" rows="2">${esc(r.note || '')}</textarea></label></form>`,
    pata: `<div class="radek">${ZZ.id ? `<button type="button" class="btn nebezp" data-act="zzSmaz" aria-label="Smazat záznam">${ui('kos')}</button>` : ''}<button type="submit" form="zz-f" class="btn pri plna">Uložit záznam</button></div>`
  });
  kresliZZ();
}
function kresliZZ() {
  const ma = id => ZZ.items.some(x => x.t === 'iv' && x.id === id);
  $('#zz-iv').innerHTML = INTERVALY.map(it => `<button type="button" class="cip" data-act="zzIv" data-id="${it.id}" aria-pressed="${ma(it.id)}">${esc(it.n)}</button>`).join('');
  $('#zz-pol').innerHTML = ZZ.items.map((x, i) => x.t === 'iv' ? '' : `<li><span>${esc(x.n)}</span><button type="button" class="ibtn sm" data-act="zzPryc" data-i="${i}" aria-label="Odebrat ${esc(x.n)}">${ui('zavrit')}</button></li>`).join('');
  if (ZZ.items.length) $('#zz-ch').hidden = true;
}
AKCE.zzIv = el => { const id = el.dataset.id, i = ZZ.items.findIndex(x => x.t === 'iv' && x.id === id); if (i >= 0) ZZ.items.splice(i, 1); else { const it = INTERVALY.find(x => x.id === id); ZZ.items.push({ t: 'iv', id, n: it.n }); } kresliZZ(); };
AKCE.zzPryc = el => { ZZ.items.splice(+el.dataset.i, 1); kresliZZ(); };
function zzNavrhy() {
  const q = $('#zz-q').value, nav = $('#zz-nav'), hity = (hledej(q) || []).filter(h => !ZZ.items.some(x => x.id === h.a.id)).slice(0, 5);
  nav.hidden = !hity.length; nav.innerHTML = hity.map(h => `<li><button type="button" data-act="zzDil" data-id="${h.a.id}">${ui('plus')}<span>${esc(h.a.n)}</span></button></li>`).join('');
}
VSTUP.zzQ = zzNavrhy;
AKCE.zzDil = el => { const a = ASM[el.dataset.id], iv = INTERVALY.find(x => x.id === a.id); if (iv) { if (!ZZ.items.some(x => x.t === 'iv' && x.id === iv.id)) ZZ.items.push({ t: 'iv', id: iv.id, n: iv.n }); } else ZZ.items.push({ t: 'dil', id: a.id, n: a.n }); $('#zz-q').value = ''; zzNavrhy(); kresliZZ(); $('#zz-q').focus(); };
AKCE.zzText = () => { const i = $('#zz-q'), t = i.value.trim(); if (!t) { i.focus(); return; } ZZ.items.push({ t: 'txt', n: t.slice(0, 120) }); i.value = ''; zzNavrhy(); kresliZZ(); i.focus(); };
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'zz-q') { e.preventDefault(); AKCE.zzText(); } });
FORMULARE.zaznam = () => {
  const d = $('#zz-d').value, t = $('#zz-q').value.trim(); if (t) ZZ.items.push({ t: 'txt', n: t.slice(0, 120) });
  $('#zz-chd').hidden = !!d; $('#zz-ch').hidden = !!ZZ.items.length;
  if (!d) { $('#zz-d').focus(); return; }
  if (!ZZ.items.length) { $('#zz-q').focus(); return; }
  const nove = !ZZ.id; zapisServis({ id: ZZ.id || undefined, d, km: cislo($('#zz-km').value), items: ZZ.items, kc: cislo($('#zz-kc').value), kde: $('#zz-kde').value.trim(), note: $('#zz-note').value.trim() });
  if (ZZ.po) ZZ.po(); zavri('zaznam'); if (otevreny('seznam')) zavri('seznam'); prekresli(); toast(nove ? 'Servis zapsán' : 'Záznam upraven');
};
AKCE.zaznamNovy = () => otevriZaznam(null);
AKCE.zaznam = el => { const r = H[el.dataset.id]; if (r) otevriZaznam(r); };
AKCE.zzSmaz = () => { const r = smazServis(ZZ.id); zavri('zaznam'); prekresli(); toast('Záznam smazán', 'Vrátit', () => { if (r) { H[r.id] = r; ulozH(r.id); prekresli(); } }); };
