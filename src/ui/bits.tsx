import { useEffect, useMemo, useRef, useState } from 'react'
import { cachedPool, loadPools } from '../lib/data'
import { useSave } from '../lib/store'
import type { Pool } from '../lib/types'
import { Danfo } from './Danfo'

export const go = (path: string) => {
  location.hash = path
}

/** A number that counts to its new value, so the score visibly moves. */
export function Count({ to }: { to: number }) {
  const [v, setV] = useState(to)
  const at = useRef(to)
  useEffect(() => {
    const a = at.current
    if (a === to) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const t0 = performance.now()
    let raf = 0
    const step = (t: number) => {
      const p = still ? 1 : Math.min(1, Math.max(0, (t - t0) / 900))
      at.current = Math.round(a + (to - a) * (1 - (1 - p) ** 3))
      setV(at.current)
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [to])
  return <>{v}</>
}

/** A number inside a headline. Danfo lettering makes figures hard to tell apart, so they use the plain font. */
export const N = ({ children }: { children: React.ReactNode }) => <span className="n">{children}</span>

/** Hides the menus while the student answers, like the real exam does. */
export function useFocus() {
  useEffect(() => {
    document.body.classList.add('focus')
    return () => document.body.classList.remove('focus')
  }, [])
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
      <div className="slim" role="alert">
        <h1>We could not get your questions</h1>
        <p>Check your data or Wi-Fi. After the first download, Yege works offline.</p>
        <button className="cta" onClick={retry}>Try again</button>
      </div>
    )
  return (
    <div className="waiting" role="status">
      <div className="waiting-bus"><Danfo /></div>
      <p>{text}</p>
    </div>
  )
}
