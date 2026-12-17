import { useEffect, useState } from 'react'
import { go, Waiting } from '../ui/bits'
import { Quiz } from '../ui/Quiz'
import { questionsById } from '../lib/data'
import { decodeDuel, type Duel as D } from '../lib/duel'
import { label } from '../lib/subjects'
import { useSave } from '../lib/store'
import type { Item } from '../lib/engine'
import type { Answer } from '../lib/types'
import { Share } from './Today'

export function Duel({ code }: { code: string }) {
  const d = decodeDuel(code)
  if (!d)
    return (
      <div className="box center">
        <h2>This challenge link is broken</h2>
        <p>Ask your friend to send it again.</p>
        <button className="btn" onClick={() => go('/')}>Go to Yege</button>
      </div>
    )
  return <Play d={d} key={code} />
}

function Play({ d }: { d: D }) {
  const s = useSave()
  const [items, setItems] = useState<Item[] | null>(null)
  const [err, setErr] = useState(false)
  const [tries, setTries] = useState(0)
  const [on, setOn] = useState(false)
  const [done, setDone] = useState<Answer[] | null>(null)
  const subjects = [...new Set(d.refs.map((r) => r.subject))]
  const n = d.refs.length

  useEffect(() => {
    let live = true
    setErr(false)
    Promise.all(subjects.map((sub) => questionsById(sub, d.refs.filter((r) => r.subject === sub).map((r) => r.id)))).then((qs) => {
      if (!live) return
      const by = new Map(qs.flat().map((q) => [q.id, q]))
      const got = d.refs.filter((r) => by.has(r.id)).map((r) => ({ subject: r.subject, q: by.get(r.id)! }))
      // Only a fair match if we have every question.
      if (got.length === n) setItems(got)
      else setErr(true)
    })
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tries])

  if (done) {
    const me = done.filter((a) => a.correct).length
    return (
      <div className="center">
        <h1>{me > d.correct ? `You beat ${d.name}` : me === d.correct ? 'It is a draw' : `${d.name} wins this one`}</h1>
        <div className="vs box">
          <div><div className="sc">{me}</div><div className="who">You</div></div>
          <div>of {n}</div>
          <div><div className="sc">{d.correct}</div><div className="who">{d.name}</div></div>
        </div>
        <button className="btn" style={{ marginBottom: 18 }} onClick={() => go(s.checked ? '/today' : '/setup')}>
          {s.checked ? 'Practise my weak topics' : 'Find my own JAMB marks'}
        </button>
        <Share answers={done} />
      </div>
    )
  }
  if (on && items) return <Quiz items={items} onDone={(a) => { setDone(a); window.scrollTo({ top: 0 }) }} />
  if (on || err) return <Waiting err={err} retry={() => setTries((t) => t + 1)} />
  return (
    <div className="center">
      <h1>{d.name} got {d.correct} of {n}. Can you beat that?</h1>
      <p>{n} real JAMB questions from {subjects.map(label).join(', ')}. You get the same ones.</p>
      <button className="btn" onClick={() => setOn(true)}>Take the challenge</button>
      <p className="small muted" style={{ marginTop: 14 }}>No sign-up. Yege helps you find the JAMB marks you are losing.</p>
    </div>
  )
}
