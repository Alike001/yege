import { go, usePools, Waiting } from '../ui/bits'
import { reset, set, useSave } from '../lib/store'
import { estimateAll, nextTarget, pathTo } from '../lib/engine'
import { label, LANGS } from '../lib/subjects'

export function MarksMap() {
  const s = useSave()
  const { pools, err, retry } = usePools(s.subjects)
  if (!s.checked) {
    go('/')
    return null
  }
  if (!pools) return <Waiting err={err} retry={retry} />
  const { subjects, total } = estimateAll(pools, s.stats)
  const target = nextTarget(total)
  const { path, reachable } = pathTo(target, subjects, total)
  const answered = subjects.reduce((a, x) => a + x.answered, 0)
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

      <div className="page" style={{ marginTop: 22 }}>
        <h2>Your path to {target}</h2>
        <p className="small">
          {reachable
            ? `Get good at these ${path.length === 1 ? 'one topic' : `${path.length} topics`}, in this order, and your estimate reaches ${target}.`
            : 'Start with the topics worth the most marks to you.'}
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
      </div>

      <h2>Where your marks are going</h2>
      {subjects.map((x) => (
        <details className="subj" key={x.subject}>
          <summary><span>{label(x.subject)}</span><b>{Math.round(x.score)}/100</b></summary>
          <div className="inner">
            <ul className="topics">
              {x.topics.filter((t) => t.stake >= 0.5).slice(0, 8).map((t) => (
                <li key={t.name}>
                  <span className="t">{t.label}</span>
                  <span className="s">{t.n ? `You got ${t.c} of ${t.n}` : 'Not tried yet'}</span>
                  <span className="m">−{Math.round(t.stake)}<small>marks</small></span>
                  <span className="bar" aria-hidden><i style={{ width: `${Math.min(100, t.stake * 2.5)}%` }} /></span>
                </li>
              ))}
            </ul>
          </div>
        </details>
      ))}

      <button className="btn ghost" style={{ marginTop: 18 }} onClick={() => go('/snap')}>
        Turn my notes into questions
      </button>

      <details className="subj" style={{ marginTop: 22 }}>
        <summary><span>How is this worked out?</span></summary>
        <div className="inner small">
          <p>
            Marks you are losing on a topic = how often JAMB asks it × how often you miss it. Topic shares come from{' '}
            {pools.reduce((a, p) => a + p.totalQuestions, 0).toLocaleString()} real past questions in your 4 subjects. No AI is
            used for your score. It is an estimate, not a JAMB result.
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
