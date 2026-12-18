import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { N, usePools, useFocus, Waiting } from '../ui/bits'
import { Html } from '../ui/Html'
import { Question } from '../ui/Quiz'
import { Arrive } from '../ui/Road'
import { Crowd, CrowdNote } from '../ui/Crowd'
import { Keys } from '../ui/Keys'
import { aboutOf, ofHundred } from '../lib/crowd'
import { Calc } from '../ui/Calc'
import { mockSet, scaled, type Item } from '../lib/engine'
import { record, set, tickStreak, useSave } from '../lib/store'
import { ENGLISH, label } from '../lib/subjects'
import type { Pool } from '../lib/types'

// Real UTME: 180 questions (60 English, 40 for each other subject) in 2 hours. The short one keeps the same pace.
const SIZES = {
  full: { name: 'Full mock', english: 60, other: 40, minutes: 120 },
  short: { name: 'Short mock', english: 10, other: 10, minutes: 27 },
}
type Size = keyof typeof SIZES
type Live = { size: Size; refs: [string, string][]; picks: Record<string, string>; at: number; left: number }
const KEY = 'yege:mock'
const saveLive = (l: Live | null) => {
  try {
    if (l) localStorage.setItem(KEY, JSON.stringify(l))
    else localStorage.removeItem(KEY)
  } catch {}
}

export function Mock() {
  const s = useSave()
  const { pools, err, retry } = usePools(s.subjects)
  if (!s.subjects.length)
    return (
      <div className="wrap page">
        <div className="lead-in">
          <h1>Sit the exam before the exam</h1>
          <div>
            <p>A full-screen exam hall with 4 subjects, a clock and a score over 400. First choose your subjects.</p>
            <a className="cta" href="#/setup/mock">Choose my subjects</a>
          </div>
        </div>
        <Keys />
      </div>
    )
  return pools ? <Desk pools={pools} /> : <Waiting err={err} retry={retry} />
}

