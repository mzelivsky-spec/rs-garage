
### Čísla dílů v 3D a schématu (12/2026)
- 3D: výchozí čistý model s tečkami (`.x3pin.tecka`, 30px zásah, 9px tečka); vybraný díl ukáže číslo v bublině nad sebou.
- Tlačítko „Čísla“ (vedle Rozložené, `AKCE.x3Cisla` → `X3.setCisla`) přepne na všechna čísla po obvodu; platí, dokud je appka otevřená.
- Schéma: čísla vždy po obvodu jako v ETKA – sloupec vlevo a vpravo od modelu, každé co nejblíž výšce dílu, zalomená vodicí čára (`.x3lead polyline`), vyhýbá se tlačítkům (`prekazky`). Když se nevejdou, přibude druhý sloupec blíž k modelu.
- Na telefonu (<420 px) u dílů s mnoha čísly (`.mnoho`) rozestup podle 26px pinů, aby stačil jeden sloupec.
- Přiřazení čísel do pozic: nejmenší součet délek čar (Hungarian, `prirad` v b3.js) → čáry se nikdy nekříží. Pořadí čísel ve sloupci tedy sleduje polohu dílů (jako ETKA), ne číselnou řadu.
- S čísly po obvodu se model zmenší a vycentruje mezi sloupce (`zaber`: promítnutý obrys modelu → cam.zoom + setViewOffset, plynulý přechod). Bez čísel původní záběr s `posun`.
- Když se čísla nevejdou, sloupec se nejdřív zhustí (rozestup 2R+4 → 2R+1), až pak přibude vnitřní sloupec a záběr na něj nechá místo.
- Legenda ve Schématu: obsah buněk svisle na střed (i „Celá sada“), OE čísla písmem appky s tabulkovými číslicemi (dřív monospace s mezerami).

### K tomu se hodí – detail položky (12/2026)
- Zaškrtávátko vlevo = přidat k balíčku (do seznamu s dílem). Ťuknutí na řádek = detail (`AKCE.balDet`).
- Položka s `ref` (díl katalogu: destičky, čepy, drážkový řemen, senzor DPF…) otevře detail toho dílu; `dilHist` + ZPĚT v patě (`AKCE.dilZpet`) vrátí na předchozí díl, křížek zavře vše. Funguje i systémové zpět (hash).
- Ostatní položky: list `bal` (`kresliBal`) – OE číslo ke zkopírování, poznámka, Zboží.cz + obchody s „+ Cena“ a Hledat (sdílené `obchodyHTML(klic, q)`), Dohledat ceny s Claudem (`hledejCeny`, `AKCE.zadaniBal`). Pata: PŘIDAT K BALÍČKU / V BALÍČKU + cena.
- Ceny položek balíčku v `D.shop` pod klíčem `<díl>:b<pořadí>` (`klicBal`); `polozkaBalicku(x, a, k)` z nich bere nejnižší cenu – promítne se do řádku, součtu v patě i do seznamu (s obchodem v poznámce). Cena „Tvůj nákup“ bez „~“.

### Hledání cen po celém webu (12/2026)
- „Dohledat ceny“ (Claude) už nehledá jen `site:` ve známých obchodech (to skoro nic nenacházelo – obchody mají OE čísla jen v křížových odkazech). Hledá po celém českém webu podle čísla, pak doplní známé obchody (max 10 hledání, 25 zápisů).
- `zapis_cenu`: přesně tento díl → cena v obchodě; obchod, který v seznamu není, se přidá (`D.obch.x`, max 40). Jen https, doména .cz, adresa musí patřit obchodu, ne srovnávače/bazary (`NE_OBCHOD`), cena 20–500 000 Kč.
- `zapis_nahradu`: jiná značka s výslovně uvedeným stejným OE → `D.obch.nab[OE]` (max 30 na OE), v Kde koupit sekce „Náhrady se stejným OE číslem“ (od nejlevnější, odkaz na obchod). Vzhled stejný jako řádky obchodů (`.ob`): značka + číslo, štítek Nejlevnější, cena, Otevřít, srovnávací lišta.
- Nový dokument `obch` v ZAKLAD (synchronizuje se s účtem jako ostatní).
- `hledani()` vrací `q` (Zboží/Google), `qs` (vyhledávání v obchodě – jen číslo), `oe`, `orig`. U náhrad se bere číslo výrobce z názvu (`cisloVyrobce`: CT1168WP8PRO, 09.9772.1X, 2294 002 290…), jinak OE originálu.
- Hledat v obchodě: vlastní vyhledávání obchodu je ověřené jen u Autodílos (`autodilos.cz/vyhledavani?q=` – hledá i podle OE a ukáže náhrady s cenami) a Škoda-díly; ostatní obchody (Mroauto, Autodilyparts, Motora, Auto Kelly, Autodoc) blokují automatický přístup, adresy jejich hledání jsem neověřil → zatím Google `site:`. Doplnit do `HLEDANI_OBCHODU`, až budou ověřené.
- Doplněno: artefakt má navíc nástroj Parallel Search `web_fetch` (deklarace mcp). Claude při „Dohledat ceny“ nejdřív otevře vyhledávání ve Škoda-díly (`/nahradni-dily/octavia-3/<číslo>.html` – vypíše produkty, na stránce produktu jsou varianty Škoda originál / Contitech / Gates s cenami) a v Autodílos (`/vyhledavani?q=`), pak hledá po webu (max 8 hledání + 8 stránek, nástroj `nacti_stranku` jen pro .cz obchody).
- `porVysledky` (poradna.js) zhušťuje výsledky Parallel Search na adresu + název + stav stránky + úryvky (dřív se ořízl syrový JSON na 7000 znaků a Claude viděl jen začátek prvního výsledku). Zápisy cen berou `datum` = stav stránky, když je uvedený.
- Ověřeno 15. 12. 2026: řemen 04L 109 119 D na skoda-dily.cz – Škoda originál 2 309 Kč, Contitech 905 Kč, Gates 914 Kč (stav stránky 19. 10. 2026).
