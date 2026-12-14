/* ===================== RS GARAGE – DATA =====================
   Katalog dílů pro jeden konkrétní vůz. Tady se mění obsah appky; vzhled a logika jsou jinde.

   KATEGORIE → SESTAVY (asm) → varianty (v, vybírá se jedna) + balíček (bundle, co se hodí koupit k tomu).
   id        krátký název bez diakritiky; drží se na něm uložená data (výběr, ceny, historie), takže se nemění
   glb:1     díl má 3D model vyříznutý z vozu (assets/dily/<id>.glb + náhled assets/nahledy/<id>.webp)
   ico       jinak název ikony ze souboru ikony.js
   pr        PR kód, kterého se díl týká · km / mo = servisní interval dílu
   symptoms / dtc = příznaky a kódy chyb, podle kterých jde díl najít
   oe        OE číslo, nebo poctivě „dle VIN“ / „služba“, když ho neznáme (nic si nevymýšlíme)
   kc        orientační cena v Kč (null = neznáme); zdroj a měna jsou v poznámce (note)
   bundle    {ref:'id'} odkáže na jinou sestavu, on:1 = předvybráno

   CENY jsou orientační ke dni CENY_K (1 € ≈ 25 Kč). Vlastní ceny z e-shopů si appka pamatuje zvlášť. */
const CENY_K = '12/2026';
const VERZE = '6.0';
/* 3D modely (.glb) nejdou publikovat jako běžné soubory stránky, nahrávají se zvlášť jako „assets“ artefaktu.
   Mapu „soubor → adresa“ sem při sestavení doplní sestavit.py z assets.json (prázdná = čte se ze složky assets/). */
const SOUBORY = {};
const soubor = n => SOUBORY[n] || 'assets/' + n;

/* vůz – výchozí údaje (VIN, PR kódy, kód motoru a nájezd jdou v appce přepsat) */
const VUZ = {
  model: 'Octavia III vRS Combi',
  popis: '2018 · facelift · černá metalíza',
  spz: '6AS 1862',
  vin: 'TMBJK7NE9J0225711',
  motor: 'CUNA',
  pr: '1LG, 1KU, 7MM, G1C',
  ladeni: 'Stage 1',
  /* koupě vozu (podle Milana): od tohohle bodu appka počítá průměrný nájezd */
  koupe: { d: '2025-04-07', km: 207000 },
  fakta: [['Motor', '2.0 TDI'], ['Výkon', '157 kW · 450 N·m', 'chip; sériově 135 kW · 380 N·m'], ['Převodovka', '6st. manuál'], ['Emise', 'Euro 6 plus']],
  prPopis: { '1LG': 'v ETKA patří k červeným předním brzdám 340 mm (615-040); tvoje kotouče 312×25 odpovídají PR 1ZA (ETKA 615-025)', '1ZA': 'přední brzdy 312×25, jednopístkový třmen (ETKA 615-025)', '1KT': 'zadní brzdy 272×10, červené třmeny (ETKA 615-062)', '1KU': 'zadní brzdy 272×10 mm – potvrzeno díly 7/2025', '7MM': 'Euro 6 plus', 'G1C': '' }
};

