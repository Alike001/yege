import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { go, usePools, Waiting } from '../ui/bits'
import { Html, plain } from '../ui/Html'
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
  if (!s.subjects.length) {
    go('/setup')
    return null
  }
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
    <>
      <h1>Mock exam</h1>
      <p>Like the real thing: 4 subjects, a clock, no answers until the end, and a score over 400.</p>
      {live && items.length > 0 && (
        <div className="box">
          <h3>You have a mock in progress</h3>
          <p>{Object.keys(live.picks).length} of {items.length} answered, {Math.ceil(live.left / 60)} minutes left. The clock stopped when you left.</p>
          <button className="btn" onClick={() => setOpen(true)}>Continue</button>
        </div>
      )}
      <div className="btn-col">
        <button className={live ? 'btn ghost' : 'btn'} onClick={() => begin('short')}>Short mock <span className="sub">40 questions, 27 minutes</span></button>
        <button className="btn ghost" onClick={() => begin('full')}>Full mock <span className="sub">180 questions, 2 hours</span></button>
      </div>
      <p className="small muted" style={{ marginTop: 16 }}>If your light or battery goes, your answers and time are saved on this phone. It works offline too.</p>
      {s.mocks.length > 0 && (
        <>
          <h2 style={{ marginTop: 24 }}>Your mocks</h2>
          <ul className="topics box">
            {[...s.mocks].reverse().slice(0, 8).map((m) => (
              <li key={m.at}>
                <span className="t">{new Date(m.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                <span className="s">{m.size} questions</span>
                <span className="m">{m.total}<small>of 400</small></span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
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
  const submit = useCallback(() => {
    const blank = items.length - Object.keys(live.picks).length
    if (confirm(blank ? `${blank} questions have no answer. Submit anyway?` : 'Submit your exam?')) finish(live)
  }, [items.length, live, finish])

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
      if (q.options.some(([o]) => o === k)) put({ picks: { ...live.picks, [q.id]: k } })
      else if (k === 'N' && i + 1 < items.length) put({ at: i + 1 })
      else if (k === 'P' && i > 0) put({ at: i - 1 })
      else if (k === 'S') submit()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [q, i, items.length, live.picks, put, submit])

  const mm = String(Math.floor(live.left / 60)).padStart(2, '0')
  const ss = String(live.left % 60).padStart(2, '0')
  return (
    <>
      <div className="ticker hall">
        <span className="small">Time left</span>
        <b className={live.left < 300 ? 'low' : ''}>{mm}:{ss}</b>
        <button className="chip sm" onClick={submit}>Submit</button>
      </div>
      <div className="tabs" role="group" aria-label="Subject">
        {subs.map((x) => (
          <button key={x} className="chip sm" aria-pressed={x === subject} onClick={() => put({ at: items.findIndex((y) => y.subject === x) })}>{label(x)}</button>
        ))}
      </div>
      <div className="qmeta"><span>Question <b>{i - first + 1}</b> of {mine.length}</span><button className="link small" style={{ padding: 0, minHeight: 0 }} onClick={() => setGrid(!grid)}>{grid ? 'Hide' : 'All questions'}</button></div>
      {grid && (
        <div className="grid" role="group" aria-label="Jump to a question">
          {mine.map((x, k) => (
            <button key={x.q.id} className={`${live.picks[x.q.id] ? 'on' : ''} ${first + k === i ? 'at' : ''}`} onClick={() => { put({ at: first + k }); setGrid(false) }}>{k + 1}</button>
          ))}
        </div>
      )}
      <div className="page">
        {q.passage && <details className="passage" open><summary>Read the passage</summary><Html html={q.passage} /></details>}
        {q.lead && <div className="lead">{plain(q.lead)}</div>}
        <Html className="qtext" html={q.text} />
        {q.image && <img src={q.image} alt="Diagram for this question" />}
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
      <div className="pair">
        <button className="btn ghost" disabled={i === 0} onClick={() => put({ at: i - 1 })}>Previous</button>
        {i + 1 < items.length ? <button className="btn" onClick={() => put({ at: i + 1 })}>Next</button> : <button className="btn red" onClick={submit}>Submit</button>}
      </div>
      <button className="link" onClick={() => setCalc(!calc)}>{calc ? 'Hide calculator' : 'Calculator'}</button>
      {calc && <Calc />}
      <p className="kbd">Same keys as the exam: <kbd>A</kbd>–<kbd>D</kbd> answer, <kbd>N</kbd> next, <kbd>P</kbd> previous, <kbd>S</kbd> submit</p>
    </>
  )
}

function Marked({ items, picks, size }: { items: Item[]; picks: Record<string, string>; size: Size }) {
  const per = marks(items, picks)
  const total = per.reduce((a, x) => a + x.score, 0)
  const missed = items.filter((x) => picks[x.q.id] && picks[x.q.id] !== x.q.answer).length
  return (
    <>
      <div className="center">
        <h2>{SIZES[size].name} marked</h2>
        <div className="score" style={{ margin: '10px 0 18px' }}>{total} <small>/ 400</small></div>
      </div>
      <ul className="topics box">
        {per.map((x) => (
          <li key={x.subject}>
            <span className="t">{label(x.subject)}</span>
            <span className="s">{x.right} right of {x.asked}</span>
            <span className="m">{x.score}<small>of 100</small></span>
          </li>
        ))}
      </ul>
      <div className="btn-col">
        {missed > 0 && <button className="btn" onClick={() => go('/fix')}>Do my corrections <span className="sub">{missed} missed</span></button>}
        <button className="btn ghost" onClick={() => { set({ checked: true }); go('/map') }}>See my path</button>
      </div>
    </>
  )
}
