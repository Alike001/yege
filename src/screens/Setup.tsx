import { useState } from 'react'
import { go } from '../ui/bits'
import { get, set } from '../lib/store'
import { ENGLISH, label, SUBJECTS } from '../lib/subjects'
import { loadPool } from '../lib/data'

// Common combinations, so most students finish this page in one tap.
const COURSES: [string, string[]][] = [
  ['Medicine', ['physics', 'chemistry', 'biology']],
  ['Engineering', ['mathematics', 'physics', 'chemistry']],
  ['Law', ['literature-in-english', 'government', 'crk']],
  ['Accounting', ['mathematics', 'economics', 'accounting']],
  ['Mass Comm', ['literature-in-english', 'government', 'economics']],
]

// Long names do not fit a bus window on a small phone.
const SHORT: Record<string, string> = { mathematics: 'Maths', government: 'Govt', 'literature-in-english': 'Lit', accounting: 'Accounts', commerce: 'Comm' , economics: 'Econs', geography: 'Geog' }

export function Setup({ next }: { next?: string }) {
  const s = get()
  const [picked, setPicked] = useState<string[]>(s.subjects.filter((x) => x !== ENGLISH))
  const left = 3 - picked.length
  const take = (slugs: string[]) => {
    slugs.forEach((x) => loadPool(x).catch(() => {})) // start downloading while they choose
    setPicked(slugs)
  }
  const toggle = (slug: string) => {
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
        <div className="chips">
          {COURSES.map(([name, slugs]) => (
            <button key={name} className="chip" aria-pressed={slugs.every((x) => picked.includes(x))} onClick={() => take(slugs)}>{name}</button>
          ))}
        </div>
        <p className="fine">Common choices, not official advice. Check your school’s requirement in the JAMB brochure.</p>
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
