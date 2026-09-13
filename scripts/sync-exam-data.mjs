import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const sourceUrl = 'https://speed.zgora.pl/sulechow/egzamin_word.php'
const outputPath = resolve('public/exam-data.json')
const now = new Date().toISOString()

function decodeHtml(value) {
  return value.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ').replace(/&oacute;|&#243;/gi, 'ó').replace(/&aogon;|&#261;/gi, 'ą').replace(/&eogon;|&#281;/gi, 'ę').replace(/&lstrok;|&#322;/gi, 'ł').replace(/&sacute;|&#347;/gi, 'ś').replace(/&zacute;|&#378;/gi, 'ź').replace(/&zdot;|&#380;/gi, 'ż').replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim()
}

function isoDateFrom(text) {
  const match = text.match(/\b(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?\b/)
  if (!match) return null
  const year = match[3] ? Number(match[3].length === 2 ? `20${match[3]}` : match[3]) : new Date().getFullYear()
  return `${year}-${String(match[2]).padStart(2, '0')}-${String(match[1]).padStart(2, '0')}`
}

function parseRows(html) {
  const rows = [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
  return rows.map((row) => {
    const cells = [...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) => decodeHtml(cell[1]))
    const text = cells.join(' · ')
    const date = isoDateFrom(text)
    const practical = text.match(/\bP\s*:\s*(\d+|[-–])/i)?.[1] ?? null
    const theory = text.match(/\bT\s*:\s*(\d+|[-–])/i)?.[1] ?? null
    if (!date && practical === null && theory === null) return null
    return { date, dateLabel: date ? new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${date}T12:00:00`)) : 'Termin bez daty', practical: practical && /^\d+$/.test(practical) ? Number(practical) : null, theory: theory && /^\d+$/.test(theory) ? Number(theory) : null, note: cells.slice(1).join(' · ') || text }
  }).filter(Boolean).filter((row, index, list) => list.findIndex((item) => item.date === row.date && item.note === row.note) === index)
}

async function readExisting() {
  try { return JSON.parse(await readFile(outputPath, 'utf8')) } catch { return null }
}

async function main() {
  const previous = await readExisting()
  try {
    const response = await fetch(sourceUrl, { headers: { 'User-Agent': 'zegarek.tech public availability reader' } })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const slots = parseRows(await response.text()).sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'))
    const data = { source: 'SPEED Zielona Góra', sourceUrl, checkedAt: now, sourceUpdatedAt: null, status: slots.length ? 'ok' : 'no-data', slots, notice: slots.length ? 'Dane orientacyjne z publicznej strony SPEED.' : 'Źródło nie publikuje teraz odczytywalnych terminów.' }
    await writeFile(outputPath, `${JSON.stringify(data, null, 2)}\n`)
  } catch (error) {
    const data = previous ?? { source: 'SPEED Zielona Góra', sourceUrl, checkedAt: now, sourceUpdatedAt: null, status: 'unavailable', slots: [], notice: 'Nie udało się odświeżyć publicznego źródła.' }
    data.checkedAt = now
    data.status = data.slots?.length ? 'stale' : 'unavailable'
    data.notice = `Źródło chwilowo niedostępne${error instanceof Error ? ` (${error.message})` : ''}.`
    await writeFile(outputPath, `${JSON.stringify(data, null, 2)}\n`)
  }
}

await main()
