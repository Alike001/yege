import { useState } from 'react'
import { go } from '../ui/bits'
import { get, set } from '../lib/store'
import { ENGLISH, SUBJECTS } from '../lib/subjects'
import { loadPool } from '../lib/data'

export function Setup() {
  const s = get()
  const [picked, setPicked] = useState<string[]>(s.subjects.filter((x) => x !== ENGLISH))
  const left = 3 - picked.length
  const toggle = (slug: string) => {
    if (picked.includes(slug)) return setPicked(picked.filter((x) => x !== slug))
    if (left === 0) return
    loadPool(slug).catch(() => {}) // start downloading while they choose
    setPicked([...picked, slug])
  }
  const start = () => {
    const subjects = [ENGLISH, ...picked]
    const same = subjects.every((x) => s.subjects.includes(x))
    set({ subjects, checked: s.checked && same })
    go(s.checked && same ? '/map' : '/check')
  }
  return (
    <>
      <h1>Pick your JAMB subjects</h1>
      <p>English is compulsory. Choose your other 3.</p>
      <div className="chips">
        <span className="chip locked">English ✓</span>
        {SUBJECTS.map((x) => (
          <button
            key={x.slug}
            className="chip"
            aria-pressed={picked.includes(x.slug)}
            disabled={left === 0 && !picked.includes(x.slug)}
            onClick={() => toggle(x.slug)}
          >
            {x.label}
          </button>
        ))}
      </div>
      <div className="stick">
        <button className="btn" disabled={left > 0} onClick={start}>
          {left > 0 ? `Choose ${left} more` : 'Start my 12 questions'}
        </button>
      </div>
    </>
  )
}
