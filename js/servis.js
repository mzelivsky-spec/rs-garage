/* ===================== RS GARAGE – SERVIS =====================
   Intervaly (počítají se z historie), historie servisů a zápis záznamu (jeden záznam = víc položek). */
'use strict';

let ivOtv = null;
function intervalHTML(x) {
  const it = x.it, s = x.s, otv = ivOtv === it.id, r = s.r;
  const nasl = [s.dalsiKm != null ? 'při ' + fmt(s.dalsiKm) + ' km' : '', s.kdy ? 'do ' + mesRok(s.kdy) : ''].filter(Boolean).join(' · ');
  const nap = r ? [r.km != null ? fmt(r.km) + ' km' : '', datumText(r)].filter(Boolean).join(' · ') : '';
  return `<li class="iv ${s.c}${otv ? ' otv' : ''}"><button type="button" class="iv-h" data-act="ivOtevri" data-id="${it.id}" aria-expanded="${otv}"><span class="iv-n"><b>${esc(it.n)}</b><small>${esc(popisIntervalu(it))}${it.sp ? ' · ' + esc(it.sp) : ''}</small></span><span class="iv-s"><i class="tecka" aria-hidden="true"></i><span>${esc(s.txt)}</span></span><span class="bar" aria-hidden="true"><i style="width:${s.u != null ? Math.max(3, Math.min(100, s.u * 100)).toFixed(0) : 0}%"></i></span>${ui('dolu', 'iv-sip')}</button>${otv ? `<div class="iv-d">
   <div class="iv-st"><div><small>Naposledy</small><b>${esc(nap || 'nezapsáno')}</b></div><div><small>Příště</small><b>${esc(nasl || (r ? 'chybí údaj' : '—'))}</b></div></div>
   ${it.rada ? `<p class="iv-rada">${esc(it.rada)}</p>` : ''}
   <div class="radek"><button type="button" class="btn pri sm" data-act="ivHotovo" data-id="${it.id}">${ui('ok')}Hotovo dnes</button><button type="button" class="btn sm" data-act="ivZapis" data-id="${it.id}">${ui('tuzka')}${r ? 'Zapsat jinou výměnu' : 'Zapsat poslední výměnu'}</button>${it.dily.length ? `<button type="button" class="btn sm" data-act="ivDily" data-id="${it.id}">Díly${ui('dal')}</button>` : ''}</div></div>` : ''}</li>`;
}
function zaznamHTML(r) {
  const [, m, d] = (r.d || '--').split('-').map(Number), pod = [r.km != null ? fmt(r.km) + ' km' : '', r.kde || '', r.kc != null ? cena(r.kc) : ''].filter(Boolean).join(' · ');
  const kdy = r.d ? (r.dp === 'm' ? m + '/' + r.d.slice(2, 4) : d + '. ' + m + '.') : r.km != null ? fmt(Math.round(r.km / 1000)) + ' tis.' : '—';
  return `<li class="hz"><button type="button" data-act="zaznam" data-id="${esc(r.id)}"><span class="hz-d">${kdy}</span><span class="hz-t"><b>${esc(r.items.map(x => x.n).join(', '))}</b>${pod ? `<small>${esc(pod)}</small>` : ''}${r.note ? `<small class="hz-p">${esc(r.note)}</small>` : ''}</span>${ui('tuzka')}</button></li>`;
}

