# RideShare — Java 14

## Çfarë ndërtova

Në Java 13 vendimi i pranimit (SQL-ja që ndryshon statusin, ruan njoftimin dhe zbret vendin) ishte brenda `lib/kerkesat.ts`, i lidhur me sesionin e NextAuth dhe me `server-only`. Kështu nuk mund të provohej pa hapur aplikacionin dhe pa hyrë me GitHub.

Në Java 14 e ndava vendimin te `aplikacioni/lib/pranimi.mjs` (`pranoNeDb(sql, kerkesaId, shoferId)` dhe `KODET_HTTP`). Aplikacioni e thërret me `getSql()` dhe me profilin nga sesioni. Testet e thërrasin me një databazë të izoluar. SQL-ja nuk ndryshoi, vetëm u zhvendos, dhe API-ja `/api/kerkesat/[id]/prano` përdor tani të njëjtat kode HTTP që kontrollojnë testet.

Shtova edhe:
- `aplikacioni/tests/pranim.test.mjs` me tri rastet e detyrës dhe `aplikacioni/tests/support/sql.mjs`, klientin SQL vetëm për testet;
- `npm test` te `package.json`;
- kontrollin automatik `.github/workflows/kontrolli.yml`, përshtatur nga `ci-shembull.txt`;
- README të ri me instalimin, testet dhe nisjen.

## Prova 1 — Testet dhe ndërtimi

**Skedari:** `aplikacioni/tests/pranim.test.mjs`  
**Komanda:** `cd aplikacioni` → `npm test` (= `node --test "tests/**/*.test.mjs"`)  
**Databaza e testeve:** `TEST_DATABASE_URL`, e veçantë nga ajo e aplikacionit. Testet refuzojnë të nisen nëse është e njëjtë me `DATABASE_URL`. Çdo ekzekutim krijon të dhënat e veta fiktive me një prapashtesë unike dhe i fshin në fund.  
**Commit-i i testuar:** `430b88952ed05d868ccb51f407dd441d1c2c4d1d`  
**npm run build:** kaloi në kompjuterin tim: `✓ Compiled successfully`, `✓ Finished TypeScript`, 15 rrugë, përfshirë `/api/kerkesat/[id]/prano`. Lokalisht `npm test` dha `# skipped 3`, sepse nuk kam `TEST_DATABASE_URL`.

| Rasti | Gjendja dhe veprimi | Pritshmëria | Rezultati real pas rileximit | Niveli i provës |
| --- | --- | --- | --- | --- |
| 1 · Pranimi i vlefshëm | U7 Gjilan → AAB, 1 vend i lirë, K2 e Artës në pritje. Dritoni (shoferi i U7) pranon K2 një herë. | `pranuar`, HTTP 200; K2 = `pranuar`; 0 vende | PASS: K2 = `pranuar`, vende = 0 (rilexuar me SELECT) | Integrim: funksioni i vërtetë + PostgreSQL |
| 2 · Vendi i fundit është zënë | U7 me 1 vend; K1 (Blerimi) dhe K2 (Arta) në pritje, të dyja të krijuara kur ka ende vend. Dritoni pranon K1, pastaj provon K2. | K1 `pranuar`; K2 → `pa_vende`, HTTP 409; K2 mbetet `ne_pritje`; 0 vende | PASS: K1 = `pranuar`, K2 = `ne_pritje`, vende = 0 | Integrim: funksioni i vërtetë + PostgreSQL |
| 3 · Shoferi tjetër nuk ka leje | U7 i Dritonit (1 vend), U9 i Benit; K2 e Artës te U7. Beni provon të pranojë K2. | `ndaluar`, HTTP 403; K2 mbetet `ne_pritje`; 1 vend | PASS: K2 = `ne_pritje`, vende = 1 | Integrim: funksioni i vërtetë + PostgreSQL |

Rezultati i parë, me PostgreSQL 16 dhe skemën `schema.sql` + `schema-java05/07/09/11.sql`: `# tests 3 · # pass 3 · # fail 0`. Pa `TEST_DATABASE_URL` të tre anashkalohen (`# skipped 3`), që të mos prekin kurrë databazën reale.

**Gabimi i përkohshëm:** e hoqa përkohësisht kushtin `AND u.shofer_id = ${shoferId}` nga `lib/pranimi.mjs`. Rasti 3 e kapi: pritej `'ndaluar'` (403), por erdhi `'pranuar'`. Pra, Beni mund ta pranonte kërkesën në udhëtimin e Dritonit. Rastet 1 dhe 2 kaluan, sepse aty pranon shoferi i duhur. Pasi e ktheva kushtin, ritestimi dha `3 pass, 0 fail`.

**Kontrolli i versionit para publikimit:** automatik. Në çdo push, GitHub Actions (`Kontrolli i projektit`) bën `npm ci`, krijon një Postgres të përkohshëm me skemën, ekzekuton `npm test` dhe pastaj `npm run build`. Nëse një test dështon, build-i nuk ekzekutohet. Commit-i i kontrolluar shihet te faqja e ekzekutimit. Para publikimit krahasova SHA-në e ekzekutimit të gjelbër me commit-in që shfaq Vercel te Deployments.  
**Ekzekutimi i CI:** https://github.com/erblinnaa/rideshare-mobile/actions/runs/50168531319: "Kontrolli i projektit" #1, push i `430b889` te `main`, **Success** për 1m 52s (`npm ci`, skema e testeve, `npm test`, `npm run build`).

