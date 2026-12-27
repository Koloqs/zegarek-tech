# Atlas 3D · Nissan Almera N16, Citroën C3 I i Volkswagen Golf V Tour

Domyślnie otwiera się Almera. Przełącznik w nagłówku prowadzi do `?car=c3`, a `?car=c3#studio` otwiera galerię C3. Wersja C3 1.4 HDi 68 KM z lat 2002–2005 to rekonstrukcja edukacyjna. Nadwozie, cyfrowy zestaw wskaźników, napęd rozrządu i układ wtryskowy są charakterystyczne dla tego wariantu. Część geometrii podwozia, foteli i osprzętu jest wspólna dla trzech modeli i dopasowana do przybliżonych wymiarów. Atlas nie zastępuje instrukcji napraw.

## Volkswagen Golf V Tour

Pod adresem `/?car=golf` dostępny jest pięciodrzwiowy Golf V Tour 1.6 MPI z 2007 roku. Widok początkowy pokazuje prawy tył. Przejście do galerii działa przez `/?car=golf#studio`. Nadwozie i felgi wzorowano na zdjęciu, a układ mechaniczny i wnętrze są rekonstrukcją poglądową.

Aby odtworzyć Golfa, zastosuj kroki dla C3 poniżej z plikiem `scripts/golf_body.py`, parametrem `?car=golf` i nazwami kadrów `Golf-studio`, `Golf-cabin`, `Golf-engine` i `Golf-chassis`. Sceny Blendera to `.dream-loop/Golf-Body.blend` i `.dream-loop/Golf-Studio.blend`.

## Odtworzenie C3

1. W katalogu projektu utwórz `.dream-loop` i wykonaj `blender -b --factory-startup --python-exit-code 1 --python scripts/c3_body.py`. Powstaną `public/c3.glb` i `.dream-loop/C3-Body.blend`. Sektor kołpaka można odtworzyć przez `blender -b --factory-startup --python scripts/wheel_cover.py`.
2. Otwórz wersję deweloperską pod adresem `/?car=c3` w Playwright CLI. Uruchom kolejno `scripts/export.browser.mjs` i `scripts/catalog.browser.mjs` zgodnie z poleceniami poniżej. Skrypty rozpoznają wybrany model po adresie.
3. Uruchom `blender -b --factory-startup --python-exit-code 1 --python scripts/studio.py -- C3-studio 2240 24`. Powstanie kompletna scena `.dream-loop/C3-Studio.blend`. Dla kadrów `C3-rear`, `C3-cabin`, `C3-engine` i `C3-chassis` użyj szerokości 1600. Przekonwertuj obrazy PNG na WebP o jakości 94 w `public` z nazwami zapisanymi małymi literami.

## Nissan Almera N16


