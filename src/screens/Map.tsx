import { go, usePools, Waiting } from '../ui/bits'
import { reset, set, useSave } from '../lib/store'
import { aimFor, estimateAll, pathTo } from '../lib/engine'
import { ShareSlip } from '../ui/ShareSlip'
import { Result } from '../ui/Result'
import { LANGS } from '../lib/subjects'

export function MarksMap() {
  const s = useSave()
  const { pools, err, retry } = usePools(s.subjects)
  if (!s.checked) {
    go('/example')
    return null
  }
  if (!pools) return <Waiting err={err} retry={retry} />
  const { subjects, total } = estimateAll(pools, s.stats)
  const answered = subjects.reduce((a, x) => a + x.answered, 0)
  const fixes = pools.reduce((a, p) => a + p.questions.filter((q) => s.wrong[q.id]).length, 0)
  const target = aimFor(total, s.target)
  const { path } = pathTo(target, subjects, total)
  const first = s.history[0]?.total ?? total
  return (
    <>
      <div className="center">
        <p className="muted" style={{ marginBottom: 8 }}>Your likely JAMB score</p>
        <div className="score">{total} <small>/ 400</small></div>
        <p className="small muted" style={{ marginTop: 14 }}>
          Estimate from {answered} answers
          {total !== first && <>. You started at {first}</>}
          {s.streak.days > 1 && <>. {s.streak.days} days in a row</>}.
        </p>
      </div>

      <button className="btn" onClick={() => go('/today')}>
        Start today’s 15 minutes
      </button>

      <div className="pair" style={{ marginTop: 14 }}>
        <button className="btn ghost" onClick={() => go('/mock')}>Mock exam</button>
        <button className="btn ghost" onClick={() => go('/fix')}>Corrections{fixes > 0 && <span className="count">{fixes}</span>}</button>
      </div>

      <Result pools={pools} stats={s.stats} target={s.target} onTarget={(target) => set({ target })} />

      <h2 style={{ marginTop: 26 }}>More</h2>
      <div className="btn-col">
        <ShareSlip key={`${total}-${target}`} total={total} target={target} path={path} />
        <button className="btn ghost" onClick={() => go('/snap')}>Turn my notes into questions</button>
        <button className="btn ghost" onClick={() => go(`/asks/${s.subjects[1]}`)}>What JAMB really asks</button>
      </div>

      <details className="subj" style={{ marginTop: 22 }}>
        <summary><span>How is this worked out?</span></summary>
        <div className="inner small">
          <p>
            Marks you are losing on a topic = how often JAMB asks it × how often you miss it. Topic shares come from{' '}
            {pools.reduce((a, p) => a + p.totalQuestions, 0).toLocaleString()} real past questions in your 4 subjects. No AI is
            used for your score. Recent answers count more than old ones, and repeating a question within 3 days does not
            count. It is an estimate, not a JAMB result.
          </p>
        </div>
      </details>
      <details className="subj">
        <summary><span>Settings</span></summary>
        <div className="inner">
          <p className="small" style={{ marginBottom: 6 }}>Explain answers to me in</p>
          <div className="chips">
            {LANGS.map((l) => (
              <button key={l.id} className="chip sm" aria-pressed={s.lang === l.id} onClick={() => set({ lang: l.id })}>{l.label}</button>
            ))}
          </div>
          <div><button className="link" onClick={() => go('/setup')}>Change my subjects</button></div>
          <button className="link" onClick={() => { if (confirm('Delete your answers and start again?')) { reset(); go('/') } }}>
            Start again from zero
          </button>
        </div>
      </details>
    </>
  )
}
