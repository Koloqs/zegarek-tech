import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { fetchOverpass, isSnapshot } from '../src/parking/overpass.ts'

const target = new URL('../public/parking-data.json', import.meta.url)
const pending = new URL('../public/parking-data.json.tmp', import.meta.url)
const cacheDir = new URL('../.parking-cache/', import.meta.url)
const cache = new URL('parking-data.json', cacheDir)
const cachedOnly = process.argv.includes('--cached-only')
const ci = process.env.GITHUB_ACTIONS === 'true'

async function readSnapshot(path) {
  try {
    const value = JSON.parse(await readFile(path, 'utf8'))
    return isSnapshot(value) ? value : null
  } catch (error) {
    if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error
    return null
  }
}

async function publish(snapshot) {
  await writeFile(pending, `${JSON.stringify(snapshot)}\n`)
  await rename(pending, target)
}

function time(snapshot) {
  return snapshot ? Date.parse(snapshot.osmBase) : -Infinity
}

const bundled = await readSnapshot(target)
const stored = ci ? await readSnapshot(cache) : null
const previous = time(stored) > time(bundled) ? stored : bundled
if (previous && previous !== bundled) await publish(previous)

if (cachedOnly) {
  if (!previous) throw new Error('Brak poprawnego zapisu danych parkingowych')
  console.log(`Korzystam ze stanu bazy OSM z ${previous.osmBase}.`)
} else {
  try {
    const snapshot = await fetchOverpass({ signal: AbortSignal.timeout(110_000) })
    if (previous && (time(snapshot) < time(previous) || (!snapshot.elements.length && previous.elements.length))) {
      throw new Error('Źródło jest starsze od zapisanych danych lub zwróciło niespodziewanie pusty wynik')
    }
    await publish(snapshot)
    if (ci) {
      await mkdir(cacheDir, { recursive: true })
      await writeFile(cache, `${JSON.stringify(snapshot)}\n`)
    }
    console.log(`Pobrano ${snapshot.elements.length} elementów OSM (stan bazy ${snapshot.osmBase}).`)
  } catch (error) {
    if (!previous) throw error
    console.warn(`Zachowano dane z ${previous.osmBase}. ${error.message}`)
  }
}
