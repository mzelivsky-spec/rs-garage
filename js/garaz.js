/* ===================== RS GARAGE – GARÁŽ =====================
   Domovská obrazovka: vůz v garáži se otáčí ze 7 fotek, vybraný díl se na něm rozsvítí (hologram z holo.js),
   pod vozem kategorie a karty dílů, nahoře hledání. První ťuknutí na kartu díl vybere a natočí vůz,
   druhé (nebo tlačítko Detail) otevře detail dílu. */
'use strict';

const G_UHLY = ['Zepředu', 'Předek zleva', 'Levý bok', 'Zadek zleva', 'Zadek zprava', 'Pravý bok', 'Shora'];
const GW = 390, GH = 318;            // souřadnice fotky a hologramů (kotvy v holo.js jsou v těchto jednotkách)
const pas = $('#g-pas'), gsc = $('#g-sc');
let akt = 1, gObr = [], gCas = null;
/* přiblížení vozu v každém úhlu: z boku je auto přes celou šířku, jinde je kolem něj místo */
const G_ZOOM = [1.22, 1.12, 1.03, 1.12, 1.12, 1.03, 1.12], ZX = 195, ZY = 232;
const klidne = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* krátké názvy na kartu a štítek u vozu (plný název je v detailu) */
const KRATCE = {
  rozvody: 'Rozvody a pumpa', spojka: 'Spojka a setrvačník', pbrzdy: 'Přední kotouče', pdes: 'Přední destičky', cepy: 'Vodicí čepy třmenu', zbrzdy: 'Zadní kotouče',
  dpfjed: 'DPF a katalyzátor', egr: 'EGR ventil a chladič', kondenzator: 'Kondenzátor klimy', kompresor: 'Kompresor klimy', zhaveniS: 'Svíčka se snímačem',
  svetla: 'Levý světlomet LED', svetlaP: 'Pravý světlomet LED', mlhovky: 'Mlhovky LED', zadsvL: 'Zadní světlo vnější', zadsvV: 'Zadní světlo vnitřní',
  lapace: 'Lapače nečistot', sterace: 'Stěrače přední', pneu: 'Pneu 225/35 R19', koberce: 'Koberce a rohože', mrizkufr: 'Dělicí mříž kufru'
};
const kratce = a => KRATCE[a.id] || a.n.replace(/\s*\(.*$/, '');

/* vybraná kategorie a díl (pamatují se v prohlížeči) */
const gKat = () => CATS[U.cat] || CATS[0];
function gDil() { const c = gKat(); return c.asm.find(a => a.id === U.dil) || c.asm[0]; }
const gHolo = a => { const h = HOLO_DIL[a.id]; return h && HOLO[h[0]] ? { k: h[0], uhel: h[1], kotvy: HOLO[h[0]] } : null; };

/* ---------- fotky a otáčení ---------- */
const gNacti = i => { const im = gObr[i]; if (im && im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } };
function postavGaraz() {
  const box = $('#g-imgs'); box.textContent = '';
  gObr = G_UHLY.map((n, i) => { const im = new Image(); im.alt = ''; im.decoding = 'async'; im.draggable = false; im.dataset.src = 'assets/garaz/g' + i + '.webp'; box.appendChild(im); return im; });
  const h = gHolo(gDil()); if (h && h.kotvy[h.uhel]) akt = h.uhel;
  gNacti(akt); gObr[akt].classList.add('on'); gObr[akt].alt = VUZ.model + ', ' + G_UHLY[akt].toLowerCase();
  setTimeout(() => gObr.forEach((im, i) => gNacti(i)), 600);
  $('#g-tecky').innerHTML = G_UHLY.map((n, i) => `<button type="button" data-act="uhel" data-i="${i}" aria-label="${esc(n)}"><i></i></button>`).join('');
  const [rok] = String(VUZ.popis).match(/\d{4}/) || [''];
  /* záhlaví: Škoda · Combi · rok · facelift, neonová OCTAVIA se znakem RS a štítky s údaji vozu */
  const fakt = n => (VUZ.fakta.find(f => f[0] === n) || [])[1] || '', vykon = fakt('Výkon'), kw = +(vykon.match(/(\d+)\s*kW/) || [])[1], nm = (vykon.match(/(\d+)\s*N·m/) || [])[1];
  $('#g-podt').innerHTML = ['Škoda', /Combi/.test(VUZ.model) ? 'Combi' : '', rok, /facelift/i.test(VUZ.popis) ? 'facelift' : ''].filter(Boolean).map(esc).join('<i aria-hidden="true"></i>');
  $('#g-model').textContent = 'OCTAVIA';
  $('#g-fakta').innerHTML = [fakt('Motor') ? `${esc(fakt('Motor'))} <em>${esc(VUZ.motor)}</em>` : '', VUZ.ladeni ? `<em>${esc(VUZ.ladeni)}</em>` : '', kw ? `${kw} kW / ${Math.round(kw * 1.35962)} k` : '', nm ? nm + ' N·m' : '', VUZ.spz ? `SPZ <em>${esc(VUZ.spz)}</em>` : ''].filter(Boolean).map(t => `<span>${t}</span>`).join('');
  meritko();
}
function natoc(i) {
  if (i === akt || !gObr[i]) return;
  gNacti(i); gObr[akt].classList.remove('on'); gObr[akt].alt = ''; gObr[i].classList.add('on'); gObr[i].alt = VUZ.model + ', ' + G_UHLY[i].toLowerCase();
  akt = i; kresliHolo();
}
/* šipky a tah: dokola přes 6 pohledů z úrovně očí; pohled shora je zvlášť (tečka úplně vpravo, šipka nahoru) */
function gKrok(d) { clearTimeout(gCas); natoc(akt > 5 ? (d > 0 ? 0 : 5) : (akt + d + 6) % 6); }
/* dojezd k danému úhlu kratší cestou, ať je vidět, že se vůz otáčí */
function gJdi(t) {
  clearTimeout(gCas);
  const run = () => {
    if (akt === t) return;
    if (akt > 5 || t > 5 || klidne()) { natoc(t); return; }
    const fwd = (t - akt + 6) % 6; natoc((akt + (fwd <= 3 ? 1 : 5)) % 6); gCas = setTimeout(run, 130);
  };
  run();
}
AKCE.otoc = el => gKrok(+el.dataset.d);
AKCE.uhel = el => gJdi(+el.dataset.i);
pas.addEventListener('keydown', e => {
  if (e.target !== pas) return;
  if (e.key === 'ArrowLeft') { gKrok(-1); e.preventDefault(); } else if (e.key === 'ArrowRight') { gKrok(1); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { natoc(6); e.preventDefault(); } else if (e.key === 'ArrowDown' && akt === 6) { natoc(1); e.preventDefault(); }
});
{
  let x0 = null, id = null;
  pas.addEventListener('pointerdown', e => { x0 = e.clientX; id = e.pointerId; });
  pas.addEventListener('pointermove', e => {
    if (x0 === null || e.pointerId !== id) return; const dx = e.clientX - x0;
    if (Math.abs(dx) > 8 && !pas.hasPointerCapture(id)) { try { pas.setPointerCapture(id); } catch (er) { } }
    if (Math.abs(dx) >= Math.max(30, pas.clientWidth / 11)) { gKrok(dx < 0 ? 1 : -1); x0 = e.clientX; }
  });
  const konec = () => { x0 = null; };
  pas.addEventListener('pointerup', konec); pas.addEventListener('pointercancel', konec);
}
/* fotka i hologramy se kreslí v jednotkách 390 × 318 a celé se zvětší na šířku pásu */
function meritko() {
  const k = pas.clientWidth / GW; if (k > 0) gsc.style.transform = 'scale(' + k.toFixed(4) + ')';
  /* nízký displej: karty se zmenší, aby se garáž vešla na jednu obrazovku a vůz zůstal velký */
  if (k > 0) document.documentElement.classList.toggle('nizke', innerWidth < 900 && innerHeight < 496 + pas.clientWidth * GH / GW);
}
new ResizeObserver(meritko).observe(pas); addEventListener('resize', meritko);

/* ---------- hologram vybraného dílu ---------- */
function kresliHolo() {
  const a = gDil(), h = gHolo(a), an = h ? h.kotvy[akt] || null : null, dil = $('#g-dil'), x = -GW * akt + 'px', z = G_ZOOM[akt];
  $('#g-zoom').style.transform = 'scale(' + z + ')'; const x0 = ZX * (1 - 1 / z), y0 = ZY * (1 - 1 / z);   // viditelný výřez v jednotkách fotky
  $('#g-obrys').style.left = x;
  if (h && dil.dataset.k !== h.k) { dil.dataset.k = h.k; dil.src = 'assets/holo/' + h.k + '.webp'; }
  dil.style.left = x; dil.style.opacity = an ? 1 : 0;
  const kr = an && an[4] ? an[4] : 0, ax = kr ? an[2] : an ? an[0] : 0, ay = kr ? an[3] - kr : an ? an[1] : 0;
  const tag = $('#g-tag'); tag.textContent = kratce(a); tag.hidden = !an;
  tag.style.transform = 'translateX(-50%) scale(' + (1 / z).toFixed(3) + ')'; const pul = (tag.offsetWidth / 2 + 8) / z, lx = Math.max(x0 + pul, Math.min(GW - x0 - pul, ax)), ly = Math.max(y0 + 70 / z, ay - 34 / z);   // štítek se vždy vejde do šířky fotky
  tag.style.left = lx + 'px'; tag.style.top = ly + 'px';
  $('#g-ldp').setAttribute('d', an ? `M${ax.toFixed(1)} ${(ay - 2).toFixed(1)}L${lx.toFixed(1)} ${(ly + 20 / z).toFixed(1)}` : '');
  const c = $('#g-kr'); c.setAttribute('cx', kr ? an[2] : 0); c.setAttribute('cy', kr ? an[3] : 0); c.setAttribute('r', kr); c.style.opacity = kr ? 1 : 0;
  $('#g-neni').hidden = !!an || !h;
  $$('#g-tecky button').forEach((b, i) => b.setAttribute('aria-current', String(i === akt)));
  $('#g-tecky').setAttribute('aria-label', 'Pohled: ' + G_UHLY[akt].toLowerCase());
}

/* ---------- kategorie a karty ---------- */
const oeRadek = v => jeCislo(v.oe) || /^dle /i.test(v.oe) ? 'OE: ' + v.oe : v.oe.charAt(0).toUpperCase() + v.oe.slice(1);
function kartaHTML(a, on) {
  const i = vyber(a), v = a.v[i], c = cenaVar(a, i), it = vSeznamu(a.id);
  return `<button type="button" class="karta" data-act="karta" data-id="${a.id}" aria-pressed="${on}"><img src="assets/karty/${a.id}.webp" alt="" width="172" height="100" loading="lazy" decoding="async" draggable="false"><span class="k-t"><b>${esc(kratce(a))}</b><span>${esc(oeRadek(v))}</span><span>${esc(v.n)}</span></span><span class="k-c"><span class="k-cena${c.kc == null ? ' bez' : ''}">${c.kc != null ? (c.moje ? '' : '~ ') + cena(c.kc) : 'bez ceny'}</span>${it ? '<span class="k-sz">v seznamu</span>' : ''}<span class="k-det">Detail ›</span></span></button>`;
}
function kresliGaraz() {
  if (!(U.cat >= 0 && U.cat < CATS.length)) U.cat = 0;
  const c = gKat(), a = gDil();
  $('#g-zal').innerHTML = CATS.map((k, i) => `<button type="button" data-act="kat" data-i="${i}" aria-pressed="${i === U.cat}">${esc(k.n)}</button>`).join('');
  const drz = $('#g-karty').scrollLeft;
  $('#g-karty').innerHTML = c.asm.map(x => kartaHTML(x, x.id === a.id)).join('');
  $('#g-karty').scrollLeft = drz;
  $('#g-km').textContent = D.car.odo != null ? fmt(D.car.odo) + ' KM' : 'ZADEJ NÁJEZD';
  const iv = intervalyPodleNutnosti().filter(x => x.s.u != null)[0], sv = $('#g-serv');
  sv.setAttribute('class', iv ? iv.s.c : ''); sv.textContent = '● ' + (iv ? iv.it.n.split(' ')[0] + ' ' + (iv.s.zbKm != null ? (iv.s.zbKm < 0 ? 'přetažen' : 'za ' + fmt(iv.s.zbKm) + ' km') : iv.s.txt) : 'zapiš první servis').toUpperCase();
  kresliHolo();
}
function doStredu(el, hned) { const w = el && el.parentElement; if (w) w.scrollTo({ left: el.offsetLeft - (w.clientWidth - el.offsetWidth) / 2, top: el.offsetTop - (w.clientHeight - el.offsetHeight) / 2, behavior: hned || klidne() ? 'auto' : 'smooth' }); }
/* vybere díl: přepne kategorii, označí kartu a natočí vůz tak, aby byl díl vidět */
function vyberDil(id, hned) {
  const a = ASM[id]; if (!a) return;
  U.cat = CATS.indexOf(a.cat); U.dil = id; ulozUI(); kresliGaraz();
  doStredu($('#g-zal [aria-pressed="true"]'), hned); doStredu($('#g-karty [aria-pressed="true"]'), hned);
  const h = gHolo(a); if (h && hned) { clearTimeout(gCas); natoc(h.uhel); } else if (h && !h.kotvy[akt]) gJdi(h.uhel);
}
AKCE.kat = el => { const c = CATS[+el.dataset.i]; if (!c) return; $('#g-karty').scrollTo(0, 0); vyberDil(c.asm[0].id); const h = gHolo(c.asm[0]); if (h) gJdi(h.uhel); };
AKCE.karta = el => { const id = el.dataset.id; if (gDil().id === id) { otevriDil(id); return; } vyberDil(id); const h = gHolo(ASM[id]); if (h) gJdi(h.uhel); };
AKCE.detail = () => otevriDil(gDil().id);

/* ---------- hledání: výsledky se rozbalí pod polem ---------- */
function kresliHledani() {
  const q = $('#q').value.trim(), box = $('#g-vys'), hity = hledej(q);
  $('#q-x').hidden = !q; box.hidden = !hity;
  if (!hity) { box.innerHTML = ''; return; }
  const pr = hledaniPrirucka(q);
  box.innerHTML = (hity.length ? `${pr ? '<h3 class="vys-h">Díly</h3>' : ''}<ul class="rows">${hity.map(x => radekDilu(x.a, x.proc)).join('')}</ul>` : '') + pr
    || `<p class="prazdno">Nic takového v katalogu ani v příručce není. Zkus název dílu, číslo (5Q0 615 301), kód chyby (P2452), příznak (píská, klepe) nebo součástku (J519).</p>`;
}
VSTUP.q = () => kresliHledani();
AKCE.qSmaz = () => { const q = $('#q'); q.value = ''; kresliHledani(); q.focus(); };
AKCE.hledat = () => { jdi('vuz'); setTimeout(() => $('#q').focus(), 60); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !zasobnik.length && !$('#g-vys').hidden) { $('#q').value = ''; kresliHledani(); } });
document.addEventListener('pointerdown', e => { if (!$('#g-vys').hidden && !e.target.closest('.g-hled,.g-vys')) { $('#g-vys').hidden = true; } });
$('#q').addEventListener('focus', () => kresliHledani());
