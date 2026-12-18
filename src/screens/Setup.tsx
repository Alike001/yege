import { useState } from 'react'
import { go } from '../ui/bits'
import { get, set } from '../lib/store'
import { ENGLISH, label, SUBJECTS } from '../lib/subjects'
import { loadPool } from '../lib/data'

// Common combinations, so most students finish this page in one tap. One usual choice per course, inside the 12 subjects
// Yege has; many schools accept others. Checked against JAMB brochure summaries, 18 Dec 2026. The official list is IBASS.
const P = 'physics', C = 'chemistry', B = 'biology', M = 'mathematics', E = 'economics', G = 'government', L = 'literature-in-english'
const GROUPS: [string, [string, string[]][]][] = [
  ['Sciences and health', [
    ['Medicine', [P, C, B]], ['Nursing', [P, C, B]], ['Pharmacy', [P, C, B]], ['Medical Lab Science', [P, C, B]],
    ['Microbiology', [B, C, P]], ['Agriculture', [C, B, M]],
  ]],
  ['Engineering and tech', [
    ['Engineering', [M, P, C]], ['Computer Science', [M, P, C]], ['Architecture', [M, P, 'geography']],
  ]],
  ['Business and social sciences', [
    ['Accounting', [M, E, 'accounting']], ['Business Admin', [M, E, 'commerce']], ['Economics', [M, E, G]],
    ['Political Science', [G, E, L]], ['Mass Comm', [L, G, E]], ['International Relations', [E, L, G]],
  ]],
  ['Arts and law', [
    ['Law', [L, G, 'crk']], ['English Studies', [L, G, 'crk']], ['Theatre Arts', [L, G, 'crk']],
  ]],
]
// More courses for the search box. Same rule: one usual choice inside the 12 subjects Yege has. Courses that need a subject
// Yege does not have (Agricultural Science, Fine Art, French, History, Music, Arabic, Nigerian languages) are left out.
const Geo = 'geography', Com = 'commerce', Acc = 'accounting', Crk = 'crk'
const MORE: [string, string[]][] = [
  ['Dentistry', [P, C, B]], ['Physiotherapy', [P, C, B]], ['Radiography', [P, C, B]], ['Anatomy', [B, C, P]], ['Physiology', [B, C, P]],
  ['Veterinary Medicine', [P, C, B]], ['Medical Rehabilitation', [P, C, B]], ['Biochemistry', [B, C, P]], ['Biological Sciences', [B, C, P]],
  ['Botany', [B, C, P]], ['Zoology', [B, C, P]], ['Chemistry', [C, P, M]], ['Industrial Chemistry', [C, M, P]], ['Physics', [P, M, C]],
  ['Mathematics', [M, P, C]], ['Statistics', [M, E, P]], ['Geology', [C, P, M]], ['Agricultural Economics', [C, B, M]],
  ['Animal Science', [C, B, M]], ['Crop Science', [C, B, M]], ['Soil Science', [C, B, M]], ['Forestry', [C, B, M]], ['Fisheries', [C, B, P]],
  ['Civil Engineering', [M, P, C]], ['Mechanical Engineering', [M, P, C]], ['Electrical Engineering', [M, P, C]], ['Chemical Engineering', [M, P, C]],
  ['Computer Engineering', [M, P, C]], ['Petroleum Engineering', [M, P, C]], ['Agricultural Engineering', [M, P, C]], ['Marine Engineering', [M, P, C]],
  ['Building', [M, P, C]], ['Quantity Surveying', [M, P, E]], ['Surveying and Geoinformatics', [M, P, Geo]], ['Urban and Regional Planning', [M, Geo, E]],
  ['Estate Management', [M, E, Geo]], ['Banking and Finance', [M, E, Com]], ['Marketing', [M, E, Com]], ['Insurance', [M, E, Com]],
  ['Public Administration', [G, E, L]], ['Sociology', [G, E, L]], ['Psychology', [G, E, L]], ['Criminology', [E, G, L]],
  ['Human Resource Management', [E, G, M]], ['Industrial Relations', [M, E, G]], ['Social Work', [M, E, G]], ['Geography', [Geo, E, G]],
  ['Library Science', [L, G, E]], ['Tourism', [M, E, Geo]], ['Demography', [M, E, Geo]], ['Linguistics', [L, G, Crk]],
  ['Religious Studies', [Crk, L, G]], ['Philosophy', [G, L, Crk]], ['History and International Studies', [G, L, Crk]],
  ['Business Education', [M, E, Com]], ['Accounting Education', [M, E, Acc]],
]
const ALL_COURSES = [...GROUPS.flatMap(([, c]) => c), ...MORE]
const IBASS = 'https://ibass.jamb.gov.ng/'

// Long names do not fit a bus window on a small phone.
const SHORT: Record<string, string> = { mathematics: 'Maths', government: 'Govt', 'literature-in-english': 'Lit', accounting: 'Accounts', commerce: 'Comm' , economics: 'Econs', geography: 'Geog' }

export function Setup({ next }: { next?: string }) {
  const s = get()
  const [picked, setPicked] = useState<string[]>(s.subjects.filter((x) => x !== ENGLISH))
  const [course, setCourse] = useState('')
  const [find, setFind] = useState('')
  const found = find.trim().length > 1 ? ALL_COURSES.filter(([n]) => n.toLowerCase().includes(find.trim().toLowerCase())).slice(0, 12) : null
  const chip = ([name, slugs]: [string, string[]]) => (
    <button key={name} className="chip" aria-pressed={course === name && slugs.every((x) => picked.includes(x))} onClick={() => { setCourse(name); take(slugs) }}>{name}</button>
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
        {found ? (
          found.length ? <div className="chips">{found.map(chip)}</div>
            : <p className="fine">“{find.trim()}” is not in our list. Check its subjects on <a href={IBASS} target="_blank" rel="noreferrer">IBASS</a>, JAMB’s official course list, then pick them below.</p>
        ) : GROUPS.map(([group, courses]) => (
          <div key={group} className="course-group">
            <h3>{group}</h3>
            <div className="chips">{courses.map(chip)}</div>
          </div>
        ))}
        <p className="fine">
          Popular courses, not every course JAMB offers. Each sets one common subject choice, and schools differ, so confirm yours on{' '}
          <a href={IBASS} target="_blank" rel="noreferrer">IBASS</a>, JAMB’s official course list.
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
