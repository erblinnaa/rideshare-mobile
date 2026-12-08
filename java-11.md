# RideShare — Java 11

## Çfarë shtova nga java 10

Kur shoferi pranon ose refuzon një kërkesë, udhëtari merr një njoftim personal që ruhet në Neon (tabela `njoftimet`). Në navigim shfaqet "Njoftimet" me numrin e të palexuarave. Për çdo ID të re del një toast, vetëm një herë në sesion. Faqja `/njoftimet` tregon historinë, dhe "Hap kërkesën" e hap kërkesën e saktë. Shënimi si i lexuar bëhet vetëm pasi serveri e konfirmon.

Nga java 10 ripërdora polling-un çdo 5 sekonda, butonin "Prano" dhe pranimin atomik. Shtova edhe butonin "Refuzo".

## Përgatitja

- Udhëtimi: ID 11, kërkesa: K-4 (testi 1–2); ID 10, kërkesa K-5 (testi 3)
- Shoferi në Chrome normal, udhëtari me llogari të dytë GitHub në dritare Incognito. Para testit u krijua tabela `njoftimet` në Neon.

## Testi 1 — përgjigjja bëhet njoftim

- Hapat e shoferit: te `/panel` klikoi "Prano" për K-4 (klikim i dyfishtë).
- Pritshmëria: udhëtari sheh 1 njoftim të palexuar për K-4, pa e hapur.
- ID e njoftimit / numri i të palexuarave: njoftimi 1 / 1
- Çfarë pashë: te udhëtari doli njoftimi; në Neon ekzistonte vetëm 1 rresht për K-4 edhe pas klikimit të dyfishtë.
- Pas Refresh: njoftimi mbeti në listë (ruhet në Neon).

## Testi 2 — hapja dhe shënimi si i lexuar

- Njoftimi i hapur / kërkesa që u hap: njoftimi 1 / K-4 te udhëtimi ID 11
- Të palexuara para / pas konfirmimit të serverit: 1 / 0. Në Neon `read_at` u vendos 2026-12-08 21:01:03 UTC.
- Historia pas kthimit te lista dhe Refresh: njoftimi mbeti në histori; rreshti nuk u fshi.
- Dështimi i shënimit si i lexuar: Nuk e testova këtë skenar shtesë.

## Testi 3 — rilidhja pa njoftime të dyfishta

- Kërkesa tjetër: K-5 (udhëtimi ID 10)
- Hapat: vetëm browser-i i udhëtarit u vu Offline në DevTools → Network. Shoferi pranoi kërkesën, pastaj udhëtari u kthye në No throttling dhe pritëm leximin.
- Pritshmëria: pas rilidhjes del njoftimi; pas dy leximeve të tjera ka vetëm 1 rresht për atë kërkesë dhe asnjë toast të dytë.
- Çfarë pashë: pas kthimit online udhëtari pa "Njoftimet 1" për K-5. Në Neon: vetëm 1 rresht për K-5 (njoftimi 2). Numri i toast-eve nuk u dokumentua me screenshot.

## Testi me input tjetër

Testi me shok/shoqe nuk u krye ende.

## Ku gjendet kodi dhe çfarë mbetet

- `aplikacioni/schema-java11.sql`: tabela `njoftimet`, me `UNIQUE (kerkese_id)` që lejon vetëm një njoftim për kërkesë.
- `aplikacioni/lib/kerkesat.ts`: `pranoKerkesenDb` dhe `refuzoKerkesenDb`. Statusi dhe njoftimi ruhen në një deklaratë të vetme SQL, pra në të njëjtin transaksion. `ON CONFLICT DO NOTHING` pengon kopjet.
- `aplikacioni/lib/njoftimet.ts` dhe `app/api/njoftimet/route.ts`: leximi bëhet vetëm me GET, pa asnjë shkrim.
- `aplikacioni/app/actions/njoftimet.ts`: `hapNjoftimin`. Serveri kontrollon pronarin dhe vendos `read_at`.
- `aplikacioni/components/NjoftimetLive.tsx`: badge-i, toast-i dhe lista, me polling çdo 5 s.
- `aplikacioni/app/njoftimet/page.tsx`: faqja e njoftimeve.
- Kufizimi: njoftimet vonohen deri në 5 sekonda për shkak të polling-ut; toast-i mund të përsëritet nëse sessionStorage nuk funksionon; gjatë testit u gjet dhe u rregullua defekti `1 / 0` në pranim (shih java-10.md).

## Zgjerimet opsionale

Refuzimi i kërkesës u implementua dhe krijon njoftim "refuzoi". Web Push nuk u implementua.

## Ndihma nga AI

Përdora Claude për implementimin e tabelës, të njoftimeve, të leximit dhe të shënimit si i lexuar, dhe për draftin e raportit. Unë ekzekutova `npm run build` (kaloi), bëra testet në dy browser-a me llogarinë e dytë si udhëtar, dhe rezultatet u kontrolluan në Neon SQL Editor.

## Pas dorëzimit të parë

- Issue dhe commit-i: do të shtohen pas kontrollit të parë të bot-it.
