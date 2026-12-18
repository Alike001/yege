import { useState } from 'react'
import { aimFor, estimateAll, MASTERED, pathTo, studyPlan, type TopicEst } from '../lib/engine'
import { day, daysToExam, EXAM_START } from '../lib/exam'
import { ofHundred, passed } from '../lib/crowd'
import { lessonFor } from '../lib/lessons'
import { label } from '../lib/subjects'
import type { Pool, Stat } from '../lib/types'
import { Count } from './bits'
import { Crowd, CrowdNote } from './Crowd'
import { Road } from './Road'

const TARGETS = [150, 200, 250, 300]
const SHOWN = 8

/** The journey: score on the bus, topics as stops. Used for real students and for the labelled example student. */
export function RoadView({ pools, stats, target: chosen, onTarget, who, intro, children }: {
  pools: Pool[]
  stats: Record<string, Record<string, Stat>>
  target?: number
  onTarget: (t: number) => void
  who?: string // the example student's name; empty for the student using the app
  intro: React.ReactNode
  children: React.ReactNode // the main button
}) {
  const [now] = useState(() => Date.now())
  const [n, setN] = useState(0)
  const { subjects, total } = estimateAll(pools, stats)
  const target = aimFor(total, chosen)
  const { path, reaches, reachable } = pathTo(target, subjects, total)
  const stops = path.slice(0, SHOWN)
  const at = Math.min(n, stops.length)
  const score = Math.round(stops.slice(0, at).reduce((a, t) => a + t.gain, total))
  const here = stops[Math.max(0, at - 1)] as TopicEst | undefined
  const { steps, mocksFrom } = studyPlan(path, now, EXAM_START)
  const left = daysToExam(now)
  const you = who ?? 'You'
  const is = who ? 'is' : 'are'
  return (
    <>
      <section className="hero">
        <div className="wrap hero-top">
          <div>
            <h1>{stops[0] ? <>Next stop: {stops[0].label}</> : 'You have arrived'}</h1>
            <p className="under">{intro}</p>
          </div>
          <div>
            <div className="aim" role="group" aria-label="The score I want">
              <span>Target score</span>
              {TARGETS.map((t) => (
                <button key={t} aria-pressed={t === target} disabled={t <= total} onClick={() => { onTarget(t); setN(0) }}>{t}</button>
              ))}
            </div>
            <div className="go">{children}</div>
          </div>
        </div>
        <Road stops={stops.map((t) => ({ id: t.subject + t.name, label: t.label, sub: label(t.subject), gain: t.gain }))} at={at} onAt={setN} score={score} board={`JAMB ${target}`} />
        <div className="ride-band">
          <div className="ride">
            <p aria-live="polite">
              {at === 0 ? <><b>{you} {is} at {total}.</b> {reachable ? `${path.length} ${path.length === 1 ? 'stop' : 'stops'} to ${target}.` : `${target} needs almost every topic.`} Tap a stop to see where it takes {who ? 'them' : 'you'}.</>
                : <><b>Fix {at === 1 ? here!.label : `these ${at}`} and {who ? `${who} is` : 'you are'} at <Count to={score} />.</b> That passes about {passed(total, score)} candidates.</>}
              {path.length > SHOWN && at === stops.length && <> Then {path.length - SHOWN} smaller stops take you to {reaches}.</>}
            </p>
            <button className="quiet" onClick={() => setN(at >= stops.length ? 0 : at + 1)}>{at >= stops.length ? 'Back to today' : 'Next stop'}</button>
          </div>
        </div>
      </section>

      <section className="wrap split">
        {here && (
          <div className="at-stop" key={here.subject + here.name}>
            <div className="sign"><b>{here.label}</b><i>+{Math.round(here.gain)}</i></div>
            <dl>
              <div><dt>Subject</dt><dd>{label(here.subject)}</dd></div>
              <div><dt>How often JAMB asks it</dt><dd>{Math.round(here.pct)} of every 100</dd></div>
              <div><dt>{who ? `${who} got` : 'You got'}</dt><dd>{here.tried ? `${here.right} of ${here.tried}` : 'Not tried yet'}</dd></div>
            </dl>
            <p>At {MASTERED * 100}% right on this topic, it adds about {Math.round(here.gain)} marks.</p>
            <a className="btn ghost" href={`#/learn/${here.subject}/${here.name}`}>{lessonFor(here.subject, here.name) ? `Learn ${here.label} in 2 minutes` : `Practise ${here.label}`}</a>
          </div>
        )}
        <div>
          <h2>Ahead of <Count to={ofHundred(score)} /> of every 100 candidates</h2>
          <Crowd from={total} to={score} />
          {at === 0 && <p>Today {who ? `${who} is` : 'you are'} the yellow one. Drive to a stop and watch who gets passed.</p>}
          <CrowdNote />
        </div>
      </section>

      {left > 0 && steps.length > 0 && (
        <section className="plan">
          <div className="wrap">
            <h2>{left} days to UTME 2027. Here is the timetable.</h2>
            <ol>
              {steps.slice(0, 7).map((s, i) => (
                <li key={s.from} className={i === 0 ? 'now' : ''}>
                  <span>{i === 0 ? 'Now' : day(s.from)} to {day(s.to)}</span>
                  <b>{s.topics.map((t) => t.label).join(', ')}</b>
                </li>
              ))}
              <li><span>{day(mocksFrom)} to exam</span><b>Full mock exams</b></li>
            </ol>
            <p>
              Also read <b>Wounds to Wings</b> by Samuel Adekoya, JAMB’s novel for 2027 (<a href="https://thesun.ng/jamb-2027-utme-novel-does-not-promote-any-religion-board-insists/" target="_blank" rel="noreferrer">source</a>).
              {' '}Registration closes 17 January and JAMB’s own mock exam is on 20 February, if you chose it by 20 December (<a href="https://nairametrics.com/2026/12/17/jamb-sets-december-20-deadline-for-2027-utme-mock-exam-registration/" target="_blank" rel="noreferrer">Nairametrics</a>).
              {' '}UTME starts 15 March (<a href="https://www.jamb.gov.ng/" target="_blank" rel="noreferrer">JAMB</a>).
            </p>
          </div>
        </section>
      )}

      <section className="wrap where">
        <h2>Where {who ? `${who}’s` : 'your'} marks are going</h2>
        <div className="subjects">
          {subjects.map((x) => (
            <div key={x.subject}>
              <h3>{label(x.subject)} <span>{Math.round(x.score)}/100</span></h3>
              <ul>
                {x.topics.filter((t) => t.stake >= 0.5).slice(0, 5).map((t) => (
                  <li key={t.name}>
                    <a href={`#/learn/${x.subject}/${t.name}`}>
                      <span>{t.label}</span><b>−{Math.round(t.stake)}</b>
                      <i style={{ width: `${Math.min(100, t.stake * 2.8)}%` }} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
