# RideShare — Java 12

## Çfarë ndryshova

Pranimin e Javës 10 e forcova me një endpoint të vetëm, `POST /api/kerkesat/[id]/prano`. Paneli i shoferit tani e përdor këtë endpoint, kështu që ka vetëm një rrugë ruajtjeje. Server Action-i i vjetër i pranimit u hoq.

- **Validimi:** ID e kërkesës duhet të jetë numër pozitiv (`/^[1-9]\d{0,17}$/`). Kontrollohet para sesionit dhe para databazës. Input-i i pavlefshëm kthen 400 dhe nuk prek Neon-in.
- **Autorizimi:** përdoruesi merret vetëm nga sesioni. Pronari lexohet nga `udhetimet.shofer_id` në Neon. Klienti dërgon vetëm ID-në, kurrë rolin, pronarin apo vendet. Kush s'është pronar merr 403.
- **Parandalimi i rezervimit të dyfishtë:** një deklaratë e vetme SQL ndryshon statusin vetëm kur `status = 'ne_pritje'`, dhe zbret vendin vetëm kur `vende > 0`. Nëse statusi ndryshoi por vendi nuk u zbrit, një pjesëtim me 0 në runtime e kthen mbrapsht gjithë deklaratën. Kështu një kusht i dështuar nuk shkruan asgjë. Nuk përdoren BEGIN/COMMIT të ndara mbi Neon HTTP.
- **Gabimet:** "asnjë rresht nuk ndryshoi" dhe gabimet e databazës nuk kthehen kurrë si sukses. Kodet janë 200, 400, 401, 403, 404, 409 dhe 500, dhe secila ka një mesazh që i thotë përdoruesit çfarë të bëjë më tej.

## Përgatitja

- Udhëtime fiktive në Neon, të dyja me shoferin e testit: **ID 120** me 2 vende dhe **ID 121** me 1 vend.
- Shoferi (Ereblina Trnava) në Chrome normal; udhëtari (llogaria e dytë GitHub) në Incognito.
- Kërkesat: **K-6** te ID 120 nga udhëtari; **K-7** te ID 121 nga udhëtari; **K-8** te ID 121 nga llogaria e shoferit, si udhëtar i dytë i ndryshëm.

## Rasti 1 — pranimi dhe riprova

| Hapi | Vende para | Përgjigjja | Vende pas | Gjendja finale |
|---|---|---|---|---|
| Shoferi pranon K-6 | 2 | HTTP 200 `pranuar` | 1 | K-6 = pranuar |
| Shoferi pranon K-6 përsëri | 1 | HTTP 409 `tashme_pranuar` | 1 | asgjë nuk ndryshoi |

Pritshmëria: 2 → 1, dhe riprova nuk ndryshon asgjë. Vëzhgimi: PASS.

## Rasti 2 — refuzimet

| Thirrja | Përgjigjja | Ndryshim në databazë |
|---|---|---|
| Udhëtari (Incognito) pranon K-7 | HTTP **403** `ndaluar`, "Vetëm shoferi i këtij udhëtimi mund ta pranojë kërkesën." | jo: ID 121 mbeti 0 vende, K-7 mbeti `ne_pritje` |
| ID `abc` | HTTP 400 `i_pavlefshem` | jo |
| ID `-1` | HTTP 400 `i_pavlefshem` | jo |
| ID `6 OR 1=1` | HTTP 400 `i_pavlefshem` | jo |
| Pa sesion (fetch pa cookie) | HTTP 401 `hyr` | jo |

Shënim: testi i udhëtarit u bë te ID 121, kur vendet ishin tashmë 0, jo te një udhëtim me 2 vende. Rezultati tregon që udhëtari refuzohet, dhe që as statusi, as vendet nuk ndryshuan. Vëzhgimi: PASS.

Në provën e parë faqja `/java-12-test` dha HTTP 404. Fushat e saj ishin pa kornizë dhe dukeshin si të padukshme, kështu që ID mbeti bosh dhe adresa u bë `/api/kerkesat//prano`. Testi u përsërit nga konsola e browser-it me ID 7, dhe fushat e faqes u rregulluan.

## Rasti 3 — gara për 1 vend

| Prova | Thirrjet njëkohësisht (`Promise.all`) | Përgjigjet | Vende para → pas | Gjendja finale |
|---|---|---|---|---|
| 1 | K-7 dhe K-8, të dyja nisën te 5375 ms | K-7: 200 `pranuar` (mbaroi 5926 ms); K-8: 409 `pa_vende` (mbaroi 6646 ms) | 1 → 0 | K-7 pranuar, K-8 në pritje |
| 2, rend i kundërt* | K-8 dhe K-7, të dyja nisën te 780 ms | K-8: 200 `pranuar`; K-7: 409 `pa_vende` | 1 → 0 | K-8 pranuar, K-7 në pritje |

\* Para provës 2, të dhënat fiktive të ID 121 u kthyen në gjendjen fillestare në Neon: 1 vend, K-7 në pritje, dhe u fshi njoftimi i testit për K-7.

Pritshmëria: saktësisht një pranim, vendet bëhen 0, dhe tjetra mbetet në pritje. Me rend të kundërt ndryshon fituesi, jo numri i pranimeve. Vëzhgimi: PASS në të dyja provat. Kohët e nisjes tregojnë që thirrjet u mbivendosën.

## Ku gjendet kodi

- `aplikacioni/app/api/kerkesat/[id]/prano/route.ts`: endpoint-i dhe kodet HTTP.
- `aplikacioni/lib/kerkesat.ts`: `eshteIdKerkeseValide` dhe `pranoKerkesenDb` (validimi, sesioni, pronari, deklarata atomike).
- `aplikacioni/components/GjendjaLive.tsx`: paneli thërret endpoint-in.
- `aplikacioni/app/java-12-test/page.tsx`: faqja e testit (një, dy herë, gara, ID të pavlefshme).

## Kufizime

- Refuzimi i kërkesës (Java 11) mbetet Server Action dhe ende nuk ka endpoint me kode HTTP.
- Testet u bënë lokalisht me `npm run dev`, jo në Vercel.
- Testi me shok/shoqe nuk u krye ende.

## Ndihma nga AI

Claude shkroi endpoint-in, validimin dhe faqen e testit, krijoi udhëtimet fiktive në Neon dhe ekzekutoi testet e shoferit në Chrome. Unë bëra testet nga llogaria e udhëtarit në Incognito, përfshirë testin me 403.
