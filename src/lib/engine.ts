// The Yege engine. Deterministic and explainable, no AI:
//   marks at stake (topic) = 100 x JAMB weight of topic x (1 - your accuracy on it)
// JAMB weight = share of that topic in real JAMB papers (ALOC benchmarks).
// Accuracy is shrunk toward your subject average until you have answered enough on that topic.
import type { Pool, Q, Stat } from './types'

const GUESS = 0.25 // four options: pure guessing already earns this
const PRIOR = 0.45 // national average: ~half of candidates land at 160-199 of 400
const K = 3 // how many answers before a topic stands on its own
const KS = 4 // same for a whole subject, so 3 unlucky answers cannot sink the score
export const MASTERED = 0.85

export type TopicEst = {
  subject: string
  name: string
  label: string
  pct: number
  trend?: string
  acc: number
  stake: number // marks you are losing on this topic (out of 100 for the subject)
  gain: number // marks you win by reaching MASTERED
  c: number
  n: number
}
export type SubjectEst = { subject: string; label: string; score: number; topics: TopicEst[]; answered: number }

export function estimateSubject(pool: Pool, stats: Record<string, Stat> = {}): SubjectEst {
  const topics = pool.topics.filter((t) => t.pct > 0)
  const total = topics.reduce((a, t) => a + t.pct, 0) || 1
  let C = 0
  let N = 0
  for (const s of Object.values(stats)) {
    C += s.c
    N += s.n
  }
  const pS = (C + PRIOR * KS) / (N + KS)
  let score = 0
  const out: TopicEst[] = topics.map((t) => {
    const w = t.pct / total
    const st = stats[t.name] || { c: 0, n: 0 }
    const acc = Math.max(GUESS, (st.c + K * pS) / (st.n + K))
    score += 100 * w * acc
    return {
      subject: pool.subject,
      name: t.name,
      label: t.label,
      pct: Math.round((t.pct / total) * 1000) / 10,
      trend: t.trend,
      acc,
      stake: 100 * w * (1 - acc),
      gain: 100 * w * Math.max(0, MASTERED - acc),
      c: st.c,
      n: st.n,
    }
  })
  out.sort((a, b) => b.stake - a.stake)
  return { subject: pool.subject, label: pool.label, score, topics: out, answered: N }
}

export function estimateAll(pools: Pool[], stats: Record<string, Record<string, Stat>>) {
  const subjects = pools.map((p) => estimateSubject(p, stats[p.subject]))
  const total = subjects.reduce((a, s) => a + s.score, 0)
  return { subjects, total: Math.round(total) }
}

/** Next milestone the student can aim for: 200 (most cut-offs), then 250, then 300. */
export const nextTarget = (total: number) => (total < 200 ? 200 : total < 250 ? 250 : total < 300 ? 300 : 350)

/** Smallest list of topics that, once fixed, carries you to the target. */
export function pathTo(target: number, subjects: SubjectEst[], total: number) {
  const all = subjects.flatMap((s) => s.topics).filter((t) => t.gain >= 0.5)
  all.sort((a, b) => b.gain - a.gain)
  const path: TopicEst[] = []
  let sum = total
  for (const t of all) {
    if (sum >= target) break
    path.push(t)
    sum += t.gain
  }
  return { path, reaches: Math.round(sum), reachable: sum >= target }
}

const shuffle = <T,>(a: T[]) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

export type Item = { subject: string; q: Q }

/** "Find my marks": 3 questions per subject, one from each of its 3 heaviest topics. */
export function checkSet(pools: Pool[], per = 3): Item[] {
  const items: Item[] = []
  for (const p of pools) {
    const byTopic = [...p.topics].sort((a, b) => b.pct - a.pct)
    const picked = new Set<string>()
    for (const t of byTopic) {
      if (picked.size >= per) break
      const q = shuffle(p.questions.filter((q) => q.topic === t.name && !q.passage))[0]
      if (q) {
        picked.add(q.id)
        items.push({ subject: p.subject, q })
      }
    }
    for (const q of shuffle(p.questions.filter((q) => !picked.has(q.id) && !q.passage))) {
      if (picked.size >= per) break
      picked.add(q.id)
      items.push({ subject: p.subject, q })
    }
  }
  return items
}

/** "Today's 15 minutes": 10 questions from the topics costing you the most marks. */
export function todaySet(pools: Pool[], subjects: SubjectEst[], seen: Record<string, 1>, n = 10): { items: Item[]; focus: TopicEst[] } {
  const ranked = subjects.flatMap((s) => s.topics).sort((a, b) => b.stake - a.stake)
  const focus: TopicEst[] = []
  const items: Item[] = []
  const used = new Set<string>()
  for (const t of ranked) {
    if (items.length >= n) break
    const pool = pools.find((p) => p.subject === t.subject)!
    const qs = pool.questions.filter((q) => q.topic === t.name && !used.has(q.id) && (navigator.onLine || !q.image))
    const fresh = shuffle(qs.filter((q) => !seen[q.id]))
    const pick = [...fresh, ...shuffle(qs.filter((q) => seen[q.id]))].slice(0, Math.min(4, n - items.length))
    if (!pick.length) continue
    focus.push(t)
    pick.forEach((q) => (used.add(q.id), items.push({ subject: t.subject, q })))
  }
  return { items: shuffle(items), focus }
}
