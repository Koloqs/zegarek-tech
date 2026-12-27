export const vehicles = {
  almera: {
    name: 'Nissan Almera',
    generation: 'N16',
    years: '2002',
    engine: '2.2 Di',
    power: '110 KM',
    label: 'Almera',
    asset: 'almera',
  },
  c3: {
    name: 'Citroën C3',
    generation: 'I',
    years: '2002–2005',
    engine: '1.4 HDi',
    power: '68 KM',
    label: 'Citroën C3',
    asset: 'c3',
  },
  golf: {
    name: 'Volkswagen Golf',
    generation: 'V Tour',
    years: '2007',
    engine: '1.6 MPI',
    power: '102 KM',
    label: 'Golf V',
    asset: 'golf',
  },
} as const

const car = new URLSearchParams(location.search).get('car')
export const vehicle = vehicles[car === 'c3' || car === 'golf' ? car : 'almera']
export const isC3 = vehicle.asset === 'c3'
export const isGolf = vehicle.asset === 'golf'
export const vehicleName = vehicle.name + ' ' + vehicle.generation

export const c3Specs = 'https://www.auto-data.net/en/citroen-c3-i-phase-i-2002-1.4-hdi-68hp-15086'
export const c3Origins = 'https://www.citroenorigins.fr/fr/vehicule/c3'
export const dieselGuide = 'https://afdc.energy.gov/vehicles/how-do-diesel-cars-work'
export const golfHistory = 'https://www.volkswagen-newsroom.com/en/golf-5-20032008-19480'
export const petrolGuide = 'https://afdc.energy.gov/vehicles/how-do-gasoline-cars-work'
