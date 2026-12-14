
### Čísla dílů v 3D a schématu (12/2026)
- 3D: výchozí čistý model s tečkami (`.x3pin.tecka`, 30px zásah, 9px tečka); vybraný díl ukáže číslo v bublině nad sebou.
- Tlačítko „Čísla“ (vedle Rozložené, `AKCE.x3Cisla` → `X3.setCisla`) přepne na všechna čísla po obvodu; platí, dokud je appka otevřená.
- Schéma: čísla vždy po obvodu jako v ETKA – sloupec vlevo a vpravo od modelu, každé co nejblíž výšce dílu, zalomená vodicí čára (`.x3lead polyline`), vyhýbá se tlačítkům (`prekazky`). Když se nevejdou, přibude druhý sloupec blíž k modelu.
- Na telefonu (<420 px) u dílů s mnoha čísly (`.mnoho`) rozestup podle 26px pinů, aby stačil jeden sloupec.
- Přiřazení čísel do pozic: nejmenší součet délek čar (Hungarian, `prirad` v b3.js) → čáry se nikdy nekříží. Pořadí čísel ve sloupci tedy sleduje polohu dílů (jako ETKA), ne číselnou řadu.
- S čísly po obvodu se model zmenší a vycentruje mezi sloupce (`zaber`: promítnutý obrys modelu → cam.zoom + setViewOffset, plynulý přechod). Bez čísel původní záběr s `posun`.
- Když se čísla nevejdou, sloupec se nejdřív zhustí (rozestup 2R+4 → 2R+1), až pak přibude vnitřní sloupec a záběr na něj nechá místo.
- Legenda ve Schématu: obsah buněk svisle na střed (i „Celá sada“), OE čísla písmem appky s tabulkovými číslicemi (dřív monospace s mezerami).
