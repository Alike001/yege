// The race on the phone: codes, live positions, what the class missed, and the computer buses.
import { cachedPool, getJSON, tidy } from './data.ts'
import { RACE_SIZE, RACE_SUBJECTS, raceSet, seeded, subjectOf } from '../../api/_race.ts'
import type { Q } from './types'

export { RACE_SIZE }
/** r is the run so far, one character per answer: 1 right, 0 wrong. */
export type Player = { k: string; n: string; r: string; bot?: boolean }
export type RaceQs = { subject: string; questions: Q[]; topics: Record<string, string> }
type Reply = { subject: string; me: string; players: Player[] } & Partial<RaceQs>

const ABC = 'abcdefghjkmnpqrstuvwxyz23456789'
const random = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => ABC[x % ABC.length]).join('')
export const newCode = (subject: string) => String.fromCharCode(97 + RACE_SUBJECTS.indexOf(subject)) + random(5)

const kept = (key: string, make: () => string) => {
  const v = localStorage.getItem(key) ?? make()
  localStorage.setItem(key, v)
  return v
}
const deviceId = () => kept('yege:device', () => random(20))

/** My own run is kept on the phone, so closing the page never loses my place. */
export const myRun = (id: string) => localStorage.getItem(`yege:race:${id}`)
export const keepRun = (id: string, r: string) => localStorage.setItem(`yege:race:${id}`, r)

export const sync = (id: string, o: { name?: string; run?: string; withQuestions?: boolean } = {}) =>
  getJSON<Reply>('/api/race', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id, p: deviceId(), n: o.name, r: o.run, q: o.withQuestions ? 1 : undefined }),
  }).then((r) => {
    for (const t in r.topics) r.topics[t] = tidy(r.topics[t])
    return r
  })

export const right = (r: string) => r.split('1').length - 1

/** Two phones can write at the same moment and one can be missed for a few seconds. Never let a bus vanish or roll back. */
export function merge(old: Player[], now: Player[]): Player[] {
  const by = new Map(old.map((p) => [p.k, p]))
  for (const p of now) if (p.r.length >= (by.get(p.k)?.r.length ?? 0)) by.set(p.k, p)
  return [...by.values()]
}

/** Most right answers first. Equal scores keep the order they joined in: speed never decides. */
export const ranked = (players: Player[]) => players.map((p, i) => ({ p, i })).sort((a, b) => right(b.p.r) - right(a.p.r) || a.i - b.i).map((x) => x.p)

export type Missed = { topic: string; missed: number; of: number }
/** For each topic in the race: of the people who met it, how many got at least one wrong. The worst comes first. */
export function classMissed(qs: Pick<Q, 'topic'>[], players: Player[]): Missed[] {
  const people = players.filter((p) => !p.bot)
  return [...new Set(qs.map((q) => q.topic))]
    .map((topic) => {
      const at = qs.flatMap((q, i) => (q.topic === topic ? [i] : []))
      const met = people.filter((p) => at.some((i) => i < p.r.length))
      return { topic, missed: met.filter((p) => at.some((i) => p.r[i] === '0')).length, of: met.length }
    })
    .filter((x) => x.missed)
    .sort((a, b) => b.missed / b.of - a.missed / a.of || b.missed - a.missed)
}

/** The question fewest people got right. */
export function hardest(players: Player[]) {
  const people = players.filter((p) => !p.bot)
  const all = Array.from({ length: RACE_SIZE }, (_, i) => {
    const met = people.filter((p) => i < p.r.length)
    return { i, wrong: met.filter((p) => p.r[i] === '0').length, of: met.length }
  })
  return all.filter((x) => x.wrong).sort((a, b) => b.wrong / b.of - a.wrong / a.of)[0]
}

const BOTS: [string, number, number][] = [['Robot 1', 0.45, 14], ['Robot 2', 0.6, 18], ['Robot 3', 0.75, 23]] // name, how often right, seconds per question
const lastKey = (id: string) => `yege:last-race:${subjectOf(id)}`
export const keepLast = (id: string, r: string) => localStorage.setItem(lastKey(id), r)

/** A race against the computer needs no data once the subject is on the phone. */
export function offlineRace(id: string): RaceQs | null {
  const p = cachedPool(subjectOf(id))
  const questions = p ? raceSet(id, p) : []
  return p && questions.length === RACE_SIZE ? { subject: p.subject, questions, topics: Object.fromEntries(p.topics.map((t) => [t.name, t.label])) } : null
}

/** Computer buses, always labelled, plus your own last run in this subject. They play at a human pace from the moment you start. */
export const bots = (id: string, startedAt: number, now: number, last: string | null): Player[] => [
  ...(last ? [{ k: 'last', n: 'Last time', bot: true, r: last.slice(0, startedAt ? Math.floor((now - startedAt) / 16000) : 0) }] : []),
  ...BOTS.map(([n, skill, pace], b) => {
    const rnd = seeded(id + b)
    const answered = startedAt ? Math.min(RACE_SIZE, Math.floor((now - startedAt) / 1000 / pace)) : 0
    return { k: `bot${b}`, n, bot: true, r: Array.from({ length: RACE_SIZE }, () => (rnd() < skill ? '1' : '0')).slice(0, answered).join('') }
  }),
]
export const lastRun = (id: string) => localStorage.getItem(lastKey(id))