## Prova 2 — Demonstrimi publik

**Adresa publike:** https://rideshare-mobile-rho-seven.vercel.app  
**Commit-i i publikuar:** `430b889` (Vercel → Deployments → Production, "Java 14: testet e pranimit, CI dhe raporti"), i njëjti commit që u testua. Commit-i pasues `6bb5aa9` ("Java 14: raporti i plotë") ndryshoi vetëm `java-14.md`, prandaj kodi i publikuar mbeti ai i testuar. Vercel është lidhur me degën `main`, me Root Directory `aplikacioni`. Ndryshoret `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `GITHUB_ID` dhe `GITHUB_SECRET` janë vendosur te Production, dhe GitHub OAuth ka adresën e kthimit të Vercel. Pas publikimit, faqja kryesore i lexoi udhëtimet nga Neon.  
**Pajisja dhe shfletuesi:** udhëtari në telefonin tim `[modeli, shfletuesi]`, në skedë private, me një llogari të dytë GitHub. Shoferi në kompjuter (Windows, Chrome), me llogarinë time `erblinnaa`.
**Koha:** 17.12.2026, rreth 23:37–23:39

**Hapat:**
1. Për provën u krijua në Neon udhëtimi fiktiv U7, **Gjilan → AAB** (ID `714` në aplikacion), 07:30, me **1 vend të lirë**. Shoferi është llogaria ime.
2. **Udhëtari (telefoni):** hapa `/udhetimi/714`, u kyça me llogarinë e dytë GitHub dhe kliko **Kërko vend**. Kërkesa doli **"Në pritje"**.
3. **Shoferi (kompjuteri):** te **Paneli**, te "ID 714: Gjilan → AAB", kërkesa doli **"Në pritje"** me **Vende të lira: 1** → **Prano**.
4. Rifreskova të dyja pamjet.

**Rezultati pas rifreskimit:**
- **Shoferi:** "ID 714: Gjilan → AAB · Vende të lira: 0 · [llogaria e dytë] · Pranuar" (lexuar 23:38:40).
- **Udhëtari:** njoftimi për pranimin erdhi menjëherë në telefon, dhe kërkesa doli **"Pranuar"**.

Të dyja pamjet treguan të njëjtën gjendje: K2 e pranuar dhe 0 vende të lira. Kjo përputhet me rastin 1 të testeve.

## Prova 3 — Udhëzimet në README

`README.md` në rrënjë të repo-s:
- **Rruga e projektit:** aplikacioni është te `aplikacioni/`, ku ndodhet `package.json`.
- **Instalimi:** `cd aplikacioni` → `npm ci`
- **Nisja:** `npm run dev` → http://localhost:3000, ose `npm run build` + `npm start`
- **Prova:** `npm test`, me `TEST_DATABASE_URL` drejt një databaze të veçantë. Në CI kjo krijohet automatikisht.
- **Ndryshoret** (vetëm emrat): `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `GITHUB_ID`, `GITHUB_SECRET`, `TEST_DATABASE_URL`. `.env` dhe `.env.local` janë te `.gitignore` dhe nuk janë në git.

## Kufizimet dhe hapi i ardhshëm

- Testet provojnë vendimin e pranimit mbi PostgreSQL, por jo sesionin e NextAuth dhe as API-në HTTP nga fillimi në fund. Kodet HTTP kontrollohen përmes tabelës `KODET_HTTP` që përdor API-ja.
- Nuk provova dy shoferë që pranojnë njëkohësisht vendin e fundit. SQL-ja e mbron këtë rast me pjesëtimin me 0, që e kthen mbrapsht deklaratën, por nuk ka test paralel. Hapi i ardhshëm: një test që nis dy pranime me `Promise.all` dhe pret saktësisht një `pranuar`.
- Lokalisht në Windows testet anashkalohen pa `TEST_DATABASE_URL`. Për t'i ekzekutuar lokalisht duhet një degë e veçantë testi në Neon.
- Refuzimi (`refuzoKerkesenDb`) ende nuk ka teste.

## Përdorimi i AI

Claude lexoi detyrën dhe kodin e Java 13, propozoi ndarjen e vendimit te `lib/pranimi.mjs`, shkroi tri testet, klientin SQL të testeve, workflow-in e CI dhe draftin e këtij raporti dhe të README-së. Testet i ekzekutoi me PostgreSQL 16 në mjedisin e vet (3 pass) dhe provoi gabimin e përkohshëm. Claude e lidhi projektin me Vercel dhe e pranoi kërkesën nga Paneli në kompjuter, me llogarinë time. Unë ekzekutova `npm ci`, `npm test` dhe `npm run build` në kompjuterin tim, bëra commit dhe push, vendosa vetë sekretet në Vercel (`DATABASE_URL`, `NEXTAUTH_SECRET`, `GITHUB_SECRET`), krijova llogarinë e dytë GitHub dhe bëra kërkesën nga telefoni, ku kontrollova njoftimin dhe statusin "Pranuar".
