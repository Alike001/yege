// A race is worked out from its code alone. One subject: a to l is the subject, the rest is the seed.
// Mixed: the first two characters say which three subjects join English, the rest is the seed.
// So everyone with the link gets the same questions, and a race can be rebuilt if the cache drops it.
import type { Q } from './_clean.js'

export const RACE_SUBJECTS = [
  'english-language', 'mathematics', 'physics', 'chemistry', 'biology', 'economics', 'government',
  'literature-in-english', 'commerce', 'accounting', 'geography', 'crk',
]
export const RACE_SIZE = 10
export const MAX_PLAYERS = 60

export const ABC = 'abcdefghjkmnpqrstuvwxyz23456789'
const FIRST = 'mnpqrstuvwxyz' // first letters of a mixed race
/** Every way to choose three subjects beside English: 165 of them. */
const TRIOS: string[][] = []
for (let a = 1; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) TRIOS.push([a, b, c].map((i) => RACE_SUBJECTS[i]))

/** The subjects of a race, or null when the code cannot be a race. */
export function subjectsOf(code: string): string[] | null {
  if (!/^[a-np-z][a-hjkmnp-z2-9]{5}$/.test(code)) return null
  const f = FIRST.indexOf(code[0])
  if (f < 0) return [RACE_SUBJECTS[code.charCodeAt(0) - 97]]
  const trio = TRIOS[f * ABC.length + ABC.indexOf(code[1])]
  return trio ? [RACE_SUBJECTS[0], ...trio] : null
}

/** A new code for these subjects. `random` gives n characters of ABC. */
export function codeFor(subjects: string[], random: (n: number) => string) {
  if (subjects.length === 1) return String.fromCharCode(97 + RACE_SUBJECTS.indexOf(subjects[0])) + random(5)
  const want = RACE_SUBJECTS.filter((s, i) => i && subjects.includes(s)).join()
  const i = TRIOS.findIndex((t) => t.join() === want)
  return FIRST[Math.floor(i / ABC.length)] + ABC[i % ABC.length] + random(4)
}

/** The same code always gives the same stream of numbers (mulberry32). */
export function seeded(code: string) {
  let h = 2166136261
  for (const c of code) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type T = { name: string; pct: number }
type Pool = { subject: string; topics: T[]; questions: Q[] }
export type RaceQ = Q & { subject: string }
export const topicKey = (q: { subject: string; topic: string }) => `${q.subject}/${q.topic}`

/** The questions that fit a phone screen, shuffled by the code. */
function fits(questions: Q[], rnd: () => number) {
  const bare = (s: string) => s.replace(/<[^>]+>/g, '').length
  return questions
    .filter((q) => !q.passage && !q.image && bare(q.text) < 220 && q.options.every(([, v]) => bare(v) < 90))
    .sort((a, b) => (a.id < b.id ? -1 : 1)) // the pool's order may change; the race must not
    .map((q) => ({ q, r: rnd() }))
    .sort((a, b) => a.r - b.r)
    .map((x) => x.q)
}

/** Ten questions that fit a phone screen, spread over topics the way JAMB spreads them, but no topic takes more than 4. */
export function raceSet(code: string, pool: { topics: T[]; questions: Q[] }): Q[] {
  const rnd = seeded(code)
  const ok = fits(pool.questions, rnd)
  const total = pool.topics.reduce((a, t) => a + t.pct, 0) || 1
  const out: Q[] = []
  for (const t of [...pool.topics].sort((a, b) => b.pct - a.pct)) {
    const want = Math.min(4, Math.max(1, Math.round((t.pct / total) * RACE_SIZE)), RACE_SIZE - out.length)
    out.push(...ok.filter((q) => q.topic === t.name).slice(0, want))
  }
  for (const q of ok) if (out.length < RACE_SIZE && !out.includes(q)) out.push(q)
  return out.map((q) => ({ q, r: rnd() })).sort((a, b) => a.r - b.r).map((x) => x.q)
}

/** A whole race. Mixed races take 3, 3, 2 and 2 questions, each from a different topic; bigger topics come up more often. */
export function raceQuestions(code: string, pools: Pool[]): RaceQ[] {
  if (pools.length === 1) return raceSet(code, pools[0]).map((q) => ({ ...q, subject: pools[0].subject }))
  return pools.flatMap((p, i) => {
    const rnd = seeded(code + i)
    const ok = fits(p.questions, rnd)
    const left = p.topics.filter((t) => ok.some((q) => q.topic === t.name))
    const out: RaceQ[] = []
    const want = i < 2 ? 3 : 2
    while (out.length < want && left.length) {
      let at = rnd() * left.reduce((a, t) => a + t.pct, 0)
      const k = Math.max(0, left.findIndex((t) => (at -= t.pct) <= 0))
      const [t] = left.splice(k, 1)
      out.push({ ...ok.find((q) => q.topic === t.name)!, subject: p.subject })
    }
    return out
  })
}

/** Keeps letters, digits and spaces from any language. */
export const cleanName = (s: unknown) => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} '’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14)
export const cleanRun = (s: unknown) => (/^[01]{0,10}$/.test(String(s)) ? String(s) : '')