/* ---------- datum: přesně / jen měsíc a rok / nevím ---------- */
const DAT_REZ = [['d', 'Přesně'], ['m', 'Měsíc a rok'], ['n', 'Nevím']];
function datumPole(p, r, rez) {
  const dp = r.d ? (r.dp === 'm' ? 'm' : 'd') : rez || 'd', zaklad = r.d || dnes();
  return `<fieldset class="pole dat" id="${p}-dat" data-r="${dp}"><legend>Kdy</legend><div class="seg dat-seg" role="group" aria-label="Jak přesně víš datum">${DAT_REZ.map(([k, n]) => `<button type="button" class="cip" data-act="datRez" data-p="${p}" data-r="${k}" aria-pressed="${dp === k}">${n}</button>`).join('')}</div>
   <input type="date" id="${p}-d" value="${esc(r.dp === 'm' ? dnes() : zaklad)}" max="${dnes()}" aria-label="Datum" ${dp === 'd' ? '' : 'hidden'}>
   <input type="month" id="${p}-m" value="${esc(zaklad.slice(0, 7))}" max="${dnes().slice(0, 7)}" aria-label="Měsíc a rok" placeholder="5/2025" ${dp === 'm' ? '' : 'hidden'}>
   <p class="dat-n" ${dp === 'n' ? '' : 'hidden'}>Bez data – hlídat se budou jen kilometry.</p></fieldset>`;
}
AKCE.datRez = el => {
  const p = el.dataset.p, f = $('#' + p + '-dat'); if (!f) return; f.dataset.r = el.dataset.r;
  $$('.dat-seg .cip', f).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.r === el.dataset.r)));
  $('#' + p + '-d').hidden = el.dataset.r !== 'd'; $('#' + p + '-m').hidden = el.dataset.r !== 'm'; $('.dat-n', f).hidden = el.dataset.r !== 'n';
  if (p === 'iz') izNahled();
};
/* přečte datum z pole: { d: 'YYYY-MM-DD' | '', dp: 'm' | undefined } */
function datumCti(p) {
  const f = $('#' + p + '-dat'), r = f ? f.dataset.r : 'd';
  if (r === 'n') return { d: '' };
  if (r === 'm') {
    const v = $('#' + p + '-m').value.trim(); let m = /^(\d{4})-(\d{1,2})$/.exec(v), y, mo;
    if (m) { y = m[1]; mo = m[2]; } else { m = /^(\d{1,2})\s*[/.]\s*(\d{4})$/.exec(v); if (m) { y = m[2]; mo = m[1]; } }
    return y ? { d: y + '-' + dve(+mo) + '-01', dp: 'm' } : { d: '' };
  }
  return { d: $('#' + p + '-d').value || '' };
}

