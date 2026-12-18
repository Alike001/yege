import { useEffect, useState } from 'react'
import { go, Waiting } from '../ui/bits'
import { cachedPool, getJSON, tidy } from '../lib/data'
import { lessonFor } from '../lib/lessons'
import { useSave } from '../lib/store'
import { ENGLISH, label, SUBJECTS } from '../lib/subjects'

type Asks = {
  subject: string
  total: number
  papers?: number // not known when we only have the questions saved on this device
  years: { min: number; max: number }
  topics: { name: string; label: string; pct: number; count: number; recent: number }[]
}
const ALL = [ENGLISH, ...SUBJECTS.map((s) => s.slug)]

export function WhatJambAsks({ subject }: { subject: string }) {
  const s = useSave()
  const sub = ALL.includes(subject) ? subject : s.subjects[1] ?? 'mathematics'
  return (
    <div className="wrap page asks">
      <nav className="side" aria-label="Subjects">
        {ALL.map((x) => (
          <button key={x} aria-pressed={x === sub} onClick={() => go(`/asks/${x}`)}>{label(x)}</button>
        ))}
      </nav>
      <List key={sub} subject={sub} />
      <a className="notes-nudge" href="#/snap"><b>Have your own notes?</b> Take a photo of a page and get 5 questions on it →</a>
    </div>
  )
}

/** Share of each topic as whole seats out of 100. The largest remainders take the seats lost to rounding. */
const seats = (t: { pct: number }[]) => {
  const n = t.map((x) => Math.floor(x.pct))
  const order = t.map((x, i) => [x.pct - Math.floor(x.pct), i]).sort((a, b) => b[0] - a[0])
  const want = Math.min(100, Math.round(t.reduce((a, x) => a + x.pct, 0)))
  for (let k = 0, sum = n.reduce((a, b) => a + b, 0); sum < want && k < order.length; k++, sum++) n[order[k][1]]++
  return n
}

function List({ subject }: { subject: string }) {
  const KEY = `yege:asks:${subject}`
  const [d, setD] = useState<Asks | null>(() => JSON.parse(localStorage.getItem(KEY) || 'null'))
  const [err, setErr] = useState(false)
  const [tries, setTries] = useState(0)
  const [on, setOn] = useState<number | null>(null)
  useEffect(() => {
    let live = true
    getJSON<Asks>(`/api/topics?subject=${subject}`).then(
      (r) => {
        r.topics.forEach((t) => (t.label = tidy(t.label)))
        localStorage.setItem(KEY, JSON.stringify(r))
        if (live) setD(r)
      },
      () => {
        const p = cachedPool(subject)
        if (!live) return
        if (p) setD((old) => old ?? { subject, total: p.totalQuestions, years: p.years, topics: p.topics.map((t) => ({ ...t, recent: t.pct })) })
        else setErr(true)
      },
    )
    return () => {
      live = false
    }
  }, [subject, tries, KEY])
  if (!d) return <Waiting err={err} retry={() => { setErr(false); setTries(tries + 1) }} text="Counting past papers…" />

  const top = d.topics.filter((t) => t.pct >= 1)
  let n = 0
  let sum = 0
  while (n < top.length && sum < 60) sum += top[n++].pct
  const owner = seats(top).flatMap((c, i) => Array<number>(c).fill(i))
  return (
    <div>
      <h1>{label(subject)}</h1>
      <h2>{n} {n === 1 ? 'topic makes' : 'topics make'} up {Math.round(sum)} of every 100 questions</h2>
      <div className="hundred">
        <div>
          <div className="sheet" aria-hidden>
            {Array.from({ length: 100 }, (_, i) => {
              const o = owner[i] ?? -1
              return <i key={i} className={`k${o < 0 || o > 4 ? 5 : o} ${on != null && on !== o ? 'dim' : ''}`} />
            })}
          </div>
          <p className="fine">
            Each bubble is one question in every 100. Counted by ALOC Station from {d.total.toLocaleString()} questions{d.papers ? ` in ${d.papers} papers` : ''}, {d.years.min} to {d.years.max}.
            {!!d.papers && d.papers < 8 && ' This subject has few papers on record, so treat it as a rough guide.'}
          </p>
        </div>
        <ol className="rank">
          {top.map((t, i) => {
            const up = t.recent - t.pct
            const note = Math.abs(up) >= 5 ? `${up > 0 ? 'More' : 'Less'} often in the last 5 papers` : `${t.count} questions so far`
            return (
              <li key={t.name}>
                <a href={`#/learn/${subject}/${t.name}`} onMouseEnter={() => setOn(i)} onMouseLeave={() => setOn(null)} onFocus={() => setOn(i)} onBlur={() => setOn(null)}>
                  <i className={`k${Math.min(i, 5)}`} />
                  <b>{t.label}</b>
                  <span>{note}</span>
                  <strong>{Math.round(t.pct)}</strong>
                  <em>{lessonFor(subject, t.name) ? 'Learn it' : 'Practise'}</em>
                </a>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
