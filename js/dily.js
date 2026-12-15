/* ===================== RS GARAGE – DÍLY =====================
   Hledání v katalogu, řádek dílu (výsledky hledání, díly k intervalu), detail dílu se záložkami
   Varianty / Kde koupit / Info, 3D rozklad dílu a seznam k nákupu. Karty dílů v garáži jsou v garaz.js. */
'use strict';

/* ---------- řádek dílu (stejný v katalogu i ve výběru zóny) ---------- */
function nahledHTML(a) {
  const f = fotoDilu(a.id);
  if (f) return `<span class="th foto"><img src="${esc(f)}" alt="" loading="lazy" decoding="async"></span>`;
  return `<span class="th model"><img src="assets/karty/${a.id}.webp" alt="" width="172" height="107" loading="lazy" decoding="async"></span>`;
}
const oeHTML = s => jeCislo(s) ? `<code class="oe">${esc(s)}</code>` : `<span class="oe-t">${esc(s)}</span>`;
function radekDilu(a, duvod) {
  const i = vyber(a), v = a.v[i], c = cenaVar(a, i), it = vSeznamu(a.id), iv = INTERVALY.find(x => x.id === a.id), s = iv ? stavIntervalu(iv) : null;
  const stit = it ? `<span class="stit sz">${esc(STAVY[it.st] || STAVY[0])}</span>` : s && (s.c === 'over' || s.c === 'soon') ? `<span class="stit ${s.c}"><i class="tecka" aria-hidden="true"></i>${esc(s.c === 'over' ? 'po termínu' : s.txt.split(' · ')[0])}</span>` : '';
  const pod = typeof duvod === 'string' && duvod ? esc(duvod) : esc(v.n) + (a.v.length > 1 ? ' · ' + a.v.length + ' ' + sklon(a.v.length, 'varianta', 'varianty', 'variant') : '');
  return `<li class="row"><button type="button" class="row-m" data-act="dil" data-id="${a.id}">${nahledHTML(a)}<span class="row-t"><b>${esc(a.n)}</b><span class="row-o">${oeHTML(v.oe)}</span><span class="row-z">${pod}</span>${stit}</span><span class="row-c">${c.kc != null ? `<b>${c.moje ? '' : '~ '}${cena(c.kc)}</b>` : ''}</span></button><button type="button" class="row-p${it ? ' on' : ''}" data-act="rychle" data-id="${a.id}" aria-label="${it ? 'Odebrat ze seznamu' : 'Přidat do seznamu'}: ${esc(a.n)}" aria-pressed="${!!it}">${ui(it ? 'ok' : 'plus')}</button></li>`;
}
AKCE.rychle = el => {
  const a = ASM[el.dataset.id];
  if (vSeznamu(a.id)) { zeSeznamu(a.id); toast('Odebráno ze seznamu'); }
  else { doSeznamu(a); toast('V seznamu: ' + a.n, 'Zobrazit', () => AKCE.seznam()); }
  prekresli();
};

/* ---------- hledání ---------- */
const kl = s => bezDia(s).replace(/[^a-z0-9]/g, '');
const INDEX = Object.values(ASM).map(a => ({
  a, n: bezDia(a.n), cat: bezDia(a.cat.n), zn: bezDia(a.v.map(v => v.n).join(' ')),
  oe: a.v.map(v => v.oe).concat(a.bundle.map(b => b.oe || '')).filter(jeCislo).map(t => ({ t, k: kl(t) })),
  dtc: a.dtc.map(c => ({ t: c, k: kl(c) })), sy: a.symptoms.map(c => ({ t: c, k: bezDia(c) }))
}));
function hledej(q) {
  const k = bezDia(q).trim(); if (k.length < 2) return null;
  const k2 = kl(k), slova = k.split(/\s+/).filter(Boolean).map(w => SYNONYMA[w] || w), out = [];
  INDEX.forEach(e => {
    let b = null;
    e.dtc.forEach(d => { if (k2.length >= 3 && d.k.startsWith(k2)) b = b || { sc: 100, proc: 'Kód chyby ' + d.t }; });
    if (k2.length >= 4) e.oe.forEach(o => { if (o.k.includes(k2) && (!b || b.sc < 90)) b = { sc: 90, proc: 'Číslo ' + o.t }; });
    if (slova.every(w => e.n.includes(w)) && (!b || b.sc < 80)) b = { sc: 80, proc: '' };
    e.sy.forEach(y => { if (slova.every(w => y.k.includes(w)) && (!b || b.sc < 70)) b = { sc: 70, proc: 'Příznak: ' + y.t }; });
    if (!b && slova.every(w => e.zn.includes(w))) b = { sc: 50, proc: 'Značka' };
    if (!b && slova.every(w => e.cat.includes(w))) b = { sc: 40, proc: e.a.cat.n };
    if (b) out.push({ a: e.a, ...b });
  });
  return out.sort((x, y) => y.sc - x.sc).slice(0, 14);
}

/* ---------- díly k servisnímu intervalu (z Deníku) ---------- */
function otevriDilyIntervalu(iv) {
  const kresli = sh => { $('.sh-b', sh).innerHTML = `<ul class="rows">${iv.dily.map(id => ASM[id]).filter(Boolean).map(a => radekDilu(a)).join('')}</ul>`; };
  kresli(otevri('ivdily', { nad: 'Díly k intervalu', titul: iv.n, telo: '', kresli }));
}

/* ---------- detail dílu ---------- */
let aktDil = null, dilTab = 'var', X3 = null, x3Zeton = 0, mediaRezim = 'auto';
const dilHist = [];   // díly, ze kterých jsi přešel přes „K tomu se hodí“ (Zpět se na ně vrací)
function otevriDil(id, zHashe) {
  const a = ASM[id]; if (!a) return;
  if (dilHist.length && dilHist[dilHist.length - 1] === id) dilHist.pop();
  if (otevreny('bal')) zavri('bal', true);
  if (gDil().id !== id) vyberDil(id, true);   // garáž za detailem ukazuje stejný díl
  $('#g-vys').hidden = true;
  if (aktDil !== id) { aktDil = id; dilTab = 'var'; mediaRezim = 'auto'; cenaOtv = null; }
  const sh = otevri('dil', { velky: true, nad: a.cat.n, titul: a.n, telo: `<div class="media" id="dil-media"></div><div class="taby" role="tablist" aria-label="Části detailu"><button type="button" role="tab" id="tab-var" data-act="tab" data-t="var">Varianty</button><button type="button" role="tab" id="tab-kde" data-act="tab" data-t="kde">Kde koupit</button><button type="button" role="tab" id="tab-info" data-act="tab" data-t="info">Info</button></div><div id="dil-panel" role="tabpanel" tabindex="-1"></div>`, pata: '', kresli: kresliPanel });
  kresliMedia(); kresliPanel(sh);
  if (!zHashe && location.hash !== '#dil-' + id) { try { location.hash = 'dil-' + id; } catch (e) { } }
}
function zavriDil(zHashe) {
  if (!otevreny('dil')) return;
  znicX3(); if (otevreny('bal')) zavri('bal', true); zavri('dil'); aktDil = null; dilHist.length = 0;
  if (!zHashe && location.hash.startsWith('#dil-')) { try { location.replace('#' + pohled); } catch (e) { } }
  prekresli();
}
AKCE.dil = el => otevriDil(el.dataset.id);
AKCE.dilZpet = () => { if (dilHist.length) otevriDil(dilHist[dilHist.length - 1]); else zavriDil(); };
AKCE.tab = el => { dilTab = el.dataset.t; kresliPanel(listEl('dil')); $('#dil-panel').focus({ preventScroll: true }); };

