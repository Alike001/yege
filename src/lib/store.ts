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
  wrong: {},
  hidden: {},
  mocks: [],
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

const FADE = 0.92 // each new answer on a topic makes the older ones count a little less
const REPEAT = 3 * 864e5 // a question seen in the last 3 days is memory, not knowledge: it does not move the score
export const FIXED_AFTER = 2 // right answers before a correction is closed

let before: Save | null = null

/** Record one answer: the topic's stats, when it was seen, and the corrections list. */
export function record(a: Answer) {
  before = state
  set((s) => next(s, a, Date.now()))
}

export function next(s: Save, a: Answer, now: number): Partial<Save> {
  const wrong = { ...s.wrong }
  if (!a.correct) wrong[a.id] = { s: a.subject, ok: 0 }
  else if (wrong[a.id]) {
    const ok = wrong[a.id].ok + 1
    if (ok >= FIXED_AFTER) delete wrong[a.id]
    else wrong[a.id] = { ...wrong[a.id], ok }
  }
  const seen = { ...s.seen, [a.id]: now }
  if (now - (s.seen[a.id] ?? 0) < REPEAT) return { wrong, seen }
  const subj = { ...(s.stats[a.subject] || {}) }
  const t = subj[a.topic] || { c: 0, n: 0 }
  const hit = a.correct ? 1 : 0
  subj[a.topic] = { c: t.c * FADE + hit, n: t.n * FADE + 1, r: (t.r ?? Math.round(t.c)) + hit, t: (t.t ?? Math.round(t.n)) + 1 }
  return { stats: { ...s.stats, [a.subject]: subj }, seen, wrong }
}

/** "This question is bad": take back the last answer and never show the question again. */
export function reject(id: string) {
  const b = before
  before = null
  set((s) => {
    const wrong = { ...(b?.wrong ?? s.wrong) }
    delete wrong[id]
    return { stats: b?.stats ?? s.stats, wrong, hidden: { ...s.hidden, [id]: 1 } }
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
