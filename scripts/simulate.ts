// Does Yege's order beat other ways of spending the same practice? Run with: pnpm simulate
//
// This is a SIMULATION with made-up students, not evidence from real ones. What is real: JAMB topic weights and
// the app's own engine, which sees only right/wrong answers. What is assumed: how strong each student is per
// topic, and how fast practice helps (each question closes 2%, 5% or 10% of the gap to 90%). All methods learn at the same speed.
import { estimateAll, todaySet } from '../src/lib/engine.ts'
import { EXAMPLE_POOLS } from '../src/lib/example.ts'
import type { Pool, Stat } from '../src/lib/types.ts'

const STUDENTS = 2000
const DAYS = 30
const PER_DAY = 10
const SPEEDS: [string, number][] = [['slow learners', 0.02], ['average', 0.05], ['fast learners', 0.1]]
let LEARN = 0
const CEILING = 0.9

let seed = 2027
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
Math.random = rnd // the engine shuffles; make every run repeatable

const pools: Pool[] = EXAMPLE_POOLS.map((p) => ({
  ...p,
  questions: p.topics.flatMap((t) => Array.from({ length: 12 }, (_, i) => ({ id: `${p.subject}/${t.name}/${i}`, text: '', options: [], answer: 'A', year: 0, topic: t.name }))),
}))
type Skill = Record<string, number>
const keys = pools.flatMap((p) => p.topics.map((t) => ({ k: `${p.subject}/${t.name}`, subject: p.subject, topic: t.name, w: t.pct / p.topics.reduce((a, x) => a + x.pct, 0) })))
const truth = (s: Skill) => keys.reduce((a, x) => a + 100 * x.w * s[x.k], 0)
const byWeight = () => {
  let r = rnd() * pools.length
  for (const x of keys) if ((r -= x.w) <= 0) return x
  return keys.at(-1)!
}

function run(start: Skill, how: 'yege' | 'random' | 'even' | 'perfect') {
  const skill = { ...start }
  const stats: Record<string, Record<string, Stat>> = {}
  let n = 0
  const answer = (x: { k: string; subject: string; topic: string }) => {
    const subj = (stats[x.subject] ??= {})
    const st = subj[x.topic] ?? { c: 0, n: 0 }
    subj[x.topic] = { c: st.c * 0.92 + (rnd() < skill[x.k] ? 1 : 0), n: st.n * 0.92 + 1 }
    skill[x.k] += LEARN * Math.max(0, CEILING - skill[x.k])
  }
  for (let d = 0; d < DAYS; d++) {
    if (how === 'yege') {
      const { items } = todaySet(pools, estimateAll(pools, stats).subjects, {}, PER_DAY)
      for (const { subject, q } of items) answer({ k: `${subject}/${q.topic}`, subject, topic: q.topic })
    } else if (how === 'perfect') {
      // Knows every true skill: the best any ordering could do here.
      for (let i = 0; i < PER_DAY; i++) answer(keys.reduce((a, x) => (x.w * (CEILING - skill[x.k]) > a.w * (CEILING - skill[a.k]) ? x : a)))
    } else for (let i = 0; i < PER_DAY; i++) answer(how === 'random' ? byWeight() : keys[n++ % keys.length])
  }
  return truth(skill) - truth(start)
}

const HOW = ['yege', 'random', 'even', 'perfect'] as const
console.log(`SIMULATED students, ${STUDENTS} per row, ${DAYS} days, ${PER_DAY} questions a day. Average marks gained out of 400:\n`)
console.log('                 Yege   random questions   every topic equally   best possible   Yege beats random for')
for (const [name, speed] of SPEEDS) {
  LEARN = speed
  const sum = { yege: 0, random: 0, even: 0, perfect: 0 }
  let wins = 0
  for (let i = 0; i < STUDENTS; i++) {
    const level = 0.35 + rnd() * 0.25
    const start: Skill = Object.fromEntries(keys.map((x) => [x.k, Math.min(0.9, Math.max(0.25, level + (rnd() - 0.5) * 0.5))]))
    const g = Object.fromEntries(HOW.map((h) => [h, run(start, h)])) as Record<(typeof HOW)[number], number>
    for (const h of HOW) sum[h] += g[h] / STUDENTS
    if (g.yege > g.random) wins++
  }
  const f = (x: number, w: number) => `+${x.toFixed(0)}`.padStart(w)
  console.log(name.padEnd(15) + f(sum.yege, 6) + f(sum.random, 19) + f(sum.even, 22) + f(sum.perfect, 16) + `${((wins / STUDENTS) * 100).toFixed(0)}%`.padStart(24))
}
