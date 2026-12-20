import { useEffect, useState } from 'react'
import { isSnapshot } from './overpass.ts'
import type { Snapshot } from './overpass.ts'

const key = 'zegarek.tech/parking-snapshot/v1'

function readStored() {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    return isSnapshot(value) ? value : null
  } catch {
    return null
  }
}

function store(snapshot: Snapshot) {
  try { localStorage.setItem(key, JSON.stringify(snapshot)) } catch { /* Storage is optional. */ }
}

export function useSnapshot() {
  const [snapshot, setSnapshot] = useState(readStored)
  const [attempt, setAttempt] = useState(0)
  const [request, setRequest] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      if (controller.signal.aborted) return
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}parking-data.json`, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]),
          cache: attempt ? 'reload' : 'default',
        })
        if (!response.ok) throw new Error('Dane niedostępne')
        const value: unknown = await response.json()
        if (!isSnapshot(value)) throw new Error('Dane niekompletne')
        if (controller.signal.aborted) return
        const cached = readStored()
        if (cached && Date.parse(cached.osmBase) > Date.parse(value.osmBase)) {
          setSnapshot(cached)
          setRequest('error')
          return
        }
        store(value)
        setSnapshot(value)
        setRequest('ready')
      } catch {
        if (!controller.signal.aborted) setRequest('error')
      }
    }
    queueMicrotask(() => { void load() })
    return () => controller.abort()
  }, [attempt])

  function reload() {
    setRequest('loading')
    setAttempt(value => value + 1)
  }

  return { snapshot, request, reload }
}
