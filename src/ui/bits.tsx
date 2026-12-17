import { useEffect, useMemo, useRef, useState } from 'react'
import { cachedPool, loadPools } from '../lib/data'
import { useSave } from '../lib/store'
import type { Pool } from '../lib/types'

export const go = (path: string) => {
  location.hash = path
}

/** A number that counts to its new value, so the score visibly moves. */
export function Count({ to }: { to: number }) {
  const [v, setV] = useState(to)
  const from = useRef(to)
  useEffect(() => {
    const a = from.current
    if (a === to) return
    from.current = to
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setV(to)
    const t0 = performance.now()
    let raf = 0
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 600)
      setV(Math.round(a + (to - a) * (1 - (1 - p) ** 3)))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      setV(to)
    }
  }, [to])
  return <>{v}</>
}

export function Ticker({ total, start }: { total: number; start: number }) {
  const d = total - start
  return (
    <div className="ticker" aria-label={`Estimated score ${total} of 400`}>
      <span className="small">Your estimate</span>
      <b key={total} className="bump">
        <Count to={total} />
      </b>
      <span className="small">/ 400</span>
      {d !== 0 && <span className={`delta ${d > 0 ? 'up' : 'down'}`}>{d > 0 ? `up ${d}` : `down ${-d}`}</span>}
    </div>
  )
}

export function usePools(subjects: string[]) {
  const key = subjects.join()
  const [pools, setPools] = useState<Pool[] | null>(() => {
    const c = subjects.map(cachedPool)
    return c.length && c.every(Boolean) ? (c as Pool[]) : null
  })
  const [err, setErr] = useState(false)
  const [tries, setTries] = useState(0)
  useEffect(() => {
    let live = true
    setErr(false)
    if (key)
      loadPools(key.split(',')).then(
        (p) => live && setPools((old) => old ?? p),
        () => live && setErr(true),
      )
    return () => {
      live = false
    }
  }, [key, tries])
  const { hidden } = useSave()
  const shown = useMemo(() => pools?.map((p) => ({ ...p, questions: p.questions.filter((q) => !hidden[q.id]) })) ?? null, [pools, hidden])
  return { pools: shown, err: err && !pools, retry: () => setTries((t) => t + 1) }
}

export function Waiting({ err, retry, text = 'Getting real JAMB questions…' }: { err?: boolean; retry?: () => void; text?: string }) {
  if (err)
    return (
      <div className="box center" role="alert">
        <h2>We could not get your questions</h2>
        <p>Check your data or Wi-Fi. After the first download, Yege works offline.</p>
        <button className="btn" onClick={retry}>Try again</button>
      </div>
    )
  return (
    <div className="center" style={{ padding: '60px 0' }} role="status">
      <div className="spin" />
      <p>{text}</p>
    </div>
  )
}
