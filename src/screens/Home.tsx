import { useEffect, useRef, useState } from 'react'
import { useSave } from '../lib/store'
import { daysToExam } from '../lib/exam'
import type { Item } from '../lib/engine'
import { label, SUBJECTS } from '../lib/subjects'
import { Crowd, CrowdNote } from '../ui/Crowd'
import { Tour } from '../ui/Tour'
import { Road } from '../ui/Road'
import { Count } from '../ui/bits'
import { ofHundred } from '../lib/crowd'
import { TOLU_START, TOLU_STOPS, toluAt } from '../lib/tolu'
import { Explain } from '../ui/Quiz'
import { Sample } from './Race'

// Three real past questions, kept in the app so the home page works at once, even offline.
const RIDE: Item[] = [
  { subject: 'english-language', q: { id: 'c33d9286', text: 'After so many trials, the experiment ______', options: [['A', 'paid up'], ['B', 'paid for'], ['C', 'paid out'], ['D', 'paid off']], answer: 'D', year: 2018, topic: 'vocabulary' } },
  { subject: 'mathematics', q: { id: 'a69a86a0', text: 'Convert 3.1415926 to 5 decimal places.', options: [['A', '3.14160'], ['B', '3.14159'], ['C', '0.31415'], ['D', '3.14200']], answer: 'B', year: 2026, topic: 'number-theory' } },
  { subject: 'biology', q: { id: 'e574b746', text: 'Which of the following is lacking in the diet of a person with kwashiorkor?', options: [['A', 'Vitamins'], ['B', 'Proteins'], ['C', 'Carbohydrates'], ['D', 'Minerals']], answer: 'B', year: 2010, topic: 'human-biology' } },
]
const SIGNS = ['1 right', '2 right', '3 right'].map((l) => ({ id: l, label: l, sub: '' }))

