import { useState } from 'react'
import { go, N, usePools, useFocus, Waiting } from '../ui/bits'
import { Quiz } from '../ui/Quiz'
import { Figure } from '../ui/Figure'
import { estimateSubject, topicSet, type Item } from '../lib/engine'
import { lessonFor, type Lesson } from '../lib/lessons'
import { label } from '../lib/subjects'
import { get, record, tickStreak, useSave } from '../lib/store'
import type { Answer, Pool } from '../lib/types'

/** One topic: a short lesson if we have one, then 5 past questions on it. */
export function Learn({ subject, topic }: { subject: string; topic: string }) {
  const { pools, err, retry } = usePools([subject])
  const lesson = lessonFor(subject, topic)
  const [drill, setDrill] = useState(!lesson)
  const name = pools?.[0].topics.find((t) => t.name === topic)?.label || topic.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())
  if (!drill && lesson) return <Teach lesson={lesson} name={name} subject={subject} onDone={() => { setDrill(true); window.scrollTo({ top: 0 }) }} />
  if (!pools) return <Waiting err={err} retry={retry} />
  return <Drill pool={pools[0]} topic={topic} name={name} back={lesson ? () => setDrill(false) : undefined} />
}

function Teach({ lesson: l, name, subject, onDone }: { lesson: Lesson; name: string; subject: string; onDone: () => void }) {
  const [n, setN] = useState(0)
  const all = n > l.steps.length
  return (
    <div className="wrap page teach">
      <div className="teach-head">
        <p className="crumb"><a href={`#/asks/${subject}`}>{label(subject)}</a> / {name}</p>
        <h1>{l.focus}</h1>
        <p>{l.idea}</p>
        <p className="board">{l.board}</p>
        <p className="fine">One big idea from {name}, about 2 minutes. The 5 questions after it cover the whole topic.</p>
      </div>
      <div className="card">
        {l.passage && <p className="reading">{l.passage}</p>}
        <p className="q">{l.q}</p>
        {l.figure && <Figure kind={l.figure} />}
        <ol className="steps" aria-live="polite">
          {l.steps.slice(0, n).map((x) => <li key={x}>{x}</li>)}
        </ol>
        {all && (
          <>
            <p className="final">Answer: <b>{l.answer}</b></p>
            <p className="trap"><b>The common mistake.</b> {l.trap}</p>
          </>
        )}
        {all ? <button className="cta" onClick={onDone}>Try 5 past questions</button>
          : <button className="cta" onClick={() => setN(n + 1)}>{n === 0 ? 'Show the first step' : n < l.steps.length ? 'Next step' : 'Show the answer'}</button>}
        {!all && <button className="quiet" onClick={onDone}>Skip to the questions</button>}
        {all && <a className="quiet" href="#/snap">Or get questions from my own notes</a>}
      </div>
    </div>
  )
}

function Drill({ pool, topic, name, back }: { pool: Pool; topic: string; name: string; back?: () => void }) {
  const s = useSave()
  const [items, setItems] = useState(() => topicSet(pool, topic, get().seen))
  const [before] = useState(() => estimateSubject(pool, get().stats[pool.subject]).score)
  const [done, setDone] = useState<Answer[] | null>(null)
  const again = () => { setItems(topicSet(pool, topic, get().seen)); setDone(null); window.scrollTo({ top: 0 }) }
  if (!items.length)
    return (
      <div className="slim">
        <h1>No questions on {name} yet</h1>
        <p>JAMB asks it rarely, and we have none that are good enough to show you.</p>
        <a className="cta" href={`#/asks/${pool.subject}`}>Choose another topic</a>
      </div>
    )
  if (!done) return <Ask key={items[0].q.id} items={items} name={name} onDone={(a) => { tickStreak(); setDone(a); window.scrollTo({ top: 0 }) }} />
  const right = done.filter((a) => a.correct).length
  const d = Math.round(estimateSubject(pool, s.stats[pool.subject]).score - before)
  const mine = s.checked && s.subjects.includes(pool.subject)
  return (
    <div className="slim">
      <h1><N>{right}</N> of <N>{done.length}</N> on {name}</h1>
      <p>
        {mine && d !== 0 ? `That moved your ${label(pool.subject)} estimate ${d > 0 ? 'up' : 'down'} by ${Math.abs(d)} ${Math.abs(d) === 1 ? 'mark' : 'marks'}. ` : ''}
        {right === done.length ? 'Nothing missed. Time for the next stop.' : 'The ones you missed are now in your corrections.'}
      </p>
      <div className="go">
        <button className="cta" onClick={again}>5 more questions</button>
        {back && right < done.length && <button className="quiet" onClick={back}>See the lesson again</button>}
        <button className="quiet" onClick={() => go(mine ? '/map' : `/asks/${pool.subject}`)}>{mine ? 'Back to my road' : 'Other topics'}</button>
      </div>
    </div>
  )
}

function Ask({ items, name, onDone }: { items: Item[]; name: string; onDone: (a: Answer[]) => void }) {
  useFocus()
  return <Quiz items={items} topicLabel={() => name} canReport onAnswer={record} onDone={onDone} />
}
