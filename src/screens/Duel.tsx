import { useEffect, useState } from 'react'
import { N, useFocus, Waiting } from '../ui/bits'
import { Quiz } from '../ui/Quiz'
import { questionsById } from '../lib/data'
import { decodeDuel, type Duel as D } from '../lib/duel'
import { label } from '../lib/subjects'
import { useSave } from '../lib/store'
import type { Item } from '../lib/engine'
import type { Answer } from '../lib/types'
import { Share } from './Today'
import { Road } from '../ui/Road'

export function Duel({ code }: { code: string }) {
  const d = decodeDuel(code)
  if (!d)
    return (
      <div className="slim">
        <h1>This challenge link is broken</h1>
        <p>Ask your friend to send it again.</p>
        <a className="cta" href="#/">Go to Yege</a>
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
      <div className="wrap page split">
        <div>
          <h1>{me > d.correct ? `You beat ${d.name}` : me === d.correct ? 'It is a draw' : `${d.name} wins this one`}</h1>
          <div className="vs">
            <div className={me >= d.correct ? 'top' : ''}><b>{me}</b>You</div>
            <div className={d.correct >= me ? 'top' : ''}><b>{d.correct}</b>{d.name}</div>
          </div>
          <p>Out of {n}. Now see which topics cost you marks.</p>
          <a className="cta" href={s.checked ? '#/today' : '#/setup'}>{s.checked ? 'Practise my weak topics' : 'Find my own marks'}</a>
        </div>
        <Share answers={done} />
      </div>
    )
  }
  if (on && items) return <Ask items={items} onDone={(a) => { setDone(a); window.scrollTo({ top: 0 }) }} />
  if (on || err) return <Waiting err={err} retry={() => setTries((t) => t + 1)} />
  return (
    <section className="hero fill">
      <div className="wrap hero-top">
        <h1>{d.name} got <N>{d.correct}</N> of <N>{n}</N>. Can you beat that?</h1>
        <div>
          <p>{n} past JAMB questions from {subjects.map(label).join(', ')}. You get the same ones. No sign-up.</p>
          <button className="cta" onClick={() => setOn(true)}>Take the challenge</button>
        </div>
      </div>
      <Road stops={[]} at={0} onAt={() => {}} score={`${d.correct}/${n}`} board={d.name.slice(0, 9)} />
    </section>
  )
}

function Ask(p: React.ComponentProps<typeof Quiz>) {
  useFocus()
  return <Quiz {...p} />
}