export function Home() {
  const s = useSave()
  const days = daysToExam()
  const start = s.checked ? '#/map' : '#/setup'
  const BOARD: [string, string, string, string][] = [
    ['Find my marks', 'Answer 12 past questions, get your likely score', '6 min', '#/setup'],
    ['Race your class', 'One WhatsApp link, the same 10 questions for everybody', '5 min', '#/race'],
    ['Practise', '10 questions on the topics worth most to you', '15 min', '#/practise'],
    ['Mock exam', 'A real exam hall: 4 subjects, a clock, and the same keys JAMB uses', '27 min or 2 hrs', '#/mock'],
    ['Topics', 'What JAMB asks most in 12 subjects, with 2-minute lessons', '2 min', '#/asks'],
    ['Corrections', 'Questions you missed, until you get them right', '5 min', '#/fix'],
    ['My notes', 'Snap a page of notes, get 5 questions from it', '3 min', '#/snap'],
  ]
  return (
    <>
      <Ride start={start} checked={s.checked} />

      <section className="wrap race-ad">
        <div>
          <h2>Race your whole class from one WhatsApp link</h2>
          <p className="big">Same 10 past questions for everybody. Every right answer drives your bus. The race ends by showing the topic your class misses most, with the lesson that fixes it.</p>
          <div className="go"><a className="cta" href="#/race">Start a race</a></div>
        </div>
        <div>
          <Sample />
          <p className="verdict-line"><b>3 of 5 missed Waves.</b> <a href="#/learn/physics/waves">Learn it in 2 minutes</a></p>
          <p className="fine">An example race with made-up names.</p>
        </div>
      </section>

      <section className="tour">
        <div className="wrap tour-top">
          <h2>On your own? Your weak topics become bus stops.</h2>
          <p>Answer 12 questions. Yege shows your likely score and the few topics that add the most marks, in order. <a href="#/example">See the full example</a></p>
        </div>
        <Tour />
      </section>

      <section className="wrap why"><Ahead /></section>

      <section className="depart">
        <div className="wrap">
          <h2>Everything on Yege</h2>
          <ul>
            {BOARD.map(([name, what, time, to]) => (
              <li key={name}><a href={to}><b>{name}</b><span>{what}</span><em>{time}</em></a></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap ask">
        <h2>Before you board</h2>
        <div>
          <Faq q="Is the score real?">
            It is an estimate, not a JAMB result, and we have not yet compared it with real results. The sum is simple: how often JAMB
            asks a topic, times how often you miss it. No AI touches your score.
          </Faq>
          <Faq q="Where do the questions come from?">
            JAMB past papers collected by <a href="https://aloc.com.ng" target="_blank" rel="noreferrer">ALOC Station</a>. Subjects: English, {SUBJECTS.map((x) => x.label).join(', ')}.
            We leave out questions on old set novels, The 2027 novel is Wounds to Wings, so read it. The bus conductor’s voice is made by AI.
          </Faq>
          <Faq q="Are the answers right?">
            We checked. A second AI answered 896 of the questions without seeing the answer key, and we went through all 151 times it disagreed.
            91 questions had a wrong key or could not be answered as printed, so Yege no longer shows them. We also checked every question that has a picture,
            and removed one whose picture did not belong to it. If one looks wrong while you practise, tap “Bad question? Remove it” and it will not count.
          </Faq>
          <Faq q="Is this better than random practice?">
            On 6,000 simulated students (not real ones), Yege’s order gained a little more than random questions and much more than giving
            every topic equal time. The test is in <a href="https://github.com/Alike001/yege" target="_blank" rel="noreferrer">our open code</a>.
          </Faq>
          <Faq q="What happens to my data?">
            Your answers stay on your phone. After your first visit, practice and mocks work without data. In a race, the name you type and which
            questions you got right are shared with people who have the link, and deleted after about 3 days. A photo of notes, or a question you ask to have explained, goes to Google Gemini.
          </Faq>
        </div>
      </section>

      <section className="end">
        <div className="wrap">
          <h2>{days ? `${days} days to UTME 2027` : 'UTME 2027 is here'}</h2>
          <a className="cta dark" href={start}>{s.checked ? 'Back to my road' : 'Find my marks'}</a>
        </div>
      </section>
    </>
  )
}

/** The first thing anybody sees is the product itself: answer a question, and the bus moves. */
function Ride({ start, checked }: { start: string; checked: boolean }) {
  const [picks, setPicks] = useState<string[]>([])
  const [i, setI] = useState(0)
  const it = RIDE[i]
  // On a phone the bus stays in view, so bring the question to rest just under it.
  const card = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (picks.length && matchMedia('(max-width: 899px)').matches)
      card.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [picks.length, i])
  const pick = picks[i]
  const right = picks.filter((p, k) => p === RIDE[k].q.answer).length
  const over = i >= RIDE.length
  return (
    <section className="hero ride-hero">
      <div className="wrap ride-grid">
        <div className="ride-say">
          <h1>Find the topics that will raise your JAMB score</h1>
          <p>Real past questions show where you lose marks. Yege puts the biggest ones first. Free, no sign-up, works offline.</p>
          <div className="go">
            <a className="btn ghost" href={start}>{checked ? 'Back to my road' : 'Find my marks'}</a>
            <a className="quiet" href="#/race">Race your class</a>
          </div>
        </div>
        <div className="ride-card card" ref={card}>
          {over ? (
            <div className="ride-over" role="status">
              <h2>{right} of 3. {right === 3 ? 'Your bus can move.' : right ? 'Your bus is moving.' : 'Every driver starts somewhere.'}</h2>
              <p>That was {RIDE.map((x) => label(x.subject)).join(', ').replace(/, (\w+)$/, ' and $1')}. Answer 12 in your own four subjects and see your likely score over 400.</p>
              <a className="cta wide" href={start}>{checked ? 'Back to my road' : 'Find my marks'}</a>
              <button className="quiet" onClick={() => { setPicks([]); setI(0) }}>Play these again</button>
            </div>
          ) : (
            <>
              <p className="qmeta"><b>{i + 1} of 3</b> {label(it.subject)}, JAMB {it.q.year}</p>
              <p className="q">{it.q.text}</p>
              <ul>
                {it.q.options.map(([k, v]) => (
                  <li key={k}>
                    <button className={pick ? (k === it.q.answer ? 'right' : k === pick ? 'wrong' : '') : ''} disabled={!!pick} onClick={() => setPicks([...picks, k])}><b>{k}</b>{v}</button>
                  </li>
                ))}
              </ul>
              {pick ? (
                <div className="ride-next" role="status">
                  <button className="cta wide" onClick={() => setI(i + 1)}>{pick === it.q.answer ? 'Correct. ' : `It is ${it.q.answer}. `}{i < 2 ? 'Next question' : 'See how far you got'}</button>
                  {pick !== it.q.answer && <Explain key={it.q.id} item={it} picked={pick} />}
                </div>
              ) : <p className="nudge">Answer it. A right answer drives the bus.</p>}
            </>
          )}
        </div>
      </div>
      <Road stops={SIGNS} at={right} onAt={() => {}} score={`${right}/3`} board="JAMB" />
    </section>
  )
}

const Faq = ({ q, children }: { q: string; children: React.ReactNode }) => (
  <details><summary>{q}</summary><p>{children}</p></details>
)

/** Where a score stands among 100 candidates, before and after. */
function Ahead() {
  const end = toluAt(TOLU_STOPS.length)
  const [up, setUp] = useState(false)
  const at = up ? end : TOLU_START
  return (
    <div className="ahead">
      <div>
      <h2>At {at}, Tolu is ahead of <Count to={ofHundred(at)} /> of every 100</h2>
      <p>In UTME 2025, 71 of every 100 candidates scored below 200. A few topics move you past a lot of people.</p>
      <div className="chips" role="group" aria-label="Tolu’s score">
        <button className="chip" aria-pressed={!up} onClick={() => setUp(false)}>Today, {TOLU_START}</button>
        <button className="chip" aria-pressed={up} onClick={() => setUp(true)}>After 5 topics, {end}</button>
      </div>
      <CrowdNote />
      </div>
      <Crowd from={TOLU_START} to={at} />
    </div>
  )
}
