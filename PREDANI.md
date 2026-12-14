
### Čísla dílů v 3D a schématu (12/2026)
- 3D: výchozí čistý model s tečkami (`.x3pin.tecka`, 30px zásah, 9px tečka); vybraný díl ukáže číslo v bublině nad sebou.
- Tlačítko „Čísla“ (vedle Rozložené, `AKCE.x3Cisla` → `X3.setCisla`) přepne na všechna čísla po obvodu; platí, dokud je appka otevřená.
- Schéma: čísla vždy po obvodu jako v ETKA – sloupec vlevo a vpravo od modelu, každé co nejblíž výšce dílu, zalomená vodicí čára (`.x3lead polyline`), vyhýbá se tlačítkům (`prekazky`). Když se nevejdou, přibude druhý sloupec blíž k modelu.
- Na telefonu (<420 px) u dílů s mnoha čísly (`.mnoho`) rozestup podle 26px pinů, aby stačil jeden sloupec.
