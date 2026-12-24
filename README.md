# Nissan Almera N16 · atlas 3D

[zegarek.tech](https://zegarek.tech/) · React, TypeScript, Vite i Three.js. Działa w przeglądarce z WebGL 2. Scena powstaje lokalnie w przeglądarce, bez serwera aplikacji i bez pobierania modeli z zewnętrznych usług.

## Co można obejrzeć

- 101 wybieralnych części i zespołów w siedmiu układach. Obrót jednym palcem, zbliżenie i przesuwanie dwoma. Mysz obsługuje przeciąganie, kółko i przesuwanie prawym przyciskiem. Po ustawieniu fokusu na modelu działają strzałki, plus, minus i R.
- Osiem widoków, w tym kabina, komora silnika i podwozie. Otwieranie maski, drzwi i klapy. Pojedyncze drzwi można otworzyć w panelu szczegółów.
- Suwak rozsuwa wszystkie zespoły albo wybrany układ. Wybór części z modelu lub listy daje dostęp do opisu, źródła, izolacji i prześwietlenia auta. Wyszukiwarka przyjmuje nazwy bez polskich znaków.
- Pięć lekcji. Diesel ma obrotowy mechanizm 3D czterech cylindrów. Turbo, przeniesienie napędu, chłodzenie i hamulce mają animowane schematy. W napędzie można porównać obroty kół na pięciu biegach.

## Zakres rekonstrukcji

Podane dane to Nissan Almera, rocznik 2002, diesel 2.2. Przyjęty wariant to europejski pięciodrzwiowy hatchback N16 sprzed modernizacji, kierownica po lewej, napęd przedni, 2.2 Di YD22DDT 110 KM i ręczna skrzynia RS5F50A. Rok produkcji nie identyfikuje jednoznacznie wersji. Potwierdzenie wymaga VIN, zdjęć lub dokumentacji konkretnego egzemplarza.

Rozstaw osi 2535 mm służy do skalowania. Kształty paneli, wnętrze, rozmieszczenie osprzętu i przewodów, felgi, kolor i tapicerka są przybliżone. Kierunki rozkładania służą czytelności. Model nie odwzorowuje kolejności demontażu, wszystkich mocowań ani dokładnych odległości serwisowych. W lekcji diesla pokazano uproszczone pary zaworów. Skok tłoka i kolejność pracy pochodzą z EM-159. Długość korbowodu, fazy zaworowe i tempo odtwarzania są poglądowe. W lekcji napędu wybrano przykładowe 2000 obr./min i jazdę prosto bez poślizgu.

## Źródła i prawa do materiałów

- [Auto-Data, N16 hatchback 2.2 T.Di 110 KM](https://www.auto-data.net/en/nissan-almera-ii-hatchback-n16-2.2-t.di-110hp-754) i [B-Parts, katalog wersji 2.2 Di](https://www.b-parts.com/auto-parts/vehicle/nissan-almera-ii-hatchback-n16-22-di-2000-950599) posłużyły do porównania wersji, zdjęć i wymiarów.
- [Instrukcja serwisowa N16 z 2001 r.](https://jdmfsm.info/Auto/Japan/Nissan/Almera/N16%20Almera%20%282001-2005%29/2001%20Almera%20N16%20Service%20Manual/) zawiera schematy tej generacji. Sekcje YD obejmują silnik i turbo (EM-111, 118, 159), osprzęt (EC-499, 500) i chłodzenie (LC-39–42). Przełożenia europejskiego YD22DDT są w MT-131. Wykorzystano też rysunki BT, SU, BR, AX, CL i FE. Linki do poszczególnych rozdziałów znajdują się w aplikacji.
- [Autozine, kabina innej wersji N16](https://www.autozine.nl/cache/text/pdf/nl_nl/Autozine_Nissan_Almera_%281995_-_2003%29.pdf), [zdjęcie komory silnika](https://www.ebay.com/itm/235105586523) oraz [zdjęcia tylnej belki sedana](https://ambiponto.com/en/detalhe/130585/parts/rear-axle-with-discs-nissan-almera-ii-sedan-2000-2001-2002-2003-2004-2005-2006-2007-2008-2009-2010-2011-2012-2013-2014-2015-2016-2017-2018-2019-2020-2021-2022-2023-2024-2025) były pomocniczym materiałem porównawczym. Zdjęcia z ogłoszeń mogą zniknąć.
- [U.S. Department of Energy](https://afdc.energy.gov/vehicles/how-do-diesel-cars-work) opisuje ogólne zasady działania diesla.
- Sprawdzono [komercyjny model TurboSquid](https://www.turbosquid.com/3d-models/nissan-almera-377420) oraz [projekt w portfolio ArtStation](https://akseot.artstation.com/projects/lGEomJ). Nie uzyskano potwierdzenia odpowiedniej licencji na publikację zasobów w repozytorium i zgodności wszystkich układów. Geometrię, ilustracje i animacje przygotowano samodzielnie. Źródłowych zdjęć, modeli i skanów instrukcji nie dołączono.

## Uruchomienie i testy

Node.js 22.17 lub nowsze wydanie 22.x.

```sh
npm ci
npm run dev
```

```sh
npm run lint
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4187
```

W drugim terminalu można uruchomić scenariusz w przeglądarce z WebGL 2.

```sh
npx --yes --package @playwright/cli playwright-cli -s=atlas open http://127.0.0.1:4187/
npx --yes --package @playwright/cli playwright-cli -s=atlas run-code --filename tests/atlas.browser.mjs
npx --yes --package @playwright/cli playwright-cli -s=atlas close
```

Geometria znajduje się w `src/body.ts`, `src/cabin.ts`, `src/engine.ts` i `src/chassis.ts`. Wspólne konstruktory są w `src/model.ts`. Jednostką jest metr, przód wskazuje −X, góra +Y, lewa strona kierowcy +Z. Warstwa `src/viewer.ts` zarządza kamerą, animacją, wyborem i zwalnianiem zasobów. Osobna scena lekcji diesla korzysta z milimetrów.

## Publikacja i powrót do mapy

Push do `main` uruchamia [GitHub Pages](https://github.com/Koloqs/zegarek-tech/actions/workflows/pages.yml). Po instalacji, kontroli kodu, testach i kompilacji workflow wysyła `dist`. Domenę zachowuje `public/CNAME`.

Wersję z mapą zachowano na [backup/parking-2026-12-23](https://github.com/Koloqs/zegarek-tech/tree/backup/parking-2026-12-23), commit `c5d3207`. Aby cofnąć publikację, w czystej kopii aktualnego `main` wykonaj `git revert <SHA-commita-atlasu>`, sprawdź wynik i wyślij `git push origin main`. Przywraca to także dotychczasowe zadanie odświeżania danych parkingowych bez przepisywania historii.
