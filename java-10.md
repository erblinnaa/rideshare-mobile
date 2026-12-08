# RideShare — Java 10

## Çfarë ndërtova

Shtova sinkronizimin e gjendjes së udhëtimit me polling. Ekrani i udhëtarit (`/udhetimi/[id]/kerkesa`) dhe ekrani i shoferit (`/panel`) e rilexojnë gjendjen nga Neon çdo 5 sekonda përmes route-it `GET /api/udhetimi/[id]/gjendja`. Kështu kërkesa e re, pranimi dhe vendet e lira shfaqen pa rifreskim manual.

Shoferi tani ka butonin **Prano**. Pranimi ndryshon statusin e kërkesës dhe zbret vendet në një deklaratë të vetme SQL. Pranimi i përsëritur nuk i zbret vendet përsëri dhe vendet nuk bëhen kurrë negative.

Klienti nuk lejon dy lexime njëkohësisht. Timeri pastrohet kur largohesh nga faqja. Kur leximi dështon, shfaqet mesazhi "Po rilidhemi…", i cili hiqet vetëm pas një leximi të suksesshëm.

Ndryshim nga Java 9: faqja e kërkesës nuk thotë më "Vendet nuk u zvogëluan". Statusi i kërkesës tani përditësohet vetë.

## Përgatitja e testit

- Udhëtimi fiktiv: ID 11, Prishtinë → Lipjan, me 2 vende në fillim; për rastin e vendit të fundit ID 10 me 1 vend.
- Roli **shofer**: llogaria ime GitHub, pronare e udhëtimit ID 2.
- Roli **udhëtar**: llogaria e dytë GitHub e testit.
- Sesionet ndahen në dy browser-a: Chrome normal për shoferin (Ereblina Trnava), Incognito për udhëtarin (llogaria e dytë GitHub).
- Nuk përdoren të dhëna reale ose kredenciale në raport.

## Provat

### Rasti 1: Kërkesa arrin te shoferi

Hapat: Llogaria e dytë (udhëtar) në Incognito kërkoi vend te udhëtimi ID 11 (2 vende). Shoferi e mbajti `/panel` të hapur pa rifreskim.

Pritshmëria: Brenda ~5 sekondave kërkesa shfaqet te shoferi si "Në pritje" me "Prano".

Vëzhgimi: PASS — kërkesa K-4 u shfaq te paneli i shoferit si "Në pritje" me butonat "Prano" dhe "Refuzo", pa rifreskim.

### Rasti 2: Pranimi përditëson të dy ekranet

Hapat: Shoferi bëri klikim të dyfishtë te "Prano" për K-4. Më pas u pranua K-5 te udhëtimi ID 10 (1 vend).

Pritshmëria: Vendet 2 → 1 dhe nuk zbresin përsëri; me vendin e fundit 1 → 0.

Vëzhgimi: PASS pas një rregullimi. Prova e parë dështoi: pranimi kthente gjithmonë "Nuk ka më vende" sepse `1 / 0` në SQL llogaritej nga Postgres gjatë planifikimit. U ndryshua në pjesëtim që ndodh vetëm në runtime. Pas rregullimit: K-4 u pranua, vendet e ID 11 u bënë 1 (jo 0) edhe me klikim të dyfishtë; K-5 e çoi ID 10 nga 1 në 0. Kufizim i parë: për një lexim paneli tregoi "Pranuar" me "2 vende", sepse leximi kishte nisur para pranimit; leximi i radhës tregoi 1.

### Rasti 3: Shkëputja dhe rilidhja

Hapat: Browser-i i udhëtarit u vu Offline në DevTools; shoferi pranoi K-5; udhëtari u kthye në No throttling.

Pritshmëria: Pas rilidhjes udhëtari sheh gjendjen e re.

Vëzhgimi: PASS — pas rilidhjes udhëtari mori gjendjen e re (njoftimi për K-5 u shfaq). Mesazhi "Po rilidhemi…" gjatë kohës offline nuk u dokumentua me screenshot.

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

Përdora Claude për leximin e kërkesave të javës, implementimin e polling-ut, route-it, pranimit atomik në SQL dhe draftin e këtij raporti. Verifikova: `npm run lint` dhe `npm run build` kaluan pa gabime; route-i `/api/udhetimi/10/gjendja` ktheu gjendjen e saktë nga Neon; paneli i shoferit i shfaqi vendet dhe kërkesat e udhëtimeve ID 2, 10 dhe 11 dhe u përditësua vetë çdo 5 sekonda. Tri provat u kryen më pas me dy llogari; prova gjeti një defekt në SQL që u rregullua.

## Pas dorëzimit të parë

- Commit-i i kontrolluar: `dd68854`
- Kontrolli teknik: projekti Next.js kaloi; raporti u kthye sepse kishte vende bosh. Ky version përmban rezultatet e provave reale.