const CATS = [
 {id:"motor",n:"Motor a rozvody",asm:[
  {id:"rozvody",n:"Rozvody + vodní pumpa",ico:"rozvody",km:210000,
   sp:"CUNA · řemen 145 zubů 04L 109 119 D · vodní pumpa 04L 121 011 L / P",
   symptoms:["dosažen interval rozvodů","únik chladicí kapaliny","pískání od rozvodů"],dtc:["P0016"],
   v:[
    {n:"Škoda Original sada",oe:"04L 198 119 A",tier:"OEM",kc:null,note:"Originální sada rozvodů s pumpou – cenu ověř u dealera"},
    {n:"ContiTech CT1168WP8PRO",oe:"náhrada za 04L 198 119 A",kc:7600,note:"Řemen + kladky + pumpa · ~£257 (autodoc.co.uk)"},
    {n:"ET Engineteam RM0016",oe:"náhrada za 04L 198 119 A",kc:8700,note:"Continental CT1168K1 + Pierburg pumpa · ~£294 (autodoc.co.uk)"},
    {n:"Vodní pumpa samostatně",oe:"04L 121 011 L",kc:null,note:"Při výměně rozvodů vždy měnit s ní · ETKA 121-005: L do 2. 7. 2018, P od 3. 7. 2018"},
    {n:"Škoda Original – jen řemen",oe:"04L 109 119 D",tier:"OEM",kc:null,note:"ETKA 109-070, poz. 9 (145 zubů)"}],
   bundle:[{n:"Napínací kladka",oe:"04L 109 243 G",kc:null,note:"ETKA 109-070, poz. 11"},{n:"Vratná kladka horní",oe:"03L 109 244 G / H",kc:null,note:"ETKA 109-070, poz. 14"},{n:"Vratná kladka dolní",oe:"03L 109 244 D",kc:null,note:"ETKA 109-070, poz. 17"},{n:"Matice napínací kladky",oe:"038 109 454 A",kc:null,note:"ETKA 109-070, poz. 13"},{n:"O-kroužek vodní pumpy",oe:"04L 121 119 F",kc:null,note:"ETKA 121-005, poz. 2"},{ref:"drazkovy"},{n:"Chladicí kapalina G13",oe:"VW TL 774 J",kc:null}]},
  {id:"drazkovy",n:"Drážkový řemen",ico:"remen",
   sp:"6 drážek · 1026 mm · ETKA 903-055",
   symptoms:["pískání při startu","pískání řemene"],
   v:[
    {n:"Škoda Original",oe:"04L 260 849 L",tier:"OEM",kc:null,note:"ETKA 903-055, poz. 11: od 6. 3. 2017 L (21,48×1026) nebo G (21,36×1031); do té doby C"},
    {n:"Škoda Original (alternativa)",oe:"04L 260 849 G",tier:"OEM",kc:null,note:"21,36×1031 – ETKA ho uvádí jako rovnocenný k L"}],
   bundle:[{n:"Napínák drážkového řemene",oe:"04L 903 315 A",kc:null,note:"ETKA 903-055, poz. 9"},{n:"Šroub napínáku",oe:"N 106 650 01",kc:null,note:"ETKA 903-055, poz. 10"}]},
  {id:"lambda",n:"Lambda sonda",ico:"snimac",
   sp:"CUNA · před a za katalyzátorem · ETKA 906-010",
   symptoms:["zvýšená spotřeba","kontrolka motoru"],dtc:["P0130","P0133","P0136","P0137","P0138"],
   v:[
    {n:"Škoda Original – před katalyzátorem",oe:"04L 906 262 AD",tier:"OEM",kc:null,note:"ETKA 906-010, poz. 1: AD do 29. 10. 2018, potom AF"},
    {n:"Škoda Original – za katalyzátorem",oe:"04L 906 262",tier:"OEM",kc:null,note:"ETKA 906-010, poz. 2 (CUNA)"},
    {n:"Bosch",oe:"dle OE 04L 906 262 AD",kc:null}],
   bundle:[]},
  {id:"spojka",n:"Spojka a dvouhmotový setrvačník",ico:"spojka",
   sp:"CUNA · 6st. manuál · 240 mm",
   symptoms:["prokluzuje spojka","chvění při rozjezdu","klepání v neutrálu"],
   v:[
    {n:"LuK – setrvačník DMF",oe:"03L 105 266 DJ",tier:"OEM",kc:null,note:"LuK 415 0667 10 – přesně pro CUNA/CUPA s 6st. manuálem (skoda-parts.com) · ETKA 105-060, poz. 8"},
    {n:"Škoda – spojková sada (lamela + přítlak)",oe:"03L 141 018",tier:"OEM",kc:null,note:"Bez setrvačníku, Ø 240 mm, pro 2.0 TDI 135 kW · ETKA 141-075, poz. 1 (PR TR1)"},
    {n:"Kompletní sada se setrvačníkem",oe:"600 037 100",kc:10100,note:"~325–483 € (skoda-parts.com) – ověř podle VIN"},
    {n:"LuK RepSet DMF (GTD/CUNA)",oe:"kit 03L 105 266",kc:27200,note:"Setrvačník + lamela + přítlak + vypínák · ~1 090 €"},
    {n:"SACHS – setrvačník DMF 2294 002 290",oe:"náhrada za 03L 105 266 DJ",kc:7408,note:"Se šrouby · tvůj nákup 6/2025 na autodilyparts.cz"}],
   bundle:[{n:"Spojková sada SACHS (lamela + přítlak)",oe:"3000 990 589",kc:5440,note:"Tvůj nákup 6/2025 na autodilos.cz · prokluz byl chybou montáže, ne dílu"},{n:"Omezovač max. točivého momentu LuK",oe:"418 0406 10",kc:356,note:"Tvůj nákup 9/2025 na autodilyparts.cz"},{n:"Šrouby setrvačníku M10 (6×)",oe:"N 906 650 01",kc:null,note:"ETKA 105-060, poz. 11"},{n:"Hydraulický vypínač spojky",oe:"0A5 141 671 N",kc:null,note:"ETKA 141-075, poz. 3"},{n:"Šrouby přítlačného talíře M7×14 (6×)",oe:"N 903 207 01",kc:null,note:"ETKA 141-075, poz. 2"},{n:"Jehlové ložisko",oe:"056 105 313 C",kc:null,note:"ETKA 105-060, poz. 10"},{n:"Mazivo na drážkování lamely",oe:"G 000 100",kc:null,note:"ETKA 141-075, poz. 7"}]}]},
 {id:"brzdy",n:"Podvozek a brzdy",asm:[
  {id:"pbrzdy",n:"Přední brzdové kotouče 312×25",pr:"1ZA",
   sp:"312×25 mm · jednopístkový plovoucí třmen · ETKA 615-025",
   symptoms:["vibrace při brzdění","házení volantu při brzdění","špatné brzdění","koroze kotoučů"],
   v:[
    {n:"Škoda Original 312×25",oe:"5Q0 615 301 F",tier:"OEM",kc:null,note:"Starší číslo 1K0 615 301 AA · ETKA 615-025, poz. 12 · cena za 2 ks – zjisti u prodejce"},
    {n:"Brembo Xtra (vrtané) 09.9772.1X",oe:"dle OE 5Q0 615 301 F",kc:6155,note:"312×25 mm · tvůj nákup 7/2025 na autodilyparts.cz, cena za 2 ks"},
    {n:"Brembo / ATE / Zimmermann (hladké)",oe:"dle OE 5Q0 615 301 F",kc:null,note:"Klasické kotouče bez vrtání – Brembo 09.9772.11"}],
   bundle:[{ref:"pdes",on:1},{ref:"cepy",on:1},{n:"Šroub kotouče M6×16",oe:"N 106 483 01",kc:null,note:"ETKA 615-025, poz. 13 · 1 na kotouč"},{n:"Kryt kotouče levý / pravý",oe:"5Q0 615 311 G / 5Q0 615 312 G",kc:null,note:"ETKA 615-025, poz. 14"},{n:"Šrouby krytu M6×12",oe:"WHT 005 227",kc:null,note:"ETKA 615-025, poz. 15 · 3 na kryt"},{n:"Tuhá mazací pasta 100 g",oe:"G 000 650",kc:null,note:"ETKA 615-025, poz. 16 – na střed kotouče proti zapečení"},{n:"Brzdová kapalina DOT 4",oe:"1 l",kc:null}]},
  {id:"pdes",n:"Přední brzdové destičky",ico:"desticky",pr:"1ZA",
   sp:"5Q0 698 151 F · s kontaktem čidla opotřebení · ETKA 615-025",
   symptoms:["pískání brzd","sjeté destičky","hláška opotřebení destiček"],
   v:[
    {n:"Škoda Original",oe:"5Q0 698 151 F",tier:"OEM",kc:null,note:"Dříve 8V0 698 151 B · ETKA 615-025, poz. 10 (PR 1ZA)"},
    {n:"TRW (OE dodavatel)",oe:"dle OE 5Q0 698 151 F",kc:1590,note:"63,53 € – cena zjištěná k číslu 5Q0 698 151 AJ (skoda-parts.com), ověř"},
    {n:"Brembo",oe:"dle OE 5Q0 698 151 F",kc:1530,note:"61,16 € – cena zjištěná k číslu 5Q0 698 151 AJ (skoda-parts.com), ověř"},
    {n:"Zimmermann",oe:"dle OE 5Q0 698 151 F",kc:1690,note:"67,46 € – cena zjištěná k číslu 5Q0 698 151 AJ (skoda-parts.com), ověř"},
    {n:"ATE Ceramic",oe:"dle OE 5Q0 698 151 F",kc:null,note:"Méně prachu na discích"},
    {n:"Brembo Xtra P 85 126X",oe:"P 85 126X",kc:1415,note:"Pro kotouče 312 mm · tvůj nákup 7/2025 na autodilyparts.cz"}],
   bundle:[{n:"Kontakt čidla opotřebení",oe:"8V0 615 437",kc:495,note:"ETKA 615-025, poz. 11 · Bosch 213 Kč · skoda-dily.cz 12/2026",on:1},{n:"Šrouby třmenu M8×22 samojistné",oe:"WHT 003 250",kc:null,note:"ETKA 615-025, poz. 8 · 4 ks na nápravu, měnit s destičkami"},{ref:"cepy"}]},
  {id:"cepy",n:"Vodicí čepy a manžety třmenu",ico:"cepy",pr:"1ZA",
   sp:"Servisní drobnost · ETKA 615-025",
   symptoms:["nerovnoměrné sjíždění destiček","zadrhávání třmenu","klepání na nerovnostech"],
   v:[
    {n:"Škoda – sada manžet vodicích čepů",oe:"7N0 698 647 A",tier:"OEM",kc:null,note:"ETKA 615-025, poz. 7 · 2 sady na nápravu"},
    {n:"ATE / TRW",oe:"dle OE 7N0 698 647 A",kc:null,note:"Měň preventivně s brzdami"}],
   bundle:[{n:"Šrouby třmenu M8×22 samojistné",oe:"WHT 003 250",kc:null,note:"ETKA 615-025, poz. 8"},{n:"Lithiový mazací tuk 180 g",oe:"G 052 150 A2",kc:null,note:"ETKA 615-025, poz. 17 – na vodicí čepy"}]},
  {id:"zbrzdy",n:"Zadní brzdové kotouče",pr:"1KT",
   sp:"272×10 mm plný · červený třmen RS · ETKA 615-062",
   symptoms:["pískání vzadu","ruční brzda nedrží"],
   v:[
    {n:"Škoda Original 272×10",oe:"5Q0 615 601 D",tier:"OEM",kc:null,note:"ETKA 615-062, poz. 7 (PR 1KT, červené třmeny 5Q0 615 423 C / 424 C)"},
    {n:"Brembo 310×22 (větší brzdy)",oe:"5Q0 615 601 E",kc:2700,note:"Na tvé auto nesedí – 310×22 patří k PR 1KW (ETKA 615-065) · 54,80 €/ks (skoda-parts.com)"},
    {n:"Zimmermann 310×22",oe:"5Q0 615 601 E",kc:5400,note:"Na tvé auto nesedí – 310×22 patří k PR 1KW · 108,09 €/ks (skoda-parts.com)"},
    {n:"TRW / ATE 272×10",oe:"dle OE 5Q0 615 601 D",kc:null},
    {n:"Brembo Xtra (vrtané) 08.B413.1X",oe:"dle OE 5Q0 615 601 D",kc:3634,note:"272×10 mm · tvůj nákup 7/2025 na autodilyparts.cz, cena za 2 ks"}],
   bundle:[{n:"Zadní destičky – Škoda",oe:"5Q0 698 451 AL",kc:null,note:"ETKA 615-062, poz. 10 (dříve 5Q0 698 451 F / L)",on:1},{n:"Zadní destičky – Škoda (číslo skoda-dily.cz)",oe:"JZW 698 451 AC",kc:1218,note:"TRW 598 Kč · Brembo 503 Kč · skoda-dily.cz 12/2026"},{n:"Šroub kotouče M6×16",oe:"N 106 483 01",kc:null,note:"ETKA 615-062, poz. 15"},{n:"Kryt kotouče levý / pravý",oe:"5Q0 615 611 R / 612 R",kc:null,note:"ETKA 615-062, poz. 8"},{n:"Šrouby třmenu M8×22",oe:"N 010 241 24",kc:null,note:"ETKA 615-062, poz. 3"},{n:"Sada manžet vodicích čepů (TRW)",oe:"5Q0 698 470 A",kc:null,note:"ETKA 615-062, poz. 11 · s tukem G 055 150 A1"},{n:"Zadní destičky – Brembo Xtra",oe:"P 85 135X",kc:1123,note:"Tvůj nákup 7/2025. Pozor: P 85 020X nesedí, ty jsou pro menší zadní brzdy"},{n:"Brzdová kapalina DOT 4",oe:"VW 501 14",kc:null}]},
  {id:"tlumice",n:"Tlumiče a pružiny",ico:"tlumic",
   symptoms:["klepe předek","houpání auta","nerovnoměrně sjeté pneu"],
   v:[
    {n:"Škoda Original přední",oe:"5Q0 413 023 FJ",tier:"OEM",kc:3893,note:"Za kus, měnit v páru. 7zap podle VIN: číslo končí na „F…“ → FJ (ETKA: FJ pro sportovní podvozek, dle data výroby i FK/HB), dnes nahrazen 5Q0 413 023 HJ · skoda-dily.cz 12/2026"},
    {n:"Sachs přední (OE dodavatel)",oe:"5Q0 413 023 HJ",kc:1958,note:"Za kus · skoda-dily.cz 12/2026"},
    {n:"Bilstein B4 přední",oe:"5Q0 413 023 HJ",kc:1757,note:"Za kus · skoda-dily.cz 12/2026"},
    {n:"Škoda Original zadní",oe:"5Q0 513 049 KQ",tier:"OEM",kc:2938,note:"Za kus – ověř podle VIN (sportovní podvozek) · skoda-dily.cz 12/2026"},
    {n:"Kayaba zadní",oe:"5Q0 513 049 KQ",kc:1418,note:"Za kus · skoda-dily.cz 12/2026"},
    {n:"Bilstein zadní",oe:"5Q0 513 049 KQ",kc:1482,note:"Za kus · skoda-dily.cz 12/2026"}],
   bundle:[{n:"Ložisko horního uložení – Škoda",oe:"5Q0 412 249 E",kc:851,note:"skoda-dily.cz 12/2026",on:1},{n:"Ložisko horního uložení – SKF",oe:"5Q0 412 249 E",kc:355,note:"skoda-dily.cz 12/2026"},{n:"Doraz předního tlumiče",oe:"podle PR podvozku – ověř",kc:null,note:"ETKA 411-005, poz. 3: délka 55–90 mm podle PR kódu podvozku (55 mm = 1K0 412 303 E); dřív tu bylo 1K0 412 303 F, které ETKA pro tvůj vůz neuvádí"},{n:"Manžeta předního tlumiče",oe:"5Q0 413 175 C",kc:548,note:"Náhrada 173 Kč · skoda-dily.cz 12/2026 · ETKA 411-005, poz. 9"},{n:"Geometrie",oe:"služba",kc:null},{n:"Horní uložení vzpěry",oe:"5Q0 412 331 C",kc:null,note:"ETKA 411-005, poz. 4 (výroba do 2. 9. 2019)"},{n:"Matice pístnice M14×1,5",oe:"N 910 216 01",kc:null,note:"ETKA 411-005, poz. 5"}]},
  {id:"ramena",n:"Přední spodní ramena",ico:"rameno",
   symptoms:["klepe předek","ťukání v zatáčce","auto táhne do strany"],
   v:[
    {n:"Škoda Original L",oe:"5WA 407 151",tier:"OEM",kc:null,note:"Pravé 5WA 407 152 · 58–189 € (skoda-parts.com) · ETKA 407-005 uvádí 5Q0 407 151 L / 152 L"},
    {n:"Lemförder",oe:"5WA 407 151",kc:null},
    {n:"Použité (vrakoviště)",oe:"5Q0 407 151 L",tier:"bazar",kc:450,note:"~18 € (partan.eu)"}],
   bundle:[{n:"Silentbloky ramene",oe:"5Q0 407 183 E / 5Q0 407 182",kc:null,note:"ETKA 407-005, poz. 2 (přední) a 3 (zadní)"},{n:"Kulový čep L / P",oe:"3C0 407 365 B / 366 B",kc:null,note:"ETKA 407-005, poz. 12"},{n:"Geometrie",oe:"služba",kc:null,on:1},{n:"Šrouby ramene M12×1,5×80",oe:"N 106 405 01",kc:null,note:"ETKA 407-005, poz. 4 a 5"},{n:"Matice kulového čepu M10 (3×)",oe:"N 103 320 02",kc:null,note:"ETKA 407-005, poz. 14"}]},
  {id:"trmeny",n:"Brzdové třmeny",ico:"trmen",
   sp:"Vpředu jednopístkový (ETKA 615-025) · vzadu červené RS s ruční brzdou (ETKA 615-062)",
   v:[
    {n:"Zadní třmen L – Škoda (červený RS)",oe:"5Q0 615 423 C",tier:"OEM",kc:6852,note:"Pravý 5Q0 615 424 C · skoda-dily.cz 12/2026"},
    {n:"Zadní třmen L – TRW",oe:"5Q0 615 423 C",kc:2401,note:"Nelakovaný · skoda-dily.cz 12/2026"},
    {n:"Přední třmen – Škoda",oe:"8V0 615 123 A",tier:"OEM",kc:null,note:"Levý · pravý 8V0 615 124 A · ETKA 615-025, poz. 1 (PR 1ZA)"},
    {n:"Opravná sada pouzder třmenu",oe:"7N0 698 647 B",kc:574,note:"Pro přední i zadní třmen; náhrada 294 Kč · skoda-dily.cz 12/2026"}],
   bundle:[{ref:"cepy"},{n:"Zadní držák třmenu levý / pravý",oe:"5Q0 615 425 B / 426 B",kc:null,note:"ETKA 615-062, poz. 2 (PR 1KT)"},{n:"Šrouby zadního držáku M12×1,5×65",oe:"N 911 689 01",kc:null,note:"ETKA 615-062, poz. 16"},{n:"Sada těsnění zadního třmenu",oe:"8D0 698 671",kc:null,note:"ETKA 615-062, poz. 12"},{n:"Pružina páky ruční brzdy L / P",oe:"1K0 615 295 / 296",kc:null,note:"ETKA 615-062, poz. 17"},{n:"Odvzdušňovací ventil zadní",oe:"1K0 615 273 C",kc:null,note:"ETKA 615-062, poz. 4 · krytka 4H0 611 483"},{n:"Sada těsnění předního třmenu",oe:"5Q0 698 471",kc:null,note:"ETKA 615-025, poz. 5"},{n:"Lak na třmeny Foliatec",oe:"LAK NAT RME N",kc:716,note:"skoda-dily.cz 12/2026"}]}]},
 {id:"dpf",n:"Pohon a DPF",asm:[
  {id:"dpfjed",n:"DPF + oxidační katalyzátor",ico:"dpf",
   sp:"CUNA · Euro 6 plus (PR 7MM)",
   symptoms:["častá regenerace DPF","ztráta výkonu","nouzový režim"],dtc:["P2002","P242F","P2463"],
   v:[
    {n:"Škoda Original",oe:"04L 131 648 SX",tier:"OEM",kc:null,note:"ETKA 253-063, poz. 6 (PR TR1 + manuál + 7MM), výroba do 12. 8. 2018 · X = výměnný repasovaný díl"},
    {n:"Škoda Original 04L 131 606 EX",oe:"04L 131 606 EX",tier:"OEM",kc:14400,note:"~578–1 996 € (skoda-parts.com) · v ETKA pro tvůj vůz neuveden – ověř"},
    {n:"Aftermarket DPF-G6100",oe:"pro CUNA, Octavia III RS",kc:29500,note:"1 180 € vč. montážního materiálu (dpf-catalysts24.com)"},
    {n:"Čištění DPF",oe:"služba",tier:"servis",kc:null,note:"Často stačí místo výměny"},
    {n:"Škoda Original (výroba od 13. 8. 2018)",oe:"04L 131 673 LX",tier:"OEM",kc:null,note:"ETKA 253-063, poz. 6"}],
   bundle:[{n:"Vedení s tlakovým čidlem DPF",oe:"04L 131 552 CQ / DQ",kc:7860,note:"314,40 € · ETKA 253-063, poz. 25: CQ s PR DK7, DQ s PR DN4"},{ref:"dpfsen"},{n:"Těsnění DPF ↔ výfuk",oe:"1K0 253 115 AE",kc:243,note:"skoda-dily.cz 12/2026 · ETKA 253-063, poz. 3",on:1},{n:"Těsnění DPF ↔ chladič",oe:"04L 131 547",kc:461,note:"Náhrada 108 Kč · skoda-dily.cz 12/2026 · ETKA 253-063, poz. 22",on:1},{n:"Spona DPF ↔ výfuk",oe:"1K0 253 725",kc:null,note:"ETKA 253-063, poz. 2"},{n:"Spona DPF ↔ chladič EGR",oe:"04L 131 455 A",kc:null,note:"ETKA 253-063, poz. 21"}]},
  {id:"dpfsen",n:"Snímač tlaku DPF",ico:"snimac",
   sp:"Diferenční tlak filtru pevných částic",
   symptoms:["častá regenerace DPF","chyba filtru pevných částic","nouzový režim"],dtc:["P2452","P2453","P2454","P2002"],
   v:[
    {n:"Škoda Original",oe:"03L 906 051 B / D",tier:"OEM",kc:null,note:"ETKA 906-015, poz. 1 (CUNA): B do 31. 1. 2018, D od 1. 2. 2018"},
    {n:"Pierburg",oe:"náhrada za 03L 906 051 D",kc:1130,note:"~45 € (eBay)"},
    {n:"Bosch",oe:"dle OE 03L 906 051 D",kc:null}],
   bundle:[{n:"Vedení snímače (hadičky)",oe:"04L 131 552 CQ / DQ",kc:null,note:"ETKA 253-063, poz. 25"},{n:"Šroub snímače M6×22",oe:"N 107 002 01",kc:null,note:"ETKA 906-015, poz. 2"}]},
  {id:"egr",n:"EGR ventil (nízkotlaký) a chladič",ico:"egr",
   sp:"Modul ventil + chladič",
   symptoms:["cukání motoru","nouzový režim","chyba EGR","zvýšená kouřivost"],dtc:["P0401","P0402","P0403"],
   v:[
    {n:"Škoda Original – ventil ND",oe:"04L 131 501 M",tier:"OEM",kc:null,note:"Nízkotlaký EGR – CUNA potvrzen (skoda-parts.com) · ETKA 131-040, poz. 2"},
    {n:"Wahler (OE dodavatel)",oe:"04L 131 501 M",kc:null},
    {n:"ERA 555410A",oe:"náhrada",kc:10400,note:"~£353 (autodoc.co.uk)"},
    {n:"Chladič EGR s ventilem – Mahle",oe:"CE 5 000P (04L 131 512 BQ)",kc:6750,note:"~£229 (autodoc.co.uk) · ETKA 131-040, poz. 1"},
    {n:"Čištění EGR",oe:"služba",tier:"servis",kc:null}],
   bundle:[{n:"Těsnění EGR ventilu",oe:"04L 131 547 A",kc:null,note:"ETKA 131-040, poz. 4",on:1},{n:"Těsnění chladiče EGR",oe:"04L 131 547",kc:null,note:"ETKA 131-040, poz. 9"}]},
  {id:"koncovky",n:"Výfuk a koncovky",glb:1,
   v:[
    {n:"Koncovka RS pravá – černá lesklá",oe:"5E0 253 682 L",tier:"OEM",kc:3042,note:"Levá 5E0 253 681 L · skoda-dily.cz 12/2026"},
    {n:"Koncovka RS pravá – chrom",oe:"5E0 253 682 H",tier:"OEM",kc:2145,note:"skoda-dily.cz 12/2026"},
    {n:"Sport za DPF",oe:"dle VIN",kc:null,note:"Homologace a STK ověř předem"}],
   bundle:[{n:"Spona výfuku zadní",oe:"1K0 253 141 M",kc:508,note:"Náhrada 149 Kč · skoda-dily.cz 12/2026",on:1}]}]},
 {id:"filtry",n:"Filtry a náplně",asm:[
  {id:"olej",n:"Olej + olejový filtr",ico:"olej",km:15000,mo:12,
   sp:"5W-30 · VW 507.00 · CUNA",
   symptoms:["kontrolka oleje","servisní interval oleje"],
   v:[
    {n:"Škoda Original",oe:"03N 115 562 B",tier:"OEM",kc:null,note:"ETKA 115-060, poz. 4"},
    {n:"Bosch",oe:"F 026 407 157",kc:150,note:"~5,79 € (oscaro)"},
    {n:"Mann / Mahle",oe:"dle OE 03N 115 562 B",kc:null}],
   bundle:[{n:"Motorový olej Castrol Edge 5W-30 LL",oe:"VW 504.00 / 507.00",kc:1600,note:"Balení 4 l (~4,5 l do motoru – ověř) · skoda-dily.cz 12/2026",on:1},{n:"Výpustný šroub vany s těsněním M14×1,5",oe:"N 908 132 02",kc:null,note:"ETKA 103-045, poz. 21",on:1}]},
  {id:"vzduch",n:"Vzduchový filtr",ico:"vzduch",km:60000,
   symptoms:["ztráta výkonu"],
   v:[
    {n:"Škoda Original",oe:"5Q0 129 620 B",tier:"OEM",kc:null,note:"ETKA 129-040, poz. 2: B pro PR 0Y1, 0Y2, 0Y5, 0Y7 · C pro 0Y3, 0Y8 (ověř na PR štítku)"},
    {n:"Filtron / Mann",oe:"dle OE 5Q0 129 620 B",kc:null},
    {n:"K&N (sportovní, omyvatelný)",oe:"33-3005",kc:1380,note:"~$55"}],
   bundle:[]},
  {id:"palivo",n:"Palivový filtr",ico:"palivo",km:60000,
   symptoms:["cukání motoru","špatné startování"],
   v:[
    {n:"UFI (OE dodavatel)",oe:"5Q0 127 177 C",tier:"OEM",kc:1000,note:"39,93 € (skoda-parts.com) · ETKA 127-010, poz. 2"},
    {n:"Mann",oe:"PU 8028",kc:null},
    {n:"Bosch",oe:"1 457 070 014",kc:null}],
   bundle:[]},
  {id:"kabina",n:"Filtr kabiny",ico:"kabina",km:30000,mo:24,
   symptoms:["zápach z klimatizace","mlží se okna"],
   v:[
    {n:"Mann (uhlíkový)",oe:"5Q0 819 653",tier:"OEM",kc:null,note:"Pro Octavii 3 2.0 TDI RS (skoda-parts.com)"},
    {n:"Febi uhlíkový",oe:"39048",kc:310,note:"~£10,49 (autodoc.co.uk)"},
    {n:"Filtron",oe:"dle OE 5Q0 819 653",kc:null},
    {n:"Škoda Original – prachový a pylový",oe:"5Q0 819 644 A",tier:"OEM",kc:null,note:"ETKA 820-010, poz. 6 (bez uhlíku)"}],
   bundle:[]},
  {id:"brzdkap",n:"Brzdová kapalina",ico:"kapalina",mo:24,
   symptoms:["měkký brzdový pedál"],
   v:[
    {n:"DOT 4 (Škoda)",oe:"1 l",kc:null},
    {n:"DOT 4 Racing",oe:"1 l",kc:null}],
   bundle:[]}]},
 {id:"chlazeni",n:"Chlazení a klima",asm:[
  {id:"chladic",n:"Chladič motoru",ico:"chladic",
   sp:"2.0 TDI RS · hlavní chladič",
   symptoms:["přehřívání motoru","únik chladicí kapaliny"],
   v:[
    {n:"Škoda Original",oe:"5Q0 121 251 EN",tier:"OEM",kc:null,note:"Ověř podle VIN – u Octavie 3 RS 2.0 TDI uváděn 5Q0 121 251 EN"},
    {n:"Mahle (OE výrobce)",oe:"dle OE 5Q0 121 251 EN",tier:"OEM kvalita",kc:null},
    {n:"Nissens",oe:"dle OE 5Q0 121 251 EN",kc:null},
    {n:"Valeo",oe:"dle OE 5Q0 121 251 EN",kc:null},
    {n:"Van Wezel",oe:"dle OE 5Q0 121 251 EN",kc:null}],
   bundle:[{n:"Chladicí kapalina G13",oe:"VW TL 774 J",kc:null,on:1},{n:"Spony a O-kroužky",oe:"dle VIN",kc:null}]},
  {id:"termostat",n:"Termostat",ico:"termostat",
   symptoms:["motor se pomalu zahřívá","nízká teplota motoru"],dtc:["P0128"],
   v:[
    {n:"Škoda Original – vložka termostatu",oe:"04L 121 113 C / D",tier:"OEM",kc:null,note:"ETKA 121-005, poz. 25"},
    {n:"Mahle / Behr",oe:"dle OE 04L 121 113",kc:null},
    {n:"Wahler",oe:"dle OE 04L 121 113",kc:null},
    {n:"Škoda Original – celé těleso s termostatem",oe:"04L 121 026 F / Q",tier:"OEM",kc:null,note:"ETKA 121-005, poz. 20 (výrobce Joop / Geiger)"}],
   bundle:[{n:"Chladicí kapalina G13",oe:"VW TL 774 J",kc:null,on:1},{n:"Těsnění termostatu",oe:"WHT 007 713",kc:null,note:"ETKA 121-005, poz. 24"}]},
  {id:"ventilator",n:"Ventilátor chladiče",ico:"ventilator",
   symptoms:["ventilátor neběží","přehřívání v koloně"],
   v:[
    {n:"Škoda Original 450 W / 440 mm",oe:"5Q0 121 203 DE",tier:"OEM",kc:17969,note:"Výkon větráku podle výbavy – ověř podle VIN · skoda-dily.cz 12/2026"},
    {n:"Náhrada 450 W (Německo)",oe:"5Q0 121 203 DE",kc:3645,note:"skoda-dily.cz 12/2026"},
    {n:"Škoda Original 400 W / 410 mm",oe:"5WA 121 203 G",tier:"OEM",kc:17969,note:"Varianta pro slabší výbavu – ověř · skoda-dily.cz 12/2026"}],
   bundle:[]},
  {id:"kondenzator",n:"Kondenzátor klimatizace",ico:"chladic",
   symptoms:["klimatizace nechladí"],
   v:[
    {n:"Škoda Original",oe:"5Q0 816 411 AR",tier:"OEM",kc:6074,note:"S vysoušečem – ověř podle VIN · skoda-dily.cz 12/2026"},
    {n:"Mahle Standard Line",oe:"5Q0 816 411 AR",kc:2996,note:"skoda-dily.cz 12/2026"},
    {n:"Náhrada (Čína)",oe:"5Q0 816 411 AR",kc:2091,note:"skoda-dily.cz 12/2026"}],
   bundle:[{n:"Plnění klimatizace R1234yf",oe:"služba",kc:null,on:1}]},
  {id:"kompresor",n:"Kompresor klimatizace",ico:"kompresor",
   symptoms:["klimatizace nechladí","hluk při zapnutí klimatizace"],
   v:[
    {n:"Mahle (OE kvalita)",oe:"5Q0 816 803 B",kc:6374,note:"Ověř podle VIN – Octavia 3 má více variant · skoda-dily.cz 12/2026"},
    {n:"Denso",oe:"5K0 820 803 L",kc:5896,note:"Starší provedení – ověř · skoda-dily.cz 12/2026"},
    {n:"Valeo",oe:"5K0 820 803 L",kc:7070,note:"skoda-dily.cz 12/2026"}],
   bundle:[{n:"Plnění klimatizace R1234yf",oe:"služba",kc:null,on:1},{n:"Vložka vysoušeče",oe:"5Q0 298 403 A",kc:3445,note:"Nissens 1388 Kč · skoda-dily.cz 12/2026",on:1}]},
  {id:"pumpa",n:"Vodní pumpa",ico:"pumpa",
   symptoms:["únik kapaliny","přehřívání"],
   v:[
    {n:"Škoda Original",oe:"04L 121 011 L",tier:"OEM",kc:null,note:"Mění se s rozvody · ETKA 121-005, poz. 1: L do 2. 7. 2018, P od 3. 7. 2018"},
    {n:"Pierburg",oe:"7.10942.00.0",kc:null},
    {n:"Hepu",oe:"dle OE 04L 121 011",kc:null}],
   bundle:[{ref:"rozvody"},{n:"O-kroužek pumpy",oe:"04L 121 119 F",kc:null,note:"ETKA 121-005, poz. 2",on:1}]}]},
 {id:"elektro",n:"Elektro",asm:[
  {id:"baterie",n:"Autobaterie",ico:"baterie",mo:60,
   symptoms:["špatné startování","nefunguje start-stop"],
   v:[
    {n:"Škoda Original AGM 68 Ah / 380 A",oe:"000 915 089 BC",tier:"OEM",kc:4099,note:"4 099 Kč (eshop.skoda-auto.cz) · Start-Stop"},
    {n:"Exide AGM EK700",oe:"73 Ah 760 A",kc:null},
    {n:"Varta AGM",oe:"dle rozměru 278×175×190",kc:null}],
   bundle:[{n:"Kódování baterie (OBDeleven)",oe:"služba",kc:null,on:1}]},
  {id:"alternator",n:"Alternátor",ico:"alternator",
   sp:"CUNA · ETKA 903-000",
   symptoms:["kontrolka dobíjení","slabé světla","vybitá baterie"],
   v:[
    {n:"Škoda Original",oe:"04L 903 023 L / 04L 903 024 T",tier:"OEM",kc:null,note:"ETKA 903-000 (CUNA): 04L 903 023 L (Valeo) při výrobě 6. 2. – 6. 11. 2017, od 6. 11. 2017 04L 903 024 T (Bosch) s PR 8GU + 7MM – ověř podle data výroby a PR štítku. Dřívější číslo 03L 903 023 L v ETKA pro tvůj vůz není"},
    {n:"Valeo",oe:"dle OE 04L 903 023 L",kc:null},
    {n:"Bosch",oe:"dle OE 04L 903 024 T",kc:null},
    {n:"AS-PL A3368PR",oe:"náhrada za 03L 903 023 J",kc:null,note:"Repasovaný – levnější varianta · 03L 903 023 J v ETKA pro tvůj vůz není, ověř"}],
   bundle:[{n:"Volnoběžka alternátoru – Škoda",oe:"04L 903 219 D",kc:4033,note:"INA 1734 Kč · skoda-dily.cz 12/2026"},{ref:"drazkovy",on:1}]},
  {id:"starter",n:"Startér",ico:"starter",
   symptoms:["motor neprotočí","cvakání při startu"],
   v:[
    {n:"Škoda Original",oe:"dle VIN",kc:null},
    {n:"Valeo",oe:"dle VIN",kc:null},
    {n:"Bosch",oe:"dle VIN",kc:null}],
   bundle:[]},
  {id:"zhaveni",n:"Žhavicí svíčky (3 běžné)",ico:"zhaveni",
   sp:"3 ks bez snímače + 1 „chytrá“ zvlášť",
   symptoms:["špatné startování za mrazu","kontrolka žhavení"],dtc:["P0380","P0671","P0672","P0673","P0674"],
   v:[
    {n:"Bosch",oe:"03L 963 319",tier:"OEM",kc:null,note:"ETKA 905-010, poz. 5 (CUNA)"},
    {n:"NGK",oe:"03L 963 319 C",tier:"OEM",kc:null,note:"ETKA 905-010, poz. 5"},
    {n:"BorgWarner (BERU)",oe:"059 963 319 S / AB",tier:"OEM",kc:null,note:"S do 19. 3. 2018, AB od 19. 3. 2018 (ETKA)"},
    {n:"Hidria",oe:"04L 963 319 B / D",tier:"OEM",kc:null,note:"B 17. 2. 2017 – 19. 3. 2018, D od 19. 3. 2018 (ETKA)"}],
   bundle:[{ref:"zhaveniS"},{n:"Silikonová pasta na svíčky 20 g",oe:"G 052 565 A1",kc:null,note:"ETKA 905-010, poz. 7"}]},
  {id:"pdc",n:"Parkovací senzory",ico:"pdc",
   symptoms:["parkovací senzory pípají trvale","chyba parkovacího asistenta"],
   v:[
    {n:"Škoda Original",oe:"5Q0 919 275 C GRU",tier:"OEM",kc:789,note:"Základovaný – lakuje se do barvy · skoda-dily.cz 12/2026"},
    {n:"Náhrada",oe:"5Q0 919 275 C GRU",kc:474,note:"skoda-dily.cz 12/2026"}],
   bundle:[{n:"Lakování senzoru do barvy",oe:"služba",kc:null}]},
  {id:"zhaveniS",n:"Žhavicí svíčka se snímačem tlaku („chytrá“)",ico:"zhaveni",
   sp:"1 ze 4 svíček · měří tlak ve válci",
   symptoms:["kontrolka motoru","tvrdý chod za studena"],dtc:["P0671"],
   v:[
    {n:"Škoda Original",oe:"03L 905 061 G / H / K",tier:"OEM",kc:null,note:"ETKA 905-010, poz. 6: G do 31. 10. 2017, H 1. 11. 2017 – 19. 3. 2018, K od 19. 3. 2018 – podle data výroby"},
    {n:"BERU PSG007",oe:"náhrada za 03L 905 061",kc:3500,note:"~140 € (eBay)"}],
   bundle:[]}]},
 {id:"svetla",n:"Světla",asm:[
  {id:"svetla",n:"Přední světlomet Full LED – levý",glb:1,
   sp:"Facelift 2018+ · kompletní s LED modulem a chladičem",
   symptoms:["chyba světlometu","zamlžený světlomet"],
   v:[
    {n:"Škoda Original (kompletní)",oe:"5E1 941 015 E",tier:"OEM",kc:21400,note:"Orient. 856,89 € s DPH (skoda-parts.com, 12/2026)"},
    {n:"Škoda Original (bez řídicí jednotky a chladiče)",oe:"5E1 941 017 E",tier:"OEM",kc:null,note:"Levnější – přenese se původní LED modul"},
    {n:"Magneti Marelli",oe:"711451000241",kc:null,note:"LED, bez řídicí jednotky – ověř kompatibilitu"},
    {n:"Použitý originál",oe:"5E1 941 015 E",tier:"bazar",kc:null,note:"eBay / vrakoviště – zkontroluj úchyty"}],
   bundle:[{n:"Chladič LED modulu",oe:"5E0 941 645",kc:3600},{n:"Odvětrání světlometu",oe:"5E0 941 131 A",kc:null},{n:"Seřízení světel",oe:"služba",kc:null,on:1}]},
  {id:"svetlaP",n:"Přední světlomet Full LED – pravý",glb:1,
   symptoms:["chyba světlometu"],
   v:[
    {n:"Škoda Original (kompletní)",oe:"dle VIN (pravý k 5E1 941 015 E)",tier:"OEM",kc:null},
    {n:"Magneti Marelli",oe:"dle VIN",kc:null},
    {n:"Použitý originál",oe:"dle VIN",tier:"bazar",kc:null}],
   bundle:[{n:"Seřízení světel",oe:"služba",kc:null,on:1}]},
  {id:"mlhovky",n:"Mlhovky / LED v nárazníku RS",glb:1,
   v:[
    {n:"Mlhovka levá RS s CORNER – Škoda",oe:"5E0 941 701 A",tier:"OEM",kc:3111,note:"Pravá 5E0 941 702 A · ověř podle VIN (RS má 2 provedení) · skoda-dily.cz 12/2026"},
    {n:"Hella",oe:"5E0 941 701 A",kc:3741,note:"skoda-dily.cz 12/2026"},
    {n:"Mlhovka levá RS – starší provedení",oe:"5E0 941 699 H",tier:"OEM",kc:5483,note:"Pravá 5E0 941 700 H · skoda-dily.cz 12/2026"}],
   bundle:[]},
  {id:"zadsvL",n:"Zadní světlo vnější LED (blatník)",glb:1,
   sp:"Combi facelift · levé / pravé",
   symptoms:["vlhkost v zadním světle","nesvítí LED"],
   v:[
    {n:"Škoda Original L",oe:"5E9 945 207",tier:"OEM",kc:null,note:"Pravé 5E9 945 208 (u faceliftu i 5E9 945 208 A) – ověř podle VIN"},
    {n:"Hella",oe:"dle OE 5E9 945 207",kc:null},
    {n:"TYC / Depo",oe:"dle OE",kc:null},
    {n:"Použitý originál",oe:"5E9 945 207",tier:"bazar",kc:null}],
   bundle:[]},
  {id:"zadsvV",n:"Zadní světlo ve víku kufru (vnitřní)",glb:1,
   v:[
    {n:"Škoda Original L",oe:"5E9 945 111 B",tier:"OEM",kc:null,note:"Levé, LED, bez nosiče žárovek (Combi facelift) – ověř podle VIN"},
    {n:"Hella / TYC",oe:"dle OE",kc:null}],
   bundle:[]},
  {id:"brzd3",n:"Třetí brzdové světlo",glb:1,
   v:[
    {n:"Škoda Original",oe:"5E9 945 097 C",tier:"OEM",kc:null,note:"Octavia III Combi, LED"},
    {n:"Použitý originál",oe:"5E9 945 097 C",tier:"bazar",kc:null}],
   bundle:[]},
  {id:"spz",n:"Osvětlení SPZ (LED)",ico:"svetlo",
   v:[
    {n:"Škoda Original LED",oe:"3AF 943 021 A",tier:"OEM",kc:1209,note:"Ověř podle VIN · skoda-dily.cz 12/2026"},
    {n:"Náhrada LED",oe:"3AF 943 021 A",kc:545,note:"skoda-dily.cz 12/2026"},
    {n:"Škoda LED (jiné provedení)",oe:"5NA 943 021",kc:997,note:"Náhrada 382 Kč · skoda-dily.cz 12/2026"}],
   bundle:[]}]},
 {id:"karoserie",n:"Karoserie a plasty",asm:[
  {id:"narpred",n:"Přední nárazník RS (facelift)",glb:1,
   sp:"Kryt nárazníku RS od MY 2018 · lakuje se do barvy",
   symptoms:["poškozený nárazník","prasklý nárazník"],
   v:[
    {n:"Škoda Original",oe:"5E0 807 221 AA",tier:"OEM",kc:null,note:"Varianty AA / AB / AC podle výbavy (parkovací senzory, ostřikovače) – ověř podle VIN"},
    {n:"Použitý originál",oe:"5E0 807 221 AA",tier:"bazar",kc:null,note:"Často nabízen v barvě – zkontroluj úchyty"},
    {n:"Náhradní (Blic / Polcar)",oe:"dle OE",kc:null,note:"Levnější, horší lícování"}],
   bundle:[{n:"Koncovka spoileru nárazníku RS",oe:"5E0 807 611",kc:null},{n:"Lakování do barvy",oe:"služba",kc:null,on:1},{n:"Střední mřížka nárazníku RS",oe:"5E0 853 677 B 9B9",kc:1067,note:"skoda-dily.cz 12/2026"}]},
  {id:"narzad",n:"Zadní nárazník RS (difuzor)",glb:1,
   v:[
    {n:"Škoda Original RS Combi",oe:"5E9 807 421 B",tier:"OEM",kc:14198,note:"Základovaný, lakuje se · skoda-dily.cz 12/2026"},
    {n:"Použitý originál",oe:"5E9 807 421 B",tier:"bazar",kc:null}],
   bundle:[{n:"Lakování do barvy",oe:"služba",kc:null,on:1}]},
  {id:"maska",n:"Maska chladiče RS (černá)",glb:1,
   v:[
    {n:"Rámeček masky RS – černý lesk",oe:"5E0 853 761 E 041",tier:"OEM",kc:2126,note:"skoda-dily.cz 12/2026"},
    {n:"Použitý originál",oe:"dle VIN",tier:"bazar",kc:null}],
   bundle:[{n:"Znak vRS na masku",oe:"5E0 898 102",kc:380,note:"skoda-dily.cz 12/2026"},{n:"Zadní nápis RS",oe:"5E0 853 687 F BTK",kc:682,note:"skoda-dily.cz 12/2026"}]},
  {id:"blatnik",n:"Přední blatník",glb:1,
   v:[
    {n:"Škoda Original",oe:"dle VIN",kc:null},
    {n:"Blic / Polcar",oe:"dle VIN",kc:null}],
   bundle:[{n:"Lakování do barvy",oe:"služba",kc:null,on:1}]},
  {id:"kapota",n:"Kapota",glb:1,
   v:[
    {n:"Škoda Original",oe:"dle VIN",kc:null},
    {n:"Použitý originál",oe:"dle VIN",tier:"bazar",kc:null}],
   bundle:[{n:"Lakování do barvy",oe:"služba",kc:null,on:1}]},
  {id:"dvere",n:"Dveře (přední / zadní)",glb:1,
   v:[
    {n:"Škoda Original",oe:"dle VIN",kc:null},
    {n:"Použité v barvě",oe:"dle VIN",tier:"bazar",kc:null}],
   bundle:[]},
  {id:"patedvere",n:"Páté dveře (víko kufru)",glb:1,
   v:[
    {n:"Škoda Original",oe:"dle VIN",kc:null},
    {n:"Použité v barvě",oe:"dle VIN",tier:"bazar",kc:null}],
   bundle:[{n:"Plynové vzpěry 5. dveří",oe:"dle VIN",kc:null}]},
  {id:"zrcatko",n:"Zpětné zrcátko (sklo / kryt)",glb:1,
   symptoms:["prasklé sklo zrcátka","nefunguje sklápění"],
   v:[
    {n:"Sklo zrcátka levé – Škoda",oe:"5E0 857 521",tier:"OEM",kc:2165,note:"Pravé 5E0 857 522 · skoda-dily.cz 12/2026"},
    {n:"Sklo zrcátka levé – náhrada",oe:"5E0 857 521",kc:592,note:"skoda-dily.cz 12/2026"},
    {n:"Sklo s nosnou deskou (vyhřívané) – levé",oe:"5E0 857 521 C",tier:"OEM",kc:6853,note:"Náhrada 5406 Kč · skoda-dily.cz 12/2026"},
    {n:"Vnitřní kryt zrcátka levý",oe:"5E0 837 973 9B9",kc:868,note:"Pravý 5E0 837 974 9B9 · skoda-dily.cz 12/2026"}],
   bundle:[]},
  {id:"spoiler",n:"Spoiler 5. dveří RS",ico:"spoiler",
   v:[
    {n:"Škoda Original",oe:"dle VIN",kc:null}],
   bundle:[]},
  {id:"podbehy",n:"Plastové podběhy",ico:"podbeh",
   v:[
    {n:"Podběh přední pravý RS – Škoda",oe:"5E0 809 958 A",tier:"OEM",kc:1430,note:"Levý pro RS ověř podle VIN · skoda-dily.cz 12/2026"},
    {n:"Rezaw-Plast",oe:"dle VIN",kc:null}],
   bundle:[]},
  {id:"lapace",n:"Lapače nečistot přední",ico:"lapac",
   v:[
    {n:"Škoda Original (sada 2 ks)",oe:"5E0 075 111",tier:"OEM",kc:null,note:"Plast, vč. upevnění"}],
   bundle:[]},
  {id:"krytmotor",n:"Kryt pod motorem",ico:"kryt",
   v:[
    {n:"Škoda Original",oe:"3Q0 825 236 D",tier:"OEM",kc:4383,note:"Spodní kryt pro diesel · skoda-dily.cz 12/2026"},
    {n:"Náhrada",oe:"3Q0 825 236 D",kc:1082,note:"skoda-dily.cz 12/2026"}],
   bundle:[{n:"Plastové příchytky",oe:"dle VIN",kc:null,on:1}]}]},
 {id:"okna",n:"Okna a stěrače",asm:[
  {id:"celni",n:"Čelní sklo",glb:1,
   sp:"Provedení podle senzoru deště, vyhřívání a kamery",
   symptoms:["prasklé čelní sklo","kamínek ve skle"],
   v:[
    {n:"Škoda Original",oe:"5E0 845 011 BQ",tier:"OEM",kc:null,note:"Uváděno i 5E0 845 011 BS – liší se výbavou, ověř podle VIN"},
    {n:"Pilkington",oe:"dle OE",kc:null},
    {n:"Saint-Gobain Sekurit",oe:"dle OE",kc:null},
    {n:"AGC",oe:"dle OE",kc:null}],
   bundle:[{n:"Montáž a lepení",oe:"služba",kc:null,on:1},{n:"Kalibrace kamery (pokud je)",oe:"služba",kc:null}]},
  {id:"zadnisklo",n:"Zadní sklo (5. dveře)",glb:1,
   v:[
    {n:"Škoda Original",oe:"dle VIN",kc:null},
    {n:"Pilkington",oe:"dle VIN",kc:null}],
   bundle:[]},
  {id:"bocni",n:"Boční skla",glb:1,
   v:[
    {n:"Škoda Original",oe:"dle VIN",kc:null},
    {n:"Pilkington",oe:"dle VIN",kc:null}],
   bundle:[]},
  {id:"sterace",n:"Stěrače přední (sada)",ico:"sterac",mo:12,
   symptoms:["šmouhy na skle"],
   v:[
    {n:"Škoda Original",oe:"5E1 998 001",tier:"OEM",kc:null,note:"Délky cca 609 + 459 mm"},
    {n:"Bosch Aerotwin",oe:"dle délek 600/450",kc:null},
    {n:"Valeo Silencio",oe:"dle délek",kc:null}],
   bundle:[]},
  {id:"sterz",n:"Zadní stěrač Combi",ico:"snimac",mo:12,
   v:[
    {n:"Škoda Original",oe:"5E9 955 425 A",tier:"OEM",kc:null,note:"Cca 360 mm, Octavia III Combi"},
    {n:"Bosch",oe:"dle délky 350 mm",kc:null}],
   bundle:[]},
  {id:"tesneni",n:"Těsnění dveří",ico:"tesneni",
   v:[
    {n:"Těsnění předních dveří levé – Škoda",oe:"5E0 867 365 J",tier:"OEM",kc:770,note:"Pravé 5E0 867 366 J · skoda-dily.cz 12/2026"}],
   bundle:[]}]},
 {id:"kola",n:"Kola a pneu",asm:[
  {id:"pneu",n:"Pneumatiky 225/35 R19",glb:1,mo:72,
   symptoms:["sjeté pneumatiky","vibrace volantu"],
   v:[
    {n:"Kumho Ecsta",oe:"225/35 R19",kc:null},
    {n:"Michelin Pilot Sport",oe:"225/35 R19",kc:null},
    {n:"Continental SportContact",oe:"225/35 R19",kc:null}],
   bundle:[{n:"Přezutí a vyvážení",oe:"služba",kc:null,on:1},{n:"Ventilek bezdušový",oe:"839 601 361",kc:75,note:"Bez TPMS · skoda-dily.cz 12/2026"}]},
  {id:"loziska",n:"Ložiska kol (náboje)",ico:"lozisko",
   symptoms:["hučení při jízdě","bručení v zatáčce"],
   v:[
    {n:"Ložisko zadního kola – SKF",oe:"5Q0 598 611",kc:1375,note:"Náboj s ložiskem, přední pohon · skoda-dily.cz 12/2026"},
    {n:"Ložisko zadního kola – SNR",oe:"5WA 501 611",kc:1481,note:"skoda-dily.cz 12/2026"},
    {n:"Přední ložisko s nábojem – Škoda Original",oe:"8V0 498 625 A",tier:"OEM",kc:null,note:"ETKA 407-005, poz. 9 (85 mm, s montážními díly, PR 1ZA)"}],
   bundle:[{n:"Šrouby předního ložiska M12 (3× na stranu)",oe:"WHT 000 237 C",kc:null,note:"ETKA 407-005, poz. 10 – modře značené"},{n:"Šroub hnací hřídele M16×1,5×70",oe:"WHT 005 437",kc:null,note:"ETKA 407-005, poz. 11"}]},
  {id:"stab",n:"Tyčky stabilizátoru",ico:"tycka",
   symptoms:["klepání přes nerovnosti"],
   v:[
    {n:"Tyčka stabilizátoru přední – Lemförder",oe:"5Q0 411 315 C",kc:538,note:"Levá i pravá stejná · skoda-dily.cz 12/2026 · ETKA 411-005, poz. 18: 5Q0 411 315 B (do 22. 1. 2018) / A (od 22. 1. 2018)"},
    {n:"TRW",oe:"5Q0 411 315 C",kc:434,note:"skoda-dily.cz 12/2026"},
    {n:"Febi",oe:"5Q0 411 315 C",kc:374,note:"skoda-dily.cz 12/2026"}],
   bundle:[{n:"Matice tyčky M12×1,5 (2×)",oe:"N 015 081 6",kc:null,note:"ETKA 411-005, poz. 19",on:1}]}]},
 {id:"interier",n:"Interiér",asm:[
  {id:"koberce",n:"Koberce / gumové rohože",ico:"koberec",
   v:[
    {n:"Škoda Original",oe:"dle VIN",kc:null},
    {n:"Rigum / Frogum",oe:"dle VIN",kc:null}],
   bundle:[]},
  {id:"mrizkufr",n:"Dělicí mříž zavazadlového prostoru",ico:"mriz",
   v:[
    {n:"Škoda Original",oe:"5E9 071 195",tier:"OEM",kc:null,note:"Jen Combi; nebrání výhledu dozadu"}],
   bundle:[{n:"Podélná dělicí mříž",oe:"5E9 017 222",kc:null}]}]}
];

