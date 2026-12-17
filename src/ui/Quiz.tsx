import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Html, plain } from './Html'
import { Calc } from './Calc'
import { label as subjLabel, LANGS } from '../lib/subjects'
import { get, reject, set } from '../lib/store'
import { getJSON } from '../lib/data'
import type { Item } from '../lib/engine'
import type { Answer } from '../lib/types'

type Props = {
  items: Item[]
  topicLabel?: (subject: string, topic: string) => string
  onAnswer?: (a: Answer) => void
  onDone: (answers: Answer[]) => void
  top?: ReactNode
  aiExplain?: boolean
  canReport?: boolean
}

export function Quiz({ items, topicLabel, onAnswer, onDone, top, aiExplain = true, canReport = false }: Props) {
  const [i, setI] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [calc, setCalc] = useState(false)
  const [bad, setBad] = useState(() => new Set<string>())
  const it = items[i]
  const q = it.q
  const done = answers[i]

  const pick = useCallback(
    (k: string) => {
      if (answers[i]) return
      const a: Answer = { id: q.id, subject: it.subject, topic: q.topic, picked: k, correct: k === q.answer }
      const next = [...answers]
      next[i] = a
      setAnswers(next)
      onAnswer?.(a)
    },
    [answers, i, q, it, onAnswer],
  )
  const next = useCallback(() => {
    if (!answers[i]) return
    if (i + 1 < items.length) {
      setI(i + 1)
      window.scrollTo({ top: 0 })
    } else onDone(answers.filter((a) => !bad.has(a.id)))
  }, [answers, i, items.length, onDone, bad])

  // Same keys as the real JAMB CBT: A-D to choose, N for next.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return
      const k = e.key.toUpperCase()
      if (q.options.some(([o]) => o === k)) pick(k)
      else if (k === 'N' || k === 'ENTER') next()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [pick, next, q])

  const tl = topicLabel?.(it.subject, q.topic) || q.topic.replace(/-/g, ' ')
  return (
    <div>
      {top}
      <div className="qmeta">
        <span>
          Question <b>{i + 1}</b> of {items.length}
        </span>
        <span>
          {subjLabel(it.subject)} · {tl}
          {q.year > 1990 ? ` · JAMB ${q.year}` : ''}
        </span>
      </div>
      <div className="progress" aria-hidden>
        <i style={{ width: `${((i + (done ? 1 : 0)) / items.length) * 100}%` }} />
      </div>

      <div className="page">
        {q.passage && (
          <details className="passage" open>
            <summary>Read the passage</summary>
            <Html html={q.passage} />
          </details>
        )}
        {q.lead && <div className="lead">{plain(q.lead)}</div>}
        <Html className="qtext" html={q.text} />
        {q.image && <img src={q.image} alt="Diagram for this question" loading="lazy" />}

        <ul className="opts" role="list">
          {q.options.map(([k, v]) => {
            const cls = ['opt']
            if (done) {
              if (k === q.answer) cls.push('right')
              else if (k === done.picked) cls.push('wrong', 'picked')
            }
            return (
              <li key={k}>
                <button className={cls.join(' ')} disabled={!!done} onClick={() => pick(k)} aria-label={`Option ${k}: ${plain(v)}`}>
                  <span className="bub">{k}</span>
                  <Html as="span" html={v} />
                </button>
              </li>
            )
          })}
        </ul>

        {done && (
          <>
            <div className="verdict" role="status">
              {done.correct ? (
                <>
                  <span className="tick">✓</span> Correct
                </>
              ) : (
                <>
                  <span className="tick">✗</span> Not quite. The answer is {q.answer}.
                </>
              )}
            </div>
            {q.why ? <div className="explain">{q.why}</div> : aiExplain && <Explain key={q.id} item={it} picked={done.picked} />}
            {canReport && (bad.has(q.id) ? (
              <p className="small" style={{ margin: '10px 0 0' }}>Removed. It will not count and you will not see it again.</p>
            ) : (
              <button className="link small" onClick={() => { reject(q.id); setBad(new Set(bad).add(q.id)) }}>Bad question? Remove it</button>
            ))}
          </>
        )}
      </div>

      <div className="btn-col">
        <button className="btn" disabled={!done} onClick={next}>
          {i + 1 < items.length ? 'Next question' : 'See my result'}
        </button>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button className="link" onClick={() => setCalc(!calc)}>
            {calc ? 'Hide calculator' : 'Calculator'}
          </button>
          <span className="kbd">
            Keys like the real CBT: <kbd>A</kbd>–<kbd>D</kbd> choose, <kbd>N</kbd> next
          </span>
        </div>
        {calc && <Calc />}
      </div>
    </div>
  )
}

export function Explain({ item, picked }: { item: Item; picked: string | null }) {
  const [lang, setLang] = useState(get().lang)
  const [state, setState] = useState<{ text?: string; err?: string; busy?: boolean }>({})
  const q = item.q
  const want = useRef('') // the language asked for last; a slower earlier reply must not overwrite it
  const run = async (l = lang) => {
    want.current = l
    const cached = localStorage.getItem(`yege:x:${q.id}:${l}`)
    if (cached) return setState({ text: cached })
    if (!navigator.onLine) return setState({ err: 'You are offline. Explanations need a little data (about 1 KB).' })
    setState({ busy: true })
    try {
      const r = await getJSON<{ text: string }>('/api/ai', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mode: 'explain', lang: l, question: q.text, passage: !!q.passage, options: q.options, answer: q.answer, picked }),
      })
      localStorage.setItem(`yege:x:${q.id}:${l}`, r.text)
      if (want.current === l) setState({ text: r.text })
    } catch {
      if (want.current === l) setState({ err: 'The teacher is busy right now. Try again in a moment.' })
    }
  }
  if (!state.text && !state.busy && !state.err)
    return (
      <div style={{ marginTop: 10 }}>
        <button className="btn ghost" onClick={() => run()}>
          Explain am <span className="sub">in {LANGS.find((x) => x.id === lang)?.label}</span>
        </button>
      </div>
    )
  return (
    <div>
      <div className="chips" style={{ margin: '10px 0 4px' }} role="group" aria-label="Explanation language">
        {LANGS.map((l) => (
          <button
            key={l.id}
            className="chip sm"
            aria-pressed={l.id === lang}
            onClick={() => {
              setLang(l.id)
              set({ lang: l.id })
              run(l.id)
            }}
          >
            {l.label}
          </button>
        ))}
      </div>
      {state.busy && <div className="explain muted">Teacher is writing…</div>}
      {state.err && <div className="explain">{state.err}</div>}
      {state.text && <div className="explain">{state.text}</div>}
    </div>
  )
}
