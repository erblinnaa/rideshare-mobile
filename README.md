# RideShare

Aplikacion për ndarjen e udhëtimeve drejt AAB: udhëtari kërkon një vend, shoferi e pranon ose e refuzon, dhe të dy e shohin gjendjen live. Projekti u ndërtua javë pas jave në lëndën Programimi për Pajisje Mobile (raportet `java-02.md` … `java-14.md`). Të gjitha të dhënat janë fiktive.

**Teknologjitë:** Next.js (App Router, TypeScript), PostgreSQL në Neon, NextAuth me GitHub, PWA.

## Struktura

```
aplikacioni/              Aplikacioni Next.js (package.json është këtu)
  app/                    Faqet dhe API-të (p.sh. app/api/kerkesat/[id]/prano)
  lib/pranimi.mjs         Vendimi i pranimit (Java 14), i testueshëm pa Next.js
  lib/kerkesat.ts         Kërkesat për vend; thërret pranimi.mjs me profilin nga sesioni
  tests/pranim.test.mjs   3 testet e pranimit (Java 14)
  schema*.sql             Skema e databazës, e ekzekutuar me radhë
.github/workflows/        Kontrolli automatik (GitHub Actions)
java-NN.md                Raportet javore
```

## Instalimi

Kërkohet Node.js 20.9 ose më i ri (CI përdor Node 24).

```
cd aplikacioni
npm ci
```

Krijo `aplikacioni/.env.local` me këto ndryshore. Vlerat nuk ruhen kurrë në git:

| Ndryshorja | Përdorimi |
|---|---|
| `DATABASE_URL` | Lidhja me databazën Neon të aplikacionit |
| `NEXTAUTH_URL` | Adresa e aplikacionit, p.sh. `http://localhost:3000` |
| `NEXTAUTH_SECRET` | Çelës i rastësishëm për sesionet |
| `GITHUB_ID`, `GITHUB_SECRET` | Aplikacioni OAuth në GitHub (hyrja) |
| `TEST_DATABASE_URL` | Vetëm për testet: databazë e veçantë me të dhëna fiktive |

Databaza e re përgatitet në Neon SQL Editor me skedarët me radhë: `schema.sql`, `schema-java05.sql`, `schema-java07.sql`, `schema-java09.sql`, `schema-java11.sql`.

## Nisja

```
cd aplikacioni
npm run dev
```

Hape http://localhost:3000. Për versionin e prodhimit: `npm run build` dhe pastaj `npm start`.

## Testet

```
cd aplikacioni
npm test
```

`tests/pranim.test.mjs` provon tri rastet e pranimit (pranimi i vlefshëm, vendi i fundit i zënë → 409, shoferi tjetër → 403) mbi PostgreSQL. Pas çdo veprimi i rilexon nga databaza statusin e kërkesës dhe vendet e lira.

- Pa `TEST_DATABASE_URL`, testet **anashkalohen**, që të mos prekin kurrë databazën e aplikacionit.
- Me `TEST_DATABASE_URL` drejt një dege të veçantë në Neon, testet përdorin të njëjtin driver si aplikacioni. Me Postgres lokal përdorin `psql`.
- Në GitHub Actions (`.github/workflows/kontrolli.yml`) testet ekzekutohen gjithmonë me një Postgres të përkohshëm, dhe build-i bëhet vetëm nëse ato kalojnë.

## Publikimi

Vercel, me **Root Directory = `aplikacioni`** dhe ndryshoret e mësipërme (pa `TEST_DATABASE_URL`) të vendosura te Settings → Environment Variables. Te aplikacioni OAuth në GitHub, adresa e kthimit duhet të jetë `https://<adresa-në-vercel>/api/auth/callback/github`.
