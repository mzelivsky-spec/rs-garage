/* ===================== RS GARAGE – START =====================
   Přepínání Garáž / Deník, adresa (#vuz, #servis, #dil-<id>) a spuštění appky. */
'use strict';

const POHLEDY = ['vuz', 'manual', 'servis'], skrol = {};
let pohled = 'vuz';
const kresli = p => { if (p === 'vuz') kresliGaraz(); else if (p === 'manual') kresliPrirucku(); else kresliServis(); };
function kresliHlavu() {
  const s = soucetSeznamu(); $$('.sz-n').forEach(b => { b.textContent = s.n; b.hidden = !s.n; });
}
/* po změně dat: stránka + hlavička + otevřené listy (detail dílu se překresluje sám, ať neposkakuje) */
function prekresliPohled() { kresli(pohled); kresliHlavu(); zasobnik.forEach(z => { if (z.id !== 'dil' && z.kresli) z.kresli(z.sh); }); }
function prekresli() { kresli(pohled); kresliHlavu(); prekresliListy(); }
/* tlačítko Zpět na stránkách: vrací po stránkách, kterými jsi prošel (celou obrazovku nezruší) */
const navZpet = []; let navZpetJde = false;
function ukaz(p) {
  if (!POHLEDY.includes(p)) p = 'vuz';
  if (!navZpetJde && pohled && p !== pohled) { navZpet.push(pohled); if (navZpet.length > 20) navZpet.shift(); } navZpetJde = false;
  skrol[pohled] = scrollY; const stejny = p === pohled; pohled = p;
  POHLEDY.forEach(x => { $('#v-' + x).hidden = x !== p; });
  $$('[data-nav]').forEach(b => { if (b.dataset.nav === p) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  kresli(p); scrollTo(0, 0);
  if (p === 'vuz') meritko();
}
function jdi(p) {
  while (zasobnik.length) { if (zasobnik[zasobnik.length - 1].id === 'dil') { znicX3(); aktDil = null; } zavri(); }
  if (location.hash !== '#' + p) { try { location.hash = p; } catch (e) { } }
  ukaz(p);
}
function smeruj() {
  const h = location.hash.slice(1);
  if (h.startsWith('dil-') && ASM[h.slice(4)]) { const id = h.slice(4); if (aktDil !== id || !otevreny('dil')) otevriDil(id, true); return; }
  if (otevreny('dil')) zavriDil(true);
  if (POHLEDY.includes(h) && h !== pohled) ukaz(h);
}
addEventListener('hashchange', smeruj);
AKCE.nav = el => jdi(el.dataset.nav);
AKCE.zpet = () => { if (zasobnik.length) { zavri(); return; } let p = navZpet.pop(); while (p === pohled) p = navZpet.pop(); navZpetJde = true; jdi(p || 'vuz'); };

/* start */
{
  const h = location.hash.slice(1), hloubka = h.startsWith('dil-') && ASM[h.slice(4)];
  if (!(U.cat >= 0 && U.cat < CATS.length)) U.cat = 0;
  $('#i-defs').innerHTML = ['kotouc', 'nakup', 'denik', 'poradna', 'garaz', 'zpet', 'prirucka'].map(n => `<symbol id="i-${n}" viewBox="0 0 24 24">${UI[n] || ''}</symbol>`).join('');
  $('#uvod-vin').textContent = D.car.vin || '';
  postavGaraz();
  ukaz(POHLEDY.includes(h) ? h : 'vuz');
  kresliHlavu();
  if (hloubka) otevriDil(h.slice(4), true);
  spustSync();
  spustSdileni();
}

/* ---------- appka na plochu ----------
   Claude pro počítač umí tuhle stránku nainstalovat jako samostatnou appku s vlastním oknem a ikonou.
   V okně nainstalované appky jí tady nastavíme ikonu se znakem; jinde, kde to jde, nabídneme na úvodce instalaci. */
let PLOCHA = null;
function ikonaAppky() {
  return new Promise(ok => {
    const im = new Image();
    im.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
        x.beginPath(); x.roundRect(0, 0, 256, 256, 56); x.clip();
        x.fillStyle = '#0b0b0d'; x.fillRect(0, 0, 256, 256);
        const g = x.createRadialGradient(128, 150, 10, 128, 150, 170); g.addColorStop(0, 'rgba(255,138,31,.55)'); g.addColorStop(1, 'rgba(255,138,31,0)');
        x.fillStyle = g; x.fillRect(0, 0, 256, 256);
        const w = 196, h = w * im.naturalHeight / im.naturalWidth; x.drawImage(im, (256 - w) / 2, 104 - h / 2, w, h);
        x.fillStyle = '#ff8a1f'; x.fillRect(58, 176, 140, 8);
        x.lineWidth = 8; x.strokeStyle = '#ff8a1f'; x.beginPath(); x.roundRect(4, 4, 248, 248, 52); x.stroke();
        ok(c.toDataURL('image/png'));
      } catch (e) { ok(null); }
    };
    im.onerror = () => ok(null); im.src = 'assets/garaz/znak.webp';
  });
}
function plochaTlacitko(stav) {
  const b = $('#uvod-app'); if (!b || !PLOCHA) return;
  const otevrit = stav === 'installed' && typeof PLOCHA.install.open === 'function';
  b.hidden = !(otevrit || stav === 'available'); b.dataset.s = otevrit ? 'installed' : 'available';
  b.textContent = otevrit ? 'Otevřít appku na ploše' : 'Nainstalovat na plochu';
}
AKCE.appka = el => {
  if (!PLOCHA || !PLOCHA.install) return;
  const otevrit = el.dataset.s === 'installed';
  Promise.resolve(otevrit ? PLOCHA.install.open() : PLOCHA.install.request()).then(v => {
    if (v === 'installed') { toast('Appka se instaluje na plochu'); plochaTlacitko('installed'); }
    else if (v === 'failed' || v === 'unavailable') toast('Tady to teď nainstalovat nejde');
  }).catch(() => toast('Tady to teď nainstalovat nejde'));
};
(async () => {
  const d = await schopnost('desktop'); if (!d) return; PLOCHA = d;
  if (d.app && d.app.dock) { const u = await ikonaAppky(); if (u) d.app.dock.setIcon(u).catch(() => { }); return; }
  if (d.install) { try { plochaTlacitko(await d.install.state()); } catch (e) { } }
})();

