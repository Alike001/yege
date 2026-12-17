// A race is worked out from its code alone: the first letter is the subject, the rest is the seed.
// So everyone with the link gets the same questions, and a race can be rebuilt if the cache drops it.
import type { Q } from './_clean.js'

export const RACE_SUBJECTS = [
  'english-language', 'mathematics', 'physics', 'chemistry', 'biology', 'economics', 'government',
  'literature-in-english', 'commerce', 'accounting', 'geography', 'crk',
]
export const CODE = /^[a-l][a-hjkmnp-z2-9]{5}$/
export const RACE_SIZE = 10
export const MAX_PLAYERS = 60

export const subjectOf = (code: string) => RACE_SUBJECTS[code.charCodeAt(0) - 97]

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

/** Ten questions that fit a phone screen, spread over topics the way JAMB spreads them, but no topic takes more than 4. */
export function raceSet(code: string, pool: { topics: T[]; questions: Q[] }): Q[] {
  const rnd = seeded(code)
  const bare = (s: string) => s.replace(/<[^>]+>/g, '').length
  const ok = pool.questions
    .filter((q) => !q.passage && !q.image && bare(q.text) < 220 && q.options.every(([, v]) => bare(v) < 90))
    .sort((a, b) => (a.id < b.id ? -1 : 1)) // the pool's order may change; the race must not
    .map((q) => ({ q, r: rnd() }))
    .sort((a, b) => a.r - b.r)
    .map((x) => x.q)
  const total = pool.topics.reduce((a, t) => a + t.pct, 0) || 1
  const out: Q[] = []
  for (const t of [...pool.topics].sort((a, b) => b.pct - a.pct)) {
    const want = Math.min(4, Math.max(1, Math.round((t.pct / total) * RACE_SIZE)), RACE_SIZE - out.length)
    out.push(...ok.filter((q) => q.topic === t.name).slice(0, want))
  }
  for (const q of ok) if (out.length < RACE_SIZE && !out.includes(q)) out.push(q)
  return out.map((q) => ({ q, r: rnd() })).sort((a, b) => a.r - b.r).map((x) => x.q)
}

/** Keeps letters, digits and spaces from any language. */
export const cleanName = (s: unknown) => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} '’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14)
export const cleanRun = (s: unknown) => (/^[01]{0,10}$/.test(String(s)) ? String(s) : '')
