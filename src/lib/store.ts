import { useSyncExternalStore } from 'react'
import type { Answer, Save } from './types'

const KEY = 'yege:v1'
const fresh = (): Save => ({
  v: 1,
  name: '',
  subjects: [],
  lang: 'en',
  stats: {},
  seen: {},
  history: [],
  checked: false,
  streak: { last: '', days: 0 },
})

let state: Save = load()
const subs = new Set<() => void>()

function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (s?.v === 1) return { ...fresh(), ...s }
  } catch {}
  return fresh()
}

export function get() {
  return state
}
export function set(patch: Partial<Save> | ((s: Save) => Partial<Save>)) {
  const p = typeof patch === 'function' ? patch(state) : patch
  state = { ...state, ...p }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {}
  subs.forEach((f) => f())
}
export function useSave() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => state,
  )
}
export function reset() {
  localStorage.removeItem(KEY)
  state = fresh()
  subs.forEach((f) => f())
}

/** Record one answer into the per-topic stats. */
export function record(a: Answer) {
  set((s) => {
    const subj = { ...(s.stats[a.subject] || {}) }
    const t = subj[a.topic] || { c: 0, n: 0 }
    subj[a.topic] = { c: t.c + (a.correct ? 1 : 0), n: t.n + 1 }
    return { stats: { ...s.stats, [a.subject]: subj }, seen: { ...s.seen, [a.id]: 1 } }
  })
}

const today = () => new Date().toISOString().slice(0, 10)
export function tickStreak() {
  set((s) => {
    const t = today()
    if (s.streak.last === t) return {}
    const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
    return { streak: { last: t, days: s.streak.last === y ? s.streak.days + 1 : 1 } }
  })
}
