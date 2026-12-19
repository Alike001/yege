import { fixText } from '../src/lib/text.ts'
import { broken } from '../api/_broken.ts'
import { cleanName, codeFor, RACE_SUBJECTS, raceQuestions, raceSet, subjectsOf } from '../api/_race.ts'
import { classMissed, merge } from '../src/lib/race.ts'
import { behind, CROWD, ofHundred } from '../src/lib/crowd.ts'
import { LESSONS } from '../src/lib/lessons.ts'
// Run with: pnpm test
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { aimFor, estimateAll, mockSet, nextTarget, pathTo, scaled, studyPlan, todaySet } from '../src/lib/engine.ts'
import { EXAMPLE_POOLS, EXAMPLE_STATS } from '../src/lib/example.ts'
import { FIXED_AFTER, get, next } from '../src/lib/store.ts'
import { normalize } from '../api/_clean.ts'
import type { Pool, Save } from '../src/lib/types.ts'

const DAY = 864e5
const withQuestions = (per: number): Pool[] =>
  EXAMPLE_POOLS.map((p) => ({
    ...p,
    questions: p.topics.flatMap((t) =>
      Array.from({ length: per }, (_, i) => ({ id: `${p.subject}/${t.name}/${i}`, text: 'q', options: [['A', '1'], ['B', '2']] as [string, string][], answer: 'A', year: 2020, topic: t.name })),
    ),
  }))
const all = (c: number, n: number) => Object.fromEntries(EXAMPLE_POOLS.map((p) => [p.subject, Object.fromEntries(p.topics.map((t) => [t.name, { c, n }]))]))

test('a score is always between guessing and full marks', () => {
  assert.ok(estimateAll(EXAMPLE_POOLS, all(0, 50)).total >= 100)
  assert.ok(estimateAll(EXAMPLE_POOLS, all(50, 50)).total <= 400)
  assert.ok(estimateAll(EXAMPLE_POOLS, all(50, 50)).total > 370)
})

test('with no answers it starts near the national middle, not at zero', () => {
  assert.equal(estimateAll(EXAMPLE_POOLS, {}).total, 180)
})

test('more right answers never lower the score', () => {
  let last = 0
  for (let c = 0; c <= 10; c++) {
    const { total } = estimateAll(EXAMPLE_POOLS, all(c, 10))
    assert.ok(total >= last)
    last = total
  }
})

test('a right answer on a big topic is worth more than on a small one', () => {
  const gain = (topic: string) => estimateAll(EXAMPLE_POOLS, { mathematics: { [topic]: { c: 5, n: 5 } } }).subjects[1].topics.find((t) => t.name === topic)!
  assert.ok(gain('algebra').pct > gain('trigonometry').pct * 5)
})

test('drilling one topic does not make us believe you know topics you never tried', () => {
  const trig = (n: number) => estimateAll(EXAMPLE_POOLS, { mathematics: { algebra: { c: n, n }, geometry: { c: 1, n: 3 } } }).subjects[1].topics.find((t) => t.name === 'trigonometry')!.acc
  assert.equal(trig(30), trig(3))
})

test('practice spreads out: a topic drilled many times makes room for others', () => {
  const pools = withQuestions(20)
  const stats = { mathematics: { algebra: { c: 5, n: 12, r: 20, t: 60 } } }
  const { items } = todaySet(pools, estimateAll(pools, stats).subjects, {})
  assert.ok(items.filter((x) => x.q.topic === 'algebra').length <= 1)
  assert.ok(new Set(items.map((x) => x.q.topic)).size >= 4)
})

test('the path is sorted by marks and reaches the target', () => {
  const { subjects, total } = estimateAll(EXAMPLE_POOLS, EXAMPLE_STATS)
  const { path, reaches, reachable } = pathTo(250, subjects, total)
  assert.ok(reachable && reaches >= 250)
  path.slice(1).forEach((t, i) => assert.ok(path[i].gain >= t.gain))
  assert.ok(pathTo(250, subjects, total).path.length >= pathTo(200, subjects, total).path.length)
})

test('the target moves up once it is passed', () => {
  assert.equal(nextTarget(187), 200)
  assert.equal(aimFor(187, 300), 300)
  assert.equal(aimFor(210, 200), 250)
})

test('the study plan fills the time, in order, and leaves two weeks for mocks', () => {
  const { subjects, total } = estimateAll(EXAMPLE_POOLS, EXAMPLE_STATS)
  const { path } = pathTo(300, subjects, total)
  for (const days of [15, 16, 20, 30, 88, 200]) {
    const { steps, mocksFrom } = studyPlan(path, 0, days * DAY)
    assert.equal(mocksFrom, (days - 14) * DAY)
    assert.deepEqual(steps.flatMap((s) => s.topics.map((t) => t.name)), path.map((t) => t.name))
    assert.equal(steps[0].from, 0)
    assert.equal(steps.at(-1)!.to, mocksFrom - DAY)
    steps.forEach((s, i) => {
      assert.ok(s.to >= s.from, `step ${i} of ${days} days runs backwards`)
      if (i) assert.equal(s.from, steps[i - 1].to + DAY)
    })
  }
  assert.deepEqual(studyPlan(path, 0, 10 * DAY).steps, [])
})

