import { useCallback, useEffect, useState } from 'react'

// The JAMB CBT can be done with 8 keys and no mouse: A B C D answer, N next, P previous, S submit, R reverse a submit.
const STEPS: { key: string; say: string }[] = [
  { key: 'B', say: 'The answer is Abuja. Press its letter.' },
  { key: 'N', say: 'Good. Press N for the next question.' },
  { key: 'D', say: 'The answer is 9. Press its letter.' },
  { key: 'P', say: 'Want to check question 1 again? Press P for previous.' },
  { key: 'S', say: 'Press S to submit. Do not worry, you can still come back.' },
  { key: 'R', say: 'Not ready? Press R to reverse it.' },
]
const QS = [
  { q: 'What is the capital of Nigeria?', o: ['Lagos', 'Abuja', 'Kano', 'Ibadan'] },
  { q: 'What is 3 × 3?', o: ['3', '6', '8', '9'] },
]
const ROWS = ['ABCD', 'NPSR']
const NAME: Record<string, string> = { N: 'next', P: 'previous', S: 'submit', R: 'reverse' }

/** A one-minute drill for students who have never used a computer in an exam. Works with a keyboard or by tapping the keys. */
export function Keys() {
  const [n, setN] = useState(0)
  const [miss, setMiss] = useState('')
  const want = STEPS[n]
  const press = useCallback((k: string) => {
    if (!want) return
    if (k === want.key) {
      setN(n + 1)
      setMiss('')
    } else if (ROWS.join('').includes(k)) setMiss(k)
  }, [n, want])
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!e.metaKey && !e.ctrlKey && !e.altKey) press(e.key.toUpperCase())
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [press])
  const at = n === 2 || n === 3 ? 1 : 0
  const picked = [n >= 1 ? 1 : -1, n >= 3 ? 3 : -1][at]
  return (
    <section className="keys">
      <div>
        <h2>{want ? 'JAMB needs only 8 keys. Learn them now.' : 'You know all 8 keys'}</h2>
        <p aria-live="polite">{want ? <>{want.say}{miss && <b> That was {miss}. Try {want.key}.</b>}</> : 'That is the whole exam: no mouse needed. Use the same keys in the mock.'}</p>
        <div className="caps">
          {ROWS.map((r) => (
            <div key={r}>
              {[...r].map((k) => (
                <button key={k} className={want?.key === k ? 'want' : ''} onClick={() => press(k)}>{k}<small>{NAME[k] ?? 'answer'}</small></button>
              ))}
            </div>
          ))}
        </div>
        {!want && <button className="quiet" onClick={() => setN(0)}>Do it again</button>}
      </div>
      <div className="screen" aria-hidden>
        {n === 5 ? (
          <p className="ask-sure"><b>Submit your exam?</b>Press R to go back</p>
        ) : (
          <>
            <p><b>Question {at + 1}</b>{QS[at].q}</p>
            <ol>{QS[at].o.map((x, i) => <li key={x} className={i === picked ? 'on' : ''}><b>{'ABCD'[i]}</b>{x}</li>)}</ol>
          </>
        )}
      </div>
    </section>
  )
}
