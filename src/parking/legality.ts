import type { Tags } from './geometry.ts'

export const STATUSES = {
  confirmed: { label: 'Potwierdzone', symbol: '✓', color: '#14684d' },
  conditional: { label: 'Warunkowe', symbol: '◷', color: '#944900' },
  unverified: { label: 'Niezweryfikowane', symbol: '?', color: '#385b77' },
  prohibited: { label: 'Zakaz lub brak dostępu', symbol: '×', color: '#9e263a' },
  onsite: { label: 'Sprawdź na miejscu', symbol: '!', color: '#65477e' },
}
export type Status = keyof typeof STATUSES
export type Access = 'public' | 'private' | 'restricted' | 'unknown'
export type Fee = 'paid' | 'free' | 'conditional' | 'unknown'

export type Verification = {
  status: 'confirmed' | 'conditional' | 'prohibited'
  label: string
  url: string
  checkedAt: string
  validUntil: string
  reason: string
  conditions?: string[]
  access?: Access
  fee?: Fee
}

// Populate only when an official document or dated on-site inventory can be
// matched to this exact OSM object (and side, where relevant).
export const verifications: Record<string, Verification | undefined> = {}

const banned = ['no', 'no_parking', 'no_stopping', 'prohibited', 'fire_lane']
const useRestricted = ['customers', 'permit', 'residents', 'delivery', 'destination', 'employees',
  'disabled', 'designated', 'loading_only', 'disc', 'ticket', 'residents_only', 'no_waiting']
const accessText: Record<string, string> = {
  no: 'brak dostępu', private: 'dostęp prywatny', permit: 'wymagane zezwolenie',
  customers: 'tylko dla klientów', residents: 'tylko dla mieszkańców',
  delivery: 'tylko dostawy', destination: 'tylko dojazd docelowy', employees: 'tylko dla pracowników',
  designated: 'wyznaczone dla określonych użytkowników',
  permissive: 'za zgodą właściciela', yes: 'ogólnodostępne', public: 'ogólnodostępne',
}

const conditionLabels: Record<string, string> = {
  access: 'Warunkowy dostęp', motorcar: 'Warunkowy dostęp samochodów', motor_vehicle: 'Warunkowy dostęp pojazdów silnikowych',
  vehicle: 'Warunkowy dostęp pojazdów', fee: 'Warunkowa opłata', maxstay: 'Warunkowy limit postoju',
  restriction: 'Warunkowe ograniczenie', parking: 'Warunkowe parkowanie', condition: 'Warunkowa zasada parkowania',
}
const labels: Record<string, string> = {
  restriction: 'Ograniczenie', condition: 'Zasada parkowania', maxstay: 'Maksymalny postój',
  opening_hours: 'Godziny', maxheight: 'Limit wysokości', maxwidth: 'Limit szerokości',
  maxlength: 'Limit długości', maxweight: 'Limit masy', zone: 'Strefa wg OSM',
  'fee:amount': 'Stawka wg OSM', 'charge': 'Stawka wg OSM',
  'restriction:reason': 'Powód ograniczenia wg OSM',
}