test('today is 10 new questions on the heaviest topics', () => {
  const pools = withQuestions(20)
  const { subjects } = estimateAll(pools, EXAMPLE_STATS)
  const { items } = todaySet(pools, subjects, {})
  assert.equal(items.length, 10)
  assert.equal(new Set(items.map((x) => x.q.id)).size, 10)
  const seen = Object.fromEntries(items.map((x) => [x.q.id, 1]))
  assert.ok(todaySet(pools, subjects, seen).items.every((x) => !seen[x.q.id]))
})

test('when new questions run out, old ones come back instead of an empty day', () => {
  const pools = withQuestions(1)
  const { subjects } = estimateAll(pools, EXAMPLE_STATS)
  const seen = Object.fromEntries(pools.flatMap((p) => p.questions.map((q) => [q.id, 1])))
  assert.equal(todaySet(pools, subjects, seen).items.length, 10)
})

test('a mock paper has the right size, no repeats, and JAMB’s topic mix', () => {
  const [, maths] = withQuestions(40)
  const items = mockSet(maths, 40)
  assert.equal(items.length, 40)
  assert.equal(new Set(items.map((x) => x.q.id)).size, 40)
  const n = (t: string) => items.filter((x) => x.q.topic === t).length
  assert.ok(n('algebra') > n('trigonometry'))
  assert.equal(scaled(20, 40), 50)
  assert.equal(scaled(0, 0), 0)
})

const blank = (): Save => structuredClone(get())
const ans = (correct: boolean, id = 'q1') => ({ id, subject: 'mathematics', topic: 'algebra', picked: 'A', correct })

test('a missed question stays in corrections until it is right twice', () => {
  let s = { ...blank(), ...next(blank(), ans(false), 10 * DAY) } as Save
  assert.ok(s.wrong.q1)
  for (let i = 1; i <= FIXED_AFTER; i++) s = { ...s, ...next(s, ans(true), (10 + i) * DAY) } as Save
  assert.equal(s.wrong.q1, undefined)
})

test('repeating a question within 3 days does not move the score', () => {
  const s = { ...blank(), ...next(blank(), ans(false), 10 * DAY) } as Save
  assert.equal(next(s, ans(true), 11 * DAY).stats, undefined)
  assert.ok(next(s, ans(true), 14 * DAY).stats)
})

test('recent answers count more than old ones', () => {
  let a = blank()
  let b = blank()
  for (let i = 0; i < 10; i++) {
    a = { ...a, ...next(a, ans(i >= 5, `a${i}`), 10 * DAY) } as Save // got better
    b = { ...b, ...next(b, ans(i < 5, `b${i}`), 10 * DAY) } as Save // got worse
  }
  const acc = (s: Save) => s.stats.mathematics.algebra.c / s.stats.mathematics.algebra.n
  assert.ok(acc(a) > acc(b))
  assert.equal(a.stats.mathematics.algebra.t, 10)
})

const raw = (x: object) => normalize({ id: 'x', text: 'What is 2 + 2?', options: { a: '3', b: '4' }, correctAnswer: 'b', year: 2020, ...x } as any)

test('questions nobody could answer fairly are dropped', () => {
  assert.equal(raw({})!.answer, 'B')
  assert.equal(raw({ correctAnswer: 'e' }), null, 'answer is not an option')
  assert.equal(raw({ options: { a: 'CO', b: 'CO' } }), null, 'two identical options')
  assert.equal(raw({ text: 'In the diagram above, find x.' }), null, 'missing diagram')
  assert.equal(raw({ imageUrl: 'Q5_Graph.png' }), null, 'diagram is a file name, not a link')
  assert.equal(raw({ text: 'Who was Aliya?', section: 'This question is based on Bolaji Abdullahi\'s Sweet Sixteen' }), null, 'old novel')
  assert.equal(raw({ text: 'choose the most appropriate option nearest in meaning to the word(s) underlined.' }), null, 'instruction only')
})

test('the crowd adds up to JAMB’s published UTME 2025 totals', () => {
  assert.equal(Math.round(behind(400)), CROWD)
  assert.equal(Math.round(CROWD - behind(200)), 565_988)
  assert.equal(Math.round(CROWD - behind(250)), 117_373)
  assert.equal(Math.round(CROWD - behind(300)), 17_025)
  assert.equal(ofHundred(400), 99)
  for (let x = 1; x <= 400; x++) assert.ok(behind(x) >= behind(x - 1))
})

test('every lesson belongs to a real topic and ends with an answer', () => {
  for (const topics of Object.values(LESSONS))
    for (const l of Object.values(topics)) assert.ok(l.steps.length >= 2 && l.answer && l.trap && l.board)
})

