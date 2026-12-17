import { useState } from 'react'
import { Count, go, Ticker, usePools, Waiting } from '../ui/bits'
import { Quiz } from '../ui/Quiz'
import { get, record, set, tickStreak, useSave } from '../lib/store'
import { estimateAll, todaySet } from '../lib/engine'
import { encodeDuel } from '../lib/duel'
import type { Answer, Pool } from '../lib/types'

export function Today() {
  const s = useSave()
  const { pools, err, retry } = usePools(s.subjects)
  if (!s.checked) {
    go('/setup')
    return null
  }
  return pools ? <Run pools={pools} /> : <Waiting err={err} retry={retry} />
}

function Run({ pools }: { pools: Pool[] }) {
  const s = useSave()
  const [{ items, focus, start }] = useState(() => {
    const e = estimateAll(pools, get().stats)
    return { ...todaySet(pools, e.subjects, get().seen), start: e.total }
  })
  const [done, setDone] = useState<Answer[] | null>(null)
  const { total } = estimateAll(pools, s.stats)

  if (!done)
    return (
      <Quiz
        items={items}
        top={<Ticker total={total} start={start} />}
        topicLabel={(sub, t) => pools.find((p) => p.subject === sub)?.topics.find((x) => x.name === t)?.label || t}
        canReport
        onAnswer={record}
        onDone={(a) => {
          set((x) => ({ history: [...x.history, { at: Date.now(), total: estimateAll(pools, x.stats).total }] }))
          tickStreak()
          setDone(a)
          window.scrollTo({ top: 0 })
        }}
      />
    )

  const right = done.filter((a) => a.correct).length
  const d = total - start
  return (
    <div className="center">
      <h2>You got {right} of {done.length}</h2>
      <div className="score" style={{ margin: '10px 0 14px' }}><Count to={total} /> <small>/ 400</small></div>
      <p>
        {d > 0 ? <>Your estimate went <b className="ok">up {d}</b> today.</>
          : d < 0 ? <>Your estimate went down {-d}. That is useful: now we know exactly what to fix.</>
          : <>Your estimate held steady.</>}
      </p>
      <p className="small muted">You worked on {focus.map((f) => f.label).join(', ')}.</p>
      <Share answers={done} />
      <div className="btn-col">
        <button className="btn ghost" onClick={() => go('/map')}>Back to my marks</button>
      </div>
    </div>
  )
}

export function Share({ answers }: { answers: Answer[] }) {
  const [name, setName] = useState(get().name)
  const right = answers.filter((a) => a.correct).length
  const link = `${location.origin}/#/d/${encodeDuel({ name, correct: right, refs: answers.map((a) => ({ subject: a.subject, id: a.id })) })}`
  const text = `I got ${right} of ${answers.length} on these real JAMB questions. Can you beat me? ${link}`
  return (
    <div className="box" style={{ textAlign: 'left' }}>
      <h3>Challenge a friend</h3>
      <p className="small">They answer the same {answers.length} questions. No app to install.</p>
      <label className="small" htmlFor="nm">Your first name</label>
      <input id="nm" className="field" value={name} maxLength={20} autoComplete="given-name"
        onChange={(e) => { setName(e.target.value); set({ name: e.target.value }) }} />
      <a className="btn red" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
    </div>
  )
}