export function classify(tags: Tags, parking: string, reserved: boolean, uncertainGeometry: boolean,
  verification?: Verification, now = Date.now()) {
  const vehicleAccess = tags.motorcar || tags.motor_vehicle || tags.vehicle || tags.access || ''
  const rule = tags.restriction || tags.condition || ''
  const restrictions = Object.entries(tags).filter(([key, value]) => value && (
    key === 'conditional' || key.includes(':conditional')
    || /^condition:\d+(?::|$)|^condition:(time_interval|maxstay)$/.test(key)
    || /^restriction:(?!(?:reason)$).+/.test(key)
    || /^(fee|access|maxstay):.+:(conditional|hours)$/.test(key)
  ))
  const timeRules = restrictions.filter(([key]) => !key.endsWith(':reason'))
  const hardBan = banned.includes(parking) || banned.includes(rule)
  const baseAccess: Access = vehicleAccess === 'private' ? 'private'
    : banned.includes(vehicleAccess) || useRestricted.includes(vehicleAccess) || vehicleAccess === 'permissive' || reserved
      ? 'restricted' : ['yes', 'public'].includes(vehicleAccess) ? 'public' : 'unknown'
  const feeRule = tags['fee:conditional']
  const baseFee: Fee = feeRule ? 'conditional' : tags.fee === 'yes' || tags.condition === 'ticket' ? 'paid'
    : tags.fee === 'no' || tags.condition === 'free' ? 'free' : 'unknown'
  const conditions = [
    ...(vehicleAccess ? [`Dostęp: ${accessText[vehicleAccess] ?? vehicleAccess}`] : []),
    ...(reserved ? ['Stanowisko oznaczone w OSM jako przeznaczone dla osób z niepełnosprawnościami. Sprawdź wymóg karty parkingowej.'] : []),
    ...(hardBan && banned.includes(parking) ? [`Oznaczenie parkowania: ${parking}`] : []),
    ...Object.entries(labels).flatMap(([key, label]) => tags[key] ? [`${label}: ${tags[key]}`] : []),
    ...restrictions.map(([key, value]) => {
      const field = key.split(':')[0]
      return `${conditionLabels[field] ?? key}: ${value}`
    }),
  ]
  function fromOsm(status: Status, reason: string, explicit = false) {
    return { status, reason, access: baseAccess, fee: baseFee, conditions,
      certainty: explicit ? 'Ograniczenie odnotowane w OSM' : 'Niska pewność',
      canCharge: baseFee === 'paid' || baseFee === 'conditional' && (tags.fee === 'yes' || /(?:^|;)\s*yes\s*@/i.test(feeRule ?? '')),
      basis: explicit ? 'osm' as const : 'inferred' as const, verification: undefined as Verification | undefined }
  }
  if (verification && Date.parse(verification.checkedAt) <= now && Date.parse(verification.validUntil) >= now) {
    return { status: verification.status, reason: verification.reason,
      conditions: verification.conditions ?? [], certainty: 'Ustalenie ze źródła zewnętrznego',
      basis: 'verified' as const, canCharge: verification.fee === 'paid', fee: verification.fee ?? 'unknown', access: verification.access ?? 'unknown', verification }
  }
  const parkingException = hardBan && timeRules.some(([key]) => /^(parking|restriction|condition)(:|$)/.test(key))
  const accessException = (baseAccess === 'private' || banned.includes(vehicleAccess))
    && timeRules.some(([key]) => /^(access|motorcar|motor_vehicle|vehicle):conditional$/.test(key))
  if (parkingException || accessException) {
    return fromOsm('conditional', 'OSM podaje ograniczenie podstawowe i warunki jego obowiązywania. Sprawdź dokładny zakres i ewentualne wyjątki na znakach.', true)
  }
  if (hardBan || baseAccess === 'private' || banned.includes(vehicleAccess)) {
    return fromOsm('prohibited', 'OSM wskazuje zakaz lub brak ogólnodostępnego wjazdu. Sprawdź znaki i uprawnienia na miejscu.', true)
  }
  if (uncertainGeometry || ['on_kerb', 'half_on_kerb'].includes(parking)
    || tags.zone === 'living_street' || tags.highway === 'living_street'
    || parking === 'yes' || verification) {
    return fromOsm('onsite', verification ? 'Źródło potwierdzające wymaga ponownego sprawdzenia.'
      : uncertainGeometry ? 'Geometria z OSM jest niepełna. Zweryfikuj, gdzie dokładnie obowiązują zasady.'
        : 'Rodzaj lub położenie miejsca wymaga sprawdzenia oznakowania i warunków bezpośrednio na miejscu.')
  }
  if (timeRules.length || baseFee === 'paid' || baseFee === 'conditional' || baseAccess === 'restricted'
    || (rule && rule !== 'free') || ['maxstay', 'opening_hours', 'maxheight', 'maxweight', 'maxwidth', 'maxlength']
      .some(key => tags[key] && !['no', 'none', 'unlimited', '24/7'].includes(tags[key]))) {
    return fromOsm('conditional', 'OSM podaje zasady lub ograniczenia. Ich aktualność i obowiązywanie sprawdź na miejscu.', true)
  }
  return fromOsm('unverified', 'Miejsce jest oznaczone w OSM. Brakuje niezależnego potwierdzenia aktualnych zasad postoju.')
}
