// The race on the phone: codes, live positions, what the class missed, and the computer buses.
import { cachedPool, getJSON, loadPool, tidy } from './data.ts'
import { ABC, codeFor, RACE_SIZE, raceQuestions, seeded, subjectsOf, topicKey, type RaceQ } from '../../api/_race.ts'
import { label } from './subjects.ts'
import type { Q } from './types'

export { RACE_SIZE, subjectsOf, topicKey }
/** r is the run so far, one character per answer: 1 right, 0 wrong. */
export type Player = { k: string; n: string; r: string; bot?: boolean }
export type RaceQs = { subjects: string[]; questions: RaceQ[]; topics: Record<string, string> } // topics: 'physics/waves' to its name
type Reply = { subjects: string[]; me: string; players: Player[] } & Partial<RaceQs>

const random = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => ABC[x % ABC.length]).join('')
export const newCode = (subjects: string[]) => codeFor(subjects, random)
/** "Physics", or "English, Mathematics, Physics and Chemistry" for a mixed race. */
export const named = (subjects: string[]) => subjects.map(label).join(', ').replace(/, ([^,]+)$/, ' and $1')

const kept = (key: string, make: () => string) => {
  const v = localStorage.getItem(key) ?? make()
  localStorage.setItem(key, v)
  return v
}
const deviceId = () => kept('yege:device', () => random(20))

/** My own run is kept on the phone, so closing the page never loses my place. */
const RUN = 'yege:race:'
export const myRun = (id: string) => localStorage.getItem(RUN + id)
export function keepRun(id: string, r: string, pc?: boolean) {
  localStorage.setItem(RUN + id, r)
  const m = about()
  localStorage.setItem(ABOUT, JSON.stringify({ ...m, [id]: { at: Date.now(), pc: pc ?? m[id]?.pc } }))
}
/** When I first answered in a race: robots drive from then. */
export const startedAt = (id: string) => about()[id]?.t0 ?? 0
export const keepStart = (id: string) => {
  const m = about()
  localStorage.setItem(ABOUT, JSON.stringify({ ...m, [id]: { ...(m[id] ?? { at: Date.now() }), t0: Date.now() } }))
}

const ABOUT = 'yege:races'
const DAYS3 = 3 * 864e5
type About = Record<string, { at: number; pc?: boolean; t0?: number }>
const about = (): About => {
  try {
    return JSON.parse(localStorage.getItem(ABOUT) || '{}')
  } catch {
    return {}
  }
}

/** Take a race off this phone's list. Classmates can still finish it; it is only gone from here. */
export function forgetRace(id: string) {
  localStorage.removeItem(RUN + id)
  const m = about()
  delete m[id]
  localStorage.setItem(ABOUT, JSON.stringify(m))
}

export type Mine = { id: string; r: string; pc?: boolean; at: number }
/** The races on this phone, newest first. Like the server, the phone forgets them after 3 days. */
export function myRaces(now = Date.now()): Mine[] {
  const m = about()
  const ids = Object.keys(localStorage).filter((k) => k.startsWith(RUN)).map((k) => k.slice(RUN.length))
  for (const id of ids) {
    m[id] ??= { at: now } // raced before the phone kept dates
    if (now - m[id].at < DAYS3 && subjectsOf(id)) continue
    localStorage.removeItem(RUN + id)
    delete m[id]
  }
  localStorage.setItem(ABOUT, JSON.stringify(m))
  return ids.filter((id) => m[id]).map((id) => ({ id, r: myRun(id)!, pc: m[id].pc, at: m[id].at })).sort((a, b) => b.at - a.at)
}

// Answering questions is its own page, so the Back button returns to the race instead of leaving it.
let pushed = false
export const drivePath = (id: string, pc: boolean) => `#/race/${id}${pc ? '/pc' : ''}/go`
export const startDriving = (id: string, pc: boolean) => {
  pushed = true
  location.hash = drivePath(id, pc)
}
export const stopDriving = () => {
  if (pushed) history.back()
  else location.replace(location.hash.replace(/\/go$/, ''))
  pushed = false
}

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
const lastKey = (id: string) => `yege:last-race:${subjectsOf(id)}`
export const keepLast = (id: string, r: string) => localStorage.setItem(lastKey(id), r)

/** A race against the computer. Uses the saved subject when there is no connection. */
export async function robotRace(id: string): Promise<RaceQs> {
  const subjects = subjectsOf(id)!
  const pools = await Promise.all(subjects.map((s) => cachedPool(s) ?? loadPool(s)))
  return { subjects, questions: raceQuestions(id, pools), topics: Object.fromEntries(pools.flatMap((p) => p.topics.map((t) => [topicKey({ subject: p.subject, topic: t.name }), t.label]))) }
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
