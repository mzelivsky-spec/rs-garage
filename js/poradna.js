/* ===================== RS GARAGE – PORADNA =====================
   „Co auto dělá?“ – popíšeš závadu svými slovy a poradíš se s Claudem přímo v appce.
   Claude si mezi dotazy nic nepamatuje, proto mu appka s každým dotazem pošle údaje vozu, stav intervalů,
   poslední servisy a seznam dílů z katalogu. Podezřelý díl označí nástrojem ukaz_dil a appka ho nabídne ukázat na autě.
   Běží jen v artefaktu (schopnost „sample“); jinde se poradna slušně omluví. Rozhovor zůstává v prohlížeči. */
'use strict';
/* Řešení závad: každá závada je jeden rozhovor se stavem (v řešení / vyřešeno / nevyřešeno). Ukládá se v prohlížeči. */
const POR_STAVY = { reseni: 'V řešení', ok: 'Vyřešeno', ne: 'Nevyřešeno' };
let PRIP = LS.get('pripady', []), porAkt = null, porBezi = null, porSeznam = false, porSample, porMcp, porFoto = [], porFotoJde = false;
const porUloz = () => LS.set('pripady', PRIP.slice(0, 40));
const porPripad = () => PRIP.find(p => p.id === porAkt) || null;
const POR_TIPY = ['Při brzdění to drnčí', 'Svítí kontrolka motoru', 'Po startu něco píská', 'Auto netáhne'];

