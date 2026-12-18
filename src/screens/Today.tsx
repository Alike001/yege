import { useEffect, useState } from 'react'
import { Count, N, usePools, useFocus, Waiting } from '../ui/bits'
import { Quiz } from '../ui/Quiz'
import { Arrive } from '../ui/Road'
import { horn } from '../lib/sound'
import { say } from '../lib/voice'
import { get, record, set, tickStreak, useSave } from '../lib/store'
import { aimFor, estimateAll, todaySet, type Item } from '../lib/engine'
import { passed } from '../lib/crowd'
import { lessonFor } from '../lib/lessons'
import { encodeDuel } from '../lib/duel'
import type { Answer, Pool } from '../lib/types'
import { Practise } from './Practise'

export function Today() {
  const s = useSave()
  const { pools, err, retry } = usePools(s.subjects)
  if (!s.checked) return <Practise />
  return pools ? <Run pools={pools} /> : <Waiting err={err} retry={retry} />
}

function Ask({ items, pools, start, onDone }: { items: Item[]; pools: Pool[]; start: number; onDone: (a: Answer[]) => void }) {
  useFocus()
  const s = useSave()
  const { total } = estimateAll(pools, s.stats)
  const d = total - start
  // Passing 150, 200, 250 or 300 for the first time ever is worth a horn.
  const [hit, setHit] = useState<{ mark: number; at: number } | null>(null)
  useEffect(() => {
    const best = Math.max(get().best ?? 0, start, ...get().history.map((x) => x.total))
    if (total <= best) return
    const mark = [300, 250, 200, 150].find((m) => best < m && total >= m)
    set({ best: total })
    if (!mark) return
    setHit({ mark, at: total })
    horn(3)
    if (mark >= 200) say(`p${mark}` as 'p200', 900)
  }, [total, start])
  return (
    <Quiz
      cheer={hit && <div className="cheer" role="status"><p><b>You passed {hit.mark}!</b> Your estimate is now {hit.at} of 400.</p></div>}
      items={items}
      top={<span className="live" aria-label={`Estimated score ${total} of 400`}><b><Count to={total} /></b>{d !== 0 && <i className={d > 0 ? 'up' : 'down'}>{d > 0 ? `+${d}` : `−${-d}`}</i>}</span>}
      topicLabel={(sub, t) => pools.find((p) => p.subject === sub)?.topics.find((x) => x.name === t)?.label || t}
      canReport
      onAnswer={(a) => { setHit(null); record(a) }}
      onDone={onDone}
    />
  )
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
      <Ask items={items} pools={pools} start={start} onDone={(a) => {
        set((x) => ({ history: [...x.history, { at: Date.now(), total: estimateAll(pools, x.stats).total }] }))
        tickStreak()
        setDone(a)
        window.scrollTo({ top: 0 })
      }} />
    )
  const right = done.filter((a) => a.correct).length
  const d = total - start
  const missed = focus.filter((f) => done.some((a) => a.topic === f.name && a.subject === f.subject && !a.correct)).slice(0, 4)
  return (
    <>
      <Arrive score={total} board={`JAMB ${aimFor(total, s.target)}`}>
        <h1><N>{right}</N> of <N>{done.length}</N> today</h1>
        <p>
          {d > 0 ? <>Your estimate went <b>up {d}</b>. That passes about {passed(start, total)} candidates.</>
            : d < 0 ? <>Your estimate went down {-d}. That is useful: now you know exactly what to fix.</>
            : <>Your estimate held steady at {total}.</>}
        </p>
        <div className="go"><a className="cta" href="#/map">Back to my road</a><a className="quiet" href="#/fix">Do my corrections</a></div>
      </Arrive>
      <section className="wrap split">
        <Share answers={done} />
        {missed.length > 0 && (
          <div>
            <h2>You missed these</h2>
            <ul className="lines plain">
              {missed.map((f) => (
                <li key={f.subject + f.name}><a href={`#/learn/${f.subject}/${f.name}`}><b>{f.label}</b><em>{lessonFor(f.subject, f.name) ? 'Learn it, 2 min' : '5 more questions'}</em></a></li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </>
  )
}

export function Share({ answers }: { answers: Answer[] }) {
  const [name, setName] = useState(get().name)
  const right = answers.filter((a) => a.correct).length
  const link = `${location.origin}/#/d/${encodeDuel({ name, correct: right, refs: answers.map((a) => ({ subject: a.subject, id: a.id })) })}`
  const text = `I got ${right} of ${answers.length} on these real JAMB questions. Can you beat me? ${link}`
  return (
    <div>
      <h2>Challenge a friend</h2>
      <p>They answer the same {answers.length} questions. No app to install.</p>
      <label htmlFor="nm">Your first name</label>
      <input id="nm" className="field" value={name} maxLength={20} autoComplete="given-name"
        onChange={(e) => { setName(e.target.value); set({ name: e.target.value }) }} />
      <a className="btn whats" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
    </div>
  )
}