/* horní část detailu: 3D rozklad (díly z modelu), vlastní fotka, nebo ikona */
/* ---------- pohled Na autě: fotka vozu s hologramem dílu, přepínání úhlů ---------- */
const UHLY = ['Předek', 'Předek zleva', 'Levý bok', 'Zadek zleva', 'Zadek zprava', 'Pravý bok', 'Shora'];
let navUhel = null, navZoom = true;
const navH = a => { const h = gHolo(a); return h && h.kotvy[h.uhel] ? h : null; };
function naAuteView(a) {
  const h = navH(a), u = navUhel != null && h.kotvy[navUhel] ? navUhel : h.uhel, an = h.kotvy[u], kr = an[4] || 0;
  const ax = kr ? an[2] : an[0], ay = kr ? an[3] : an[1] + 22, x = -GW * u;
  const uhly = h.kotvy.map((k, i) => k ? i : -1).filter(i => i >= 0);
  return `<div class="nav" id="nav" data-u="${u}" data-ax="${ax}" data-ay="${ay}" data-kr="${kr}"><div class="nav-o"><img src="assets/garaz/g${u}.webp" alt="" class="na-f"><img src="assets/holo/body.webp" alt="" style="left:${x}px"><img src="assets/holo/${h.k}.webp" alt="" style="left:${x}px" class="nav-h"></div><span class="nav-pul" aria-hidden="true"></span><span class="nav-tag">${esc(kratce(a))}</span></div>`;
}
function naAuteUhly(a) {
  const h = navH(a), u = navUhel != null && h.kotvy[navUhel] ? navUhel : h.uhel, uhly = h.kotvy.map((k, i) => k ? i : -1).filter(i => i >= 0);
  return `<div class="nav-u"><div class="seg nav-uh" role="group" aria-label="Úhel pohledu">${uhly.map(i => `<button type="button" class="cip" data-act="navUhel" data-u="${i}" aria-pressed="${i === u}">${UHLY[i]}</button>`).join('')}</div></div>`;
}
/* rozmístí výřez fotky tak, aby byl díl uprostřed (po změně velikosti i zoomu) */
function navRozloz() {
  const n = $('#nav'); if (!n) return; const W = n.clientWidth, Hh = n.clientHeight; if (!W) return;
  const z = W / GW * (navZoom ? 1.55 : 1), ax = +n.dataset.ax, ay = +n.dataset.ay, kr = +n.dataset.kr;
  const tx = Math.min(0, Math.max(W - GW * z, W / 2 - ax * z)), ty = Math.min(0, Math.max(Hh - GH * z, Hh * .56 - ay * z));
  $('.nav-o', n).style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${z.toFixed(4)})`;
  const px = tx + ax * z, py = ty + ay * z, r = Math.max(14, kr * z * .9), pul = $('.nav-pul', n), tag = $('.nav-tag', n);
  pul.style.cssText = `left:${px.toFixed(1)}px;top:${py.toFixed(1)}px;width:${(2 * r).toFixed(0)}px;height:${(2 * r).toFixed(0)}px`;
  const tw = tag.offsetWidth; tag.style.left = Math.max(8, Math.min(W - tw - 8, px - tw / 2)).toFixed(1) + 'px'; tag.style.top = Math.max(56, py - r - 40).toFixed(1) + 'px';
}
AKCE.navUhel = el => { navUhel = +el.dataset.u; kresliMedia(); };
AKCE.navZoom = el => { navZoom = !navZoom; el.setAttribute('aria-pressed', String(navZoom)); el.lastChild.textContent = navZoom ? 'Přiblíženo' : 'Celé auto'; navRozloz(); };
AKCE.naAute = () => { const a = ASM[aktDil], h = a && gHolo(a); zavriDil(); if (h) gJdi(navUhel != null && h.kotvy[navUhel] ? navUhel : h.uhel); };
let navRO = null;

/* ---------- vlastní schéma (obrázek z ETKA, který si Milan stáhne): jen v telefonu, v IndexedDB ---------- */
async function schGet(id) { const db = await idb(); return new Promise((ok, ne) => { const t = db.transaction('f', 'readonly').objectStore('f').get('sch:' + id); t.onsuccess = () => ok(t.result || null); t.onerror = () => ne(t.error); }); }
async function schPut(id, v) { const db = await idb(); return new Promise((ok, ne) => { const t = db.transaction('f', 'readwrite'), o = t.objectStore('f'); if (v) o.put(v, 'sch:' + id); else o.delete('sch:' + id); t.oncomplete = () => ok(); t.onerror = () => ne(t.error); }); }
let schUrl = null, schKresl = false;
AKCE.schNahraj = () => {
  const id = aktDil, inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { await schPut(id, f); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); schKresl = false; toast('Schéma uloženo v telefonu'); if (aktDil === id) kresliMedia(); } catch (e) { toast('Schéma se nepodařilo uložit'); } };
  inp.click();
};
AKCE.schPryc = async () => { const id = aktDil; try { await schPut(id, null); } catch (e) { } toast('Schéma odebráno'); if (aktDil === id) kresliMedia(); };
AKCE.schKresl = () => { schKresl = !schKresl; kresliMedia(); };
/* jednoduchý zoom obrázku: tažení, dva prsty, dvojité ťuknutí */
function schZoom(box) {
  const img = $('img', box); let s = 1, x = 0, y = 0; const P = new Map(); let d0 = 0, s0 = 1, last = 0;
  const lim = () => { const w = box.clientWidth, h = box.clientHeight; x = Math.min(0, Math.max(w - w * s, x)); y = Math.min(0, Math.max(h - h * s, y)); img.style.transform = `translate(${x}px,${y}px) scale(${s})`; };
  const zoomNa = (ns, cx, cy) => { ns = Math.max(1, Math.min(5, ns)); x = cx - (cx - x) * ns / s; y = cy - (cy - y) * ns / s; s = ns; lim(); };
  box.addEventListener('pointerdown', e => { box.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); s0 = s; }
    const t = Date.now(); if (P.size === 1 && t - last < 300) { const r = box.getBoundingClientRect(); zoomNa(s > 1.2 ? 1 : 2.5, e.clientX - r.left, e.clientY - r.top); } last = t; });
  box.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; const p = P.get(e.pointerId), r = box.getBoundingClientRect();
    if (P.size === 1 && s > 1) { x += e.clientX - p[0]; y += e.clientY - p[1]; lim(); }
    P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoomNa(s0 * d / d0, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); } });
  const pust = e => P.delete(e.pointerId); box.addEventListener('pointerup', pust); box.addEventListener('pointercancel', pust);
  return { zoom: k => zoomNa(s * k, box.clientWidth / 2, box.clientHeight / 2) };
}
let SZ = null;
AKCE.schPlus = () => SZ && SZ.zoom(1.5); AKCE.schMinus = () => SZ && SZ.zoom(1 / 1.5);

function znicX3() { x3Zeton++; if (X3) { try { X3.dispose(); } catch (e) { } X3 = null; } }
function zrusMedia() { znicX3(); if (navRO) { navRO.disconnect(); navRO = null; } if (schUrl) { URL.revokeObjectURL(schUrl); schUrl = null; } SZ = null; }
/* díly, jejichž rozložený model je vysoký – dostanou čtvercové okno jako díly s mnoha pozicemi */
const VYSOKE = new Set(['olej', 'vzduch', 'palivo']);
function kresliMedia() {
  castOn = -1; CAST = null; SADA = null;
  const a = ASM[aktDil], m = $('#dil-media'); if (!a || !m) return; zrusMedia();
  const f = fotoDilu(a.id), h = navH(a);
  if (mediaRezim === 'naaute' && !h) mediaRezim = '3d';
  if (mediaRezim === 'auto') mediaRezim = f ? 'foto' : '3d';
  const R = mediaRezim, seg = `<div class="seg" role="group" aria-label="Zobrazení dílu"><button type="button" class="cip" data-act="media" data-m="3d" aria-pressed="${R === '3d'}">${ui('kostka')}3D</button><button type="button" class="cip" data-act="media" data-m="schema" aria-pressed="${R === 'schema'}">${ui('denik')}Schéma</button>${h ? `<button type="button" class="cip" data-act="media" data-m="naaute" aria-pressed="${R === 'naaute'}">${ui('vuz')}Na autě</button>` : ''}${f ? `<button type="button" class="cip" data-act="media" data-m="foto" aria-pressed="${R === 'foto'}" aria-label="Fotka">${ui('foto')}</button>` : ''}</div>`;
  if (R === 'foto') { m.className = 'media mfoto'; m.innerHTML = `<img src="${esc(f)}" alt="Fotka: ${esc(a.n)}"><div class="media-a">${seg}</div>`; return; }
  if (R === 'naaute') {
    m.className = 'media mnav'; m.innerHTML = `<div class="x3w">${naAuteView(a)}<div class="media-b"><button type="button" class="cip" data-act="navZoom" aria-pressed="${navZoom}">${ui('hledat')}<span>${navZoom ? 'Přiblíženo' : 'Celé auto'}</span></button><button type="button" class="cip" data-act="naAute">${ui('garaz')}V garáži</button></div></div>${naAuteUhly(a)}<div class="media-a">${seg}</div>`;
    navRO = new ResizeObserver(navRozloz); navRO.observe($('#nav')); navRozloz(); return;
  }
  const sch = R === 'schema';
  m.className = 'media m3d' + (sch ? ' msch' : '') + ((ETKA_POZ[a.id] || []).length > 9 || VYSOKE.has(a.id) ? ' mnoho' : '');
  m.innerHTML = `<div class="x3w"><div class="x3" id="x3">${a.glb ? `<img class="x3-n" src="assets/nahledy/${a.id}.webp" alt="${esc(a.n)}" width="480" height="360">` : `<span class="x3-i">${dilIkona(a.ico)}</span>`}<span class="x3-s" id="x3-s">${sch ? 'Kreslím schéma…' : 'Načítám 3D…'}</span></div><div class="media-b">${sch ? '' : `<button type="button" class="cip" data-act="rozloz" aria-pressed="true" hidden>Rozložené</button><button type="button" class="cip" data-act="x3Cisla" aria-pressed="${x3Cisla}" hidden>Čísla</button>`}</div></div><div class="media-a">${seg}</div><ol class="leg" id="x3-leg" hidden></ol><div class="leg-i" id="x3-inf" hidden></div>${sch ? `<div class="sch-vl" id="sch-vl"></div>` : ''}`;
  if (sch) schMoje(a); else nactiX3(a);
}
/* ve Schématu: když má Milan uložený vlastní obrázek, ukáže ho; jinak kreslené schéma + nabídka nahrání */
async function schMoje(a) {
  const id = a.id; let b = null; try { b = await schGet(id); } catch (e) { }
  if (aktDil !== id || mediaRezim !== 'schema') return;
  const vl = $('#sch-vl');
  if (b && !schKresl) {
    schUrl = URL.createObjectURL(b); const x3 = $('#x3'); x3.classList.add('sch-img'); x3.innerHTML = `<img src="${schUrl}" alt="Schéma: ${esc(a.n)}" draggable="false">`; SZ = schZoom(x3);
    $('#dil-media .media-b').innerHTML = `<button type="button" class="cip" data-act="schMinus" aria-label="Oddálit">−</button><button type="button" class="cip" data-act="schPlus" aria-label="Přiblížit">+</button>`;
    const P = ETKA_POZ[id];
    const leg = $('#x3-leg'); leg.hidden = !P; leg.classList.add('sch');
    if (P) leg.innerHTML = sadaChip(ASM[id]) + P.map(p => `<li><button type="button" class="poz" data-act="poz" data-p="${esc(p[0])}" data-n="${esc(p[1])}" aria-pressed="false"><i>${esc(p[0])}</i><span>${esc(p[1])}${p[2] ? `<small>${esc(p[2])}</small>` : ''}</span></button></li>`).join('');
    if (vl) vl.innerHTML = `<button type="button" class="lnk" data-act="schKresl">Kreslené schéma</button><button type="button" class="lnk" data-act="schNahraj">Nahradit obrázek</button><button type="button" class="lnk" data-act="schPryc">Odebrat</button>${etkaOdkaz(a)}`;
    return;
  }
  nactiX3(a);
  if (vl) vl.innerHTML = b ? `<button type="button" class="lnk" data-act="schKresl">Moje schéma</button>${etkaOdkaz(a)}` : `<button type="button" class="btn sm" data-act="schNahraj">${ui('nahrat')}Nahrát schéma</button>`;
}
const etkaOdkaz = a => `<a class="lnk" href="${esc(urlEtka(a.id))}" target="_blank" rel="noopener">Otevřít v ETKA${ui('ven')}</a>`;
async function nactiX3(a) {
  const z = ++x3Zeton, host = $('#x3');
  try {
    const B = await import(m3Url('js/b3.js')); if (z !== x3Zeton) return;
    const v = await B.partViewer(host, a.glb ? { url: m3Url(soubor('dily/' + a.id + '.glb')) } : { dil: a.id }, { schema: mediaRezim === 'schema', cisla: x3Cisla, onSelect: i => zvyrazniCast(i, true), onTouch: () => { const s = $('#x3-tip'); if (s) s.remove(); }, posun: mediaRezim === 'schema' ? [0, -.07] : [0, -.06], okraj: mediaRezim === 'schema' ? .8 : (ETKA_POZ[a.id] || []).length > 9 ? .97 : .88, prekazky: () => { const hb = host.getBoundingClientRect(); return $$('#dil-media .media-a, #dil-media .media-b, #x3-tip').map(e => { const r = e.getBoundingClientRect(); return r.width ? { l: r.left - hb.left, t: r.top - hb.top, r: r.right - hb.left, b: r.bottom - hb.top } : null; }).filter(Boolean); } });
    if (z !== x3Zeton) { v.dispose(); return; }
    X3 = v;
    const sch = mediaRezim === 'schema';
        const leg = $('#x3-leg'); leg.hidden = false; leg.classList.toggle('sch', sch);
    leg.innerHTML = sadaChip(a) + v.names.map((n, i) => { const c = sch ? etkaCislo(a, v.cisla && v.cisla[i]) || cisloCasti(a, n, i) : null; return `<li><button type="button" data-act="cast" data-i="${i}" aria-pressed="false"><i>${v.cisla ? v.cisla[i] : i + 1}</i><span>${esc(n)}${c ? `<small>${esc(c)}</small>` : ''}</span></button></li>`; }).join('')
      + (sch ? `<li class="leg-7zap"><a class="lnk" href="${esc(urlEtka(a.id))}" target="_blank" rel="noopener">${(ETKA[a.id] || '').length === 6 ? 'Originální schéma ETKA s čísly' : 'Katalog ETKA – skupina'}${ui('ven')}</a><a class="lnk lnk2" href="${esc(URL_7ZAP)}" target="_blank" rel="noopener">7zap${ui('ven')}</a></li>` : '');
    const r = $('#dil-media [data-act="rozloz"]'); if (r) r.hidden = sch;
    const cb = $('#dil-media [data-act="x3Cisla"]'); if (cb) cb.hidden = sch;
  } catch (e) { console.warn('3D díl', e); const s = $('#x3-s'); if (s) s.textContent = '3D se nepodařilo načíst'; }
}
/* k části ze schématu najde v katalogu sestavy OE číslo (varianta nebo balíček se stejným slovem v názvu) */
const etkaCislo = (a, poz) => { const p = poz && (ETKA_POZ[a.id] || []).find(x => x[0] === poz); return p ? p[2] : null; };
function cisloCasti(a, n, i) {
  if (i === 0) { const v = a.v[vyber(a)]; return v && jeCislo(v.oe) ? v.oe : null; }
  const OBECNE = /^(brzd|predn|zadn|levy|prav|sada|dilu|motor|horni|dolni|vnitr|vnej)/;   // slova, podle kterých se díl nedá poznat
  const slova = t => bezDia(t).split(/[^a-z0-9]+/).filter(x => x.length > 3 && !OBECNE.test(x)).map(x => x.slice(0, 5));
  const w = slova(n); if (!w.length) return null;
  const pol = a.bundle.map((x, k) => polozkaBalicku(x, a, k)).filter(x => x && x.oe && jeCislo(x.oe));
  const hit = pol.find(x => { const s = slova(x.n); return w.every(k => s.includes(k)); });
  return hit ? hit.oe : null;
}
let castOn = -1, CAST = null;
function zvyrazniCast(i, zPinu) {
  castOn = i; if (!zPinu && X3) X3.highlight(i);
  $$('#x3-leg [data-act=cast]').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); $$('#x3-leg [data-act=sada]').forEach(b => b.setAttribute('aria-pressed', 'false'));
  const a = ASM[aktDil]; if (!a) return;
  const n = i >= 0 && X3 ? X3.names[i] : null;
  if (!n) return castLista(null);
  const poz = X3.cisla && X3.cisla[i] ? String(X3.cisla[i]) : null;
  castLista({ a, poz, n, i, kam: CASTI_3D[a.id] && ASM[CASTI_3D[a.id][n]] }, zPinu);
}
AKCE.cast = el => { const i = +el.dataset.i; zvyrazniCast(castOn === i ? -1 : i); };
/* vlastní obrázek schématu: legenda podle ETKA */
AKCE.poz = el => { const a = ASM[aktDil], on = el.getAttribute('aria-pressed') === 'true';
  $$('#x3-leg button').forEach(b => b.setAttribute('aria-pressed', String(!on && b === el)));
  castLista(on ? null : { a, poz: el.dataset.p, n: el.dataset.n, i: -1 }); };
/* „5Q0 615 311 G / 312 G“ -> obě úplná čísla */
function rozvinCisla(s) {
  const casti = String(s || '').split(/\s*\/\s*/).map(x => x.trim()).filter(Boolean); if (!casti.length) return [];
  const b = casti[0].split(/\s+/), out = [casti[0]];
  casti.slice(1).forEach(c => { const t = c.split(/\s+/), k = b.indexOf(t[0]);
    if (t.length >= 3 && /^[0-9A-Z]{3}$/.test(t[0])) out.push(c);
    else if (k > 0) out.push(b.slice(0, k).concat(t).join(' '));
    else if (/^\d{2,3}$/.test(t[0]) && b.length >= 3) out.push(b.slice(0, 2).concat(t).join(' '));
    else if (/^[A-Z]{1,3}$/.test(t[0]) && b.length >= 3) out.push(b.slice(0, 3).concat(t).join(' '));
    else out.push(c); });
  return out;
}
/* celá sada: tlačítko v legendě a lišta s možnostmi (varianty / položky balíčku z katalogu) */
const sadaChip = a => a && SADY[a.id] ? `<li><button type="button" class="leg-sada" data-act="sada" aria-pressed="false">${ui('balicek')}<span>Celá sada</span></button></li>` : '';
function sadaMoznosti(a) {
  const S = SADY[a.id]; if (!S) return [];
  return S.m.map(o => { const x = o.v != null ? a.v[o.v] : a.bundle[o.b]; if (!x) return null;
    const h = o.v != null ? hledani(a, x) : jeCislo(x.oe) ? { q: x.oe.replace(/\s/g, ''), oe: x.oe } : null;
    return { v: o.v, n: x.n, oe: x.oe, kc: o.v != null ? cenaVar(a, o.v).kc : x.kc, note: x.note || '', q: h && h.q, poz: o.poz || S.poz || [] }; }).filter(Boolean);
}
let SADA = null;
AKCE.sada = el => { const a = ASM[aktDil], on = el.getAttribute('aria-pressed') === 'true';
  $$('#x3-leg button').forEach(b => b.setAttribute('aria-pressed', 'false'));
  if (on) return AKCE.castZavri();
  el.setAttribute('aria-pressed', 'true'); castOn = -1;
  const M = sadaMoznosti(a), si = vyber(a), k = Math.max(0, M.findIndex(x => x.v === si));
  CAST = null; SADA = { a, M, ukaz: k, otv: -1 }; sadaZvyrazni(); kresliSadu();
  const inf = $('#x3-inf'); if (inf) { inf.hidden = false; requestAnimationFrame(() => inf.scrollIntoView({ block: 'nearest', behavior: 'smooth' })); } };
function sadaZvyrazni() { if (!SADA || !X3 || !X3.cisla) return; const P = SADA.M[SADA.ukaz].poz; X3.highlight(X3.cisla.map((c, i) => P.includes(String(c)) ? i : -1).filter(i => i >= 0)); }
function kresliSadu() {
  const inf = $('#x3-inf'); if (!inf || !SADA) return;
  const { a, M, ukaz, otv } = SADA, S = SADY[a.id], si = vyber(a);
  inf.innerHTML = `<div class="cst"><div class="cst-h"><i class="sada">${ui('balicek')}</i><b>${esc(S.n)}</b><button type="button" class="ibtn sm" data-act="castZavri" aria-label="Zavřít">${ui('zavrit')}</button></div>${S.pozn ? `<p class="cst-p">${esc(S.pozn)}</p>` : ''}<ul class="cst-l">`
    + M.map((x, k) => `<li class="cst-r${k === ukaz ? ' on' : ''}"><button type="button" class="cst-c cst-v" data-act="sadaUkaz" data-k="${k}" aria-pressed="${k === ukaz}"><b>${esc(x.n)}</b><code>${esc(x.oe)}</code>${x.kc != null ? `<small>~ ${cena(x.kc)}</small>` : ''}</button><span class="cst-b">${x.v != null ? `<button type="button" class="btn sm${x.v === si ? ' on' : ''}" data-act="sadaVyber" data-k="${k}" aria-pressed="${x.v === si}">${x.v === si ? 'Vybráno' : 'Vybrat'}</button>` : ''}${x.q ? `<button type="button" class="ibtn sm" data-act="kopie" data-t="${esc(x.oe)}" aria-label="Zkopírovat ${esc(x.oe)}">${ui('kopie')}</button><button type="button" class="btn sm" data-act="sadaSeznam" data-k="${k}" aria-label="Přidat sadu do seznamu">${ui('nakup')}</button><button type="button" class="btn sm cst-hl${otv === k ? ' on' : ''}" data-act="sadaHledat" data-k="${k}" aria-expanded="${otv === k}">${ui('hledat')}Hledat${ui('dolu', 'cst-s')}</button>` : ''}</span></li>`
      + (x.q && otv === k ? obchodyMrizka(x.q) : '')).join('') + `</ul></div>`;
}
AKCE.sadaUkaz = el => { if (!SADA) return; SADA.ukaz = +el.dataset.k; sadaZvyrazni(); kresliSadu(); };
AKCE.sadaHledat = el => { if (!SADA) return; const k = +el.dataset.k; SADA.otv = SADA.otv === k ? -1 : k; kresliSadu(); };
AKCE.sadaVyber = el => { if (!SADA) return; const x = SADA.M[+el.dataset.k]; vyberVar(x.v); SADA.ukaz = +el.dataset.k; sadaZvyrazni(); kresliSadu(); toast('Vybráno: ' + x.n); };
AKCE.sadaSeznam = el => { if (!SADA) return; const x = SADA.M[+el.dataset.k], a = SADA.a;
  if (D.list.items.some(y => (y.oe || '') === x.oe)) { toast('Už je v seznamu', 'Zobrazit', () => AKCE.seznam()); return; }
  D.list.items.push({ asm: a.id + '#sada', n: a.n + ' – ' + x.n, oe: x.oe, kc: x.kc ?? null, note: 'celá sada', st: 0 }); uloz('list'); prekresliPohled(); toast('V seznamu: ' + x.n, 'Zobrazit', () => AKCE.seznam()); };
/* „Těleso třmenu levé / pravé“ -> ['Těleso třmenu levé', 'Těleso třmenu pravé'] (jen když počet sedí na čísla) */
function rozvinNazev(n, kolik) {
  const p = String(n).split(' / '); if (kolik < 2 || p.length !== kolik) return Array(kolik).fill(n);
  const zav = p[0].lastIndexOf('('), konec = p[p.length - 1].endsWith(')');
  if (zav >= 0 && konec) { const pre = p[0].slice(0, zav + 1); return p.map((x, k) => (k ? pre + x : x + ')').replace('))', ')')); }
  const w0 = p[0].split(' '); return p.map((x, k) => k ? w0.slice(0, Math.max(0, w0.length - x.split(' ').length)).concat(x).join(' ') : x);
}
/* lišta vybrané části: OE čísla z ETKA (nebo z katalogu), kopírovat, hledat v obchodech, do seznamu */
function castLista(x, zPinu) {
  const inf = $('#x3-inf'); if (!inf) return;
  SADA = null;
  if (!x) { CAST = null; inf.hidden = true; inf.innerHTML = ''; return; }
  const { a, poz, n } = x;
  let rows = poz ? (ETKA_POZ[a.id] || []).filter(r => r[0] === poz) : [];
  if (!rows.length) { const c = x.i >= 0 ? cisloCasti(a, n, x.i) : null; rows = [[poz || '', n, c || '']]; }
  const cisla = [];
  rows.forEach(r => { const vse = /^(viz|podle|dle)\b/i.test(r[2]) || !/[0-9]/.test(r[2]) ? [] : rozvinCisla(r[2]);
    if (!vse.length) cisla.push({ t: r[1] !== n ? r[1] : '', c: r[2], q: null });
    else { const lab = rozvinNazev(r[1], vse.length); vse.forEach((c, k) => cisla.push({ t: rows.length > 1 || vse.length > 1 ? lab[k] : '', c, q: c.replace(/\s/g, '') })); } });
  const stejna = CAST && CAST.a === a && CAST.poz === poz && CAST.n === n;
  CAST = { a, poz, n, cisla, otv: stejna ? CAST.otv : -1 };
  kresliCast(); inf.hidden = false;
  if (!zPinu) requestAnimationFrame(() => inf.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
}
/* obchody k číslu dílu: rozbalí se pod lištou jako úhledná mřížka (Zboží.cz na porovnání cen přes celou šířku) */
const obchodyMrizka = q => `<li class="cst-o"><div class="obm"><a class="obm-z" href="${esc(urlZbozi(q))}" target="_blank" rel="noopener">Porovnat ceny na Zboží.cz${ui('ven')}</a>${obchodyVse().map(([jm, dom]) => `<a class="obm-a" href="${esc(urlObchod(dom, q))}" target="_blank" rel="noopener"><span>${esc(jm)}</span>${ui('ven')}</a>`).join('')}<a class="obm-a" href="${esc(urlGoogle(q))}" target="_blank" rel="noopener"><span>Google</span>${ui('ven')}</a></div></li>`;
function kresliCast() {
  const inf = $('#x3-inf'); if (!inf || !CAST) return;
  const { a, poz, n, cisla, otv } = CAST, kam = CASTI_3D[a.id] && ASM[CASTI_3D[a.id][n]];
  const radky = cisla.map((x, k) => `<li class="cst-r"><span class="cst-c">${x.c ? `<code>${esc(x.c)}</code>` : '<code class="bez">číslo neznáme</code>'}${x.t ? `<small>${esc(x.t)}</small>` : ''}</span>${x.q ? `<span class="cst-b"><button type="button" class="ibtn sm" data-act="kopie" data-t="${esc(x.c)}" aria-label="Zkopírovat číslo ${esc(x.c)}">${ui('kopie')}</button><button type="button" class="btn sm" data-act="castSeznam" data-k="${k}" aria-label="Přidat ${esc(x.c)} do seznamu">${ui('nakup')}</button><button type="button" class="btn sm cst-hl${otv === k ? ' on' : ''}" data-act="castHledat" data-k="${k}" aria-expanded="${otv === k}">${ui('hledat')}Hledat${ui('dolu', 'cst-s')}</button></span>` : ''}</li>`
    + (x.q && otv === k ? obchodyMrizka(x.q) : '')).join('');
  const zadne = !cisla.some(x => x.q);
  inf.innerHTML = `<div class="cst"><div class="cst-h">${poz ? `<i>${esc(poz)}</i>` : ''}<b>${esc(n)}</b><button type="button" class="ibtn sm" data-act="castZavri" aria-label="Zavřít">${ui('zavrit')}</button></div><ul class="cst-l">${radky}</ul>`
    + (zadne ? `<p class="cst-p">Přesné číslo tu není – ověř ho podle VIN nebo v ETKA.</p><div class="cst-o"><a class="btn sm" href="${esc(urlGoogle('Octavia 3 RS 2.0 TDI ' + n))}" target="_blank" rel="noopener">Hledat podle názvu${ui('ven')}</a></div>` : '')
    + (kam ? `<p class="cst-p">Je v katalogu zvlášť: <button type="button" class="lnk" data-act="dil" data-id="${kam.id}">${esc(kam.n)}${ui('dal')}</button></p>` : '') + `</div>`;
}
AKCE.castHledat = el => { if (!CAST) return; const k = +el.dataset.k; CAST.otv = CAST.otv === k ? -1 : k; kresliCast(); };
AKCE.castZavri = () => { if (X3) { X3.highlight(-1); } castOn = -1; $$('#x3-leg button').forEach(b => b.setAttribute('aria-pressed', 'false')); castLista(null); };
AKCE.castSeznam = el => { if (!CAST) return; const x = CAST.cisla[+el.dataset.k], a = CAST.a; if (!x || !x.q) return;
  if (D.list.items.some(y => (y.oe || '').replace(/\s/g, '') === x.q)) { toast('Už je v seznamu', 'Zobrazit', () => AKCE.seznam()); return; }
  D.list.items.push({ asm: a.id + '#' + (CAST.poz || ''), n: CAST.n + (x.t && x.t !== CAST.n ? ' – ' + x.t : ''), oe: x.c, kc: null, note: a.n + (CAST.poz ? ' · ETKA poz. ' + CAST.poz : ''), st: 0 });
  uloz('list'); prekresliPohled(); toast('V seznamu: ' + CAST.n, 'Zobrazit', () => AKCE.seznam()); };
/* Čísla ve 3D: vypnuté = jen tečky (čistý model), zapnuté = všechna čísla po obvodu; pamatuje se, dokud je appka otevřená */
let x3Cisla = false;
AKCE.x3Cisla = el => { x3Cisla = !x3Cisla; el.setAttribute('aria-pressed', String(x3Cisla)); if (X3 && X3.setCisla) X3.setCisla(x3Cisla); };
AKCE.rozloz = el => { const on = el.getAttribute('aria-pressed') !== 'true'; el.setAttribute('aria-pressed', String(on)); el.textContent = on ? 'Rozložené' : 'Složené'; if (X3) X3.setExplode(on); };
AKCE.media = el => { mediaRezim = el.dataset.m; kresliMedia(); };
AKCE.dilFoto = () => { const id = aktDil; vyberFoto('dily', id, [1200, 1200, false], () => { if (aktDil === id) { mediaRezim = 'foto'; kresliMedia(); kresliPanel(listEl('dil')); } prekresliPohled(); }); };
AKCE.dilFotoPryc = () => { smazFoto('dily', aktDil); mediaRezim = 'auto'; kresliMedia(); kresliPanel(listEl('dil')); prekresliPohled(); toast('Fotka odebrána'); };

function kresliPanel(sh) {
  const a = ASM[aktDil]; if (!a || !sh) return;
  $$('.taby [role=tab]', sh).forEach(b => { const on = b.dataset.t === dilTab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  const p = $('#dil-panel'); p.setAttribute('aria-labelledby', 'tab-' + dilTab);
  const drzSkrol = $('#vars') ? $('#vars').scrollLeft : null;
  p.innerHTML = dilTab === 'var' ? panelVarianty(a) : dilTab === 'kde' ? panelKde(a) : panelInfo(a);
  if (dilTab === 'var') { const w = $('#vars'), c = $('.var[aria-checked=true]', w); if (drzSkrol != null) w.scrollLeft = drzSkrol; else if (c) w.scrollLeft = c.offsetLeft - (w.clientWidth - c.offsetWidth) / 2; }
  kresliPatu(sh, a);
}
function kresliPatu(sh, a) {
  const i = vyber(a), on = balicekVyber(a), pol = [{ kc: cenaVar(a, i).kc }].concat(a.bundle.map((x, k) => polozkaBalicku(x, a, k)).filter((x, k) => on[k]));
  const zname = pol.filter(x => x.kc != null), suma = zname.reduce((s, x) => s + x.kc, 0), ma = vSeznamu(a.id);
  const f = $('.sh-f', sh); f.hidden = false;
  f.innerHTML = `<nav class="lista" aria-label="Akce"><button type="button" class="hl" data-act="doSeznamu">${ui('nakup')}<span>${ma ? 'AKTUALIZOVAT' : pol.length > 1 ? 'S BALÍČKEM DO SEZNAMU' : 'DO SEZNAMU'}</span>${zname.length ? `<b>${cena(suma)}</b>` : ''}</button><button type="button" data-act="dilZpet">${ui('zpet')}ZPĚT</button>${ma ? `<button type="button" data-act="zeSeznamu">${ui('zavrit')}ODEBRAT</button>` : `<button type="button" data-act="poradna">${ui('poradna')}PORADNA</button>`}</nav>`;
}
AKCE.doSeznamu = () => { const a = ASM[aktDil]; doSeznamu(a); toast('V seznamu: ' + a.n, 'Zobrazit', () => AKCE.seznam()); kresliPatu(listEl('dil'), a); prekresliPohled(); };
AKCE.zeSeznamu = () => { const a = ASM[aktDil]; zeSeznamu(a.id); toast('Odebráno ze seznamu'); kresliPatu(listEl('dil'), a); prekresliPohled(); };

/* záložka Varianty */
/* Originál vs. náhrada: nejlevnější známá cena z každé skupiny, ťuknutím se varianta vybere */
const jeOriginal = (v, i) => v.tier !== 'bazar' && v.tier !== 'servis' && (/OEM/.test(v.tier || '') || /Škoda|Original/i.test(v.n) || (!v.tier && i === 0 && !/náhrad/i.test(v.n)));
function srovnaniHTML(a) {
  const sk = { o: [], n: [] };
  a.v.forEach((v, i) => { const c = cenaVar(a, i).kc; if (c == null || v.tier === 'bazar' || v.tier === 'servis') return; sk[jeOriginal(v, i) ? 'o' : 'n'].push({ i, c, v }); });
  if (!sk.o.length && !sk.n.length) return '';
  const si = vyber(a), nej = l => l.slice().sort((x, y) => x.c - y.c)[0], jadro = s => String(s || '').replace(/[^0-9A-Z]/gi, '').toUpperCase().slice(0, 9);
  const o = sk.o.find(x => x.i === si) || nej(sk.o);
  const stejne = o ? sk.n.filter(x => jadro(x.v.oe.replace(/^(dle OE|náhrada za)\s*/i, '')) === jadro(o.v.oe)) : [];
  const n = nej(stejne.length ? stejne : sk.n);
  const dlazdice = (x, tit, cls) => x ? `<button type="button" class="srov ${cls}${x.i === si ? ' on' : ''}" data-act="var" data-i="${x.i}"><small>${tit}</small><b>${cena(x.c)}</b><span>${esc(x.v.n.replace(/\s[–-]\s.*$/, ''))}</span></button>` : `<div class="srov ${cls} prazdne"><small>${tit}</small><span>Cenu zatím neznáme</span></div>`;
  const uspora = o && n && o.c > n.c ? `<p class="usp">Náhrada je o <b>${cena(o.c - n.c)}</b> levnější (−${Math.round((1 - n.c / o.c) * 100)} %)</p>` : '';
  return `<section class="srovnani" aria-label="Originál a náhrada"><div class="srov-r">${dlazdice(o, 'Originál Škoda', 'orig')}${dlazdice(n, 'Nejlevnější náhrada', 'nahr')}</div>${uspora}</section>`;
}
function panelVarianty(a) {
  const si = vyber(a), on = balicekVyber(a), B = a.bundle.map((x, k) => polozkaBalicku(x, a, k)), jedna = a.v.length === 1;
  /* úspora: nejlevnější originál vs. nejlevnější náhrada (jen když známe obě ceny) */
  const ceny = a.v.map((v, i) => ({ i, v, c: cenaVar(a, i).kc })).filter(x => x.c != null && x.v.tier !== 'bazar' && x.v.tier !== 'servis');
  const nej = l => l.sort((x, y) => x.c - y.c)[0], o = nej(ceny.filter(x => jeOriginal(x.v, x.i))), n = nej(ceny.filter(x => !jeOriginal(x.v, x.i)));
  const usp = o && n && o.c > n.c ? `<p class="usp">Nejlevnější náhrada vyjde o <b>${cena(o.c - n.c)}</b> levněji než originál.</p>` : '';
  return `<h3 class="vars-t">${jedna ? 'Díl' : 'Vyber díl'}</h3>
  <div class="vars${jedna ? ' jedna' : ''}" id="vars" role="radiogroup" aria-label="Varianty dílu">${a.v.map((v, i) => { const c = cenaVar(a, i), h = hledani(a, v), tier = v.tier === 'bazar' ? 'Použitý' : v.tier === 'servis' ? 'Služba' : jeOriginal(v, i) ? 'Originál' : 'Náhrada';
    return `<div class="var" role="radio" tabindex="${i === si ? 0 : -1}" aria-checked="${i === si}" data-act="var" data-i="${i}"><i class="rad" aria-hidden="true"></i><span class="var-b"><span class="var-h"><span class="tier ${tier === 'Originál' ? 'orig' : ''}">${tier}</span>${/ověř/i.test(v.note || '') || /^dle (VIN|PR)/i.test(v.oe) ? '<span class="overit">k ověření</span>' : ''}</span><b>${esc(v.n)}</b><span class="var-oe">${oeHTML(v.oe)}${h && !h.odkaz ? `<button type="button" class="ibtn sm" data-act="kopie" data-t="${esc(h.oe)}" aria-label="Zkopírovat číslo ${esc(h.oe)}">${ui('kopie')}</button>` : ''}</span>${v.note ? `<span class="var-p">${esc(v.note)}</span>` : ''}</span><span class="var-c">${c.kc != null ? `<b class="${c.moje ? 'moje' : ''}">${c.moje ? '' : '~'}${fmt(c.kc)}<small>Kč</small></b>${c.moje ? `<span class="var-ob">${esc(jmenoObchodu(c.kde))}</span>` : ''}` : ''}</span></div>`; }).join('')}</div>${usp}
  ${B.length ? `<section class="blok"><h3>K tomu se hodí</h3><ul class="bal">${B.map((x, i) => `<li><label class="bal-ch"><input type="checkbox" data-ch="bal" data-i="${i}"${on[i] ? ' checked' : ''} aria-label="Přidat k balíčku: ${esc(x.n)}"></label><button type="button" class="bal-t" data-act="balDet" data-i="${i}"><span><b>${esc(x.n)}</b>${x.oe ? `<small>${esc(x.oe)}</small>` : ''}${x.note ? `<small>${esc(x.note)}</small>` : ''}</span><em>${x.kc == null ? '' : (x.moje ? '' : '~\u00a0') + cena(x.kc)}</em>${ui('dal')}</button></li>`).join('')}</ul></section>` : ''}`;
}
function vyberVar(i) {
  const a = ASM[aktDil], n = a.v.length; i = (i + n) % n; D.sel[a.id] = i; uloz('sel');
  $$('#vars .var').forEach((c, k) => { c.setAttribute('aria-checked', String(k === i)); c.tabIndex = k === i ? 0 : -1; });
  kresliPatu(listEl('dil'), a); prekresliPohled(); return $$('#vars .var')[i];
}
AKCE.var = el => vyberVar(+el.dataset.i);
document.addEventListener('keydown', e => {
  const c = e.target.closest && e.target.closest('.var'); if (!c || e.target !== c) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); vyberVar(+c.dataset.i); }
  else if (/^Arrow(Right|Left|Down|Up)$/.test(e.key)) { e.preventDefault(); const n = vyberVar(+c.dataset.i + (/Right|Down/.test(e.key) ? 1 : -1)); if (n) n.focus({ preventScroll: true }); }
});
ZMENA.bal = () => { const a = ASM[aktDil]; D.bun[a.id] = $$('#dil-panel [data-ch=bal]').map(x => x.checked); uloz('bun'); kresliPatu(listEl('dil'), a); };

/* K tomu se hodí – ťuknutí na položku: díl z katalogu otevře jeho detail (Zpět vrátí sem),
   ostatní otevře kartu s číslem ke zkopírování, obchody, cenami a dohledáním cen */
let BAL = null;
const balAkt = () => { const a = BAL && ASM[BAL.id], x = a && a.bundle[BAL.k]; return x ? { a, k: BAL.k, x: polozkaBalicku(x, a, BAL.k) } : null; };
function hledaniBal(x) {
  const s = (x.oe || '').replace(/\s*\(.*\)$/, '').split(' / ')[0].trim();
  if (!s || !jeCislo(s)) return null;
  const cislo = VAG.test(s) || /^(N|WHT)\s?\d/.test(s), q = cislo ? s.replace(/\s/g, '') : s;
  return { q, qs: q, oe: s, orig: cislo ? s : null, odkaz: false };
}
AKCE.balDet = el => {
  const a = ASM[aktDil], k = +el.dataset.i, x = a && a.bundle[k]; if (!x) return;
  if (x.ref && ASM[x.ref]) { dilHist.push(a.id); otevriDil(x.ref); return; }
  BAL = { id: a.id, k }; cenaOtv = null;
  kresliBal(otevri('bal', { nad: 'K tomu se hodí · ' + a.n, titul: x.n, telo: '', pata: ' ', kresli: kresliBal }));
};
function kresliBal(sh) {
  const b = balAkt(); if (!b || !sh) return;
  const { a, k, x } = b, h = hledaniBal(x), klic = klicBal(a, k), on = balicekVyber(a)[k];
  const hl = `<div class="kk">${x.oe ? `<span class="var-oe">${oeHTML(x.oe)}${h ? `<button type="button" class="ibtn sm" data-act="kopie" data-t="${esc(h.oe)}" aria-label="Zkopírovat číslo ${esc(h.oe)}">${ui('kopie')}</button>` : ''}</span>` : ''}${x.note ? `<small class="kk-n">${esc(x.note)}</small>` : ''}</div>`;
  $('.sh-b', sh).innerHTML = hl + (h ? obchodyHTML(klic, h) + zadaniBlokBal(klic)
    : `<div class="radek"><a class="btn pri" href="${esc(urlGoogle(x.n.replace(/\s*\(.*\)/, '') + ' Octavia 3 RS 2.0 TDI'))}" target="_blank" rel="noopener">Hledat na Googlu${ui('ven')}</a></div>`);
  $('.sh-f', sh).hidden = false;
  $('.sh-f', sh).innerHTML = `<nav class="lista" aria-label="Akce"><button type="button" class="hl${on ? ' je' : ''}" data-act="balPrepni" aria-pressed="${on}">${ui(on ? 'ok' : 'plus')}<span>${on ? 'V BALÍČKU' : 'PŘIDAT K BALÍČKU'}</span>${x.kc != null ? `<b>${(x.moje ? '' : '~ ') + cena(x.kc)}</b>` : ''}</button><button type="button" data-act="zavrit">${ui('zpet')}ZPĚT</button></nav>`;
}
const zadaniBlokBal = klic => zadaniBlok(klic).replace('data-act="zadaniDil"', 'data-act="zadaniBal"');
AKCE.balPrepni = () => {
  const b = balAkt(); if (!b) return;
  const on = balicekVyber(b.a); on[b.k] = !on[b.k]; D.bun[b.a.id] = on; uloz('bun');
  const d = listEl('dil'); if (d) { const sb = $('.sh-b', d), y = sb.scrollTop; kresliPanel(d); sb.scrollTop = y; }
  kresliBal(listEl('bal'));
};

/* záložka Kde koupit: obchody se zapsanou cenou nahoře (od nejlevnější), lišta porovná ceny mezi sebou */
const jmenoObchodu = k => (obchodyVse().find(o => klicObchodu(o[1]) === k) || [k])[0];
function obchodyHTML(klic, h) {
  const m = D.shop[klic] || {}, q = h.qs || h.q;
  const S = obchodyVse().map(([jm, dom], poradi) => { const k = klicObchodu(dom), p = m[k]; return { jm, dom, k, poradi, p: p && p.p != null ? p : null }; });
  const ceny = S.filter(x => x.p).map(x => x.p.p), max = Math.max(1, ...ceny), min = Math.min(...ceny);
  S.sort((x, y) => (x.p ? 0 : 1) - (y.p ? 0 : 1) || (x.p && y.p ? x.p.p - y.p.p : x.poradi - y.poradi));
  return `<div class="radek"><a class="btn pri" href="${esc(urlZbozi(h.q))}" target="_blank" rel="noopener">Porovnat na Zboží.cz${ui('ven')}</a></div>
  <ul class="obch ob">${S.map(x => { const nej = x.p && ceny.length > 1 && x.p.p === min, edit = cenaOtv === klic + '|' + x.k, id = 'oc-' + klic.replace(/[^a-z0-9]/gi, '') + '-' + x.k;
    return `<li class="${x.p ? 'ma' : ''}${nej ? ' nej' : ''}${edit ? ' edit' : ''}"><span class="ob-n"><b>${esc(x.jm)}</b>${nej ? '<span class="ob-tag">Nejlevnější</span>' : ''}${x.p && x.p.d && !edit ? (x.p.u ? `<a class="ob-u" href="${esc(x.p.u)}" target="_blank" rel="noopener noreferrer" aria-label="Zdroj ceny v obchodě ${esc(x.jm)}">${esc(datum(x.p.d))}${ui('ven')}</a>` : `<small>${esc(datum(x.p.d))}</small>`) : ''}</span>`
      + (edit ? `<label class="sr" for="${id}">Cena v obchodě ${esc(x.jm)} v Kč</label><input id="${id}" inputmode="numeric" autocomplete="off" placeholder="Kč" data-ch="cenaObch" data-k="${esc(klic)}" data-s="${x.k}" value="${x.p ? fmt(x.p.p) : ''}" enterkeyhint="done">`
        : x.p ? `<button type="button" class="ob-c" data-act="cenaZapis" data-k="${esc(klic)}" data-s="${x.k}" aria-label="Cena v obchodě ${esc(x.jm)}: ${fmt(x.p.p)} Kč. Upravit.">${fmt(x.p.p)}<small>Kč</small></button>`
        : `<button type="button" class="ob-z" data-act="cenaZapis" data-k="${esc(klic)}" data-s="${x.k}" aria-label="Zapsat cenu v obchodě ${esc(x.jm)}">+ Cena</button>`)
      + `<a class="ob-h" href="${esc(urlObchod(x.dom, q))}" target="_blank" rel="noopener" aria-label="Hledat v obchodě ${esc(x.jm)}">Hledat${ui('ven')}</a>`
      + (x.p && !edit ? `<span class="ob-bar" aria-hidden="true"><i style="width:${(x.p.p / max * 100).toFixed(1)}%"></i></span>` : '') + `</li>`; }).join('')}</ul>${nahradyHTML(h)}`;
}
/* náhrady se stejným OE číslem, které našel Claude – stejný vzhled jako obchody: značka a číslo, cena, lišta, Otevřít */
function nahradyHTML(h) {
  const L = (D.obch.nab[klicOE(h.orig || h.oe)] || []).slice().sort((x, y) => x.p - y.p); if (!L.length) return '';
  const max = Math.max(1, ...L.map(x => x.p)), min = L[0].p;
  return `<section class="blok nab"><h3>Náhrady se stejným OE číslem</h3><ul class="obch ob">${L.map(x => { const nej = L.length > 1 && x.p === min, ob = jmenoObchodu(klicObchodu(x.dom));
    return `<li class="ma${nej ? ' nej' : ''}"><span class="ob-n"><b>${esc((x.z + ' ' + x.c).trim())}</b>${nej ? '<span class="ob-tag">Nejlevnější</span>' : ''}<small>${esc([x.n, ob, datum(x.d)].filter(Boolean).join(' · '))}</small></span>`
      + `<span class="ob-c" aria-label="${esc(fmt(x.p))} Kč">${fmt(x.p)}<small>Kč</small></span>`
      + `<a class="ob-h" href="${esc(x.u)}" target="_blank" rel="noopener noreferrer" aria-label="Otevřít ${esc(x.z + ' ' + x.c)} v obchodě ${esc(ob)}">Otevřít${ui('ven')}</a>`
      + `<span class="ob-bar" aria-hidden="true"><i style="width:${(x.p / max * 100).toFixed(1)}%"></i></span></li>`; }).join('')}</ul></section>`;
}
function panelKde(a) {
  const i = vyber(a), v = a.v[i], h = hledani(a, v), klic = a.id + ':' + i;
  const hl = `<div class="kk"><b>${esc(v.n)}</b><span class="var-oe">${oeHTML(v.oe)}${h && !h.odkaz ? `<button type="button" class="ibtn sm" data-act="kopie" data-t="${esc(h.oe)}" aria-label="Zkopírovat číslo ${esc(h.oe)}">${ui('kopie')}</button>` : ''}</span></div>`;
  if (!h) return hl + `<p class="kk-ov"><span class="overit">bez přesného čísla</span>Ověř číslo podle VIN, pak půjde hledat v obchodech.</p><div class="radek"><a class="btn" href="${esc(urlGoogle([v.n.replace(/\s*\(.*\)/, ''), a.n.replace(/\s*\(.*\)/, ''), 'Octavia 3 RS'].join(' ')))}" target="_blank" rel="noopener">Hledat na Googlu${ui('ven')}</a></div>${zadaniBlok(klic)}`;
  return hl + obchodyHTML(klic, h) + zadaniBlok(klic);
}
const zadaniBlok = klic => CENY && CENY.klic === klic ? `<div class="radek kk-z"><button type="button" class="btn kk-zb on" data-act="zadaniDil" aria-label="Zrušit hledání cen"><span class="kk-sp" aria-hidden="true"></span><span aria-live="polite">${esc(CENY.stav)}</span><small>Zrušit</small></button></div>`
  : `<div class="radek kk-z"><button type="button" class="btn kk-zb" data-act="zadaniDil">${ui('hledat')}Dohledat ceny</button></div>`;
let cenaOtv = null;
/* překreslí, kde se ceny ukazují: detail dílu (Kde koupit, balíček, součet v patě) a otevřenou položku balíčku */
function prekresliCeny(sPohledem) {
  [['dil', kresliPanel], ['bal', kresliBal]].forEach(([id, f]) => { const sh = listEl(id); if (!sh) return; const sb = $('.sh-b', sh), y = sb.scrollTop; f(sh); sb.scrollTop = y; });
  if (sPohledem) prekresliPohled();
}
AKCE.cenaZapis = el => { cenaOtv = el.dataset.k + '|' + el.dataset.s; prekresliCeny(); const i = $(`[data-ch=cenaObch][data-k="${el.dataset.k}"][data-s="${el.dataset.s}"]`, zasobnik[zasobnik.length - 1].sh); if (i) { i.focus(); i.select(); } };
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.ch === 'cenaObch') { e.preventDefault(); e.target.blur(); } });
ZMENA.cenaObch = el => { cenaOtv = null;
  const klic = el.dataset.k, m = D.shop[klic] || (D.shop[klic] = {}), p = cislo(el.value);
  if (p == null) delete m[el.dataset.s]; else m[el.dataset.s] = { p, d: dnes() };
  if (!Object.keys(m).length) delete D.shop[klic]; uloz('shop');
  prekresliCeny(true);
};
function zadaniCen(radky) { return 'Ahoj, prosím dohledej aktuální ceny těchto dílů pro moji Škodu Octavia III RS Combi 2.0 TDI ' + (D.car.motor || '') + ' (VIN ' + (D.car.vin || '?') + ') a aktualizuj je v appce RS GARAGE. U každé ceny uveď zdroj a datum, nic neodhaduj.\n\n' + radky.join('\n'); }
const zadaniKopie = a => kopiruj(zadaniCen(a.v.map(v => '- ' + a.n + ' – ' + v.n + ' – ' + v.oe + (v.kc != null ? ' (v katalogu ~' + fmt(v.kc) + ' Kč, ' + CENY_K + ')' : ' (cena chybí)'))), 'Zadání zkopírováno – vlož ho do chatu s Claudem');
/* Dohledat ceny: v artefaktu to Claude udělá sám – hledá na webu (Parallel Search) a nalezené ceny zapíše
   do obchodů vybrané varianty i s odkazem na stránku, ze které je má (u, c = od Clauda). Nic neodhaduje.
   Mimo Clauda (GitHub/PWA) se jen zkopíruje zadání do chatu. Druhé ťuknutí hledání zruší. */
let CENY = null;
const cenyPrekresli = () => prekresliCeny(true);
AKCE.zadaniDil = () => {
  const a = ASM[aktDil]; if (!a) return;
  if (CENY) { CENY.ctl.abort(); return; }
  const i = vyber(a), v = a.v[i], h = hledani(a, v);
  hledejCeny({ klic: a.id + ':' + i, popis: a.n + ' – ' + v.n, h, kopie: () => zadaniKopie(a) });
};
AKCE.zadaniBal = () => {
  if (CENY) { CENY.ctl.abort(); return; }
  const b = balAkt(); if (!b) return;
  hledejCeny({ klic: klicBal(b.a, b.k), popis: b.a.n + ' – ' + b.x.n, h: hledaniBal(b.x), kopie: () => kopiruj(zadaniCen(['- ' + b.x.n + ' (k dílu ' + b.a.n + ')' + (b.x.oe ? ' – ' + b.x.oe : '')]), 'Zadání zkopírováno – vlož ho do chatu s Claudem') });
};
/* Dohledat ceny (Claude): hledá po celém českém webu, ne jen ve známých obchodech.
   - přesně tento díl → cena do obchodu (obchod, který v seznamu není, se přidá),
   - jiná značka s výslovně uvedeným stejným OE číslem → náhrada (ukáže se pod obchody).
   Adresa musí patřit obchodu (https, .cz), srovnávače a bazary ne, ceny jen v Kč, nic se neodhaduje. */
const NE_OBCHOD = /(^|\.)(zbozi|heureka|srovname|pricemania|google|seznam|bazos|sbazar|aukro|facebook|youtube|wikipedia)\.cz$/;
function overAdresu(url, dom) {
  let host = ''; try { const U = new URL(String(url || '')); if (U.protocol !== 'https:') throw 0; host = U.hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { throw new Error('Neplatná adresa'); }
  dom = String(dom || host).toLowerCase().replace(/^www\./, '');
  if (host !== dom && !host.endsWith('.' + dom)) throw new Error('Adresa nepatří obchodu ' + dom);
  if (!/\.cz$/.test(dom) || NE_OBCHOD.test(dom)) throw new Error('Jen české e-shopy (.cz), ne srovnávače ani bazary');
  return dom;
}
function obchodPridej(dom, nazev) {
  if (obchodyVse().some(o => o[1] === dom)) return;
  if (D.obch.x.length >= 40) throw new Error('Obchodů je už moc');
  const jm = String(nazev || '').replace(/[<>"]/g, '').trim().slice(0, 40) || dom;
  D.obch.x.push([jm, dom, dnes()]); uloz('obch'); CENY.nove++;
}
async function hledejCeny({ klic, popis, h, kopie }) {
  const [S, M] = await Promise.all([schopnost('sample'), schopnost('mcp')]);
  if (!S || !M || !h) { kopie(); return; }
  const ctl = new AbortController(); CENY = { klic, ctl, stav: 'Hledám ceny…', n: 0, nab: 0, nove: 0, hledani: 0, stranky: 0, zapisy: 0 }; cenyPrekresli();
  const znam = obchodyVse().map(([jm, dom]) => jm + ' (' + dom + ')').join(', '), oe = h.orig || h.oe, kOE = klicOE(oe);
  const cil = 'Ceny v Kč s DPH a odkazy na produkt v českých e-shopech pro díl ' + (h.odkaz ? h.oe + (h.orig ? ' (OE ' + h.orig + ')' : '') : oe) + '; značka a číslo výrobku, uvedená OE čísla.';
  const datumOk = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && String(s) <= dnes() && String(s) >= '2024-01-01' ? String(s) : dnes();
  const zadani = `Zjisti, kde se v Česku dá koupit tento díl a za kolik. Vůz: Škoda Octavia III RS Combi 2018, 2.0 TDI ${D.car.motor || 'CUNA'}.
