# RideShare — Java 10

## Çfarë ndërtova

Shtova sinkronizimin e gjendjes së udhëtimit me polling. Ekrani i udhëtarit (`/udhetimi/[id]/kerkesa`) dhe ekrani i shoferit (`/panel`) e rilexojnë gjendjen nga Neon çdo 5 sekonda përmes route-it `GET /api/udhetimi/[id]/gjendja`. Kështu kërkesa e re, pranimi dhe vendet e lira shfaqen pa rifreskim manual.

Shoferi tani ka butonin **Prano**. Pranimi ndryshon statusin e kërkesës dhe zbret vendet në një deklaratë të vetme SQL. Pranimi i përsëritur nuk i zbret vendet përsëri dhe vendet nuk bëhen kurrë negative.

Klienti nuk lejon dy lexime njëkohësisht. Timeri pastrohet kur largohesh nga faqja. Kur leximi dështon, shfaqet mesazhi "Po rilidhemi…", i cili hiqet vetëm pas një leximi të suksesshëm.

Ndryshim nga Java 9: faqja e kërkesës nuk thotë më "Vendet nuk u zvogëluan". Statusi i kërkesës tani përditësohet vetë.

## Përgatitja e testit

- Udhëtimi fiktiv: ID 2, Fushë Kosovë → AAB, me 2 vende në fillim. Përgatitet me `schema-java10.sql`.
- Roli **shofer**: llogaria ime GitHub, pronare e udhëtimit ID 2.
- Roli **udhëtar**: llogaria e dytë GitHub e testit.
- Sesionet ndahen në dy browser-a: Chrome normal për shoferin, dritare Incognito për udhëtarin.
- Nuk përdoren të dhëna reale ose kredenciale në raport.

## Provat

### Rasti 1: Kërkesa arrin te shoferi

Hapat: Udhëtari hap ID 2 dhe klikon "Kërko vend" → "Konfirmo kërkesën". Shoferi e mban `/panel` të hapur pa e rifreskuar.

Pritshmëria: Brenda rreth 5 sekondave kërkesa shfaqet te shoferi si "Në pritje", me butonin "Prano".

Vëzhgimi: NUK U VERIFIKUA ENDE — në provën e parë kërkesa nga Incognito nuk arriti te udhëtimi ID 11; paneli i shoferit vazhdoi të shfaqë "2 vende, pa kërkesa" ndërsa rilexohej çdo 5 sekonda. Duhet përsëritur me llogari të dytë GitHub.

### Rasti 2: Pranimi përditëson të dy ekranet

Hapat: Shoferi klikon "Prano". Pastaj provon ta pranojë përsëri, me klikim të dyfishtë ose nga dy dritare.

Pritshmëria: Vendet kalojnë nga 2 në 1 te shoferi menjëherë dhe te udhëtari brenda rreth 5 sekondave. Statusi i udhëtarit bëhet "Pranuar". Pranimi i dytë jep mesazhin "është pranuar tashmë" dhe vendet mbeten 1. Kur vendet janë 0, butoni shfaq "Pa vende" dhe serveri refuzon pranimin.

Vëzhgimi: NUK U VERIFIKUA ENDE — varet nga Rasti 1. Mbrojtja nga pranimi i dyfishtë është në SQL (`status = 'ne_pritje'` dhe `vende > 0`), por nuk u provua në browser.

### Rasti 3: Shkëputja dhe rilidhja

Hapat: Te ekrani i udhëtarit vendos DevTools → Network → Offline. Shoferi pranon kërkesën. Pas disa sekondash udhëtari kthehet Online.

Pritshmëria: Gjatë kohës offline shfaqet "Lidhja u ndërpre. Po rilidhemi…". Pas rilidhjes paralajmërimi hiqet dhe shfaqet gjendja "Pranuar" me vendet e reja.

Vëzhgimi: NUK U VERIFIKUA ENDE në DevTools Offline.

## Ku gjendet puna

- `aplikacioni/components/GjendjaLive.tsx`: polling çdo 5 s, mbrojtja nga leximet e mbivendosura, pastrimi i timerit, mesazhi i rilidhjes dhe butoni "Prano".
- `aplikacioni/app/api/udhetimi/[id]/gjendja/route.ts`: route-i GET që kthen gjendjen me `no-store`.
- `aplikacioni/lib/gjendja.ts`: leximi i gjendjes nga Neon. Shoferi sheh të gjitha kërkesat aktive, udhëtari vetëm të vetën.
- `aplikacioni/lib/kerkesat.ts` (`pranoKerkesenDb`): pranimi atomik i statusit dhe vendeve në një deklaratë SQL.
- `aplikacioni/app/panel/actions.ts` (`pranoKerkesen`): Server Action për shoferin.
- `aplikacioni/schema-java10.sql`: përgatitja e të dhënave të testit. Nuk ka tabela të reja.
- Demo: nuk u publikua; u testua lokalisht me `npm run dev`.

## Testi me shok/shoqe

Testi me shok/shoqe nuk u krye ende.

## Çfarë mbetet për përmirësim

Polling-u çdo 5 sekonda bën kërkesa edhe kur asgjë nuk ka ndryshuar, dhe udhëtari mund ta shohë pranimin me deri në 5 sekonda vonesë. Hapi i radhës do të ishte SSE, ose ndalimi i polling-ut kur faqja nuk është e dukshme. Refuzimi i kërkesës nga shoferi nuk është implementuar ende.

## Ndihma nga AI

Përdora Claude për leximin e kërkesave të javës, implementimin e polling-ut, route-it, pranimit atomik në SQL dhe draftin e këtij raporti. Verifikova: `npm run lint` dhe `npm run build` kaluan pa gabime; route-i `/api/udhetimi/10/gjendja` ktheu gjendjen e saktë nga Neon; paneli i shoferit i shfaqi vendet dhe kërkesat e udhëtimeve ID 2, 10 dhe 11 dhe u përditësua vetë çdo 5 sekonda. Tri provat me dy llogari nuk janë kryer ende.

## Pas dorëzimit të parë

- Commit-i i kontrolluar: `dd68854`
- Kontrolli teknik: projekti Next.js kaloi; raporti u kthye sepse kishte vende bosh. Ky version i plotëson me gjendjen reale.
