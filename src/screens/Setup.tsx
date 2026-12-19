import { useState } from 'react'
import { go } from '../ui/bits'
import { get, set } from '../lib/store'
import { ENGLISH, label, SUBJECTS } from '../lib/subjects'
import { loadPool } from '../lib/data'
import data from '../lib/courses.json'

// Every course on JAMB's own list (IBASS) for ten large universities, read on 19 Dec 2026, with the three subjects beside
// English that satisfy JAMB's written rule at the most of them. Each row: name, our subject letters ('' when we cannot choose),
// how many universities accept them, how many state a rule, and then the universities that do not accept them, or, when there
// are no letters, the subject JAMB asks for that Yege does not have.
type Course = [name: string, letters: string, fits: number, of: number, notes: string[]]
const ALL_COURSES = data as Course[]
const SLUG: Record<string, string> = {
  M: 'mathematics', P: 'physics', C: 'chemistry', B: 'biology', E: 'economics', G: 'government',
  L: 'literature-in-english', O: 'geography', K: 'commerce', A: 'accounting', R: 'crk',
}
const slugs = (c: Course) => [...c[1]].map((x) => SLUG[x])
const GROUPS: [string, string[]][] = [
  ['Sciences and health', ['Medicine and Surgery', 'Nursing Science', 'Pharmacy', 'Medical Laboratory Science', 'Microbiology', 'Agriculture']],
  ['Engineering and tech', ['Mechanical Engineering', 'Electrical and Electronics Engineering', 'Civil Engineering', 'Computer Science', 'Architecture']],
  ['Business and social sciences', ['Accounting', 'Business Administration', 'Economics', 'Political Science', 'Mass Communication']],
  ['Arts and law', ['Law', 'English Language', 'Theatre Arts']],
]
const byName = (n: string) => ALL_COURSES.find((c) => c[0] === n)!
const or = (xs: string[]) => xs.join(', ').replace(/, ([^,]+)$/, ' and $1')
/** What JAMB's list says about this course, in one or two sentences. */
export function courseNote([name, letters, fits, of, notes]: Course) {
  if (!of) return `JAMB’s list has ${name}, but we could not read a clear subject rule for it. Check your school on IBASS, then pick your subjects below.`
  if (!letters) return `For ${name}, JAMB’s list asks for ${notes.join(' or ')} at most of the schools we checked, and Yege does not have that yet. Pick the two others you will sit below, plus one more to fill the last seat. Your score here will not include ${notes.join(' or ')}.`
  const where = of === 1 ? 'the one university where we found a rule' : fits === of ? `all ${of} universities where we found a rule` : `${fits} of the ${of} universities where we found a rule`
  return `For ${name}, these subjects fit JAMB’s list at ${where}${notes.length ? `. Not at ${or(notes)}` : ''}. Other combinations can fit too.`
}
const IBASS = 'https://ibass.jamb.gov.ng/'

// Long names do not fit a bus window on a small phone.
const SHORT: Record<string, string> = { mathematics: 'Maths', government: 'Govt', 'literature-in-english': 'Lit', accounting: 'Accounts', commerce: 'Comm' , economics: 'Econs', geography: 'Geog' }

export function Setup({ next }: { next?: string }) {
  const s = get()
  const [picked, setPicked] = useState<string[]>(s.subjects.filter((x) => x !== ENGLISH))
  const [course, setCourse] = useState('')
  const [find, setFind] = useState('')
  const [all, setAll] = useState(false)
  const q = find.trim().toLowerCase()
  // Names that start with the words come first: "law" finds Law before anything that only contains it.
  const found = q.length > 1
    ? ALL_COURSES.filter((c) => c[0].toLowerCase().includes(q)).sort((x, y) => +y[0].toLowerCase().startsWith(q) - +x[0].toLowerCase().startsWith(q)).slice(0, 60)
    : all ? ALL_COURSES : null
  const chip = (c: Course) => (
    <button key={c[0]} className="chip" aria-pressed={course === c[0]} onClick={() => { setCourse(c[0]); take(slugs(c)) }}>{c[0]}</button>
  )
  const left = 3 - picked.length
  const take = (slugs: string[]) => {
    slugs.forEach((x) => loadPool(x).catch(() => {})) // start downloading while they choose
    setPicked(slugs)
  }
  const toggle = (slug: string) => {
    setCourse('')
    if (picked.includes(slug)) return setPicked(picked.filter((x) => x !== slug))
    if (left > 0) take([...picked, slug])
  }
  const start = () => {
    const subjects = [ENGLISH, ...picked]
    const same = subjects.every((x) => s.subjects.includes(x))
    set({ subjects, checked: s.checked && same })
    go(next === 'mock' ? '/mock' : s.checked && same ? '/map' : '/check')
  }
  return (
    <div className="wrap page setup">
      <div>
        <h1>Who is on your bus?</h1>
        <p>JAMB gives you four seats. English always takes the first one. Fill the other three.</p>
        <div className="seats" aria-label="Your four subjects">
          {[ENGLISH, ...picked, '', '', ''].slice(0, 4).map((x, i) => (
            <span key={i} className={x ? 'taken' : ''}>{x ? SHORT[x] ?? label(x) : i + 1}</span>
          ))}
        </div>
        <button className="cta" disabled={left > 0} onClick={start}>
          {left > 0 ? `Choose ${left} more` : next === 'mock' ? 'Go to the mock exam' : s.checked ? 'Save my subjects' : 'Start my 12 questions'}
        </button>
      </div>
      <div>
        <h2>Pick by course</h2>
        <input className="field course-find" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder={`Search ${ALL_COURSES.length} courses, e.g. Nursing`} aria-label="Search courses" />
        {course && <p className="course-note" role="status">{courseNote(byName(course))}</p>}
        {found ? (
          found.length ? <div className={all && q.length < 2 ? 'chips course-all' : 'chips'}>{found.map(chip)}</div>
            : <p className="fine">“{find.trim()}” is not in our list. Check its subjects on <a href={IBASS} target="_blank" rel="noreferrer">IBASS</a>, JAMB’s own course list, then pick them below.</p>
        ) : GROUPS.map(([group, names]) => (
          <div key={group} className="course-group">
            <h3>{group}</h3>
            <div className="chips">{names.map((n) => chip(byName(n)))}</div>
          </div>
        ))}
        {q.length < 2 && <button className="quiet" onClick={() => setAll(!all)}>{all ? 'Show popular courses only' : `Show all ${ALL_COURSES.length} courses, A to Z`}</button>}
        <p className="fine">
          From JAMB’s own course list for 10 large universities, read on 19 Dec 2026. Schools differ, so confirm yours on{' '}
          <a href={IBASS} target="_blank" rel="noreferrer">IBASS</a> before you register.
        </p>
        <h2>Or pick them yourself</h2>
        <div className="tiles">
          {SUBJECTS.map((x) => (
            <button key={x.slug} aria-pressed={picked.includes(x.slug)} disabled={left === 0 && !picked.includes(x.slug)} onClick={() => toggle(x.slug)}>{x.label}</button>
          ))}
        </div>
      </div>
    </div>
  )
}
