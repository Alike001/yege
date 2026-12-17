import { go, usePools, Waiting } from '../ui/bits'
import { reset, set, useSave } from '../lib/store'
import { aimFor, estimateAll, pathTo } from '../lib/engine'
import { ShareSlip } from '../ui/ShareSlip'
import { RoadView } from '../ui/RoadView'
import { Road } from '../ui/Road'
import { LANGS } from '../lib/subjects'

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
        intro={<>Your likely JAMB score is <b>{total} of 400</b>, from {answered} answers{total !== first && <>. You started at {first}</>}{s.streak.days > 1 && <>. {s.streak.days} days in a row</>}.</>}>
        <a className="cta" href="#/today">Practise 10 questions</a>
        <a className="quiet" href="#/mock">Sit a mock</a>
      </RoadView>

      <section className="wrap split foot-row">
        <div>
          <h2>Show your people</h2>
          <p>A picture of your score and your stops, for your WhatsApp status.</p>
          <ShareSlip key={`${total}-${target}`} total={total} target={target} path={path} />
        </div>
        <div>
          <details className="fold">
            <summary>How is my score worked out?</summary>
            <p>
              Marks you are losing on a topic = how often JAMB asks it × how often you miss it. Topic shares come from{' '}
              {pools.reduce((a, p) => a + p.totalQuestions, 0).toLocaleString()} past questions in your 4 subjects. No AI is used for your score.
              Recent answers count more than old ones, and repeating a question within 3 days does not count. It is an estimate, not a JAMB result.
            </p>
          </details>
          <details className="fold">
            <summary>Settings</summary>
            <p>Explain answers to me in</p>
            <div className="chips">
              {LANGS.map((l) => (
                <button key={l.id} className="chip" aria-pressed={s.lang === l.id} onClick={() => set({ lang: l.id })}>{l.label}</button>
              ))}
            </div>
            <div className="go">
              <a className="quiet" href="#/setup">Change my subjects</a>
              <button className="quiet" onClick={() => { if (confirm('Delete your answers and start again?')) { reset(); go('/') } }}>Start again from zero</button>
            </div>
          </details>
        </div>
      </section>
    </>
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