/* ---------- poslední výměna u intervalu: stačí kilometry nebo datum ---------- */
function otevriIvZapis(id) {
  const it0 = INTERVALY.find(x => x.id === id); if (!it0) return; const it = ivEff(it0), odo = D.car.odo, vlastni = !!(D.car.iv && D.car.iv[id]);
  otevri('ivzapis', {
    nad: 'Poslední výměna', titul: it.n, telo: `<form id="iz-f" data-form="ivZapis" data-id="${id}" novalidate>
   <p class="note">Stačí kilometry, nebo datum – appka z toho spočítá, kdy přijde další.</p>
   <fieldset class="pole"><legend>Nájezd při výměně</legend><div class="iz-km"><input id="iz-km" inputmode="numeric" autocomplete="off" placeholder="${it.km ? 'např. 180 000' : 'nepovinné'}" data-in="izNahled" aria-label="Nájezd při výměně v kilometrech"><span>km</span></div>${odo != null ? `<div class="volby"><button type="button" class="cip" data-act="izTed">${ui('ok')}Teď · ${fmt(odo)} km</button></div>` : ''}</fieldset>
   ${datumPole('iz', {}, it.mo ? 'm' : 'n')}
   <div class="iz-nahled" id="iz-nahled" aria-live="polite"></div>
   ${it.rada ? `<p class="iv-rada">${esc(it.rada)}</p>` : ''}
   <details class="iz-vic"${vlastni ? ' open' : ''}><summary>Interval a další údaje</summary>
    <div class="dvoj"><label class="pole" for="iz-ik"><span>Hlídat po (km)</span><input id="iz-ik" inputmode="numeric" autocomplete="off" value="${it.km ? fmt(it.km) : ''}" placeholder="bez km" data-in="izNahled"></label><label class="pole" for="iz-im"><span>Hlídat po (měsících)</span><input id="iz-im" inputmode="numeric" autocomplete="off" value="${it.mo || ''}" placeholder="bez času" data-in="izNahled"></label></div>
    <p class="note iz-vyr">Výrobce: ${esc(popisIntervalu(it0) || '—')}.${vlastni ? ` <button type="button" class="lnk" data-act="izVychozi">Vrátit jeho interval</button>` : ''}</p>
    <div class="dvoj"><label class="pole" for="iz-kc"><span>Cena (Kč)</span><input id="iz-kc" inputmode="numeric" autocomplete="off"></label><label class="pole" for="iz-kde"><span>Kde</span><input id="iz-kde" autocomplete="off" placeholder="servis, doma…"></label></div>
    <label class="pole" for="iz-note"><span>Poznámka</span><textarea id="iz-note" class="ta" rows="2"></textarea></label></details>
   <p class="chyba" id="iz-ch" hidden>Vyplň nájezd, nebo datum výměny.</p></form>`,
    pata: `<div class="radek"><button type="submit" form="iz-f" class="btn pri plna">${ui('ok')}Uložit</button></div>`
  });
  izNahled();
}
const izInt = () => ({ km: cislo($('#iz-ik').value), mo: cislo($('#iz-im').value) });
function izNahled() {
  const el = $('#iz-nahled'); if (!el) return;
  const km = cislo($('#iz-km').value), { d } = datumCti('iz'), iv = izInt(), odo = D.car.odo, out = [];
  if (km != null && iv.km) { const dal = km + iv.km, zb = odo != null ? dal - Math.max(odo, km) : null; out.push(`<b>při ${fmt(dal)} km</b>${zb != null ? `<small class="${zb < 0 ? 'over' : zb < iv.km * .2 ? 'soon' : 'ok'}">${zb < 0 ? 'přetaženo o ' + fmt(-zb) + ' km' : 'za ' + fmt(zb) + ' km'}</small>` : ''}`); }
  if (d && iv.mo) { const k = new Date(d + 'T12:00:00'); k.setMonth(k.getMonth() + iv.mo); const zb = Math.round((k - Date.now()) / (30.44 * 864e5)); out.push(`<b>do ${mesRok(k)}</b><small class="${zb < 0 ? 'over' : zb < 2 ? 'soon' : 'ok'}">${zb < 0 ? 'mělo být před ' + (-zb) + ' měs.' : 'za ' + zb + ' měs.'}</small>`); }
  const pozn = km != null && odo != null && km > odo ? '<p class="iz-pozn">Je to víc než aktuální nájezd – ten se posune na ' + fmt(km) + ' km.</p>' : '';
  el.innerHTML = out.length ? `<span class="iz-t">Další výměna</span><div class="iz-r">${out.map(x => `<div>${x}</div>`).join('')}</div>${pozn}` : `<span class="iz-t">Další výměna</span><p class="iz-nic">${km == null && !d ? 'Zadej nájezd nebo datum výměny.' : iv.km && km == null ? 'Bez nájezdu nejde hlídat kilometry.' : iv.mo && !d ? 'Bez data nejde hlídat čas.' : 'Interval nemá nastavené km ani měsíce.'}</p>${pozn}`;
}
VSTUP.izNahled = izNahled;
/* kilometry se po opuštění pole naformátují s mezerami (180 000) */
document.addEventListener('focusout', e => { const t = e.target; if (t && /^(iz-km|iz-ik|zz-km|iz-kc|zz-kc)$/.test(t.id)) { const n = cislo(t.value); if (n != null) t.value = fmt(n); } });
document.addEventListener('change', e => { if (e.target && (e.target.id === 'iz-d' || e.target.id === 'iz-m')) izNahled(); });
AKCE.izTed = () => { const i = $('#iz-km'); i.value = fmt(D.car.odo); const f = $('#iz-dat'); if (f && f.dataset.r !== 'd') AKCE.datRez({ dataset: { p: 'iz', r: 'd' } }); $('#iz-d').value = dnes(); izNahled(); };
AKCE.izVychozi = () => { const id = $('#iz-f').dataset.id, it = INTERVALY.find(x => x.id === id); $('#iz-ik').value = it.km ? fmt(it.km) : ''; $('#iz-im').value = it.mo || ''; izNahled(); };
FORMULARE.ivZapis = f => {
  const id = f.dataset.id, it0 = INTERVALY.find(x => x.id === id), km = cislo($('#iz-km').value), dt = datumCti('iz');
  $('#iz-ch').hidden = km != null || !!dt.d; if (km == null && !dt.d) { $('#iz-km').focus(); return; }
  const iv = izInt(), puv = { km: it0.km || null, mo: it0.mo || null };
  if ((iv.km || null) === puv.km && (iv.mo || null) === puv.mo) { if (D.car.iv) delete D.car.iv[id]; } else { D.car.iv = Object.assign({}, D.car.iv, { [id]: { km: iv.km || null, mo: iv.mo || null } }); }
  uloz('car');
  const rec = { d: dt.d, km, items: [{ t: 'iv', id, n: it0.n }], kc: cislo($('#iz-kc').value), kde: $('#iz-kde').value.trim(), note: $('#iz-note').value.trim() }; if (dt.dp) rec.dp = dt.dp;
  const rid = zapisServis(rec); zavri('ivzapis'); ivOtv = id; prekresli();
  const s = stavIntervalu(it0), nasl = [s.dalsiKm != null ? 'při ' + fmt(s.dalsiKm) + ' km' : '', s.kdy ? 'do ' + mesRok(s.kdy) : ''].filter(Boolean).join(' · ');
  toast(it0.n + (nasl ? ': příště ' + nasl : ': zapsáno'), 'Vrátit', () => { smazServis(rid); prekresli(); });
};
function kresliServis() {
  const S = intervalyPodleNutnosti(), HI = historie(), poc = { over: 0, soon: 0 }; S.forEach(x => { if (poc[x.s.c] != null) poc[x.s.c]++; });
  let rok = null, hist = '';
  const rokKc = {}, celkem = HI.reduce((s, r) => { const y = r.d ? r.d.slice(0, 4) : 'Bez data'; rokKc[y] = (rokKc[y] || 0) + (r.kc || 0); return s + (r.kc || 0); }, 0);
  HI.forEach(r => { const y = r.d ? r.d.slice(0, 4) : 'Bez data'; if (y !== rok) { rok = y; hist += `<li class="rok"><span>${y}</span>${rokKc[y] ? `<span class="rok-kc">${cena(rokKc[y])}</span>` : ''}</li>`; } hist += zaznamHTML(r); });
  $('#servis-in').innerHTML = `
  <div class="serv-top">${najezdHTML()}<button type="button" class="btn pri" data-act="zaznamNovy">${ui('plus')}Zapsat servis</button></div>
  <section class="blok"><div class="blok-h"><h2>Intervaly</h2><span class="souhrn">${poc.over ? `<span class="stav over"><i class="tecka" aria-hidden="true"></i>${poc.over} po termínu</span>` : ''}${poc.soon ? `<span class="stav soon"><i class="tecka" aria-hidden="true"></i>${poc.soon} brzy</span>` : ''}</span></div><ul class="ivs">${S.map(intervalHTML).join('')}</ul></section>
  <section class="blok"><div class="blok-h"><h2>Historie</h2><span class="souhrn">${HI.length ? HI.length + ' ' + sklon(HI.length, 'záznam', 'záznamy', 'záznamů') : ''}</span></div>${celkem ? `<div class="hist-sum"><span>Do auta celkem</span><b>${cena(celkem)}</b></div>` : ''}${HI.length ? `<ol class="hist">${hist}</ol>` : `<p class="prazdno">Historie je zatím prázdná. Zapiš první servis – třeba poslední výměnu oleje – a intervaly se z ní začnou počítat.</p>`}</section>`;
}
AKCE.ivOtevri = el => { ivOtv = ivOtv === el.dataset.id ? null : el.dataset.id; kresliServis(); const b = $(`.iv-h[data-id="${ivOtv || el.dataset.id}"]`); if (b) b.focus({ preventScroll: true }); };
AKCE.ivHotovo = el => {
  const it = INTERVALY.find(x => x.id === el.dataset.id);
  if (it.km && D.car.odo == null) { toast('Nejdřív zadej aktuální nájezd'); const b = $('#servis-in .odo-b'); if (b) { b.scrollIntoView({ block: 'center' }); b.click(); } return; }
  const id = zapisServis({ d: dnes(), km: D.car.odo, items: [{ t: 'iv', id: it.id, n: it.n }], kc: null, kde: '', note: '' });
  prekresli(); toast(it.n + ': zapsáno dnes' + (D.car.odo != null ? ' při ' + fmt(D.car.odo) + ' km' : ''), 'Vrátit', () => { smazServis(id); prekresli(); });
};
AKCE.ivZapis = el => otevriIvZapis(el.dataset.id);
AKCE.ivDily = el => otevriDilyIntervalu(INTERVALY.find(x => x.id === el.dataset.id));

