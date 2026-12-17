import { useState } from 'react'
import { go } from '../ui/bits'
import { useSave } from '../lib/store'

// A taste of the product before asking for anything: one real-style question, then what it is worth.
const OPTS: [string, string][] = [['A', '3'], ['B', '5'], ['C', '8'], ['D', '15']]

export function Home() {
  const s = useSave()
  const [p, setP] = useState<string | null>(null)
  const start = () => go(s.checked ? '/map' : '/setup')
  return (
    <>
      <h1>
        Find the JAMB marks you are <span className="mark">losing</span>.
      </h1>
      <p>
        Answer 12 real past questions. Yege shows your likely score and the few topics that can take you past 200. Then you fix
        them, 15 minutes a day.
      </p>
      <button className="btn" onClick={start}>
        {s.checked ? 'Back to my marks' : 'Find my marks'} <span className="sub">{s.checked ? '' : 'free, about 6 minutes'}</span>
      </button>
      <p className="small muted center" style={{ marginTop: 14 }}>No sign-up. Works on any phone, even offline.</p>

      <h2 style={{ marginTop: 30 }}>Try one now</h2>
      <div className="page">
        <div className="qtext">If 2x + 1 = 11, what is x?</div>
        <ul className="opts" role="list">
          {OPTS.map(([k, v]) => (
            <li key={k}>
              <button
                className={`opt ${p ? (k === 'B' ? 'right' : k === p ? 'wrong picked' : '') : ''}`}
                disabled={!!p}
                onClick={() => setP(k)}
              >
                <span className="bub">{k}</span> {v}
              </button>
            </li>
          ))}
        </ul>
        {p && (
          <div role="status">
            <div className="verdict">
              <span className="tick">{p === 'B' ? '✓' : '✗'}</span> {p === 'B' ? 'Correct' : 'The answer is B'}
            </div>
            <p style={{ margin: 0 }}>
              That is Algebra. It makes up about <b>33 of every 100</b> JAMB Maths questions, so being weak there costs you far more
              than being weak in Trigonometry (3 of every 100).
            </p>
          </div>
        )}
      </div>

      <h2>How it works</h2>
      <ol className="steps">
        <li><span className="n">1</span><div><b>Find.</b> 12 real JAMB questions, 3 from each of your 4 subjects.</div></li>
        <li><span className="n">2</span><div><b>See.</b> Your likely score out of 400, and the topics costing you the most marks.</div></li>
        <li><span className="n">3</span><div><b>Fix.</b> 10 questions a day on those topics only. Watch your score move.</div></li>
      </ol>

      <div className="fact">
        <b>3 in 4</b>
        <div>
          candidates scored below 200 in UTME 2026. Half of everyone landed between 160 and 199, just a few topics away.{' '}
          <a href="https://thesun.ng/poor-performance-familiar-hiccups-overshadow-2026-utme/" target="_blank" rel="noreferrer">The Sun</a>
        </div>
      </div>
      <p className="muted">Yege means “to pass” in Yorùbá.</p>
    </>
  )
}
