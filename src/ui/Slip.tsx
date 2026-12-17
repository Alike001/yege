import { useEffect, useRef, useState } from 'react'
import { aimFor, estimateAll, pathTo } from '../lib/engine'
import { EXAMPLE_POOLS, EXAMPLE_STATS, EXAMPLE_TARGET } from '../lib/example'
import { label } from '../lib/subjects'
import { Count } from './bits'

const ex = estimateAll(EXAMPLE_POOLS, EXAMPLE_STATS)
export const EX_TOTAL = ex.total
export const EX_PATH = pathTo(aimFor(ex.total, EXAMPLE_TARGET), ex.subjects, ex.total).path

/** The whole product in six seconds: a score, the topics that cost it, and the score after each one is fixed. */
export function Slip() {
  const [n, setN] = useState(0)
  const [run, setRun] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(EX_PATH.length)
    let t = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || t) return
      let i = 0
      t = window.setInterval(() => {
        setN(++i)
        if (i >= EX_PATH.length) clearInterval(t)
      }, 1100)
    }, { threshold: 0.4 })
    io.observe(box.current!)
    return () => {
      io.disconnect()
      clearInterval(t)
    }
  }, [run])
  const total = Math.round(EX_PATH.slice(0, n).reduce((a, t) => a + t.gain, EX_TOTAL))
  const done = n === EX_PATH.length
  return (
    <div className="slip page" ref={box}>
      <div className="slip-head">
        <div>
          <span className="stamp">Example student</span>
          <p className="slip-name">Tolu’s estimate</p>
        </div>
        <div className="score"><Count to={total} /><small> / 400</small></div>
      </div>
      <ol className="topics num">
        {EX_PATH.map((t, i) => (
          <li key={t.subject + t.name} className={i < n ? 'fixed' : ''}>
            <span className="t">{t.label}</span>
            <span className="s">{label(t.subject)}</span>
            <span className="m">{i < n ? '✓ ' : ''}+{Math.round(t.gain)}</span>
          </li>
        ))}
      </ol>
      <p className="slip-foot" aria-live="off">
        {done ? <b>Five topics. From {EX_TOTAL} to {total}.</b> : n ? 'Fixing one topic at a time…' : 'The 5 topics costing Tolu the most marks'}
        {done && <button className="link" onClick={() => { setN(0); setRun(run + 1) }}>Play again</button>}
      </p>
    </div>
  )
}
