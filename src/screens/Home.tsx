import { useState } from 'react'
import { go } from '../ui/bits'
import { useSave } from '../lib/store'
import { EX_PATH, EX_TOTAL, Slip } from '../ui/Slip'
import { Scene186, SceneFix, SceneMark, SceneRandom } from '../ui/art'
import { EXAMPLE_POOLS, EXAMPLE_TARGET } from '../lib/example'
import { daysToExam } from '../lib/exam'
import { MASTERED } from '../lib/engine'
import { SUBJECTS } from '../lib/subjects'

const SUN = 'https://thesun.ng/poor-performance-familiar-hiccups-overshadow-2026-utme/'
const MATHS = EXAMPLE_POOLS[1].topics.slice(0, 6)
const OPTS: [string, string][] = [['A', '3'], ['B', '5'], ['C', '8'], ['D', '15']]

export function Home() {
  const s = useSave()
  const start = () => go(s.checked ? '/map' : '/setup')
  const cta = s.checked ? 'Back to my marks' : 'Find my marks'
  const days = daysToExam()
  return (
    <div className="land">
      <section className="hero">
        <div>
          <h1>
            Find the JAMB marks you are <span className="mark">losing</span>.
          </h1>
          <p className="lede">
            Answer 12 past questions. Yege estimates your score and shows the few topics that will raise it most. Then you fix them,
            15 minutes a day.
          </p>
          <div className="btn-col">
            <button className="btn" onClick={start}>{cta} {!s.checked && <span className="sub">about 6 minutes</span>}</button>
            <button className="btn ghost" onClick={() => go('/example')}>See an example result</button>
          </div>
          <p className="small muted" style={{ marginTop: 14 }}>Free. No sign-up, nothing to install. Practise offline after the first load.</p>
        </div>
        <Slip />
      </section>

      <section>
        <h2 className="h-big">The story of {EX_TOTAL}</h2>
        <p className="muted">Tolu is an example student. The topic weights come from real JAMB papers.</p>
        <div className="story">
          <figure>
            <Scene186 score={EX_TOTAL} />
            <figcaption>Tolu scored <b>{EX_TOTAL}</b>. The course Tolu wants asks for {EXAMPLE_TARGET}.</figcaption>
          </figure>
          <figure>
            <SceneRandom />
            <figcaption>So Tolu answers random past questions every night. Many are on topics JAMB rarely asks, or ones Tolu already knows.</figcaption>
          </figure>
          <figure>
            <SceneMark topics={[EX_PATH[0].label, EX_PATH[1].label, EX_PATH[2].label]} />
            <figcaption>Yege marks Tolu’s answers and circles the <b>{EX_PATH.length} topics</b> costing Tolu the most marks.</figcaption>
          </figure>
          <figure>
            <SceneFix />
            <figcaption>Now Tolu spends 15 minutes a day mostly on those, even with no data. The estimate moves after every answer.</figcaption>
          </figure>
        </div>
      </section>

      <section className="two">
        <div>
          <h2 className="h-big">Half are almost there</h2>
          <p>
            About 1.9 million UTME 2026 results, on one answer sheet. Each bubble is about 47,000 people.
          </p>
          <ul className="key">
            <li><i className="b hi" /> <span><b>22 in 100</b> reached 200 or more</span></li>
            <li><i className="b mid" /> <span><b>52 in 100</b> stopped between 160 and 199</span></li>
            <li><i className="b" /> <span><b>26 in 100</b> scored below 160</span></li>
          </ul>
          <p className="small muted">
            From figures in <a href={SUN} target="_blank" rel="noreferrer">The Sun, April 2026</a>. Experts there blame late and poor preparation.
          </p>
        </div>
        <div className="sheet page" role="img" aria-label="40 answer bubbles: 9 filled red for 200 and above, 21 shaded for 160 to 199, 10 empty for below 160">
          {Array.from({ length: 40 }, (_, i) => <i key={i} className={`b ${i < 9 ? 'hi' : i < 30 ? 'mid' : ''}`} />)}
        </div>
      </section>

      <section className="two">
        <div>
          <h2 className="h-big">Same effort, different marks</h2>
          <p>
            JAMB does not ask every topic equally. In Maths, Algebra comes up about ten times as often as Trigonometry. Yege puts your
            15 minutes where the marks are.
          </p>
          <button className="btn ghost" onClick={() => go('/asks/mathematics')}>See what JAMB asks in your subject</button>
        </div>
        <div className="page">
          <p className="small muted" style={{ marginBottom: 6 }}>Out of every 100 JAMB Maths questions</p>
          {MATHS.map((t) => (
            <div className="hbar" key={t.name}>
              <span>{t.label}</span>
              <span className="bar"><i style={{ width: `${(t.pct / MATHS[0].pct) * 100}%` }} /></span>
              <b>{Math.round(t.pct)}</b>
            </div>
          ))}
        </div>
      </section>

      <TryOne />

      <section>
        <h2 className="h-big">What you get</h2>
        <div className="gets">
          <div><h3>Your path, in order</h3><p>Choose 150, 200, 250 or 300. Yege lists the topics that get you there and spreads them over the {days || 'remaining'} days to UTME.</p></div>
          <div><h3>Full mock exam</h3><p>180 questions, 2 hours, score over 400. A short 27-minute one too. If your battery dies, carry on where you stopped.</p></div>
          <div><h3>Corrections</h3><p>Every question you miss comes back until you have got it right twice.</p></div>
          <div><h3>Explain am</h3><p>Any answer explained in English, Pidgin, Yorùbá, Hausa or Igbo.</p></div>
          <div><h3>Your notes, as questions</h3><p>Take a photo of one page. Get 5 questions from it.</p></div>
          <div><h3>Challenge a friend</h3><p>Send a WhatsApp link. They answer the same 10 questions, no account needed.</p></div>
          <div><h3>No data? Still works</h3><p>Questions stay on your phone after the first load. The app itself is smaller than most photos.</p></div>
          <div><h3>The exam’s own keys</h3><p>A, B, C, D to answer and N for next, with a calculator on screen.</p></div>
          <div><h3>Your result picture</h3><p>One picture of your score and path, ready for your WhatsApp status or X.</p></div>
        </div>
      </section>

      <section>
        <h2 className="h-big">Questions people ask</h2>
        <Faq q="Is the score real?">
          It is an estimate, not a JAMB result, and we have not yet compared it with real results. It gets steadier as you answer more. The
          working is simple: how often JAMB asks a topic, times how often you miss it. No AI touches your score.
        </Faq>
        <Faq q={`What does “+${Math.round(EX_PATH[0].gain)} marks” mean?`}>
          It is how much your estimate would rise if you got {MASTERED * 100}% of that topic right.
        </Faq>
        <Faq q="Is this better than random practice?">
          We tested the order on 6,000 simulated students, not real ones. Over 30 days it gained a little more than random past questions,
          and much more than giving every topic equal time. It helped slow learners most. You can run the test yourself:{' '}
          <a href="https://github.com/Alike001/yege" target="_blank" rel="noreferrer">the code is open</a>.
        </Faq>
        <Faq q="Where do the questions come from?">
          From JAMB past papers collected by <a href="https://aloc.com.ng" target="_blank" rel="noreferrer">ALOC Station</a>. Questions made from
          your notes are written by AI and are kept apart from your estimate.
        </Faq>
        <Faq q="What about the JAMB novel?">
          JAMB’s novel for 2027 is Wounds to Wings by Samuel Adekoya. There are no past questions on it yet, so read the book. Yege leaves
          out questions on older novels, because they cannot help you.
        </Faq>
        <Faq q="Which subjects?">English, {SUBJECTS.map((x) => x.label).join(', ')}.</Faq>
        <Faq q="Does it cost anything?">No. There is no payment, no account and no advert.</Faq>
        <Faq q="What do you keep about me?">
          Your answers stay on your phone. A photo of notes, or a question you ask to have explained, goes to Google Gemini to get a reply.
        </Faq>
      </section>

      <section className="last">
        <h2 className="h-big">{days ? `${days} days to UTME 2027` : 'UTME 2027 is here'}</h2>
        <p>Six minutes from now, you can know exactly what to read first.</p>
        <button className="btn red" onClick={start}>{cta}</button>
        <p className="small" style={{ marginTop: 18 }}>Yege means “to pass” in Yorùbá.</p>
      </section>
    </div>
  )
}

const Faq = ({ q, children }: { q: string; children: React.ReactNode }) => (
  <details className="subj">
    <summary><span>{q}</span></summary>
    <div className="inner"><p>{children}</p></div>
  </details>
)

function TryOne() {
  const [p, setP] = useState<string | null>(null)
  return (
    <section className="two">
      <div>
        <h2 className="h-big">Try one now</h2>
        <p>This is how Yege feels. Tap an answer.</p>
        {p && (
          <div role="status">
            <div className="verdict"><span className="tick">{p === 'B' ? '✓' : '✗'}</span> {p === 'B' ? 'Correct' : 'The answer is B'}</div>
            <p>2x + 1 = 11, so 2x = 10 and x = 5. This is Algebra, the biggest topic in JAMB Maths.</p>
          </div>
        )}
      </div>
      <div className="page">
        <div className="qtext">If 2x + 1 = 11, what is x?</div>
        <ul className="opts" role="list">
          {OPTS.map(([k, v]) => (
            <li key={k}>
              <button className={`opt ${p ? (k === 'B' ? 'right' : k === p ? 'wrong picked' : '') : ''}`} disabled={!!p} onClick={() => setP(k)}>
                <span className="bub">{k}</span> {v}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