/* servisní intervaly: km a/nebo měsíce; dily = co se u intervalu nabídne v katalogu */
const INTERVALY = [
  { id: 'olej', n: 'Olej a olejový filtr', kr: 'Olej', sp: '5W-30 · VW 507.00', km: 15000, mo: 12, dily: ['olej'], rada: 'Co nastane dřív – kilometry, nebo rok. Kratší interval šetří DPF a turbo.' },
  { id: 'kabina', n: 'Filtr kabiny', kr: 'Filtr kabiny', km: 30000, mo: 24, dily: ['kabina'] },
  { id: 'brzdkap', n: 'Brzdová kapalina', kr: 'Brzd. kapalina', mo: 24, dily: ['brzdkap', 'pbrzdy', 'pdes', 'zbrzdy'], rada: 'Jen podle času – kapalina nasává vodu, i když se nejezdí.' },
  { id: 'vzduch', n: 'Vzduchový filtr', kr: 'Vzduch. filtr', km: 60000, dily: ['vzduch'] },
  { id: 'palivo', n: 'Palivový filtr', kr: 'Palivový filtr', km: 60000, dily: ['palivo'] },
  { id: 'sterace', n: 'Stěrače', kr: 'Stěrače', mo: 12, dily: ['sterace', 'sterz'] },
  { id: 'rozvody', n: 'Rozvody a vodní pumpa', kr: 'Rozvody', km: 210000, dily: ['rozvody', 'drazkovy'], rada: 'Výrobce 210 000 km. Servisy radí měnit dřív, po 120–150 tisících km nebo 5–6 letech, vždy s vodní pumpou – když řemen praskne, je motor na generálku.' },
  { id: 'stk', n: 'STK a emise', kr: 'STK', mo: 24, dily: [] }
];