function porKontext() {
  const c = D.car, iv = intervalyPodleNutnosti().map(x => `${x.it.n}: ${x.s.txt}`).join('; ');
  const hist = Object.values(H).filter(Boolean).sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 6).map(r => `${r.d || '?'}${r.km != null ? ' (' + fmt(r.km) + ' km)' : ''}: ${(r.items || []).map(i => i.n).join(', ')}${r.note ? ' – ' + r.note : ''}`).join(' | ');
  const kat = CATS.map(k => k.n + ': ' + k.asm.map(a => a.id + '=' + a.n).join(', ')).join('\n');
  return `Jsi poradce v garážové appce majitele tohohle vozu. Piš jako kamarád mechanik v chatu: česky, tykej, rovnou k věci. Žádné úvody, žádné opakování toho, co napsal, žádné shrnutí ani poučování na konec. Nejvýš 80 slov, víc jen když si o detail řekne. Obyčejný text bez Markdownu a bez hvězdiček; odrážky piš pomlčkou.
VŮZ (jediný, o kterém mluvíš): ${VUZ.model}, VIN ${c.vin || 'nezadán'}, ${VUZ.popis}. ${VUZ.fakta.map(f => f[0] + ': ' + f[1]).join(', ')}. Motor ${c.motor || 'CUNA'}, PR kódy: ${c.pr || 'nezadány'}. Nájezd: ${c.odo != null ? fmt(c.odo) + ' km' : 'nezadán'}. Přední brzdy TRW jednopístkové (ne Brembo), vzadu červené třmeny RS.
INTERVALY: ${iv || 'nic'}.
POSLEDNÍ SERVISY: ${hist || 'žádný záznam'}.
KATALOG DÍLŮ (id=název):
${kat}
ZNÁMÉ ZÁVADY TOHOTO VOZU (z příručky v appce, majitel je tam má i s postupem): ${ZAVADY.map(z => z.n + ' [' + z.pr.slice(0, 2).join('; ') + ']').join(' | ')}
JAK ODPOVÍDAT: Když ti chybí důležitý údaj (kdy se to děje, odkud to jde, jestli svítí kontrolka), nejdřív se zeptej jednou krátkou otázkou a nic dalšího nepiš. Jinak napiš jednu až dvě nejpravděpodobnější příčiny u tohohle vozu, co zkontrolovat jako první a jednou větou, jestli se s tím dá jet.
Pro každý podezřelý díl z katalogu (nejvýš tři) zavolej nástroj ukaz_dil s jeho id, appka ho majiteli ukáže na autě. Používej jen id z katalogu.
Mluv jen o tomhle konkrétním voze: Octavia III (5E) po faceliftu, motor 2.0 TDI EA288 s kódem CUNA, výbava podle PR kódů. Rady pro jiné motory, generace nebo modely vynech, a když si nejsi jistý, že něco platí pro tenhle vůz, řekni to.
Máš nástroj hledej_na_webu: použij ho, kdykoli jde o známou závadu, svolávací akci, kód chyby, postup nebo cenu, a hledej s upřesněním na Octavia 3 2.0 TDI CUNA. Na konec odpovědi pak napiš řádek „Zdroje:“ s adresami (https), ze kterých jsi čerpal. Když hledání nejde, odpověz ze svých znalostí a napiš, že je to bez ověření na webu.
Když dostaneš snímek nebo výpis z diagnostiky (OBDeleven, VCDS, Car Scanner), nejdřív krátce vypiš, co z něj čteš: kódy závad s popisem a důležité hodnoty (nájezd, saze a popel v DPF, napětí, teploty). Co přečíst nejde jistě, tak řekni a nedomýšlej. Kódy pak vylož pro tenhle vůz.
Nevymýšlej si čísla dílů ani ceny. U brzd, řízení, úniku paliva nebo červené kontrolky řekni jednou větou, ať s tím nejezdí a nechá to zkontrolovat; jinak varování nepřidávej.`;
}
/* hledání na webu přes konektor Parallel Search (schopnost „mcp“); když není k dispozici, poradna to řekne a odpoví bez webu */
/* výsledek Parallel Search → stručný text: adresa, název, datum stavu a úryvky (ať se Claudovi vejde víc výsledků, ne jen začátek prvního) */
function porVysledky(data) {
  let d = data;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { return d; } }
  if (d && Array.isArray(d.content)) d = d.content;
  if (Array.isArray(d) && d.length && d[0] && d[0].type === 'text') { const t = d.map(x => x.text || '').join(''); try { d = JSON.parse(t); } catch (e) { return t; } }
  if (d && d.structuredContent) d = d.structuredContent;
  const R = d && Array.isArray(d.results) ? d.results : null;
  if (!R) return typeof d === 'string' ? d : JSON.stringify(d);
  const chyby = d && Array.isArray(d.errors) ? d.errors.map(e => 'NEPODAŘILO SE NAČÍST: ' + e.url + (e.http_status_code ? ' (' + e.http_status_code + ')' : '')).join('\n') : '';
  return R.map(x => 'URL: ' + x.url + '\n' + (x.title || '') + (x.acquired_at ? ' [stav stránky ' + String(x.acquired_at).slice(0, 10) + ']' : '') + '\n' + (x.excerpts || []).join('\n…\n').slice(0, 3500)).join('\n\n---\n\n') + (chyby ? '\n\n' + chyby : '');
}
async function porNastroj(nazev, vstup) {
  if (porMcp === undefined) porMcp = await schopnost('mcp');
  if (!porMcp) throw new Error('Hledání na webu tady není dostupné.');
  let r;
  if (typeof porMcp.callTool === 'function') r = await porMcp.callTool('Parallel Search', nazev, vstup);
  else { const srv = await porMcp.server('Parallel Search'); r = await srv[nazev](vstup); }
  return porVysledky(r && r.payload !== undefined ? r.payload : r).slice(0, 14000);
}
const porWeb = (dotaz, cil) => porNastroj('web_search', { objective: cil || dotaz, search_queries: [dotaz] });
/* přečte jednu stránku (vyhledávání v obchodě, stránka produktu) – jen úryvky k cíli */
const porStranka = (url, cil) => porNastroj('web_fetch', { urls: [url], objective: cil });
const porText = t => esc(t).replace(/https:\/\/[^\s<>"')\]]+/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u.replace(/^https:\/\/(www\.)?/, '').slice(0, 48)}</a>`);
function porBublina(m, i) {
  if (m.role === 'user') return `<div class="por-m ja"><p>${esc(m.content)}</p>${m.foto ? `<small class="por-w">${ui('foto')}${m.foto === 1 ? '1 snímek' : m.foto + ' snímky'} z diagnostiky</small>` : ''}</div>`;
  const dily = (m.dily || []).map(id => ASM[id]).filter(Boolean);
  return `<div class="por-m on"><p${m.chyba ? ' class="chyba"' : ''} id="por-t${i}">${m.content ? porText(m.content) : porBezi ? '<span class="por-pis" aria-label="Píšu"><i></i><i></i><i></i></span>' : ''}</p>${m.web ? `<small class="por-w">${ui('hledat')}Hledáno na webu: ${esc(m.web.join(' | '))}</small>` : ''}${dily.length ? `<div class="por-d">${dily.map(a => `<button type="button" class="por-dil" data-act="porDil" data-id="${a.id}"><img src="assets/karty/${a.id}.webp" alt="" width="64" height="40"><span><b>${esc(kratce(a))}</b><small>Ukázat na autě</small></span></button>`).join('')}</div>` : ''}</div>`;
}
const porStavHTML = s => `<span class="por-st ${s}">${POR_STAVY[s] || ''}</span>`;
function kresliPoradnu() {
  const sh = listEl('poradna'); if (!sh) return; const b = $('.sh-b', sh), p = porPripad();
  $('.sh-o', sh).hidden = true; $('.por-f', sh).hidden = porSeznam;
  if (porSeznam) {
    $('.sh-h h2', sh).textContent = 'Řešení';
    b.innerHTML = `<div class="por-hl"><button type="button" class="btn sm" data-act="porNovy">${ui('zpet')}Zpět do chatu</button></div><ul class="por-l">${PRIP.map(x => `<li><button type="button" data-act="porOtevri" data-id="${x.id}"><span><b>${esc(x.n)}</b><small>${porDatum(x.d)}</small></span>${porStavHTML(x.stav)}</button></li>`).join('')}</ul>`;
    return;
  }
  $('.sh-h h2', sh).textContent = 'Poradna';
  const hl = PRIP.length ? `<div class="por-hl">${p ? `<button type="button" class="por-st ${p.stav}" data-act="porStav" aria-label="Stav: ${POR_STAVY[p.stav]}. Ťuknutím změníš.">${POR_STAVY[p.stav]}</button>` : ''}<span class="por-hm"></span>${p ? `<button type="button" class="btn sm" data-act="porNovy">Nový</button>` : ''}<button type="button" class="btn sm" data-act="porVse">Řešení<b class="por-n">${PRIP.length}</b></button></div>` : '';
  if (p) {
    b.innerHTML = `${hl}<div class="por">${p.zpravy.map(porBublina).join('')}</div>${porBezi ? '' : `<div class="por-a"><button type="button" data-act="porDenik">Uložit do deníku</button><button type="button" data-act="porSmaz">Smazat</button></div>`}`;
    b.scrollTop = b.scrollHeight; return;
  }
  b.innerHTML = `<div class="por-v" aria-hidden="true"><i class="por-vf"></i><i class="por-vo"></i><i class="por-vs"></i></div><h3 class="por-vt">Co auto dělá?</h3><div class="por-tipy">${POR_TIPY.map(t => `<button type="button" class="cip" data-act="porTip">${esc(t)}</button>`).join('')}${porFotoJde ? `<button type="button" class="cip por-obd" data-act="porFoto">${ui('foto')}Výpis z OBDeleven</button>` : ''}</div>${hl}`;
}
const porDatum = d => { const x = new Date(d); return x.getDate() + '. ' + (x.getMonth() + 1) + '. ' + x.getFullYear(); };
AKCE.poradna = () => {
  if (!porBezi) porAkt = null; porSeznam = false;
  otevri('poradna', { titul: 'Poradna', velky: true, telo: '', kresli: () => kresliPoradnu(),
    pata: `<div class="por-fn" id="por-fn" hidden></div><form class="por-f" data-form="poradna" novalidate><input type="file" id="por-file" accept="image/jpeg,image/png,image/webp" multiple hidden><button type="button" class="ibtn por-fb" data-act="porFoto" aria-label="Přidat snímek z diagnostiky" hidden>${ui('foto')}</button><label class="sr" for="por-q">Popiš, co auto dělá</label><textarea id="por-q" class="ta" rows="1" placeholder="Napiš, co auto dělá…" enterkeyhint="send"></textarea><button type="submit" class="btn pri por-s" aria-label="Odeslat">${ui('odeslat')}</button></form>` });
  kresliPoradnu(); porFotoKresli();
  (async () => { try { if (porSample === undefined) porSample = await schopnost('sample'); const l = porSample && await porSample.limits(); porFotoJde = !!(l && l.images); } catch (e) { porFotoJde = false; } const fb = $('.por-fb'); if (fb) fb.hidden = !porFotoJde; if (!porPripad() && !porSeznam && otevreny('poradna')) kresliPoradnu(); })();
};
AKCE.porFoto = () => { const f = $('#por-file'); if (f) f.click(); };
AKCE.porFotoPryc = el => { porFoto.splice(+el.dataset.i, 1); porFotoKresli(); };
function porFotoKresli() { const el = $('#por-fn'); if (!el) return; el.hidden = !porFoto.length; el.innerHTML = porFoto.map((f, i) => `<button type="button" class="cip" data-act="porFotoPryc" data-i="${i}" aria-label="Odebrat snímek ${i + 1}">${ui('foto')}Snímek ${i + 1}${ui('zavrit')}</button>`).join(''); }
document.addEventListener('change', e => { if (!e.target || e.target.id !== 'por-file') return; porFoto = porFoto.concat([...e.target.files]).slice(0, 4); e.target.value = ''; porFotoKresli(); const q = $('#por-q'); if (q) q.focus(); });
AKCE.porTip = el => { const q = $('#por-q'); if (q) { q.value = el.textContent; porPosli(); } };
AKCE.porNovy = () => { if (porBezi) return; porAkt = null; porSeznam = false; kresliPoradnu(); const q = $('#por-q'); if (q) q.focus(); };
AKCE.porVse = () => { if (porBezi) return; porSeznam = true; kresliPoradnu(); };
AKCE.porOtevri = el => { porAkt = el.dataset.id; porSeznam = false; kresliPoradnu(); };
AKCE.porStav = el => { const p = porPripad(); if (!p) return; const k = Object.keys(POR_STAVY); p.stav = el.dataset.s || k[(k.indexOf(p.stav) + 1) % k.length]; porUloz(); kresliPoradnu(); toast('Stav: ' + POR_STAVY[p.stav]); };
AKCE.porSmaz = () => { const p = porPripad(); if (!p || porBezi) return; PRIP = PRIP.filter(x => x !== p); porAkt = null; porUloz(); kresliPoradnu(); toast('Řešení smazáno'); };
AKCE.porDil = el => { const id = el.dataset.id, h = gHolo(ASM[id]); zavri('poradna'); jdi('vuz'); vyberDil(id); if (h) gJdi(h.uhel); };
AKCE.porDenik = () => {
  const p = porPripad(); if (!p) return; const on = [...p.zpravy].reverse().find(m => m.role === 'assistant' && !m.chyba);
  otevriZaznam({ note: ('Závada (' + POR_STAVY[p.stav].toLowerCase() + '): ' + p.zpravy[0].content + (on ? '\nPoradna: ' + on.content : '')).slice(0, 900) });
};
FORMULARE.poradna = () => porPosli();
document.addEventListener('keydown', e => { if (e.target && e.target.id === 'por-q' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); porPosli(); } });
async function porPosli() {
  const q = $('#por-q'), foto = porFoto; let text = q ? q.value.trim() : ''; if ((!text && !foto.length) || porBezi) return; if (!text) text = 'Posílám výpis z diagnostiky, mrkni na to.';
  let p = porPripad(), novy = false;
  if (!p) { p = { id: 'p' + Date.now().toString(36), n: text.length > 60 ? text.slice(0, 57) + '…' : text, d: Date.now(), stav: 'reseni', zpravy: [] }; PRIP.unshift(p); porAkt = p.id; novy = true; }
  q.value = ''; porFoto = []; porFotoKresli(); p.zpravy.push(foto.length ? { role: 'user', content: text, foto: foto.length } : { role: 'user', content: text }); const m = { role: 'assistant', content: '', dily: [] }; p.zpravy.push(m);
  porBezi = new AbortController(); kresliPoradnu();
  const i = p.zpravy.length - 1, pis = t => { m.content = t; const el = $('#por-t' + i); if (el) { el.innerHTML = porText(t); const b = el.closest('.sh-b'); if (b) b.scrollTop = b.scrollHeight; } };
  try {
    if (porSample === undefined) porSample = await schopnost('sample');
    if (!porSample) throw { code: 'neni' };
    const zpravy = p.zpravy.slice(0, -1).filter(x => !x.chyba && x.content).map(x => ({ role: x.role, content: x.content }));
    zpravy[0] = { role: 'user', content: porKontext() + '\n\nMAJITEL PÍŠE: ' + zpravy[0].content };
    const r = await porSample(zpravy, { ...(foto.length ? { images: foto } : {}), cache: false, signal: porBezi.signal, onText: o => pis(o.text), tools: [
      { name: 'ukaz_dil', description: 'Ukáže majiteli díl z katalogu na autě. Zavolej pro každý podezřelý díl.', inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'id dílu z katalogu' } }, required: ['id'] },
        execute: inp => { const a = ASM[inp && inp.id]; if (!a) throw new Error('Neznámé id dílu'); if (!m.dily.includes(a.id) && m.dily.length < 3) m.dily.push(a.id); return { ok: true, nazev: a.n }; } },
      { name: 'hledej_na_webu', description: 'Vyhledá na webu aktuální informace (známé závady, kódy chyb, postupy, ceny). Dotaz piš konkrétně pro Škoda Octavia 3 2.0 TDI CUNA.', inputSchema: { type: 'object', properties: { dotaz: { type: 'string' } }, required: ['dotaz'] },
        execute: async inp => { const d = String(inp && inp.dotaz || '').slice(0, 200); if (!d) throw new Error('Chybí dotaz'); const v = await porWeb(d); (m.web = m.web || []).push(d); return v; } }] });
    pis((r && r.text) || m.content || 'Odpověď nepřišla, zkus to prosím znovu.');
  } catch (e) {
    const k = e && e.code; m.chyba = !(e && e.text);
    pis(e && e.text ? e.text : k === 'neni' || k === 'not_granted' ? 'Poradna tady není dostupná. Funguje v appce otevřené v Claudovi a potřebuje tvůj souhlas s dotazy na Clauda.' : k === 'rate_limited' ? 'Teď je dotazů moc najednou. Zkus to za chvíli znovu.' : k === 'image_rejected' || k === 'images_unavailable' ? 'Snímek se nepodařilo poslat. Zkus jiný, nebo výpis vlož jako text.' : 'Dotaz se nepovedl. Zkus to prosím znovu.');
    if (m.chyba) { p.zpravy.splice(i - 1, 2); if (novy) { PRIP = PRIP.filter(x => x !== p); porAkt = null; } if (q) q.value = text; porFoto = foto; toast(m.content); }
  }
  porBezi = null; porUloz(); kresliPoradnu();
}

