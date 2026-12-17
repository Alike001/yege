import { useState } from 'react'
import { useSave } from '../lib/store'
import { EXAMPLE_POOLS } from '../lib/example'
import { daysToExam } from '../lib/exam'
import type { Item } from '../lib/engine'
import { SUBJECTS } from '../lib/subjects'
import { Crowd, CrowdNote } from '../ui/Crowd'
import { Tour } from '../ui/Tour'
import { Count } from '../ui/bits'
import { ofHundred } from '../lib/crowd'
import { TOLU_START, TOLU_STOPS, toluAt } from '../lib/tolu'
import { Explain } from '../ui/Quiz'

const MATHS = EXAMPLE_POOLS[1].topics.slice(0, 6)
const SAMPLE: Item = {
  subject: 'mathematics',
  q: { id: 'home-sample', text: 'If 2x + 1 = 11, what is x?', options: [['A', '3'], ['B', '5'], ['C', '8'], ['D', '15']], answer: 'B', year: 0, topic: 'algebra' },
}

export function Home() {
  const s = useSave()
  const days = daysToExam()
  const start = s.checked ? '#/map' : '#/setup'
  const BOARD: [string, string, string, string][] = [
    ['Find my marks', 'Answer 12 past questions, get your likely score', '6 min', '#/setup'],
    ['Practise', '10 questions on the topics worth most to you', '15 min', '#/practise'],
    ['Mock exam', 'A real exam hall: 4 subjects, a clock, and the same keys JAMB uses', '27 min or 2 hrs', '#/mock'],
    ['Topics', 'What JAMB asks most in 12 subjects, with 2-minute lessons', '2 min', '#/asks'],
    ['Corrections', 'Questions you missed, until you get them right', '5 min', '#/fix'],
    ['My notes', 'Snap a page of notes, get 5 questions from it', '3 min', '#/snap'],
  ]
  return (
    <>
        <section className="hero">
          <div className="wrap hero-top">
            <h1>Know your JAMB score. Then raise it.</h1>
            <div>
              <p>Answer 12 past questions. See your likely score, and the few topics that will raise it most.</p>
              <div className="go">
                <a className="cta" href={start}>{s.checked ? 'Back to my road' : 'Find my marks'}</a>
                <a className="quiet" href="#/example">See an example</a>
              </div>
              <p className="fine">Free, no sign-up, works offline.</p>
            </div>
          </div>
          <Tour />
        </section>

        <Try />

        <section className="depart">
          <div className="wrap">
            <h2>Where do you want to go?</h2>
            <ul>
              {BOARD.map(([name, what, time, to]) => (
                <li key={name}><a href={to}><b>{name}</b><span>{what}</span><em>{time}</em></a></li>
              ))}
            </ul>
            <p>After any practice you can send a friend the same 10 questions on WhatsApp. They need no account.</p>
          </div>
        </section>

        <section className="wrap why">
          <Race />
          <div>
            <h2>Some topics carry more marks</h2>
            <p>Out of every 100 JAMB Maths questions, 33 are Algebra and 3 are Trigonometry. Yege sends you to the big ones first.</p>
            <ul className="pay">
              {MATHS.map((t) => (
                <li key={t.name}><span>{t.label}</span><i style={{ width: `${(t.pct / MATHS[0].pct) * 100}%` }} /><b>{Math.round(t.pct)}</b></li>
              ))}
            </ul>
            <a className="quiet" href="#/asks">See your own subjects</a>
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
              We leave out questions on old set novels. The 2027 novel is Wounds to Wings, so read it.
            </Faq>
            <Faq q="Is this better than random practice?">
              On 6,000 simulated students (not real ones), Yege’s order gained a little more than random questions and much more than giving
              every topic equal time. The test is in <a href="https://github.com/Alike001/yege" target="_blank" rel="noreferrer">our open code</a>.
            </Faq>
            <Faq q="What happens to my data?">
              Your answers stay on your phone. After your first visit, practice and mocks work without data. Only a photo of notes, or a question you ask to have explained, goes to Google Gemini.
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

const Faq = ({ q, children }: { q: string; children: React.ReactNode }) => (
  <details><summary>{q}</summary><p>{children}</p></details>
)

function Try() {
  const [p, setP] = useState<string | null>(null)
  const q = SAMPLE.q
  return (
    <section className="wrap try">
      <div>
        <h2>{!p ? 'Try one. Tap an answer.' : p === q.answer ? 'Correct.' : 'Not quite. It is B.'}</h2>
        {!p ? (
          <p>Get stuck and Yege explains it in English, Pidgin, Yorùbá, Hausa or Igbo.</p>
        ) : (
          <div role="status">
            <p>That was Algebra, 33 of every 100 JAMB Maths questions. Now ask for the explanation in your own language.</p>
            <Explain item={SAMPLE} picked={p} />
          </div>
        )}
      </div>
      <div className="card">
        <p className="q">{q.text}</p>
        <ul>
          {q.options.map(([k, v]) => (
            <li key={k}>
              <button className={p ? (k === q.answer ? 'right' : k === p ? 'wrong' : '') : ''} disabled={!!p} onClick={() => setP(k)}><b>{k}</b>{v}</button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Where a score stands among 100 candidates, before and after. */
function Race() {
  const end = toluAt(TOLU_STOPS.length)
  const [up, setUp] = useState(false)
  const at = up ? end : TOLU_START
  return (
    <div>
      <h2>At {at}, Tolu is ahead of <Count to={ofHundred(at)} /> of every 100</h2>
      <p>In UTME 2025, 71 of every 100 candidates scored below 200. A few topics move you past a lot of people.</p>
      <div className="chips" role="group" aria-label="Tolu’s score">
        <button className="chip" aria-pressed={!up} onClick={() => setUp(false)}>Today, {TOLU_START}</button>
        <button className="chip" aria-pressed={up} onClick={() => setUp(true)}>After 5 topics, {end}</button>
      </div>
      <Crowd from={TOLU_START} to={at} />
      <CrowdNote />
    </div>
  )
}
