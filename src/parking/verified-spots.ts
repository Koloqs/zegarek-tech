import type { Verification } from './legality.ts'

type SpotVerification = Verification & { name: string; osmUpdatedAt: string }

export const verifications: Record<string, SpotVerification | undefined> = {
  // The mapped forecourt west of the hotel building matches the parking
  // on the orthophoto and the address parcel in EGiB.
  'way/1370923183': {
    name: 'Parking Hotelu Janków',
    osmUpdatedAt: '2025-03-24T16:44:48Z',
    status: 'conditional',
    label: 'Hotel Janków — parking w ofercie rezerwacji',
    url: 'https://www.booking.com/hotel/pl/janka3w.pl.html',
    checkedAt: '2026-12-20',
    validUntil: '2027-06-20T23:59:59+02:00',
    reason: 'Hotel przy ul. Jana Długosza 13 oferuje bezpłatny parking dla gości. Obrys odpowiada placowi przy hotelu na ortofotomapie, na wysokości działki adresowej 208/10.',
    conditions: ['Bezpłatny dla gości hotelu. W sprawie postoju bez pobytu sprawdź zasady u obsługi.'],
    access: 'restricted',
    fee: 'free',
    sources: [
      { label: 'Hotel Janków — dane adresowe', url: 'https://jankowhotelrestauracja.eatbu.com/?lang=pl' },
      { label: 'Działka 208/10 w Geoportalu', url: 'https://mapy.geoportal.gov.pl/imapnext/imap/?identifyParcel=081102_1.0002.208%2F10' },
    ],
  },
  // The city lists this parking area and the ordinance identifies parcel
  // 240/10. The rules apply to signed bays, not the entire mapped surface.
  'way/229337516': {
    name: 'Parking Kaczy Rynek',
    osmUpdatedAt: '2026-08-18T17:09:00Z',
    status: 'conditional',
    label: 'Uchwała Rady Miejskiej XLV/67/22, § 1 ust. 1–3',
    url: 'https://dzienniki.luw.pl/WDU_F/2022/2129/akt.pdf',
    checkedAt: '2026-12-20',
    validUntil: '2027-06-20T23:59:59+02:00',
    reason: 'Parking odpowiada miejskiemu parkingowi na Kaczym Rynku, na działce 240/10 objętej strefą. Obowiązek opłaty dotyczy stanowisk oznaczonych jako płatne.',
    conditions: [
      'Opłaty obowiązują w dni robocze od poniedziałku do piątku w godz. 8:00–17:00.',
      'Pierwsze 60 minut pierwszego postoju w danej dobie jest bezpłatne po podaniu numeru rejestracyjnego w parkomacie lub aplikacji.',
      'Wybierz wyznaczone stanowisko. Zasady dla konkretnego miejsca odczytaj z oznakowania.',
    ],
    access: 'public',
    fee: 'conditional',
    sources: [
      { label: 'Uchwała XXIII/87/25 — godziny, płatność i pierwsze 60 minut', url: 'https://dzienniki.luw.pl/WDU_F/2025/3317/akt.pdf' },
      { label: 'Urząd Miasta Żary — aktualne zasady opłat', url: 'https://zary.pl/nowe-zasady-parkowania-i-nowa-forma-platnosci/' },
      { label: 'Działka 240/10 w Geoportalu', url: 'https://mapy.geoportal.gov.pl/imapnext/imap/?identifyParcel=081102_1.0002.240%2F10' },
    ],
  },
}