/* Celá obrazovka a klávesnice: prohlížeč v ní stránku nezmenší, takže by klávesnice zakryla pole na psaní.
   List poradny se proto zvedne o výšku klávesnice; když ji telefon neřekne, o odhad. */
function porKlavesnice(pise) {
  const sh = listEl('poradna'); if (!sh) return;
  sh.classList.remove('nahore'); sh.style.paddingBottom = '';
  if (!pise || !document.fullscreenElement) return;
  const vv = window.visualViewport, kb = vv ? Math.round(innerHeight - vv.height - vv.offsetTop) : 0;
  let vyska = kb;
  try { const r = navigator.virtualKeyboard && navigator.virtualKeyboard.boundingRect; if (vyska <= 120 && r && r.height > 120) vyska = Math.round(r.height); } catch (e) { }
  /* telefon výšku klávesnice neřekl (uvnitř Clauda to tak bývá): počítáme s obvyklými 40 % výšky obrazovky */
  if (vyska <= 120) vyska = Math.round(innerHeight * 0.4);
  sh.style.paddingBottom = vyska + 'px';
  const b = $('.sh-b', sh); if (b) b.scrollTop = b.scrollHeight;
}
document.addEventListener('focusin', e => { if (e.target && e.target.id === 'por-q') { porKlavesnice(true); setTimeout(() => { if (document.activeElement === e.target) porKlavesnice(true); }, 450); } });
document.addEventListener('focusout', e => { if (e.target && e.target.id === 'por-q') setTimeout(() => { if (!document.activeElement || document.activeElement.id !== 'por-q') porKlavesnice(false); }, 150); });
if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (document.activeElement && document.activeElement.id === 'por-q') porKlavesnice(true); });