/* fotky vozu pro otáčení: d = úhel ve stupních, def = výchozí soubor (null = zatím chybí) */
const FOTKY = [
  { n: 'Předek', d: 0, def: 'assets/v0_predek.webp' },
  { n: 'Předek ¾ zleva', d: 45, def: 'assets/v1_predek34L.webp' },
  { n: 'Levý bok', d: 90, def: 'assets/v2_bokL.webp' },
  { n: 'Zadek ¾ zleva', d: 135, def: 'assets/v3_zadek34L.webp' },
  { n: 'Zadní čelo', d: 180, def: null },
  { n: 'Zadek ¾ zprava', d: 225, def: 'assets/v4_zadek34R.webp' },
  { n: 'Pravý bok', d: 270, def: 'assets/v5_bokP.webp', mir: 1 },
  { n: 'Předek ¾ zprava', d: 315, def: null },
  { n: 'Shora', d: null, def: 'assets/v6_nadhled.webp', top: 1 }
];
const FOTO_SHORA = 8;

/* zóny na voze: klik na bod otevře díly v zóně */
const ZONY = {
  predek: { n: 'Předek', sub: 'Nárazník RS · světla · chladič', ids: ['narpred', 'maska', 'svetla', 'svetlaP', 'mlhovky', 'pdc', 'chladic', 'kondenzator', 'ventilator', 'kapota', 'krytmotor'] },
  motor: { n: 'Motor', sub: '2.0 TDI · 157 kW', ids: ['olej', 'vzduch', 'palivo', 'rozvody', 'pumpa', 'drazkovy', 'zhaveniS', 'egr', 'dpfjed', 'dpfsen', 'termostat', 'alternator', 'starter', 'zhaveni', 'kompresor', 'baterie', 'spojka'] },
  okna: { n: 'Okna a stěrače', sub: 'Čelní sklo · stěrače', ids: ['celni', 'sterace', 'bocni', 'zadnisklo', 'sterz', 'tesneni'] },
  bok: { n: 'Bok a dveře', sub: 'Dveře · zrcátka · skla', ids: ['dvere', 'zrcatko', 'bocni', 'tesneni', 'blatnik', 'podbehy', 'lapace'] },
  kolaP: { n: 'Přední kolo', sub: 'Brzdy 312 mm TRW · podvozek', ids: ['pbrzdy', 'pdes', 'trmeny', 'cepy', 'brzdkap', 'tlumice', 'ramena', 'stab', 'pneu', 'loziska', 'podbehy', 'lapace'] },
  kolaZ: { n: 'Zadní kolo', sub: 'Červené třmeny RS · ložiska', ids: ['zbrzdy', 'trmeny', 'tlumice', 'pneu', 'loziska', 'podbehy'] },
  zadek: { n: 'Zadek', sub: 'Světla LED · 5. dveře', ids: ['zadsvL', 'zadsvV', 'brzd3', 'spz', 'patedvere', 'spoiler', 'zadnisklo', 'sterz', 'narzad', 'pdc'] },
  vyfuk: { n: 'Výfuk a DPF', sub: 'Euro 6 plus (7MM)', ids: ['dpfjed', 'dpfsen', 'egr', 'lambda', 'koncovky', 'narzad'] },
  interier: { n: 'Interiér', sub: 'Filtr kabiny · rohože', ids: ['kabina', 'koberce', 'mrizkufr'] },
  vin: { n: 'VIN a PR kódy', sub: 'Identifikace vozu', ids: [] }
};
/* body zón na výchozích fotkách: z = zóna, v = fotka, x/y = poloha (0–1) */
const BODY = [
  { z: 'okna', v: 0, x: .5, y: .33 }, { z: 'motor', v: 0, x: .5, y: .45 }, { z: 'predek', v: 0, x: .37, y: .6 }, { z: 'vin', v: 0, x: .63, y: .37 },
  { z: 'okna', v: 1, x: .5, y: .33 }, { z: 'motor', v: 1, x: .37, y: .44 }, { z: 'predek', v: 1, x: .25, y: .66 }, { z: 'kolaP', v: 1, x: .55, y: .66 }, { z: 'bok', v: 1, x: .72, y: .5 }, { z: 'kolaZ', v: 1, x: .82, y: .63 },
  { z: 'predek', v: 2, x: .15, y: .6 }, { z: 'kolaP', v: 2, x: .26, y: .67 }, { z: 'bok', v: 2, x: .5, y: .55 }, { z: 'kolaZ', v: 2, x: .73, y: .67 }, { z: 'zadek', v: 2, x: .86, y: .52 }, { z: 'okna', v: 2, x: .55, y: .41 },
  { z: 'kolaP', v: 3, x: .2, y: .66 }, { z: 'bok', v: 3, x: .38, y: .52 }, { z: 'kolaZ', v: 3, x: .52, y: .68 }, { z: 'zadek', v: 3, x: .8, y: .47 }, { z: 'vyfuk', v: 3, x: .73, y: .73 },
  { z: 'zadek', v: 5, x: .3, y: .47 }, { z: 'vyfuk', v: 5, x: .2, y: .75 }, { z: 'kolaZ', v: 5, x: .55, y: .7 }, { z: 'bok', v: 5, x: .66, y: .53 }, { z: 'kolaP', v: 5, x: .81, y: .67 },
  { z: 'zadek', v: 6, x: .14, y: .52 }, { z: 'kolaZ', v: 6, x: .27, y: .67 }, { z: 'bok', v: 6, x: .5, y: .55 }, { z: 'kolaP', v: 6, x: .74, y: .67 }, { z: 'predek', v: 6, x: .85, y: .6 },
  { z: 'motor', v: 8, x: .44, y: .56 }, { z: 'okna', v: 8, x: .55, y: .43 }, { z: 'interier', v: 8, x: .72, y: .33 }, { z: 'predek', v: 8, x: .5, y: .75 }, { z: 'kolaP', v: 8, x: .76, y: .77 }
];

