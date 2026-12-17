import { useState } from 'react'
import { aimFor, estimateAll, MASTERED, pathTo, studyPlan } from '../lib/engine'
import { day, daysToExam, EXAM_START } from '../lib/exam'
import { label } from '../lib/subjects'
import type { Pool, Stat } from '../lib/types'

const TARGETS = [150, 200, 250, 300]

/** Path, plan and per-subject marks. Used for real students and for the labelled example. */
export function Result({ pools, stats, target: chosen, onTarget }: {
  pools: Pool[]
  stats: Record<string, Record<string, Stat>>
  target?: number
  onTarget: (t: number) => void
}) {
  const [now] = useState(() => Date.now())
  const { subjects, total } = estimateAll(pools, stats)
  const target = aimFor(total, chosen)
  const { path, reaches, reachable } = pathTo(target, subjects, total)
  const { steps, mocksFrom } = studyPlan(path, now, EXAM_START)
  const left = daysToExam(now)
  return (
    <>
      <section className="page" style={{ marginTop: 22 }}>
        <h2>Your path to {target}</h2>
        <div className="chips" role="group" aria-label="The score I want" style={{ marginBottom: 12 }}>
          {TARGETS.map((t) => (
            <button key={t} className="chip sm" aria-pressed={t === target} disabled={t <= total} onClick={() => onTarget(t)}>
              {t <= total ? `${t} ✓` : t}
            </button>
          ))}
        </div>
        <p className="small">
          {reachable
            ? `Fix ${path.length === 1 ? 'this one topic' : `these ${path.length} topics`}, top one first. At ${MASTERED * 100}% right on ${path.length === 1 ? 'it' : 'each'}, your estimate is ${reaches}.`
            : `Every topic counts for ${target}. Start with the ones worth the most marks.`}
        </p>
        <ol className="topics num">
          {path.slice(0, 8).map((t) => (
            <li key={t.subject + t.name}>
              <span className="t">{t.label}</span>
              <span className="s">{label(t.subject)}. {Math.round(t.pct)} of every 100 questions</span>
              <span className="m">+{Math.round(t.gain)}<small>marks</small></span>
            </li>
          ))}
        </ol>
        {path.length > 8 && <p className="small muted" style={{ margin: 0 }}>and {path.length - 8} smaller ones.</p>}
      </section>

      {left > 0 && path.length > 0 && (
        <section className="box">
          <h2>{left} days to UTME 2027</h2>
          <ol className="weeks">
            {steps.slice(0, 8).map((s, i) => (
              <li key={s.from} className={i === 0 ? 'now' : ''}>
                <span className="when">{i === 0 ? 'Now' : day(s.from)} to {day(s.to)}</span>
                <span><b>{s.topics.map((t) => t.label).join(', ')}</b></span>
              </li>
            ))}
            <li>
              <span className="when">{day(mocksFrom)} to exam</span>
              <span><b>Full mock exams</b></span>
            </li>
          </ol>
          <p className="small">
            Also read <b>Wounds to Wings</b> by Samuel Adekoya, JAMB’s novel for 2027 (<a href="https://thesun.ng/jamb-2027-utme-novel-does-not-promote-any-religion-board-insists/" target="_blank" rel="noreferrer">source</a>). Yege leaves out
            questions on older novels.
          </p>
          <p className="small muted" style={{ margin: 0 }}>
            UTME starts 15 March (<a href="https://www.jamb.gov.ng/" target="_blank" rel="noreferrer">JAMB</a>). The plan changes as your marks change.
          </p>
        </section>
      )}

      <h2>Where your marks are going</h2>
      {subjects.map((x) => (
        <details className="subj" key={x.subject}>
          <summary><span>{label(x.subject)}</span><b>{Math.round(x.score)}/100</b></summary>
          <div className="inner">
            <ul className="topics">
              {x.topics.filter((t) => t.stake >= 0.5).slice(0, 8).map((t) => (
                <li key={t.name}>
                  <span className="t">{t.label}</span>
                  <span className="s">{t.tried ? `You got ${t.right} of ${t.tried}` : 'Not tried yet'}</span>
                  <span className="m">−{Math.round(t.stake)}<small>marks</small></span>
                  <span className="bar" aria-hidden><i style={{ width: `${Math.min(100, t.stake * 2.5)}%` }} /></span>
                </li>
              ))}
            </ul>
          </div>
        </details>
      ))}
    </>
  )
}