/* ---------- celá obrazovka ----------
   Tlačítko nahoře schová lišty prohlížeče. Na telefonu se to stane samo při prvním ťuknutí po otevření
   (prohlížeč to bez dotyku nedovolí); kdo si celou obrazovku tlačítkem vypne, tomu se už sama nezapíná.
   V nainstalované appce a tam, kde to prohlížeč nepovolí, se tlačítko neukazuje. */
/* lišty už nejsou jen v naší vlastní nainstalované appce (verze z GitHubu); nainstalovaný Claude svou lištu má dál, tam tlačítko nechat */
const fsUz = () => document.documentElement.classList.contains('samostatna') && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches);
const fsJde = () => !!(document.fullscreenEnabled && document.documentElement.requestFullscreen) && !fsUz();
function fsZap() { try { const p = document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
function kresliFs() {
  const on = !!document.fullscreenElement;
  $$('.g-fs').forEach(b => { b.hidden = !(fsJde() || on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Zmenšit z celé obrazovky' : 'Celá obrazovka'); });
}
AKCE.cela = () => { if (document.fullscreenElement) { LS.set('fs.ne', true); document.exitFullscreen(); } else { LS.set('fs.ne', false); fsZap(); } };
document.addEventListener('fullscreenchange', kresliFs);
/* celou obrazovku ruší jen tlačítko: když ji zruší cokoli jiného (systémové zpět, odkaz do obchodu, výběr fotky),
   appka ji při dalším ťuknutí sama vrátí (bez ťuknutí to prohlížeč nedovolí) */
document.addEventListener('pointerup', e => {
  if (e.target.closest && e.target.closest('.g-fs')) return;
  if (fsJde() && !document.fullscreenElement && !LS.get('fs.ne', false) && matchMedia('(pointer: coarse)').matches) fsZap();
}, true);
kresliFs();

/* samostatná appka: poradna potřebuje Clauda, proto tlačítko otevře verzi appky v Claudovi */
AKCE.poradna = () => { toast('Poradna se otevírá v Claudovi'); window.open('https://claude.ai/artifact/CYAx8W5ghr7w8uYZLT9MaW', '_blank', 'noopener'); };