function Desk({ pools }: { pools: Pool[] }) {
  const s = useSave()
  const [live, setLive] = useState<Live | null>(() => JSON.parse(localStorage.getItem(KEY) || 'null'))
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState<{ items: Item[]; picks: Record<string, string>; size: Size } | null>(null)
  const items = useMemo(() => {
    if (!live) return []
    const by = new Map(pools.flatMap((p) => p.questions.map((q) => [q.id, { subject: p.subject, q }] as const)))
    return live.refs.map(([, id]) => by.get(id)).filter(Boolean) as Item[]
  }, [live?.refs, pools]) // eslint-disable-line react-hooks/exhaustive-deps

  const begin = (size: Size) => {
    const z = SIZES[size]
    const set_ = pools.flatMap((p) => mockSet(p, p.subject === ENGLISH ? z.english : z.other, navigator.onLine))
    const l: Live = { size, refs: set_.map((x) => [x.subject, x.q.id]), picks: {}, at: 0, left: z.minutes * 60 }
    saveLive(l)
    setLive(l)
    setOpen(true)
    window.scrollTo({ top: 0 })
  }
  const finish = useCallback((l: Live) => {
    for (const { subject, q } of items) {
      const picked = l.picks[q.id]
      if (picked) record({ id: q.id, subject, topic: q.topic, picked, correct: picked === q.answer })
    }
    const total = marks(items, l.picks).reduce((a, x) => a + x.score, 0)
    set((x) => ({ mocks: [...x.mocks, { at: Date.now(), total, size: items.length }] }))
    tickStreak()
    saveLive(null)
    setDone({ items, picks: l.picks, size: l.size })
    setLive(null)
    setOpen(false)
    window.scrollTo({ top: 0 })
  }, [items])

  if (done) return <Marked {...done} />
  if (open && live && items.length) return <Hall live={live} items={items} change={setLive} finish={finish} />
  return (
    <div className="wrap page">
      <div className="lead-in">
        <h1>Sit the exam before the exam</h1>
        <div>
          {live && items.length > 0 ? (
            <>
              <p><b>You have a mock in progress.</b> {Object.keys(live.picks).length} of {items.length} answered, {Math.ceil(live.left / 60)} minutes left. The clock stopped when you left.</p>
              <div className="go">
                <button className="cta" onClick={() => setOpen(true)}>Go back in</button>
                <button className="quiet" onClick={() => begin('short')}>Start a new one</button>
              </div>
            </>
          ) : (
            <>
              <p>A full-screen exam hall: your 4 subjects, a clock, no answers until the end, and a score over 400.</p>
              <p className="subj-line">Your subjects: <b>{s.subjects.map(label).join(', ')}</b> <a className="quiet" href="#/setup/mock">Change</a></p>
              <div className="go">
                <button className="cta" onClick={() => begin('short')}>Short mock, 27 minutes</button>
                <button className="quiet" onClick={() => begin('full')}>Full mock, 180 questions, 2 hours</button>
              </div>
            </>
          )}
          <p className="fine">If your light or battery goes, your answers and time are saved on this device. It works offline too.</p>
        </div>
      </div>
      <Keys />
      {s.mocks.length > 0 && (
        <section className="past-mocks">
          <h2>Your mocks</h2>
          <ul className="lines plain">
            {[...s.mocks].reverse().slice(0, 8).map((m) => (
              <li key={m.at}><div><b>{m.total} of 400</b><span>{m.size} questions</span><em>{new Date(m.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</em></div></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function marks(items: Item[], picks: Record<string, string>) {
  return [...new Set(items.map((x) => x.subject))].map((subject) => {
    const mine = items.filter((x) => x.subject === subject)
    const right = mine.filter((x) => picks[x.q.id] === x.q.answer).length
    return { subject, right, asked: mine.length, score: scaled(right, mine.length) }
  })
}

function Hall({ live, items, change, finish }: { live: Live; items: Item[]; change: (l: Live) => void; finish: (l: Live) => void }) {
  useFocus()
  const [sure, setSure] = useState(false)
  const [calc, setCalc] = useState(false)
  const [grid, setGrid] = useState(false)
  const i = Math.min(live.at, items.length - 1)
  const { subject, q } = items[i]
  const subs = [...new Set(items.map((x) => x.subject))]
  const first = items.findIndex((x) => x.subject === subject)
  const mine = items.filter((x) => x.subject === subject)
  const put = useCallback((p: Partial<Live>) => {
    const l = { ...live, ...p }
    saveLive(l)
    change(l)
  }, [live, change])
  const blank = items.length - Object.keys(live.picks).length

  const tick = useRef(() => {})
  const last = useRef(0)
  useEffect(() => {
    tick.current = () => {
      const gone = Math.floor((Date.now() - last.current) / 1000)
      if (gone < 1) return
      last.current += gone * 1000
      if (live.left <= gone) finish({ ...live, left: 0 })
      else put({ left: live.left - gone })
    }
  }, [live, put, finish])
  useEffect(() => {
    last.current = Date.now()
    const t = setInterval(() => tick.current(), 250)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toUpperCase()
      if (sure) {
        if (k === 'R' || k === 'ESCAPE') setSure(false)
        else if (k === 'Y') finish(live)
      } else if (q.options.some(([o]) => o === k)) put({ picks: { ...live.picks, [q.id]: k } })
      else if (k === 'N' && i + 1 < items.length) put({ at: i + 1 })
      else if (k === 'P' && i > 0) put({ at: i - 1 })
      else if (k === 'S') setSure(true)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [q, i, items.length, live, put, sure, finish])

  const mm = String(Math.floor(live.left / 60)).padStart(2, '0')
  const ss = String(live.left % 60).padStart(2, '0')
  return (
    <div className="hall">
      <header>
        <div className="hall-tabs" role="group" aria-label="Subject">
          {subs.map((x) => (
            <button key={x} aria-pressed={x === subject} onClick={() => put({ at: items.findIndex((y) => y.subject === x) })}>{label(x)}</button>
          ))}
        </div>
        <p className={live.left < 300 ? 'clock low' : 'clock'}><span>Time left</span> {mm}:{ss}</p>
      </header>
      <div className="hall-in">
        <div className="hall-q">
          <p className="qmeta"><b>Question {i - first + 1} of {mine.length}</b></p>
          <Question q={q} />
          <ul className="opts" role="list">
            {q.options.map(([k, v]) => (
              <li key={k}>
                <button className={`opt ${live.picks[q.id] === k ? 'picked' : ''}`} aria-pressed={live.picks[q.id] === k} onClick={() => put({ picks: { ...live.picks, [q.id]: k } })}>
                  <span className="bub">{k}</span><Html as="span" html={v} />
                </button>
              </li>
            ))}
          </ul>
        </div>
        <aside className={grid ? 'open' : ''}>
          <h2>{label(subject)}</h2>
          <div className="grid" role="group" aria-label="Jump to a question">
            {mine.map((x, k) => (
              <button key={x.q.id} className={`${live.picks[x.q.id] ? 'on' : ''} ${first + k === i ? 'at' : ''}`} onClick={() => { put({ at: first + k }); setGrid(false) }}>{k + 1}</button>
            ))}
          </div>
          <p className="fine">Black means answered. {blank} left in the whole exam.</p>
          <button className="quiet" onClick={() => setCalc(!calc)}>{calc ? 'Hide calculator' : 'Calculator'}</button>
          {calc && <Calc />}
          <p className="kbd"><kbd>A</kbd> to <kbd>D</kbd> answer, <kbd>N</kbd> next, <kbd>P</kbd> previous, <kbd>S</kbd> submit, <kbd>R</kbd> go back</p>
        </aside>
      </div>
      <footer>
        <button className="btn ghost" disabled={i === 0} onClick={() => put({ at: i - 1 })}>Previous</button>
        <button className="quiet only-phone" onClick={() => setGrid(!grid)}>{grid ? 'Close' : 'Questions'}</button>
        <button className="quiet" onClick={() => setSure(true)}>Submit</button>
        <button className="cta" onClick={() => (i + 1 < items.length ? put({ at: i + 1 }) : setSure(true))}>{i + 1 < items.length ? 'Next' : 'Submit'}</button>
      </footer>
      {sure && (
        <div className="sure" role="alertdialog" aria-modal="true" aria-labelledby="sure-t">
          <div>
            <h2 id="sure-t">Submit your exam?</h2>
            <p>{blank ? `${blank} ${blank === 1 ? 'question has' : 'questions have'} no answer.` : 'You answered every question.'} The clock is still running.</p>
            <div className="go">
              <button className="cta" autoFocus onClick={() => setSure(false)}>Go back <kbd>R</kbd></button>
              <button className="quiet" onClick={() => finish(live)}>Yes, submit <kbd>Y</kbd></button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Marked({ items, picks, size }: { items: Item[]; picks: Record<string, string>; size: Size }) {
  const per = marks(items, picks)
  const total = per.reduce((a, x) => a + x.score, 0)
  const missed = items.filter((x) => picks[x.q.id] && picks[x.q.id] !== x.q.answer).length
  return (
    <>
      <Arrive score={total} board="MOCK">
        <h1><N>{total}</N> of <N>400</N></h1>
        <p>{SIZES[size].name}, marked. {missed > 0 ? `You missed ${missed}. They are waiting in your corrections.` : ''}</p>
        <div className="go">
          {missed > 0 && <a className="cta" href="#/fix">Do my corrections</a>}
          <button className={missed > 0 ? 'quiet' : 'cta'} onClick={() => { set({ checked: true }); location.hash = '/map' }}>See my road</button>
        </div>
      </Arrive>
      <section className="wrap split">
        <div>
          <h2>Marks by subject</h2>
          <ul className="lines plain">
            {per.map((x) => <li key={x.subject}><div><b>{label(x.subject)}</b><span>{x.right} right of {x.asked}</span><em>{x.score} of 100</em></div></li>)}
          </ul>
        </div>
        <div>
          {total < 200 ? (
            <>
              <h2>At 200 you would be ahead of about {ofHundred(200)} of every 100 candidates</h2>
              <p>This mock puts you ahead of {aboutOf(total)}. The green ones are the people you pass on the way to 200, and your corrections are the first step.</p>
              <Crowd from={total} to={200} />
            </>
          ) : (
            <>
              <h2>Ahead of about {ofHundred(total)} of every 100 candidates</h2>
              <Crowd from={total} to={total} />
            </>
          )}
          <CrowdNote />
        </div>
      </section>
    </>
  )
}
