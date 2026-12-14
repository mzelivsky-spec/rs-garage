/* ===================== RS GARAGE – SERVIS =====================
   Intervaly (počítají se z historie), historie servisů a zápis záznamu (jeden záznam = víc položek). */
'use strict';

let ivOtv = null, hzOtv = null;
const mesice = m => { const n = Math.round(m), y = Math.floor(n / 12); return n < 1 ? 'méně než měsíc' : n >= 24 ? y + ' ' + sklon(y, 'rok', 'roky', 'let') : n + ' ' + sklon(n, 'měsíc', 'měsíce', 'měsíců'); };
/* krátký stav vpravo: jen to, co hlídá víc (km, nebo čas) */
function ivKratce(s) {
  if (s.c === 'na') return s.txt;
  const kmVic = s.zbKm != null && (s.kdy == null || (s.uk ?? 0) >= (s.um ?? 0));
  if (kmVic) return s.zbKm < 0 ? 'přetaženo o ' + fmt(-s.zbKm) + ' km' : 'za ' + fmt(s.zbKm) + ' km';
  return (s.zbMes < 0 ? 'mělo být do ' : 'do ') + mesRok(s.kdy);
}
/* řádek pod lištou: kdy naposledy a kolik zbývá */
function ivZbyva(s) {
  const r = s.r, nap = r ? (r.d ? datumText(r) : fmt(r.km) + ' km') : '', z = [];
  if (s.zbKm != null) z.push(s.zbKm < 0 ? 'přetaženo o ' + fmt(-s.zbKm) + ' km' : fmt(s.zbKm) + ' km');
  if (s.zbMes != null) z.push(s.zbMes < 0 ? 'po termínu ' + mesice(-s.zbMes) : mesice(s.zbMes));
  const zb = z.length ? (z.every(t => /přetaženo|po termínu/.test(t)) ? z.join(' · ') : 'zbývá ' + z.join(' · ')) : '';
  return [nap ? 'naposledy ' + nap : '', zb].filter(Boolean).join(' · ');
}
/* hlavní údaj řádku: zbývá X / Y (Z %) – podle toho, co nastane dřív (km, nebo čas) */
const ivRoky = mo => mo % 12 === 0 ? mo / 12 + ' ' + sklon(mo / 12, 'rok', 'roky', 'let') : mo + ' měs.';
function ivHodnota(it, s) {
  const p = Math.round((s.u || 0) * 100), kmVic = s.zbKm != null && (s.zbMes == null || (s.uk ?? 0) >= (s.um ?? 0));
  if (kmVic) return s.zbKm < 0 ? { t: 'přetaženo o', v: fmt(-s.zbKm) + ' km', z: '', p } : { t: 'zbývá', v: fmt(s.zbKm) + ' km', z: it.km ? ' / ' + fmt(it.km) + ' km' : '', p };
  return s.zbMes < 0 ? { t: 'po termínu', v: mesice(-s.zbMes), z: '', p } : { t: 'zbývá', v: mesice(s.zbMes), z: it.mo ? ' / ' + ivRoky(it.mo) : '', p };
}
/* barva podle toho, kolik z intervalu už ubylo (po termínu a těsně před ním: světlá oranžová, ne červená) */
const ivUroven = s => s.c === 'over' || s.u >= .9 ? 'l4' : s.u >= .6 ? 'l3' : s.u >= .3 ? 'l2' : 'l1';
/* „4 měsíce“ → ['4', 'měsíce'] (velké číslo + jednotka) */
const ivRozdel = v => { const m = String(v).match(/^([\d\s ]+)\s+(.+)$/); return m ? [m[1].trim(), m[2]] : v === 'méně než měsíc' ? ['<1', 'měsíc'] : ['', v]; };
/* kolik z intervalu ještě zbývá (0–1) */
const ivZbyvaPodil = s => Math.max(0, Math.min(1, 1 - (s.u || 0)));
/* lišta z dílků: plné dílky = kolik zbývá, ubývají jako život ve hře */
function ivDilky(s, n, cls) {
  const on = s.u == null ? 0 : Math.max(ivZbyvaPodil(s) > 0 ? 1 : 0, Math.round(ivZbyvaPodil(s) * n));
  let h = ''; for (let i = 0; i < n; i++) h += i < on ? (i === on - 1 ? '<i class="on k"></i>' : '<i class="on"></i>') : '<i></i>';
  return `<span class="ivseg${cls ? ' ' + cls : ''}" style="--n:${n}" aria-hidden="true">${h}</span>`;
}
const ivNaposledy = r => r ? (datumText(r) || (r.km != null ? fmt(r.km) + ' km' : '')) : '';
function intervalHTML(x) {
  const it = x.it, s = x.s, otv = ivOtv === it.id, r = s.r, znamo = s.u != null, h = znamo ? ivHodnota(it, s) : null, po = znamo && s.c === 'over';
  const nasl = [s.dalsiKm != null ? 'při ' + fmt(s.dalsiKm) + ' km' : '', s.kdy ? 'do ' + mesRok(s.kdy) : ''].filter(Boolean).join(' · ');
  const nap = r ? [r.km != null ? fmt(r.km) + ' km' : '', datumText(r)].filter(Boolean).join(' · ') : '';
  const [num, jed] = h ? ivRozdel(h.v) : ['', ''];
  const hodn = !znamo ? `<span class="iv-nez">${esc(r ? s.txt : 'nezapsáno')}</span>`
    : `${po ? `<span class="iv-po">${h.t === 'po termínu' ? 'Po termínu' : 'Přetaženo'}</span>` : '<span class="sr">zbývá </span>'}<b>${esc(num)}</b> ${esc(jed)}`;
  const pod = !znamo ? ''
    : po ? (ivNaposledy(r) ? 'naposledy ' + esc(ivNaposledy(r)) : '')
    : `zbývá <b>${Math.round(ivZbyvaPodil(s) * 100)} %</b> · interval ${esc(popisIntervalu(it))}`;
  return `<li class="iv ${s.c}${znamo ? ' ' + ivUroven(s) : ''}${otv ? ' otv' : ''}"><div class="ivr"><button type="button" class="iv-h" data-act="ivOtevri" data-id="${it.id}" aria-expanded="${otv}"><span class="iv-n"><b>${esc(it.n)}</b>${it.sp ? `<small>${esc(it.sp)}</small>` : ''}</span><span class="iv-v">${hodn}</span></button>`
    + ivDilky(s, 12)
    + `<button type="button" class="iv-reset" data-act="${znamo ? 'ivHotovo' : 'ivZapis'}" data-id="${it.id}" aria-label="${esc(it.n)}: ${znamo ? 'hotovo dnes' : 'zapsat poslední výměnu'}">${znamo ? 'Reset' : 'Zapsat'}</button>`
    + (pod ? `<span class="iv-pod">${pod}</span>` : '') + `</div>
  ${otv ? `<div class="iv-d">
   <div class="iv-st"><div><small>Naposledy</small><b>${esc(nap || 'nezapsáno')}</b></div><div><small>Příště</small><b>${esc(nasl || (r ? 'chybí údaj' : '—'))}</b></div></div>
   ${it.rada ? `<p class="iv-rada">${esc(it.rada)}</p>` : ''}
   <div class="radek"><button type="button" class="btn pri sm" data-act="ivHotovo" data-id="${it.id}">${ui('ok')}Hotovo dnes</button><button type="button" class="btn sm" data-act="ivZapis" data-id="${it.id}">${ui('tuzka')}${r ? 'Zapsat jinou výměnu' : 'Zapsat poslední výměnu'}</button>${it.dily.length ? `<button type="button" class="btn sm" data-act="ivDily" data-id="${it.id}">Díly${ui('dal')}</button>` : ''}</div></div>` : ''}</li>`;
}
/* dlaždice „Příští servis“: nejbližší interval, který ještě není po termínu */
function pristiHTML(S) {
  const x = S.find(y => y.s.u != null && y.s.c !== 'over'); if (!x) return '';
  const it = x.it, s = x.s, h = ivHodnota(it, s), [num, jed] = ivRozdel(h.v);
  const kdy = [s.kdy ? 'do ' + mesRok(s.kdy) : '', s.dalsiKm != null ? 'při ' + fmt(s.dalsiKm) + ' km' : ''].filter(Boolean).join(' · ');
  return `<button type="button" class="ivn ${ivUroven(s)}" data-act="ivNa" data-id="${it.id}" aria-label="Příští servis: ${esc(it.n)}, zbývá ${esc(h.v)}${kdy ? ', ' + esc(kdy) : ''}. Otevřít.">
   <span class="ivn-l"><span class="ivn-tag">Příští servis</span>${kdy ? `<span class="ivn-kdy">${esc(kdy)}</span>` : ''}</span>
   <span class="ivn-m"><b>${esc(it.n)}</b><span class="ivn-big"><b>${esc(num)}</b>${esc(jed)}</span></span>
   ${ivDilky(s, 20, 'velka')}
   <span class="ivn-f"><span>zbývá <b>${Math.round(ivZbyvaPodil(s) * 100)} %</b> · interval ${esc(popisIntervalu(it))}</span>${ivNaposledy(s.r) ? `<span>naposledy ${esc(ivNaposledy(s.r))}</span>` : ''}</span></button>`;
}
/* ťuknutí na Příští servis: otevře Deník (i z listu Vůz) a rozbalí řádek intervalu */
AKCE.ivNa = el => {
  const id = el.dataset.id, jinde = pohled !== 'servis'; ivOtv = id;
  if (jinde) jdi('servis'); else kresliServis();
  const b = $(`.iv-h[data-id="${CSS.escape(id)}"]`); if (!b) return;
  b.closest('.iv').scrollIntoView({ block: 'center', behavior: jinde || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); b.focus({ preventScroll: true });
};
/* kondice vozu: „pavouk“ z intervalů – každý klín = jeden interval, plný klín = celý interval, barevná část = kolik zbývá.
   Pořadí paprsků je pevné (PORADI): krátké názvy po stranách, dlouhé nahoře/dole a na úhlopříčkách, ať se popisky vejdou. */
function kondiceHTML() {
  const PORADI = ['olej', 'brzdkap', 'stk', 'rozvody', 'kabina', 'palivo', 'sterace', 'vzduch'], poz = it => { const i = PORADI.indexOf(it.id); return i < 0 ? 99 : i; };
  const L = INTERVALY.slice().sort((a, b) => poz(a) - poz(b)).map(it => ({ it: ivEff(it), s: stavIntervalu(it) })), n = L.length;
  const cx = 195, cy = 165, R = 96, r0 = 17, B = 6, mez = 2.6, pul = 180 / n - 3;
  const dalsi = intervalyPodleNutnosti().find(x => x.s.u != null && x.s.c !== 'over');
  const p = (a, r) => { const t = (a - 90) * Math.PI / 180; return (cx + r * Math.cos(t)).toFixed(1) + ' ' + (cy + r * Math.sin(t)).toFixed(1); };
  const pas = (a, r1, r2) => `M${p(a - pul, r2)}A${r2} ${r2} 0 0 1 ${p(a + pul, r2)}L${p(a + pul, r1)}A${r1} ${r1} 0 0 0 ${p(a - pul, r1)}Z`;
  let s = `<defs><radialGradient id="kdg"><stop offset="0" stop-color="#22252c"/><stop offset=".55" stop-color="#1a1c22"/><stop offset="1" stop-color="#121317"/></radialGradient></defs>`
    + `<circle class="kd-disk" cx="${cx}" cy="${cy}" r="${R + 14}"/><circle class="kd-bez" cx="${cx}" cy="${cy}" r="${R + 9}"/>`;
  for (let i = 0; i < 72; i++) { const a = i * 5, M = i % 9 === 0; s += `<line class="kd-tk${M ? ' M' : ''}" x1="${p(a, R + 9).split(' ')[0]}" y1="${p(a, R + 9).split(' ')[1]}" x2="${p(a, R + (M ? 16 : 12.5)).split(' ')[0]}" y2="${p(a, R + (M ? 16 : 12.5)).split(' ')[1]}"/>`; }
  L.forEach((x, w) => {
    const a = w * 360 / n, st = x.s, zn = st.u != null, po = zn && st.c === 'over', pr = dalsi && dalsi.it.id === x.it.id, zb = zn ? ivZbyvaPodil(st) : 0;
    const on = zn ? Math.max(zb > 0 ? 1 : 0, Math.round(zb * B)) : 0, lv = !zn ? 'na' : (po ? 'over ' : '') + ivUroven(st) + (pr ? ' pristi' : '');
    let pasy = ''; for (let b = 0; b < B; b++) { const r1 = r0 + b * (R - r0) / B + (b ? mez / 2 : 0), r2 = r0 + (b + 1) * (R - r0) / B - mez / 2;
      pasy += `<path class="kd-pas${b < on ? ' on' : ''}${b === on - 1 ? ' k' : ''}" style="--i:${b};--w:${w}" d="${pas(a, r1, r2)}"/>`; }
    const [tx, ty] = p(a, R + 30).split(' ').map(Number), sn = Math.sin(a * Math.PI / 180), up = Math.cos(a * Math.PI / 180), anch = Math.abs(sn) < .3 ? 'middle' : sn > 0 ? 'start' : 'end', y = +(ty - 2 - up * 9).toFixed(1);
    const hod = !zn ? '+ ZAPSAT' : po ? 'PO TERMÍNU' : Math.round(zb * 100) + ' %', stav = !zn ? 'nezapsáno' : po ? 'po termínu' : 'zbývá ' + Math.round(zb * 100) + ' %';
    const chx = anch === 'middle' ? tx - 25 : anch === 'start' ? tx : tx - 50;
    const chip = pr ? `<g class="kd-chip"><rect x="${chx}" y="${y - 30}" width="50" height="15" transform="skewX(-14) translate(${((y - 30) * Math.tan(14 * Math.PI / 180)).toFixed(1)} 0)"/><text x="${chx + 25}" y="${y - 18.5}" text-anchor="middle">PŘÍŠTÍ</text></g>` : '';
    s += `<a class="kd-k ${lv}" href="#servis" data-act="ivNa" data-id="${x.it.id}" aria-label="${esc(x.it.n)}: ${stav}${pr ? ', příští servis' : ''}. Otevřít v Deníku."><path class="kd-hit" d="${pas(a, r0 - 4, R + 4)}"/><g class="kd-g">${pasy}</g>${chip}<text class="kd-t" x="${tx}" y="${y}" text-anchor="${anch}"><tspan class="kd-n">${esc(x.it.kr || x.it.n)}</tspan><tspan class="kd-v" x="${tx}" dy="16">${hod}</tspan></text></a>`;
  });
  s += `<circle class="kd-hub-o" cx="${cx}" cy="${cy}" r="11"/><circle class="kd-hub" cx="${cx}" cy="${cy}" r="4"/>`;
  return `<div class="kd"><svg viewBox="0 0 390 332" role="group" aria-label="Kondice vozu">${s}</svg></div>`;
}
/* karta výkonu: Stage 1 proti sériovému stavu (čísla z VUZ.fakta, nic dalšího se nedopočítává) */
function vykonHTML(bezMotoru) {
  const fakt = n => (VUZ.fakta.find(f => f[0] === n) || []), f = fakt('Výkon');
  const cti = t => [+(String(t || '').match(/(\d+)\s*kW/) || [])[1] || 0, +(String(t || '').match(/(\d+)\s*N·m/) || [])[1] || 0];
  const [kw, nm] = cti(f[1]), [kw0, nm0] = cti(String(f[2] || '').split('sériově')[1]);
  if (!kw || !nm || !kw0 || !nm0 || !VUZ.ladeni) return '';
  const radek = (n, v, v0, jed, max) => { const a = v0 / max * 100, b = v / max * 100, d = v - v0;
    return `<div class="vyk-st"><span class="vyk-l">${n}</span><span class="vyk-v">${v}<small>${jed}</small><em>${d >= 0 ? '+' : '−'}${Math.abs(d)}</em><span class="sr"> (sériově ${v0} ${jed})</span></span><span class="vyk-bar" aria-hidden="true"><i class="s" style="width:${a.toFixed(1)}%"></i><i class="g" style="left:${Math.min(a, b).toFixed(1)}%;width:${Math.abs(b - a).toFixed(1)}%"></i></span></div>`; };
  const motor = [fakt('Motor')[1] ? fakt('Motor')[1] + ' ' + VUZ.motor : '', fakt('Převodovka')[1] || ''].filter(Boolean).join(' · ');
  return `<section class="vyk" aria-label="Výkon vozu"><div class="vyk-t"><span class="vyk-cls"><b>${esc(VUZ.ladeni.toUpperCase())}</b><span>${kw} kW</span></span>${motor && !bezMotoru ? `<span class="vyk-car">${esc(motor)}</span>` : ''}</div>
   ${radek('Výkon', kw, kw0, 'kW', 200)}${radek('Točivý moment', nm, nm0, 'N·m', 500)}
   <p class="vyk-leg" aria-hidden="true"><i></i>sériově ${kw0} kW · ${nm0} N·m<i class="g"></i>${esc(VUZ.ladeni)}</p></section>`;
}
/* historie: datum v řádku (rok je v nadpisu skupiny) – 22. 10. / červenec / 165 tis. km */
const MESICE = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const hzDen = r => r.d ? (r.dp === 'm' ? MESICE[+r.d.slice(5, 7) - 1] : +r.d.slice(8, 10) + '. ' + +r.d.slice(5, 7) + '.') : r.km != null ? fmt(Math.round(r.km / 1000)) + ' tis. km' : '—';
const hzTyp = r => r.items.some(x => x.t === 'iv') ? 'hz-iv' : r.items.some(x => x.t === 'dil') ? 'hz-dl' : 'hz-tx';
function zaznamHTML(r) {
  const otv = hzOtv === r.id, nazev = r.items.map(x => x.n).join(', ');
  const meta = [r.kde || '', r.km != null && r.d ? fmt(r.km) + ' km' : ''].filter(Boolean).join(' · ');
  const odkazy = r.items.some(x => x.t === 'dil' && ASM[x.id]), pol = r.items.length > 1 || odkazy
    ? `<ul class="hz-pol" aria-label="Co se dělalo">${r.items.map(x => x.t === 'dil' && ASM[x.id] ? `<li><button type="button" class="hz-dil" data-act="dil" data-id="${esc(x.id)}">${esc(x.n)}${ui('dal')}</button></li>` : `<li><span>${esc(x.n)}</span></li>`).join('')}</ul>` : '';
  return `<li class="hz ${hzTyp(r)}${otv ? ' otv' : ''}"><button type="button" class="hz-h" data-act="hzOtevri" data-id="${esc(r.id)}" aria-expanded="${otv}"><span class="hz-d">${esc(hzDen(r))}</span><span class="hz-t"><b>${esc(nazev)}</b>${meta ? `<small>${esc(meta)}</small>` : ''}</span><span class="hz-c">${r.kc != null ? `${esc(fmt(r.kc))}<small>Kč</small>` : ''}</span></button>${otv ? `<div class="hz-x">
   ${pol}${r.note ? `<p class="hz-note">${esc(r.note)}</p>` : ''}
   <button type="button" class="btn sm" data-act="zaznam" data-id="${esc(r.id)}">${ui('tuzka')}Upravit záznam</button></div>` : ''}</li>`;
}
AKCE.hzOtevri = el => { const id = el.dataset.id; hzOtv = hzOtv === id ? null : id; kresliServis(); const b = $(`.hz-h[data-id="${CSS.escape(id)}"]`); if (b) b.focus({ preventScroll: true }); };

/* ---------- datum: přesně / jen měsíc a rok / nevím ---------- */
const DAT_REZ = [['d', 'Přesně'], ['m', 'Měsíc a rok'], ['n', 'Nevím']];
function datumPole(p, r, rez) {
  const dp = r.d ? (r.dp === 'm' ? 'm' : 'd') : rez || 'd', zaklad = r.d || dnes();
  return `<fieldset class="pole dat" id="${p}-dat" data-r="${dp}"><legend>Kdy</legend><div class="seg dat-seg" role="group" aria-label="Jak přesně víš datum">${DAT_REZ.map(([k, n]) => `<button type="button" class="cip" data-act="datRez" data-p="${p}" data-r="${k}" aria-pressed="${dp === k}">${n}</button>`).join('')}</div>
   <input type="date" id="${p}-d" value="${esc(r.dp === 'm' ? dnes() : zaklad)}" max="${dnes()}" aria-label="Datum" ${dp === 'd' ? '' : 'hidden'}>
   <input type="month" id="${p}-m" value="${esc(zaklad.slice(0, 7))}" max="${dnes().slice(0, 7)}" aria-label="Měsíc a rok" placeholder="5/2025" ${dp === 'm' ? '' : 'hidden'}>
   <p class="dat-n" hidden></p></fieldset>`;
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
  const it0 = INTERVALY.find(x => x.id === id); if (!it0) return; const it = ivEff(it0), odo = odoTed(), vlastni = !!(D.car.iv && D.car.iv[id]);
  otevri('ivzapis', {
    nad: 'Poslední výměna', titul: it.n, telo: `<form id="iz-f" data-form="ivZapis" data-id="${id}" novalidate>
   
   <fieldset class="pole"><legend>Nájezd při výměně</legend><div class="iz-km"><input id="iz-km" inputmode="numeric" autocomplete="off" placeholder="${it.km ? 'např. 180 000' : 'nepovinné'}" data-in="izNahled" aria-label="Nájezd při výměně v kilometrech"><span>km</span></div>${odo != null ? `<div class="volby"><button type="button" class="cip" data-act="izTed">${ui('ok')}Teď · ${jeOdhad() ? '~' : ''}${fmt(odo)} km</button></div>` : ''}</fieldset>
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
  const km = cislo($('#iz-km').value), { d } = datumCti('iz'), iv = izInt(), odo = odoTed(), out = [];
  if (km != null && iv.km) { const dal = km + iv.km, zb = odo != null ? dal - Math.max(odo, km) : null; out.push(`<b>při ${fmt(dal)} km</b>${zb != null ? `<small class="${zb < 0 ? 'over' : zb < iv.km * .2 ? 'soon' : 'ok'}">${zb < 0 ? 'přetaženo o ' + fmt(-zb) + ' km' : 'za ' + fmt(zb) + ' km'}</small>` : ''}`); }
  if (d && iv.mo) { const k = new Date(d + 'T12:00:00'); k.setMonth(k.getMonth() + iv.mo); const zb = Math.round((k - Date.now()) / (30.44 * 864e5)); out.push(`<b>do ${mesRok(k)}</b><small class="${zb < 0 ? 'over' : zb < 2 ? 'soon' : 'ok'}">${zb < 0 ? 'mělo být před ' + (-zb) + ' měs.' : 'za ' + zb + ' měs.'}</small>`); }
  const pozn = km != null && odo != null && km > odo ? '<p class="iz-pozn">Je to víc než aktuální nájezd – ten se posune na ' + fmt(km) + ' km.</p>' : '';
  el.innerHTML = out.length ? `<span class="iz-t">Další výměna</span><div class="iz-r">${out.map(x => `<div>${x}</div>`).join('')}</div>${pozn}` : `<span class="iz-t">Další výměna</span><p class="iz-nic">${km == null && !d ? 'Zadej nájezd nebo datum výměny.' : iv.km && km == null ? 'Bez nájezdu nejde hlídat kilometry.' : iv.mo && !d ? 'Bez data nejde hlídat čas.' : 'Interval nemá nastavené km ani měsíce.'}</p>${pozn}`;
}
VSTUP.izNahled = izNahled;
/* kilometry se po opuštění pole naformátují s mezerami (180 000) */
document.addEventListener('focusout', e => { const t = e.target; if (t && /^(iz-km|iz-ik|zz-km|iz-kc|zz-kc)$/.test(t.id)) { const n = cislo(t.value); if (n != null) t.value = fmt(n); } });
document.addEventListener('change', e => { if (e.target && (e.target.id === 'iz-d' || e.target.id === 'iz-m')) izNahled(); });
AKCE.izTed = () => { const i = $('#iz-km'); i.value = fmt(odoTed()); const f = $('#iz-dat'); if (f && f.dataset.r !== 'd') AKCE.datRez({ dataset: { p: 'iz', r: 'd' } }); $('#iz-d').value = dnes(); izNahled(); };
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
/* jednou za 4 týdny: sedí odhad nájezdu? Sedí / Opravit / vyfotit tachometr (fotku přečte Claude) */
function odhadHTML() {
  if (!odoPotvrdit()) return '';
  return `<div class="odh"><span class="odh-t">Sedí nájezd?</span><b class="odh-v">~${esc(fmt(odoTed()))}<small>km</small></b><div class="odh-a"><button type="button" class="odh-b pri" data-act="odhSedi">${ui('ok')}Sedí</button><button type="button" class="odh-b" data-act="odhOprav">Opravit</button><button type="button" class="odh-b" data-act="odhFoto" hidden>${ui('foto')}Tacho</button></div><input type="file" id="odh-file" accept="image/*" capture="environment" hidden></div>`;
}
AKCE.odhSedi = () => { const km = odoTed(); nastavNajezd(km); prekresli(); toast('Nájezd ' + fmt(km) + ' km potvrzen'); };
AKCE.odhOprav = () => { const b = $('#servis-in .odo-b'); if (b) { b.scrollIntoView({ block: 'center' }); b.click(); } };
AKCE.odhFoto = () => { const f = $('#odh-file'); if (f) f.click(); };
document.addEventListener('change', async e => {
  if (!e.target || e.target.id !== 'odh-file' || !e.target.files[0]) return;
  const soubor = e.target.files[0]; e.target.value = '';
  const S = await schopnost('sample'); if (!S) return;
  toast('Čtu tachometr…');
  try {
    const r = await S([{ role: 'user', content: 'Na fotce je přístrojová deska auta. Přečti stav celkového počítadla kilometrů (ODO, ne denní počítadlo TRIP). Odpověz jen číslem bez mezer, nebo slovem NEVIM, když ho nejde přečíst jistě.' }], { images: [soubor], cache: false });
    const t = String(r && r.text || ''), km = /NEVIM/i.test(t) ? null : +(t.replace(/[^\d]/g, '') || NaN);
    if (!(km > 0) || (D.car.odo != null && (km < D.car.odo || km > D.car.odo + 100000))) { toast('Z fotky to přečíst nešlo, zadej nájezd ručně', 'Opravit', AKCE.odhOprav); return; }
    potvrd('Na fotce čtu ' + fmt(km) + ' km. Uložit jako nájezd?', 'Uložit', () => { nastavNajezd(km); prekresli(); toast('Nájezd ' + fmt(km) + ' km uložen'); });
  } catch (err) { toast('Z fotky to přečíst nešlo, zadej nájezd ručně', 'Opravit', AKCE.odhOprav); }
});
/* tlačítko na fotku jen tam, kde běžím já (v Claudovi) */
function odhadFotoUkaz() { schopnost('sample').then(S => { const b = $('#servis-in [data-act=odhFoto]'); if (b) b.hidden = !S; }); }
function kresliServis() {
  const S = intervalyPodleNutnosti(), HI = historie(), poc = { over: 0, soon: 0 }; S.forEach(x => { if (poc[x.s.c] != null) poc[x.s.c]++; });
  let rok = null, hist = '';
  const rokKc = {}, celkem = HI.reduce((s, r) => { const y = r.d ? r.d.slice(0, 4) : 'Bez data'; rokKc[y] = (rokKc[y] || 0) + (r.kc || 0); return s + (r.kc || 0); }, 0);
  HI.forEach(r => { const y = r.d ? r.d.slice(0, 4) : 'Bez data'; if (y !== rok) { rok = y; hist += `<li class="rok"><span>${y}</span>${rokKc[y] ? `<b>${esc(fmt(rokKc[y]))}<small>Kč</small></b>` : ''}</li>`; } hist += zaznamHTML(r); });
  const vin = D.car.vin || '', o = D.car.odo;
  $('#servis-in').innerHTML = `
  <div class="dn-top"><div class="dn-strip">${vin ? `<span class="dn-vin"><span class="dn-l">VIN</span><b>${esc(vin)}</b>${ui('ok', 'dn-ok')}<span class="sr">ověřeno</span></span>` : ''}</div>
  <button type="button" class="btn pri dn-cta" data-act="zaznamNovy">${ui('servis')}Zapsat servis</button></div>
  <section class="blok ivp" aria-labelledby="ivp-t"><div class="ivp-h"><h2 id="ivp-t">Servisní intervaly</h2><div class="odo dn-odo"><button type="button" class="odo-b" data-act="najezd" aria-label="Nájezd ${o == null ? 'není zadaný' : (jeOdhad() ? 'odhadem ' : '') + fmt(odoTed()) + ' kilometrů'}. Upravit."><span class="dn-l">Nájezd:</span><b>${o == null ? 'zadej' : odoText()}</b>${ui('tachometr')}</button></div></div>${odhadHTML()}${pristiHTML(S)}<ul class="ivs">${S.map(intervalHTML).join('')}</ul></section>
  <section class="blok hzp" aria-labelledby="hz-t"><div class="ivp-h"><h2 id="hz-t">Historie</h2>${HI.length ? `<span class="hz-poc">${HI.length} ${sklon(HI.length, 'záznam', 'záznamy', 'záznamů')}</span>` : ''}</div>${celkem ? `<div class="hz-sum"><span>Do auta celkem</span><b>${esc(fmt(celkem))}<small>Kč</small></b></div>` : ''}${HI.length ? `<ol class="hist">${hist}</ol>` : `<p class="prazdno">Zatím žádný záznam.</p>`}</section>`;
  if (odoPotvrdit()) odhadFotoUkaz();
}
AKCE.ivOtevri = el => { ivOtv = ivOtv === el.dataset.id ? null : el.dataset.id; kresliServis(); const b = $(`.iv-h[data-id="${ivOtv || el.dataset.id}"]`); if (b) b.focus({ preventScroll: true }); };
AKCE.ivHotovo = el => {
  const it = INTERVALY.find(x => x.id === el.dataset.id);
  if (it.km && D.car.odo == null) { toast('Nejdřív zadej aktuální nájezd'); const b = $('#servis-in .odo-b'); if (b) { b.scrollIntoView({ block: 'center' }); b.click(); } return; }
  const km = odoTed(), id = zapisServis({ d: dnes(), km, items: [{ t: 'iv', id: it.id, n: it.n }], kc: null, kde: '', note: '' });
  prekresli(); toast(it.n + ': zapsáno dnes' + (km != null ? ' při ' + fmt(km) + ' km' : ''), 'Vrátit', () => { smazServis(id); prekresli(); });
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