/* 3D rozklad: která část modelu patří k jiné sestavě v katalogu (nabídne se odkaz) */
const CASTI_3D = {
  pbrzdy: { 'Brzdový třmen': 'trmeny' }, zbrzdy: { 'Brzdový třmen': 'trmeny' },
  narpred: { 'LED mlhovka': 'mlhovky' }, narzad: { 'Koncovka výfuku': 'koncovky' },
  patedvere: { 'Sklo': 'zadnisklo', 'Červené sklo': 'zadsvV' }
};

/* celé sady (ve 3D / Schématu tlačítko „Celá sada“): m = možnosti, v = index varianty, b = index položky balíčku,
   poz = pozice ETKA, které sada obsahuje (ve 3D se zvýrazní). Jen kde sada opravdu existuje. */
const SADY = {
  rozvody: { n: 'Sada rozvodů s vodní pumpou', m: [{ v: 0 }, { v: 1 }, { v: 2 }], poz: ['9', '11', '13', '14', '17', '20'], pozn: 'Řemen, napínací a vratné kladky a vodní pumpa. Přesný obsah (šrouby, matice) ověř u prodejce.' },
  spojka: { n: 'Spojková sada', m: [{ v: 1, poz: ['1'] }, { b: 0, poz: ['1'] }, { v: 2, poz: ['1', '8'] }, { v: 3, poz: ['1', '8'] }], pozn: 'Lamela + přítlačný talíř, nebo celá sada i se setrvačníkem. Vypínač (CSC) bývá zvlášť – ověř.' }
};