// ---- race ----
const racePool = () => withQuestions(12)[1]
test('a race code always gives the same ten questions, whatever order the pool is in', () => {
  const p = racePool()
  const a = raceSet('babcde', p).map((q) => q.id)
  assert.equal(new Set(a).size, 10)
  assert.deepEqual(raceSet('babcde', { ...p, questions: [...p.questions].reverse() }).map((q) => q.id), a)
  assert.notDeepEqual(raceSet('bzzzzz', p).map((q) => q.id), a)
})
test('no topic takes more than four race questions', () => {
  const n: Record<string, number> = {}
  for (const q of raceSet('babcde', racePool())) n[q.topic] = (n[q.topic] ?? 0) + 1
  assert.ok(Math.max(...Object.values(n)) <= 4)
})
test('a bus never vanishes or rolls back when two phones write together', () => {
  const old = [{ k: 'a', n: 'Ada', r: '110' }, { k: 'b', n: 'Musa', r: '1' }]
  const now = merge(old, [{ k: 'a', n: 'Ada', r: '11' }, { k: 'c', n: 'Tolu', r: '' }])
  assert.deepEqual(now.map((p) => [p.k, p.r]), [['a', '110'], ['b', '1'], ['c', '']])
})
test('the class result counts people who met a topic, never robots', () => {
  const qs = [{ topic: 'waves' }, { topic: 'heat' }, { topic: 'waves' }]
  const m = classMissed(qs, [{ k: 'a', n: 'A', r: '110' }, { k: 'b', n: 'B', r: '101' }, { k: 'c', n: 'C', r: '1' }, { k: 'r', n: 'Robot', r: '000', bot: true }])
  assert.deepEqual(m, [{ topic: 'heat', missed: 1, of: 2 }, { topic: 'waves', missed: 1, of: 3 }])
})
test('names keep Nigerian letters and lose markup', () => {
  assert.equal(cleanName('  Ṣadé <b>Ọlá</b> '), 'Ṣadé bỌláb')
  assert.equal(cleanName('x'.repeat(50)).length, 14)
})

test('questions with a wrong answer key are never served', () => {
  assert.equal(broken('7cc8f831-22e5-4b16-b322-c59b464c2b1a'), true) // David's rebuke was to Abner, the key says Abishai
  assert.equal(broken('a69a86a0-e2d9-4635-8c8a-f9ab06a15012'), false)
})
test('every set of three subjects beside English survives the trip through a mixed race code', () => {
  const seen = new Set<string>()
  for (let a = 1; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) {
    const want = [0, a, b, c].map((i) => RACE_SUBJECTS[i])
    const code = codeFor([want[2], want[0], want[3], want[1]], (n) => 'a'.repeat(n)) // in any order
    assert.deepEqual(subjectsOf(code), want)
    seen.add(code)
  }
  assert.equal(seen.size, 165)
  assert.deepEqual(subjectsOf(codeFor(['physics'], (n) => 'z'.repeat(n))), ['physics'])
  for (const bad of ['', 'zzzzzz', 'oabcde', 'ab1cde', 'abcdefg']) assert.equal(subjectsOf(bad), null)
})
test('a mixed race has ten questions from all four subjects and never repeats a topic in one subject', () => {
  const pools = withQuestions(6)
  const qs = raceQuestions('mabcde', pools)
  assert.deepEqual(pools.map((p) => qs.filter((q) => q.subject === p.subject).length), [3, 3, 2, 2])
  assert.equal(new Set(qs.map((q) => `${q.subject}/${q.topic}`)).size, 10)
  assert.deepEqual(raceQuestions('mabcde', pools), qs)
})

test('question text: a "<" that is not a tag stays visible, and spreadsheet cell names are removed', () => {
  assert.equal(fixText('If <PYU = 40°, find <XPY.'), 'If ∠PYU = 40°, find ∠XPY.')
  assert.equal(fixText('3 < x <b>and</b> x<y'), '3 &lt; x <b>and</b> x&lt;y')
  assert.equal(fixText('car maintenance, gift+B10s(g) and some B28miscellaneous (m)'), 'car maintenance, gifts(g) and some miscellaneous (m)')
  assert.equal(fixText('H<sub>2</sub>O and vitamin B12 and <i>x</i>'), 'H<sub>2</sub>O and vitamin B12 and <i>x</i>')
})

test('course list: every row is complete, and a course with subjects has three different ones we really have', () => {
  const rows = JSON.parse(readFileSync(new URL('../src/lib/courses.json', import.meta.url), 'utf8')) as [string, string, number, number, string[]][]
  assert.equal(rows.length, 364)
  assert.equal(new Set(rows.map((r) => r[0])).size, rows.length)
  for (const [name, letters, fits, of, notes] of rows) {
    assert.ok(letters === '' || (/^[MPCBEGLOKAR]{3}$/.test(letters) && new Set(letters).size === 3), name)
    if (letters) assert.ok(fits > 0 && fits + notes.length === of, name)
    else assert.ok(of === 0 || notes.length > 0, name)
  }
})
