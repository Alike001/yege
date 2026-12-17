import { useEffect, useState } from 'react'
import { go, Waiting } from '../ui/bits'
import { getJSON } from '../lib/data'
import { ENGLISH, label, SUBJECTS } from '../lib/subjects'

type Asks = {
  subject: string
  total: number
  papers: number
  years: { min: number; max: number }
  topics: { name: string; label: string; pct: number; count: number; recent: number }[]
}
const ALL = [ENGLISH, ...SUBJECTS.map((s) => s.slug)]

export function WhatJambAsks({ subject }: { subject: string }) {
  const sub = ALL.includes(subject) ? subject : 'mathematics'
  return (
    <>
      <h1>What JAMB really asks</h1>
      <p>Topics are not equal. These are the ones that come up most, counted from past papers.</p>
      <div className="chips" role="group" aria-label="Subject">
        {ALL.map((x) => (
          <button key={x} className="chip sm" aria-pressed={x === sub} onClick={() => go(`/asks/${x}`)}>{label(x)}</button>
        ))}
      </div>
      <List key={sub} subject={sub} />
    </>
  )
}

function List({ subject }: { subject: string }) {
  const KEY = `yege:asks:${subject}`
  const [d, setD] = useState<Asks | null>(() => JSON.parse(localStorage.getItem(KEY) || 'null'))
  const [err, setErr] = useState(false)
  const [tries, setTries] = useState(0)
  useEffect(() => {
    let live = true
    getJSON<Asks>(`/api/topics?subject=${subject}`).then(
      (r) => {
        localStorage.setItem(KEY, JSON.stringify(r))
        if (live) setD(r)
      },
      () => live && setErr(true),
    )
    return () => {
      live = false
    }
  }, [subject, tries, KEY])
  if (!d) return <Waiting err={err} retry={() => { setErr(false); setTries(tries + 1) }} text="Counting past papers…" />

  const top = d.topics.filter((t) => t.pct >= 1)
  const most = top[0]?.pct || 1
  let n = 0
  let sum = 0
  while (n < top.length && sum < 60) sum += top[n++].pct
  return (
    <>
      <div className="page" style={{ marginTop: 18 }}>
        <p className="big">
          In {label(subject)}, <b className="pen">{n} {n === 1 ? 'topic' : 'topics'}</b> make up <b className="pen">{Math.round(sum)} of every 100</b> questions.
        </p>
        <ol className="topics num">
          {top.map((t) => {
            const up = t.recent - t.pct
            return (
              <li key={t.name}>
                <span className="t">{t.label}</span>
                <span className="s">{Math.abs(up) >= 5 ? (up > 0 ? `More often lately: ${Math.round(t.recent)} of 100` : `Less often lately: ${Math.round(t.recent)} of 100`) : `${t.count} questions`}</span>
                <span className="m">{Math.round(t.pct)}<small>of 100</small></span>
                <span className="bar" aria-hidden><i style={{ width: `${(t.pct / most) * 100}%` }} /></span>
              </li>
            )
          })}
        </ol>
        <p className="small muted" style={{ margin: 0 }}>
          From {d.total.toLocaleString()} questions in {d.papers} papers, {d.years.min} to {d.years.max}, counted by ALOC Station. “Lately” means the last 5 papers.
          {d.papers < 8 && ' This subject has few papers on record, so treat it as a rough guide.'}
        </p>
      </div>
      <button className="btn" onClick={() => go('/setup')}>Which of these am I losing?</button>
    </>
  )
}
