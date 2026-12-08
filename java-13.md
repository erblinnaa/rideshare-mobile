# RideShare — Java 13

## Çfarë mata dhe çfarë rregullova

Mata faqen e listës (`/`) dhe faqen e detajeve (`/udhetimi/11`) me mjetet e matjes së browser-it: Performance API për FCP, LCP dhe CLS, plus një kontroll në DOM për madhësinë e objektivave të prekjes dhe për fokusin e tastierës. Përdora vetëm të dhëna fiktive. Problemi që vura re: lidhjet e navigimit ishin shumë të vogla për gisht dhe fokusi i tyre mezi dukej.

Rregullimi: në `aplikacioni/app/globals.css`, lidhjet `.brand-link`, `.njoftimet-link` dhe `.text-link` morën `min-height: 44px` dhe hapësirë rreth tyre. `.brand-link` dhe `.njoftimet-link` morën edhe fokus të dukshëm 3px, të njëjtin që kanë butonat.

## Matja para dhe pas

| Matja | `/` para | `/` pas | `/udhetimi/11` para | `/udhetimi/11` pas |
|---|---|---|---|---|
| FCP | 460 ms | 948 ms* | 736 ms | 692 ms |
| CLS | 0.000 | 0.000 | 0.000 | 0.000 |
| Objektiva prekjeje < 44px | 3 ("RideShare" 24px, "Njoftimet" 24px, "Hyr / Paneli im" 38px) | 0 | 2 ("RideShare", "Njoftimet") | 0 |
| Fokusi i lidhjeve të navigimit | outline 0.8px (default) | outline 3px | 0.8px | 3px |
| Rrëshqitje horizontale | jo | jo | jo | jo |

\* FCP u mat në `npm run dev`. Matja "pas" te `/` erdhi menjëherë pas ndryshimit të CSS-së, kur Next.js po e rikompilonte faqen, prandaj koha nuk është e krahasueshme. Ndryshimi preku vetëm CSS-në, jo shpejtësinë. Kjo faqe s'ka imazhe të rënda.

## Pritshmëria dhe rezultati

- Pritshmëria: pas rregullimit asnjë lidhje ose buton në këto dy faqe nuk është më i ulët se 44px, dhe fokusi me Tab duket qartë.
- Rezultati: PASS, numri i objektivave të vogla ra nga 3 në 0 dhe nga 2 në 0. Fokusi u bë 3px. CLS mbeti 0, pra ndryshimi nuk e lëvizi faqen.

## Testet që nuk dolën ose nuk u bënë

- Dritarja e browser-it nuk u ngushtua në madhësinë e telefonit gjatë matjes. Madhësia e objektivave (lartësia) nuk varet nga gjerësia, por faqja nuk është provuar ende në telefon real.
- Lighthouse nuk u ekzekutua. U përdor Performance API e browser-it.
- Testi me shok/shoqe në telefon (butonat pa zmadhim, fokusi i dukshëm) nuk u krye ende.
- Etiketat e vogla (12–13.6px, p.sh. "DETAJET E UDHËTIMIT", "Vende të lira") nuk u ndryshuan në këtë javë.

## Ku gjendet puna

- `aplikacioni/app/globals.css`: blloku "Java 13" në fund të skedarit.
- `java-13.md`: ky raport.

## Ndihma nga AI

Claude bëri matjet në Chrome me Performance API, gjeti objektivat e vogla, shkroi rregullimin në CSS dhe draftin e raportit. Unë e vendosa ndryshimin në projekt dhe e mbajta serverin aktiv gjatë matjeve.