DÍL: ${popis}. ${h.odkaz ? `Je to náhrada od konkrétní značky – číslo výrobce ${h.oe}${h.orig ? `, OE číslo originálu ${h.orig}` : ''}.` : `Číslo dílu (OE): ${h.oe}.`}
ZNÁMÉ OBCHODY: ${znam}.
Postup:
1) Nejdřív otevři nástrojem nacti_stranku vyhledávání v obchodech, které umí hledat podle čísla: ${Object.keys(HLEDANI_OBCHODU).map(dom => urlObchod(dom, h.qs || h.q)).join(' a ')}. Když výpis odkazuje na stránku produktu (u Škoda-díly bývají na stránce produktu varianty Škoda originál / Contitech / Gates s cenami), otevři i ji.
2) Pak hledej po celém českém webu, ne jen ve známých obchodech: nástroj hledej_na_webu s číslem bez mezer i s mezerami, s „cena“, i s českým názvem dílu a „Octavia 3 2.0 TDI“. Slibnou stránku českého obchodu můžeš otevřít nástrojem nacti_stranku. Celkem nejvýš 8 hledání a 8 otevřených stránek.
3) Když u českého e-shopu (.cz, cena v Kč s DPH) vidíš PŘESNĚ tento díl${h.odkaz ? ' (stejná značka a stejné číslo výrobce)' : ' (stejné číslo; u originálu jen originální díl Škoda/VW/VAG)'}, zavolej zapis_cenu. Obchod, který není mezi známými, se tím přidá – uveď jeho název.
4) Když vidíš jiný výrobek jiné značky, u kterého je na stránce výslovně uvedené OE číslo ${oe}${h.orig || !h.odkaz ? '' : ' (pokud ho znáš)'}, zavolej zapis_nahradu se značkou, číslem výrobku, krátkým názvem, cenou a adresou stránky.
Když má stránka uvedený stav (datum), pošli ho jako datum. Nikdy neodhaduj, nepřepočítávej z jiné měny ani z jiného dílu, nezapisuj srovnávače cen (Zboží, Heureka) ani bazary. Nakonec napiš jen jednu krátkou větu, co jsi našel.`;
  const zapisy = () => { if (++CENY.zapisy > 25) throw new Error('Zápisů je moc'); };
  const castka = x => { const p = Math.round(+x); if (!(p >= 20 && p <= 500000)) throw new Error('Cena mimo rozsah'); return p; };
  try {
    const r = await S([{ role: 'user', content: zadani }], { cache: false, signal: ctl.signal, tools: [
      { name: 'hledej_na_webu', description: 'Vyhledá na webu a vrátí úryvky stránek (obchody, ceny, OE čísla).', inputSchema: { type: 'object', properties: { dotaz: { type: 'string' } }, required: ['dotaz'] },
        execute: async inp => { if (++CENY.hledani > 8) throw new Error('Limit hledání vyčerpán'); const d = String(inp && inp.dotaz || '').slice(0, 200); if (!d) throw new Error('Chybí dotaz');
          const o = obchodyVse().find(([, dom]) => d.toLowerCase().includes(dom)); CENY.stav = o ? 'Hledám: ' + o[0] : 'Hledám po celém webu…'; cenyPrekresli(); return await porWeb(d, cil); } },
      { name: 'nacti_stranku', description: 'Otevře stránku českého e-shopu (vyhledávání v obchodě nebo stránku produktu) a vrátí úryvky s cenami a čísly dílů.', inputSchema: { type: 'object', properties: { url: { type: 'string', description: 'https adresa stránky na doméně .cz' } }, required: ['url'] },
        execute: async inp => { if (++CENY.stranky > 8) throw new Error('Limit stránek vyčerpán'); const url = String(inp && inp.url || ''); const dom = overAdresu(url);
          CENY.stav = 'Čtu: ' + jmenoObchodu(klicObchodu(dom)); cenyPrekresli(); return await porStranka(url, cil); } },
      { name: 'zapis_cenu', description: 'Zapíše cenu PŘESNĚ tohoto dílu v jednom českém e-shopu. Neznámý obchod se přidá do seznamu.', inputSchema: { type: 'object', properties: { obchod: { type: 'string', description: 'doména obchodu, např. autodilos.cz' }, nazev_obchodu: { type: 'string', description: 'krátký název obchodu, např. Autokšeft' }, cena: { type: 'number', description: 'Kč s DPH' }, url: { type: 'string', description: 'adresa stránky s cenou (https)' }, datum: { type: 'string', description: 'stav stránky RRRR-MM-DD, když je uvedený' } }, required: ['obchod', 'cena', 'url'] },
        execute: inp => { zapisy(); const dom = overAdresu(inp.url, inp.obchod), p = castka(inp.cena);
          obchodPridej(dom, inp.nazev_obchodu);
          const m = D.shop[klic] || (D.shop[klic] = {}); m[klicObchodu(dom)] = { p, d: datumOk(inp.datum), u: String(inp.url), c: 1 }; uloz('shop');
          CENY.n++; CENY.stav = 'Nalezeno ' + CENY.n + '× · ' + jmenoObchodu(klicObchodu(dom)); cenyPrekresli(); return { ok: true }; } },
      { name: 'zapis_nahradu', description: `Zapíše náhradu jiné značky, u které je na stránce výslovně uvedené OE číslo ${oe}.`, inputSchema: { type: 'object', properties: { obchod: { type: 'string' }, nazev_obchodu: { type: 'string', description: 'krátký název obchodu, např. Autokšeft' }, znacka: { type: 'string' }, cislo: { type: 'string', description: 'číslo výrobku u výrobce' }, nazev: { type: 'string', description: 'krátký název, např. sada rozvodů s pumpou' }, cena: { type: 'number', description: 'Kč s DPH' }, url: { type: 'string' }, datum: { type: 'string', description: 'stav stránky RRRR-MM-DD, když je uvedený' } }, required: ['obchod', 'znacka', 'cislo', 'cena', 'url'] },
        execute: inp => { zapisy(); if (!kOE) throw new Error('Díl nemá OE číslo'); const dom = overAdresu(inp.url, inp.obchod), p = castka(inp.cena);
          const t = s => String(s || '').replace(/[<>"]/g, '').trim(), z = t(inp.znacka).slice(0, 30), cs = t(inp.cislo).slice(0, 30); if (!z || !cs) throw new Error('Chybí značka nebo číslo');
          obchodPridej(dom, inp.nazev_obchodu);
          const L = D.obch.nab[kOE] || (D.obch.nab[kOE] = []), x = { z, c: cs, n: t(inp.nazev).slice(0, 50), p, dom, u: String(inp.url), d: datumOk(inp.datum) };
          const i = L.findIndex(y => y.dom === dom && klicOE(y.c) === klicOE(cs)); if (i >= 0) L[i] = x; else { if (L.length >= 30) L.sort((a, b) => a.p - b.p).pop(); L.push(x); }
          uloz('obch'); CENY.nab++; CENY.stav = 'Náhrad ' + CENY.nab + '× · ' + z + ' ' + cs; cenyPrekresli(); return { ok: true }; } }] });
    const { n, nab, nove } = CENY;
    const txt = [n ? n + ' ' + sklon(n, 'cena', 'ceny', 'cen') : '', nab ? nab + ' ' + sklon(nab, 'náhrada', 'náhrady', 'náhrad') : '', nove ? nove + ' ' + sklon(nove, 'nový obchod', 'nové obchody', 'nových obchodů') : ''].filter(Boolean).join(' · ');
    toast(txt ? 'Nalezeno: ' + txt : 'Nic jsem nenašel', txt ? '' : 'Zadání', txt ? null : kopie);
    void r;
  } catch (e) {
    const k = e && e.code;
    if (!ctl.signal.aborted) toast(k === 'not_granted' ? 'Bez tvého souhlasu s dotazy na Clauda to nejde' : k === 'rate_limited' ? 'Teď je dotazů moc, zkus to za chvíli' : 'Hledání cen se nepovedlo', 'Zadání', kopie);
    else toast('Hledání cen zrušeno');
  }
  CENY = null; cenyPrekresli();
}

/* záložka Info */
function panelInfo(a) {
  const iv = INTERVALY.find(x => x.id === a.id), s = iv ? stavIntervalu(iv) : null, r = posledni([a.id]), f = fotoDilu(a.id), R = [];
  if (a.sp) R.push(['Specifikace', esc(a.sp)]);
  if (a.pr) R.push(['PR kód', `<code>${esc(a.pr)}</code>${VUZ.prPopis[a.pr] ? ' ' + esc(VUZ.prPopis[a.pr]) : ''}`]);
  if (iv) R.push(['Interval', esc(popisIntervalu(iv)) + ` <span class="stav ${s.c}"><i class="tecka" aria-hidden="true"></i>${esc(s.txt)}</span>`]);
  else if (a.km || a.mo) R.push(['Doporučená výměna', esc(popisIntervalu(a))]);
  if (r) R.push(['Naposledy', [datumText(r), r.km != null ? 'při ' + fmt(r.km) + ' km' : ''].filter(Boolean).join(' ')]);
  if (a.dtc.length) R.push(['Kódy chyb', a.dtc.map(c => `<code>${esc(c)}</code>`).join(' ')]);
  if (a.symptoms.length) R.push(['Příznaky', `<ul class="priz">${a.symptoms.map(c => `<li>${esc(c)}</li>`).join('')}</ul>`]);
  const zz = zavadyDilu(a.id);
  return `${R.length ? `<dl class="info">${R.map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl>` : ''}
  ${zz.length ? `<section class="blok"><h3>Známé závady</h3><ul class="zv-l">${zz.map(z => zavRadek(z)).join('')}</ul></section>` : ''}
  <section class="blok"><h3>Vlastní fotka</h3><div class="radek"><button type="button" class="btn" data-act="dilFoto">${ui('foto')}${f ? 'Nahradit fotku' : 'Nahrát fotku'}</button>${f ? `<button type="button" class="btn" data-act="dilFotoPryc">Odebrat</button>` : ''}</div></section>`;
}

/* ---------- seznam k nákupu ---------- */
AKCE.seznam = () => { kresliSeznam(otevri('seznam', { nad: 'Nákup', titul: 'Seznam k nákupu', telo: '', pata: '', kresli: kresliSeznam })); };
function kresliSeznam(sh) {
  const L = D.list.items, s = soucetSeznamu();
  $('.sh-b', sh).innerHTML = L.length ? `<ul class="sz">${L.map((x, i) => `<li class="szi${x.sub ? ' sub' : ''}${x.st >= 2 ? ' hot' : ''}"><span class="szi-n"><b>${esc(x.n)}</b>${x.oe ? `<small>${esc(x.oe)}</small>` : ''}</span><span class="szi-r"><label class="sr" for="sz-s${i}">Stav</label><select id="sz-s${i}" data-ch="szStav" data-i="${i}">${STAVY.map((t, k) => `<option value="${k}"${k === x.st ? ' selected' : ''}>${t}</option>`).join('')}</select><label class="sr" for="sz-c${i}">Cena v Kč</label><input id="sz-c${i}" class="szi-c" inputmode="numeric" autocomplete="off" placeholder="Kč" data-ch="szCena" data-i="${i}" value="${x.kc != null ? fmt(x.kc) : ''}"><button type="button" class="ibtn" data-act="szPryc" data-i="${i}" aria-label="Odebrat ${esc(x.n)}">${ui('kos')}</button></span><label class="sr" for="sz-p${i}">Poznámka</label><input id="sz-p${i}" class="szi-p" autocomplete="off" placeholder="Poznámka (obchod, termín…)" data-in="szPozn" data-i="${i}" value="${esc(x.note || '')}"></li>`).join('')}</ul>` : `<p class="prazdno">Seznam je prázdný.</p>`;
  const f = $('.sh-f', sh); f.hidden = !L.length;
  f.innerHTML = `<p class="sz-s">Zbývá koupit <b>${cena(s.kc)}</b><span>celkem ${cena(s.vse)}${s.bez ? ' · ' + s.bez + ' bez ceny' : ''}</span></p><div class="radek"><button type="button" class="btn" data-act="szKopie">${ui('kopie')}Kopírovat</button><button type="button" class="btn" data-act="zadaniSeznam">Zadání cen</button>${s.hotovo ? `<button type="button" class="btn pri" data-act="szServis">Zapsat namontované</button>` : ''}</div>`;
}
ZMENA.szStav = el => { D.list.items[+el.dataset.i].st = +el.value; uloz('list'); kresliSeznam(listEl('seznam')); prekresliPohled(); };
ZMENA.szCena = el => { const x = D.list.items[+el.dataset.i]; x.kc = cislo(el.value); uloz('list'); kresliSeznam(listEl('seznam')); prekresliPohled(); };
VSTUP.szPozn = el => { D.list.items[+el.dataset.i].note = el.value; uloz('list'); };
AKCE.szPryc = el => { const i = +el.dataset.i, x = D.list.items[i]; if (x.sub) D.list.items.splice(i, 1); else D.list.items = D.list.items.filter((y, k) => k === i ? false : !(y.asm === x.asm && y.sub)); uloz('list'); kresliSeznam(listEl('seznam')); prekresliPohled(); };
AKCE.szKopie = () => kopiruj('Seznam k nákupu – Octavia RS ' + (D.car.vin || '') + '\n' + D.list.items.map(x => '[' + STAVY[x.st] + '] ' + x.n + (x.oe ? ' – ' + x.oe : '') + (x.kc != null ? ' – ' + fmt(x.kc) + ' Kč' : '') + (x.note ? ' (' + x.note + ')' : '')).join('\n'), 'Seznam zkopírován');
AKCE.zadaniSeznam = () => kopiruj(zadaniCen(D.list.items.map(x => '- ' + x.n + (x.oe ? ' – ' + x.oe : '') + (x.kc != null ? ' (teď ' + fmt(x.kc) + ' Kč)' : ' (cena chybí)'))), 'Zadání zkopírováno – vlož ho do chatu');
AKCE.szServis = () => {
  const hot = D.list.items.filter(x => x.st === 3);
  otevriZaznam({ items: hot.map(x => { const a = ASM[x.asm], iv = !x.sub && INTERVALY.find(q => q.id === x.asm); return iv ? { t: 'iv', id: iv.id, n: iv.n } : !x.sub && a ? { t: 'dil', id: a.id, n: a.n } : { t: 'txt', n: x.n }; }), kc: hot.some(x => x.kc != null) ? hot.reduce((s, x) => s + (x.kc || 0), 0) : null }, () => { D.list.items = D.list.items.filter(x => x.st !== 3); uloz('list'); });
};
