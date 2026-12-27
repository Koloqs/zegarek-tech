export const manual =
  'https://jdmfsm.info/Auto/Japan/Nissan/Almera/N16%20Almera%20%282001-2005%29/2001%20Almera%20N16%20Service%20Manual/'
export const specs = 'https://www.auto-data.net/en/nissan-almera-ii-hatchback-n16-2.2-t.di-110hp-754'
export const interior =
  'https://www.autozine.nl/cache/text/pdf/nl_nl/Autozine_Nissan_Almera_%281995_-_2003%29.pdf'
export const publications: Record<string, string> = {
  gi: 'Identyfikacja, wymiary, koła i opony',
  em: 'Silnik YD i turbosprężarka',
  ec: 'Rozmieszczenie osprzętu YD',
  lc: 'Chłodzenie i smarowanie',
  fe: 'Zbiornik i wydech',
  cl: 'Sprzęgło',
  mt: 'Skrzynia i mechanizm różnicowy',
  ax: 'Piasty i półosie',
  su: 'Zawieszenie',
  br: 'Hamulce',
  bt: 'Nadwozie i wnętrze',
}
export function chapter(source: string) {
  const [id, anchor] = source.split('#')
  return manual + id + '.pdf' + (anchor ? '#' + anchor : '')
}
export function sourceName(source: string) {
  return publications[source.split('#')[0]]
}
export function matchQuery(name: string, query: string) {
  const fold = (s: string) =>
    s
      .toLowerCase()
      .replaceAll('ł', 'l')
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
  const text = fold(name).replace(/\bhamulce\b/g, 'hamulce hamulec')
  return fold(query)
    .trim()
    .split(/\s+/)
    .every((word) => text.includes(word))
}
