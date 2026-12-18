import { go, usePools, Waiting } from '../ui/bits'
import { reset, set, useSave } from '../lib/store'
import { aimFor, estimateAll, pathTo } from '../lib/engine'
import { ShareSlip } from '../ui/ShareSlip'
import { RoadView } from '../ui/RoadView'
import { Road } from '../ui/Road'
import { label, LANGS } from '../lib/subjects'

export function MyRoad() {
  const s = useSave()
  const { pools, err, retry } = usePools(s.subjects)
  if (!s.checked) return <NotYet />
  if (!pools) return <Waiting err={err} retry={retry} />
  const { subjects, total } = estimateAll(pools, s.stats)
  const answered = subjects.reduce((a, x) => a + x.answered, 0)
  const target = aimFor(total, s.target)
  const { path } = pathTo(target, subjects, total)
  const first = s.history[0]?.total ?? total
  return (
    <>
      <RoadView pools={pools} stats={s.stats} target={s.target} onTarget={(target) => set({ target })}
        intro={<>Your likely JAMB score is <b>{total} of 400</b>, from {answered} answers{total !== first && <>. You started at {first}</>}{s.streak.days > 1 && <>. {s.streak.days} days in a row</>}. <a href="#/map" onClick={(e) => { e.preventDefault(); document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' }) }}>How?</a></>}>
        <a className="cta" href="#/today">Practise 10 questions</a>
        <a className="quiet" href="#/mock">Sit a mock</a>
      </RoadView>

      <section className="wrap split foot-row">
        <div>
          <h2>Show your people</h2>
          <p>A picture of your score and your stops, for your WhatsApp status.</p>
          <ShareSlip key={`${total}-${target}`} total={total} target={target} path={path} />
        </div>
        <div className="how" id="how">
          <h2>How your score is worked out</h2>
          <ol className="how-steps">
            <li>Each subject is out of 100. JAMB’s past papers show how much of it each topic takes: in Physics, for example, Mechanics is about a fifth.</li>
            <li>From your answers, Yege estimates how often you get each topic right. Before you have answered a topic, it uses your average in that subject, and never less than 1 in 4, because guessing gets that.</li>
            <li>Topic share × how often you are right, added up for all topics, gives the subject’s marks. Your 4 subjects together make the score over 400.</li>
          </ol>
          <p className="fine">
            Topic shares come from {pools.reduce((a, p) => a + p.totalQuestions, 0).toLocaleString()} past questions in your 4 subjects. No AI decides your score.
            Recent answers count more than old ones, and repeating a question within 3 days does not count. It is an estimate, not a JAMB result.
          </p>
        </div>
      </section>
      <Settings />
    </>
  )
}

/** Everything you can change, in plain sight. */
function Settings() {
  const s = useSave()
  return (
    <section className="wrap settings" aria-labelledby="settings">
      <h2 id="settings">Settings</h2>
      <ul className="rows">
        <li>
          <div><b>Your subjects</b><span>{s.subjects.map(label).join(', ')}</span></div>
          <a className="btn ghost" href="#/setup">Change</a>
        </li>
        <li>
          <div><b>Explain answers in</b><span>When you tap “Explain am” after an answer</span></div>
          <div className="seg" role="group" aria-label="Language">
            {LANGS.map((l) => <button key={l.id} aria-pressed={s.lang === l.id} onClick={() => set({ lang: l.id })}>{l.label}</button>)}
          </div>
        </li>
        <li>
          <div><b>Sound and voice</b><span>The horn, the brakes and the conductor’s voice</span></div>
          <div className="seg" role="group" aria-label="Sound">
            <button aria-pressed={!s.mute} onClick={() => set({ mute: false })}>On</button>
            <button aria-pressed={!!s.mute} onClick={() => set({ mute: true })}>Off</button>
          </div>
        </li>
        <li>
          <div><b>Start again from zero</b><span>Deletes your answers and score on this phone. It cannot be undone.</span></div>
          <button className="btn ghost danger" onClick={() => { if (confirm('Delete your answers and start again?')) { reset(); go('/') } }}>Start again</button>
        </li>
      </ul>
    </section>
  )
}

/** Nobody is thrown out: a new visitor sees what this page will be, and the one thing to do. */
function NotYet() {
  const s = useSave()
  return (
    <section className="hero fill">
      <div className="wrap hero-top">
        <h1>Your bus has not left yet</h1>
        <div>
          <p>Answer 12 past questions. Your score goes on the bus, and your weak topics become the stops.</p>
          <div className="go">
            <a className="cta" href={s.subjects.length ? '#/check' : '#/setup'}>Find my marks</a>
            <a className="quiet" href="#/example">See Tolu’s road</a>
          </div>
        </div>
      </div>
      <Road stops={[]} at={0} onAt={() => {}} score="?" board="JAMB" />
    </section>
  )
}
