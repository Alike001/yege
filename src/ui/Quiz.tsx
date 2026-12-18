import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Html, plain } from './Html'
import { Calc } from './Calc'
import { Danfo } from './Danfo'
import { label as subjLabel, LANGS } from '../lib/subjects'
import { get, reject, set, useSave } from '../lib/store'
import { getJSON } from '../lib/data'
import type { Item } from '../lib/engine'
import type { Answer } from '../lib/types'
import { brake, horn } from '../lib/sound'
import { say, streak } from '../lib/voice'

type Props = {
  items: Item[]
  topicLabel?: (subject: string, topic: string) => string
  onAnswer?: (a: Answer) => void
  onDone: (answers: Answer[]) => void
  top?: ReactNode
  road?: ReactNode // a race shows everybody's bus instead of one
  from?: number // questions already answered before the page was reopened
  aiExplain?: boolean
  canReport?: boolean
  cheer?: ReactNode // shown under the road when something worth celebrating happens
}

export function Quiz({ items, topicLabel, onAnswer, onDone, top, road, from = 0, aiExplain = true, canReport = false, cheer }: Props) {
  const [i, setI] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  const { mute } = useSave()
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
      if (a.correct) horn()
      else brake()
      // Praise three right in a row; after two wrong in a row, a calm word instead of silence.
      const run = streak(next.filter(Boolean).map((x) => x.correct))
      if (a.correct && run % 3 === 0) say('sharp', 300)
      if (!a.correct && run === 2) say('calm', 350)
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
  const pct = ((i + (done ? 1 : 0)) / items.length) * 100
  return (
    <div className="quiz">
      {road ?? <div className="trip" style={{ '--at': `${pct}%` } as React.CSSProperties}>
        <div className="trip-road" aria-hidden>
          {items.map((x, k) => <i key={x.q.id} className={answers[k] ? (answers[k].correct ? 'ok' : 'no') : ''} />)}
          <span><i className={done?.correct ? 'hop' : undefined}><Danfo /></i></span>
        </div>
        {top}
      </div>}
      {cheer}
      <div className="quiz-in">
        <div className="question">
          <p className="qmeta">
            <b>{from + i + 1} of {from + items.length}</b> {subjLabel(it.subject)}, {tl}
            {q.year > 1990 ? `, JAMB ${q.year}` : ''}
          </p>
          <Question q={q} />
          {calc && <Calc close={() => setCalc(false)} />}
        </div>
        <div className="answer">
          <ul className="opts" role="list">
            {q.options.map(([k, v]) => {
              const cls = ['opt']
              if (done) {
                if (k === q.answer) cls.push('right')
                else if (k === done.picked) cls.push('wrong')
              }
              return (
                <li key={k}>
                  <button className={cls.join(' ')} disabled={!!done} onClick={() => pick(k)} aria-label={`Option ${k}: ${plain(v)}`}>
                    <span className="bub">{k}</span>
                    <Html as="span" html={v.trim()} />
                  </button>
                </li>
              )
            })}
          </ul>
          {done && (
            <>
              <p className={`verdict ${done.correct ? 'ok' : 'no'}`} role="status">{done.correct ? 'Correct.' : `Not quite. The answer is ${q.answer}.`}</p>
              {q.why ? <p className="explain">{q.why}</p> : aiExplain && <Explain key={q.id} item={it} picked={done.picked} />}
            </>
          )}
          <div className="onward">
            <button className="cta" disabled={!done} onClick={next}>
              {!done ? 'Choose an answer' : i + 1 < items.length ? 'Next question' : 'See my result'}
            </button>
          </div>
          <div className="tools">
            <button className="quiet" aria-pressed={calc} onClick={() => setCalc(!calc)}>{calc ? 'Hide calculator' : 'Calculator'}</button>
            <button className="quiet" aria-pressed={!mute} onClick={() => set({ mute: !mute })}>{mute ? 'Sound is off' : 'Sound is on'}</button>
            {done && canReport && (bad.has(q.id)
              ? <span>Removed. It will not count.</span>
              : <button className="quiet" onClick={() => { reject(q.id); setBad(new Set(bad).add(q.id)) }}>Bad question? Remove it</button>)}
            <span className="kbd"><kbd>A</kbd> to <kbd>D</kbd> choose, <kbd>N</kbd> next</span>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Passage, instruction, question and diagram. Shared with the mock exam. */
export function Question({ q }: { q: Item['q'] }) {
  return (
    <>
      {q.passage && (
        <details className="passage" open>
          <summary>The passage</summary>
          <Html html={q.passage} />
        </details>
      )}
      {q.lead && <p className="lead">{plain(q.lead)}</p>}
      <Html className="qtext" html={q.text} />
      {q.image && <img src={q.image} alt="Diagram for this question" />}
    </>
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
      if (want.current === l) setState({ err: 'That did not load. Try again in a moment.' })
    }
  }
  if (!state.text && !state.busy && !state.err)
    return (
      <button className="btn ghost" onClick={() => run()}>Explain am in {LANGS.find((x) => x.id === lang)?.label}</button>
    )
  return (
    <div>
      <div className="chips" role="group" aria-label="Explanation language">
        {LANGS.map((l) => (
          <button
            key={l.id}
            className="chip"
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
      {state.busy && <p className="explain">Writing it now…</p>}
      {state.err && <p className="explain">{state.err}</p>}
      {state.text && <p className="explain">{state.text}</p>}
    </div>
  )
}