[zegarek.tech](https://zegarek.tech/) · React, TypeScript, Vite i Three.js. Działa w przeglądarce z WebGL 2. Scena powstaje lokalnie w przeglądarce, bez serwera aplikacji i bez pobierania modeli z zewnętrznych usług.

[Studio](https://zegarek.tech/#studio) pokazuje cztery rendery z Blendera także bez WebGL. Strzałkami w lewo i w prawo można zmienić ujęcie. Kliknięcie obrazu otwiera plik w pełnej rozdzielczości. „Otwórz w 3D” ustawia odpowiadającą mu kamerę i w razie potrzeby otwiera maskę.

## Co można obejrzeć

- 105 wybieralnych części i zespołów w siedmiu układach. Obrót jednym palcem, zbliżenie i przesuwanie dwoma. Mysz obsługuje przeciąganie, kółko i przesuwanie prawym przyciskiem. Po ustawieniu fokusu na modelu działają strzałki, plus, minus i R.
- Osiem widoków, w tym kabina, komora silnika i podwozie. Otwieranie maski, drzwi i klapy. Pojedyncze drzwi można otworzyć w panelu szczegółów. W gotowych ujęciach kamera uwzględnia rozmiar otwartych paneli. Po ręcznym przybliżeniu lub obrocie zachowuje ustawiony kadr.
- Suwak rozsuwa wszystkie zespoły albo wybrany układ. Wybór części z modelu lub listy daje dostęp do opisu, źródła, izolacji i prześwietlenia auta. Wyszukiwarka przyjmuje nazwy bez polskich znaków. Klawisz `/` przenosi do wyszukiwarki. Na komputerze zatrzymanie kursora nad modelem pokazuje nazwę części. Przycisk 360° włącza automatyczny obrót, dotknięcie modelu go zatrzymuje.
- Pięć lekcji. Diesel ma obrotowy mechanizm 3D czterech cylindrów. Turbo, przeniesienie napędu, chłodzenie i hamulce mają animowane schematy. W napędzie można porównać obroty kół na pięciu biegach.

## Zakres rekonstrukcji

Podane dane to Nissan Almera, rocznik 2002, diesel 2.2. Przyjęty wariant to europejski pięciodrzwiowy hatchback N16 sprzed modernizacji, kierownica po lewej, napęd przedni, 2.2 Di YD22DDT 110 KM i ręczna skrzynia RS5F50A. Rok produkcji nie identyfikuje jednoznacznie wersji. Potwierdzenie wymaga VIN, zdjęć lub dokumentacji konkretnego egzemplarza.

Punkty odniesienia z [GI-43](https://jdmfsm.info/Auto/Japan/Nissan/Almera/N16%20Almera%20%282001-2005%29/2001%20Almera%20N16%20Service%20Manual/gi.pdf#page=43) to rozstaw osi 2535 mm, rozstaw kół 1470 mm z przodu i 1455 mm z tyłu oraz katalogowe wymiary hatchbacka 4184 × 1710 × 1440 mm. Wybrano ogumienie 185/65 R15 i biały lakier. Wymiary zderzaków, lusterek i elementów wystających poza bryłę są przybliżone. Kształty paneli, wnętrze, rozmieszczenie osprzętu i przewodów, felgi, kolor i tapicerka są przybliżone. Kierunki rozkładania służą czytelności. Model nie odwzorowuje kolejności demontażu, wszystkich mocowań ani dokładnych odległości serwisowych. W lekcji diesla pokazano uproszczone pary zaworów. Skok tłoka i kolejność pracy pochodzą z EM-159. Długość korbowodu, fazy zaworowe i tempo odtwarzania są poglądowe. W lekcji napędu wybrano przykładowe 2000 obr./min i jazdę prosto bez poślizgu.

## Źródła i prawa do materiałów

- [Auto-Data, N16 hatchback 2.2 T.Di 110 KM](https://www.auto-data.net/en/nissan-almera-ii-hatchback-n16-2.2-t.di-110hp-754) i [B-Parts, katalog wersji 2.2 Di](https://www.b-parts.com/auto-parts/vehicle/nissan-almera-ii-hatchback-n16-22-di-2000-950599) posłużyły do porównania wersji, zdjęć i wymiarów.
- Przy kształtowaniu maski, reflektorów i wlotów porównano [zdjęcie przodu z ogłoszenia na OLX](https://www.olx.bg/d/ad/nissan-almera-n16-2-2-ddti-nisan-almera-n16-na-chasti-CID1243-ID9BlXf.html) z [drugim ujęciem przodu N16](https://www.kupujemprodajem.com/auto-delovi-i-alati/auto-delovi-razni-delovi/delovi-nissan-almera-n16-1-5-benzin-1-5-dizel-1-8-benzin/oglas/136098376). Dla tylnego narożnika i szyby pomocne były [zdjęcia hatchbacka Parkers](https://www.parkers.co.uk/nissan/almera/review/practicality/) oraz [zdjęcia N16 z 2003 r.](https://www.njuskalo.hr/auti/nissan-almera-n16-oglas-38365393). Porównanie [boku auta trzydrzwiowego z 2001 r.](https://recoautos.com/vehiculos-campa/152082-nissan_almera_n16_e.html) ograniczono do nadkoli, świateł i sylwetki. Różne roczniki i poziomy wyposażenia nie potwierdzają szczegółów konkretnego egzemplarza.
- [Instrukcja serwisowa N16 z 2001 r.](https://jdmfsm.info/Auto/Japan/Nissan/Almera/N16%20Almera%20%282001-2005%29/2001%20Almera%20N16%20Service%20Manual/) zawiera schematy tej generacji. Sekcje YD obejmują silnik i turbo (EM-111, 118, 159), osprzęt (EC-499, 500) i chłodzenie (LC-39–42). Przełożenia europejskiego YD22DDT są w MT-131. Wykorzystano też rysunki BT, SU, BR, AX, CL i FE. Linki do poszczególnych rozdziałów znajdują się w aplikacji.
- [Zdjęcia Nissana w galerii km77, Almera 2.2 Di Luxury 5d z lat 2000–2001](https://www.km77.com/coches/nissan/almera/2000/5-puertas/luxury/almera-22di-luxury-5p-grupo-largo/imagenes) pokazują proporcje nadwozia, zegary, kierownicę, konsolę i fotele przed liftingiem. Nawigacja, tapicerka oraz wyposażenie tej wersji mogą różnić się od auta z 2002 r.
- [Autozine, kabina innej wersji N16](https://www.autozine.nl/cache/text/pdf/nl_nl/Autozine_Nissan_Almera_%281995_-_2003%29.pdf), [zdjęcie komory silnika](https://www.ebay.com/itm/235105586523) oraz [zdjęcia tylnej belki sedana](https://ambiponto.com/en/detalhe/130585/parts/rear-axle-with-discs-nissan-almera-ii-sedan-2000-2001-2002-2003-2004-2005-2006-2007-2008-2009-2010-2011-2012-2013-2014-2015-2016-2017-2018-2019-2020-2021-2022-2023-2024-2025) były pomocniczym materiałem porównawczym. Zdjęcia z ogłoszeń mogą zniknąć.
- [Test Drive Hero, hatchback N16 1.5 z 2001 r.](https://www.youtube.com/watch?v=XOJd3ZuTbk4&t=44s) — porównanie przednich lamp, szyb bocznych, słupków, listew, radia, nawiewów i kierownicy w ujęciach 0:44–0:59. Ten materiał nie był podstawą do modelowania silnika.
- [Test Drive Hero, sedan N16 2.2 Di z 2002 r.](https://www.youtube.com/watch?v=DJ9gs_lfV0U) — widok przedni i kokpit (0:04, 0:22 i 0:42). Nie przenoszono kształtu tyłu sedana na hatchbacka.
- [EC-499](https://jdmfsm.info/Auto/Japan/Nissan/Almera/N16%20Almera%20%282001-2005%29/2001%20Almera%20N16%20Service%20Manual/ec.pdf#page=499) — względne położenie akumulatora, dolotu, przepływomierza, ręcznej pompki paliwa oraz świec żarowych. Rysunek jest schematyczny.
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

W drugim terminalu można uruchomić scenariusz w Chromium z WebGL 2. Sprawdza działanie katalogu, kamery, lekcji, zgłoszenia błędów shaderów i wybór części dotykiem w emulacji telefonu.

```sh
npx --yes --package @playwright/cli playwright-cli -s=atlas open http://127.0.0.1:4187/
npx --yes --package @playwright/cli playwright-cli -s=atlas run-code --filename tests/atlas.browser.mjs
npx --yes --package @playwright/cli playwright-cli -s=atlas close
```

Wspólny obrys nadwozia i krzywe łączenia maski z błotnikami są w `src/shell.ts`. Powierzchnie zderzaków, lamp i listew korzystają z niego w `src/fascia.ts`. Pozostała geometria znajduje się w `src/body.ts`, `src/cabin.ts`, `src/engine.ts` i `src/chassis.ts`. Wspólne konstruktory są w `src/model.ts`. Jednostką jest metr, przód wskazuje −X, góra +Y, lewa strona kierowcy +Z. Warstwa `src/viewer.ts` zarządza kamerą, animacją, wyborem i zwalnianiem zasobów. Osobna scena lekcji diesla korzysta z milimetrów.

Miniatury w `public/catalog.png` powstają z geometrii aplikacji. Po zmianie geometrii uruchom `npm run dev`, otwórz adres tego serwera w Playwright CLI i wykonaj `npx --yes --package @playwright/cli playwright-cli -s=atlas run-code --filename scripts/catalog.browser.mjs`. Generator wymaga serwera deweloperskiego Vite.

## Studio w Blenderze

Render przedstawia tę samą geometrię co atlas. Blender Cycles dodaje miękkie oświetlenie studyjne, odbicia, materiały i oznaczenie przyjętego rozmiaru ogumienia. Tkaninę, tworzywa i metal w `public/materials.jpg` wygenerowano jako przybliżony wzór. Wyposażenie, wskazania zegarów i radia są ilustracyjne. Rozmieszczenie zespołów porównano dodatkowo z rozdziałami [FE-19, 23 i 28](https://jdmfsm.info/Auto/Japan/Nissan/Almera/N16%20Almera%20%282001-2005%29/2001%20Almera%20N16%20Service%20Manual/fe.pdf#page=19) o zbiorniku i wydechu, [SU-5 i 17](https://jdmfsm.info/Auto/Japan/Nissan/Almera/N16%20Almera%20%282001-2005%29/2001%20Almera%20N16%20Service%20Manual/su.pdf#page=5) o zawieszeniu oraz [BT-28, 29 i 58](https://jdmfsm.info/Auto/Japan/Nissan/Almera/N16%20Almera%20%282001-2005%29/2001%20Almera%20N16%20Service%20Manual/bt.pdf#page=28) o wnętrzu.

Przy przygotowaniu sceny użyto [MCP for Blender](https://github.com/ahujasid/mcp-for-blender) lokalnie. Poniższe polecenia odtwarzają rendery bez serwera MCP. Wymagają uruchomionego serwera Vite w trybie deweloperskim i Blendera w PATH. Sprawdzono na Blenderze 5.3.1. Dla każdej kamery użyj osobnego procesu. Pliki źródłowe PNG, GLB i spakowana scena główna `.blend` pozostają w lokalnym katalogu `.dream-loop`. Do witryny trafiają wyłącznie zoptymalizowane obrazy WebP.

```sh
mkdir .dream-loop
npx --yes --package @playwright/cli playwright-cli -s=atlas open http://127.0.0.1:5173/
npx --yes --package @playwright/cli playwright-cli -s=atlas run-code --filename scripts/export.browser.mjs
npx --yes --package @playwright/cli playwright-cli -s=atlas close
blender -b --factory-startup --python-exit-code 1 --python scripts/studio.py -- Almera-N16 3200 192
blender -b --factory-startup --python-exit-code 1 --python scripts/studio.py -- Almera-cabin 2240 96
blender -b --factory-startup --python-exit-code 1 --python scripts/studio.py -- Almera-engine 2240 96
blender -b --factory-startup --python-exit-code 1 --python scripts/studio.py -- Almera-chassis 2240 96
npx --yes --package sharp-cli sharp -i .dream-loop/Almera-N16.png -o public/almera-studio.webp -q 94
npx --yes --package sharp-cli sharp -i .dream-loop/Almera-cabin.png -o public/almera-cabin.webp -q 93
npx --yes --package sharp-cli sharp -i .dream-loop/Almera-engine.png -o public/almera-engine.webp -q 93
npx --yes --package sharp-cli sharp -i .dream-loop/Almera-chassis.png -o public/almera-chassis.webp -q 93
```

## Publikacja i przywracanie wersji

Push do `main` uruchamia [GitHub Pages](https://github.com/Koloqs/zegarek-tech/actions/workflows/pages.yml). Po instalacji, kontroli kodu, testach i kompilacji workflow wysyła `dist`. Domenę zachowuje `public/CNAME`.

Pierwszą wersję atlasu z czerwonym samochodem zachowano w [913a684](https://github.com/Koloqs/zegarek-tech/commit/913a684), a pierwszą z białym lakierem w [9e604ac](https://github.com/Koloqs/zegarek-tech/commit/9e604ac). Aby cofnąć ostatnią aktualizację, wykonaj `git revert` dla jej commita i wyślij zmianę na `main`.

Wersję z mapą zachowano na [backup/parking-2026-12-23](https://github.com/Koloqs/zegarek-tech/tree/backup/parking-2026-12-23), commit `c5d3207`. Aby przywrócić mapę po cofnięciu późniejszych aktualizacji atlasu, w czystej kopii aktualnego `main` wykonaj `git revert 913a684`, sprawdź wynik i wyślij `git push origin main`. Przywraca to także dotychczasowe zadanie odświeżania danych parkingowych bez przepisywania historii.