/* ---------- zápis / úprava záznamu ---------- */
let ZZ = null;
function otevriZaznam(pred, po) {
  const r = pred || {}; ZZ = { id: r.id || null, items: klon(r.items || []), po: po || null };
  otevri('zaznam', {
    nad: 'Servis', titul: ZZ.id ? 'Upravit záznam' : 'Zapsat servis', telo: `<form id="zz-f" data-form="zaznam" novalidate>
   <label class="pole" for="zz-km"><span>Nájezd (km)</span><input id="zz-km" inputmode="numeric" autocomplete="off" value="${r.km != null ? fmt(r.km) : !ZZ.id && D.car.odo != null ? fmt(D.car.odo) : ''}"></label>
   ${datumPole('zz', ZZ.id ? r : Object.assign({}, r, { d: r.d || dnes() }))}
   <p class="chyba" id="zz-chd" hidden>Vyplň nájezd, nebo datum.</p>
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
  const dt = datumCti('zz'), d = dt.d, km = cislo($('#zz-km').value), t = $('#zz-q').value.trim(); if (t) ZZ.items.push({ t: 'txt', n: t.slice(0, 120) });
  $('#zz-chd').hidden = !!d || km != null; $('#zz-ch').hidden = !!ZZ.items.length;
  if (!d && km == null) { $('#zz-km').focus(); return; }
  if (!ZZ.items.length) { $('#zz-q').focus(); return; }
  const nove = !ZZ.id; zapisServis({ id: ZZ.id || undefined, d, ...(dt.dp ? { dp: dt.dp } : {}), km, items: ZZ.items, kc: cislo($('#zz-kc').value), kde: $('#zz-kde').value.trim(), note: $('#zz-note').value.trim() });
  if (ZZ.po) ZZ.po(); zavri('zaznam'); if (otevreny('seznam')) zavri('seznam'); prekresli(); toast(nove ? 'Servis zapsán' : 'Záznam upraven');
};
AKCE.zaznamNovy = () => otevriZaznam(null);
AKCE.zaznam = el => { const r = H[el.dataset.id]; if (r) otevriZaznam(r); };
AKCE.zzSmaz = () => { const r = smazServis(ZZ.id); zavri('zaznam'); prekresli(); toast('Záznam smazán', 'Vrátit', () => { if (r) { H[r.id] = r; ulozH(r.id); prekresli(); } }); };
