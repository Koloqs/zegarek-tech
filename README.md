# zegarek.tech

Mapa infrastruktury parkingowej w promieniu 500 m od Zespołu Szkół
Ekonomicznych w Żarach, ul. Jana Długosza 23. Punktem odniesienia do pomiaru
jest `51.634464, 15.143119`. To odległość w linii prostej, mierzona w lokalnym
układzie metrycznym WGS84. Obiekt wchodzi do katalogu, gdy jego rzeczywista
geometria dotyka okręgu lub leży choć częściowo w jego wnętrzu. Na mapie
wyświetlana jest pełna znana geometria.

## Dane i klasyfikacja

- Katalog uwzględnia parkingi, stanowiska, zatoki, relacje parkingowe i
  parkowanie oznaczone na poszczególnych stronach ulicy. Linia odcinka
  ulicy pokazuje oś drogi, do której przypisano opis postoju. Z odcinka
  drogi nie wyznaczamy sztucznych stanowisk.
- Filtr „Równoległe” korzysta z tagów OSM i udokumentowanych odczytów
  układu istniejących zatok z ortofotomapy GUGiK. Widok „Ulice do
  sprawdzenia” pokazuje odcinki dróg z informacją o kierunku ruchu lub
  chodnikach oraz siatkę nazwanych ulic i osobno zmapowanych chodników
  w promieniu 200 m od szkoły. Te odcinki nie wchodzą do katalogu
  parkingów. [Zakres i wyniki przeglądu](docs/parking-survey-zse.md).
- Szczegóły pokazują dostęp, opłaty, limity, godziny, szczególne
  przeznaczenie, pojemność i informacje o źródle, o ile są znane.
  Obiekty OpenStreetMap są widoczne również przy nieustalonej legalności.
- Status zakazu lub braku dostępu wymaga wyraźnego oznaczenia, np.
  `no_stopping` albo `access=private`. Jeżeli są odnotowane wyjątki,
  szczegóły pokazują zapis warunkowy do zweryfikowania. Dane OSM opisane
  są jako dane z tagów i mogą ulec zmianie.
- Warunki czasu, opłat i uprawnień wynikają z udokumentowanych danych.
  Zapisów typu `access:conditional` i `opening_hours` aplikacja nie
  wykorzystuje do orzekania, czy postój jest dozwolony w danej chwili.
- Ustalenie ze źródła zewnętrznego dotyczy konkretnego obiektu i jego
  sprawdzonej wersji OSM. Rejestr w `src/parking/verified-spots.ts` zawiera
  linki do źródeł i datę ponownej weryfikacji. Uchwała o strefie obejmuje
  oznaczone stanowiska, więc zakres opłat trzeba odczytać z oznakowania.
  Przy parkowaniu na chodniku lub niepełnej geometrii potrzebna jest
  weryfikacja na miejscu.
- Katalog pokazuje liczbę obiektów mapowych. Osobno odwzorowane stanowiska
  mogą należeć do parkingu zbiorczego. Obiektów bez jakichkolwiek znanych
  współrzędnych nie można umieścić na mapie ani zbadać pod kątem odległości.
- Aplikacja nie mierzy zajętości. Poprzedni szacunek opierał się jedynie na
  porze i pojemności, więc jego wyniku nie wyświetlamy.

Źródła: [adres szkoły](https://zse.zary.pl/kontakt/),
[współrzędne punktu szkoły](https://dostepnemiejsce.pl/pl/000102298/zespol-szkol-ekonomicznych-w-zarach),
[tagowanie parkingu przy ulicy](https://wiki.openstreetmap.org/wiki/Street_parking),
[Prawo o ruchu drogowym](https://eli.gov.pl/eli/DU/1997/602/ogl),
[rozporządzenie o znakach](https://eli.gov.pl/eli/DU/2002/1393/ogl)
i [komunikat miasta o opłatach](https://zary.pl/nowe-zasady-parkowania-i-nowa-forma-platnosci/).
Komunikat miasta dotyczy strefy i nie zastępuje źródła przestrzennego dla
konkretnego miejsca.

Dane `public/parking-data.json` i podkład pochodzą z OpenStreetMap.
Zrzut danych parkingowych jest dostępny na [licencji ODbL 1.0](https://www.openstreetmap.org/copyright).

## Uruchomienie i weryfikacja

Node.js 22 i npm. Mapa podkładowa pobiera kafelki OSM w miarę potrzeb.
Interfejs i biblioteka Leaflet są częścią buildu.

```bash
npm ci
npm run dev
npm run lint
npm test
npm run build
npm run preview
```

GitHub Pages publikuje `dist`. Workflow GitHub Actions odświeża zrzut
raz dziennie o 05:37 UTC i przy ręcznym uruchomieniu. Push korzysta
z najnowszego poprawnego zrzutu dołączonego do repozytorium lub zapisanego
przez Actions. W razie awarii Overpass pozostaje ostatni poprawny zestaw.
Przeglądarka pobiera mały plik z tej samej domeny i może wykorzystać ostatni
lokalny zapis po błędzie. Ruch mapy nie żąda nowych danych parkingowych.

`npm run data:parking` odświeża zrzut lokalnie. Podczas awarii skrypt zachowa
poprzedni plik. Warto sprawdzić wynik polecenia i pola `osmBase` oraz
`fetchedAt` przed zapisaniem nowego zrzutu w repozytorium.


Test interakcji w Chromium przy uruchomionym Vite:

```bash
npx --yes --package @playwright/cli playwright-cli -s=parking-qa open http://127.0.0.1:5173/
npx --yes --package @playwright/cli playwright-cli -s=parking-qa run-code --filename tests/parking.browser.mjs
npx --yes --package @playwright/cli playwright-cli -s=parking-qa close
```
