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
  need: number // like gain, but allowing for how little we know about this topic: decides what to practise today
  right: number
  tried: number
}
export type SubjectEst = { subject: string; label: string; score: number; topics: TopicEst[]; answered: number }

export function estimateSubject(pool: Pool, stats: Record<string, Stat> = {}): SubjectEst {
  const topics = pool.topics.filter((t) => t.pct > 0)
  const total = topics.reduce((a, t) => a + t.pct, 0) || 1
  let C = 0
  let N = 0
  // Each topic speaks with at most 3 answers here. Otherwise drilling one topic would make us
  // believe you are also good at topics you have never tried.
  for (const s of Object.values(stats)) {
    const share = s.n > K ? K / s.n : 1
    C += s.c * share
    N += s.n * share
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
      // How low your accuracy could plausibly be. Little evidence means a wide margin, so we check that topic sooner.
      need: 100 * w * Math.max(0, MASTERED - (acc - Math.sqrt((acc * (1 - acc)) / (st.n + K)))),
      right: st.r ?? st.c,
      tried: st.t ?? st.n,
    }
  })
  out.sort((a, b) => b.stake - a.stake)
  return { subject: pool.subject, label: pool.label, score, topics: out, answered: topics.reduce((a, t) => a + (stats[t.name]?.t ?? stats[t.name]?.n ?? 0), 0) }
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

/** The score to aim for: the student's own choice until they pass it, then the next step up. */
export const aimFor = (total: number, chosen?: number) => (chosen && chosen > total ? chosen : nextTarget(total))

const DAY = 864e5
export type Step = { from: number; to: number; topics: TopicEst[] }

/**
 * Spreads the path over the time left before the exam. Topics worth more marks get more days.
 * The last two weeks are kept free for full mock exams.
 */
export function studyPlan(path: TopicEst[], now: number, exam: number): { steps: Step[]; mocksFrom: number } {
  const days = Math.max(0, Math.floor((exam - now) / DAY))
  const study = Math.max(0, days - 14)
  const mocksFrom = now + study * DAY
  if (!path.length || study < 1) return { steps: [], mocksFrom: now }
  // With little time left, several topics share one stretch; a stretch is never shorter than 3 days.
  const slots = Math.max(1, Math.min(path.length, Math.floor(study / 3)))
  const groups: TopicEst[][] = Array.from({ length: slots }, () => [])
  path.forEach((t, i) => groups[Math.floor((i * slots) / path.length)].push(t))
  const worth = groups.map((g) => g.reduce((a, t) => a + t.gain, 0))
  const sum = worth.reduce((a, b) => a + b, 0)
  const spare = study - slots * 3 < 0 ? 0 : study - slots * 3
  let used = 0
  let at = 0
  const steps = groups.map((topics, i) => {
    used += worth[i]
    const end = i === slots - 1 ? study : Math.min(study, (i + 1) * 3 + Math.round((spare * used) / sum))
    const step = { from: now + at * DAY, to: now + (end - 1) * DAY, topics }
    at = end
    return step
  })
  return { steps, mocksFrom }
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

/**
 * "Today's 15 minutes": 10 questions, each given to the topic where it is worth the most marks right now.
 * Ranked by marks still to win, so a topic you have nearly mastered makes room for one we know less about.
 */
export function todaySet(pools: Pool[], subjects: SubjectEst[], seen: Record<string, number>, n = 10): { items: Item[]; focus: TopicEst[] } {
  const focus: TopicEst[] = []
  const items: Item[] = []
  // New questions first. Only when a topic has run out do its old ones come back, the longest unseen first.
  const stock = subjects
    .flatMap((s) => s.topics)
    .map((t) => {
      const qs = shuffle(pools.find((p) => p.subject === t.subject)!.questions.filter((q) => q.topic === t.name && (navigator.onLine || !q.image)))
      return { t, had: t.tried, qs: qs.sort((a, b) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0)) }
    })
  // The tenth question on a topic teaches less than the first, so need is shared over the practice it has already had.
  const worth = (x: { t: TopicEst; had: number }) => x.t.need / (x.had + K)
  while (items.length < n) {
    const left = stock.filter((x) => x.qs.length)
    if (!left.length) break
    const fresh = left.filter((x) => !seen[x.qs[0].id])
    const best = (fresh.length ? fresh : left).reduce((a, x) => (worth(x) > worth(a) ? x : a))
    items.push({ subject: best.t.subject, q: best.qs.shift()! })
    best.had++
    if (!focus.includes(best.t)) focus.push(best.t)
  }
  return { items: shuffle(items), focus }
}

/** Marks for one subject in a mock: right answers scaled to 100, the way JAMB reports them. */
export const scaled = (right: number, asked: number) => (asked ? Math.round((right / asked) * 100) : 0)

/** A mock paper: topics in the same proportion JAMB uses, passages kept together. */
export function mockSet(pool: Pool, size: number, online = true): Item[] {
  const usable = pool.questions.filter((q) => online || !q.image)
  const total = pool.topics.reduce((a, t) => a + t.pct, 0) || 1
  const picked = new Map<string, Q>()
  for (const t of pool.topics) {
    const want = Math.round((t.pct / total) * size)
    for (const q of shuffle(usable.filter((x) => x.topic === t.name)).slice(0, want)) picked.set(q.id, q)
  }
  for (const q of shuffle(usable)) if (picked.size < size) picked.set(q.id, q)
  const qs = shuffle([...picked.values()]).slice(0, size)
  const key = (q: Q) => q.passage || ''
  return qs.sort((a, b) => key(b).localeCompare(key(a))).map((q) => ({ subject: pool.subject, q }))
}

/** Practice on one topic: questions not seen yet first, then the ones seen longest ago. */
export function topicSet(pool: Pool, topic: string, seen: Record<string, number>, n = 5): Item[] {
  return shuffle(pool.questions.filter((q) => q.topic === topic && (navigator.onLine || !q.image)))
    .sort((a, b) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0))
    .slice(0, n)
    .map((q) => ({ subject: pool.subject, q }))
}
