# zegarek.tech

Responsywna mapa miejsc parkingowych w okolicy Zespołu Szkół Ekonomicznych w
Żarach (ul. Jana Długosza 23). Pokazuje parkingi i oznaczone parkowanie przy
drodze znalezione w OpenStreetMap w promieniu 500 m.

## Jak działa

- Mapa i oznaczenia parkingów są pobierane z OpenStreetMap.
- Adres szkoły jest wyszukiwany w publicznym Nominatim, a obiekty parkingowe w
  publicznym Overpass API. W razie niedostępności głównego endpointu mapa
  próbuje także publicznego mirroru Overpass.
- Kolorowa skala szansy na wolne miejsce jest wyłącznie orientacyjnym
  oszacowaniem na podstawie typu i pojemności obiektu oraz wybranego dnia i
  godziny. Nie są dostępne dane o zajętości w czasie rzeczywistym.
- Oznaczenia mapowe mogą być niepełne lub nieaktualne. Mapa nie potwierdza
  legalności postoju; należy sprawdzić znaki i lokalne warunki na miejscu.
- Chodniki nie są oznaczane jako miejsca do parkowania, ponieważ sama mapa nie
  potwierdza ich szerokości ani spełnienia warunków prawnych.
- Kafelki i biblioteka Leaflet pochodzą z bezpłatnych publicznych serwisów.
  Dane OpenStreetMap są udostępniane na licencji ODbL z atrybucją widoczną na
  mapie.

## Technologie

- React
- TypeScript
- Vite
- Leaflet

## Lokalnie

```bash
npm install
npm run dev
```

## Build produkcyjny

```bash
npm run lint
npm run build
```

Gotowe pliki statyczne znajdują się po buildzie w katalogu `dist`. Do
wyświetlenia mapy wymagane jest połączenie z publicznymi usługami OpenStreetMap.