/* e-shopy: hledání OE čísla na konkrétním webu (přes Google site:), cenu si zapíšeš sám */
const OBCHODY = [['Škoda-díly.cz (Plzeň)', 'skoda-dily.cz'], ['Autodilyparts.cz', 'autodilyparts.cz'], ['Autodílos', 'autodilos.cz'], ['Mroauto', 'mroauto.cz'], ['Motora.cz', 'motora.cz'], ['Auto Kelly', 'autokelly.cz'], ['Autodoc', 'autodoc.cz']];
const STAVY = ['Chci koupit', 'Objednáno', 'Koupeno', 'Namontováno'];
/* hovorová slova v hledání */
const SYNONYMA = { brzdaky: 'desticky', brzdak: 'desticky', kotoucky: 'kotouce', rozvod: 'rozvody', remen: 'remen', olejak: 'olej', dpfko: 'dpf', fap: 'dpf', tlumak: 'tlumice', tlumaky: 'tlumice', stretac: 'sterace', sterak: 'sterace', steraky: 'sterace', baterka: 'baterie', aku: 'baterie', klima: 'klimatizace', svetlo: 'svet', koncak: 'zadni svetlo' };

/* doplnění odkazů a výchozích hodnot */
const ASM = {};
CATS.forEach(c => c.asm.forEach(a => { a.cat = c; a.symptoms = a.symptoms || []; a.dtc = a.dtc || []; a.bundle = a.bundle || []; ASM[a.id] = a; }));
