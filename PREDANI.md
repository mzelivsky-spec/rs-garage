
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
