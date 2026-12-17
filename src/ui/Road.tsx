import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { TOLU_STOPS, TOLU_TARGET, toluAt } from '../lib/tolu'
import { label } from '../lib/subjects'
import { Danfo } from './Danfo'
import { Count } from './bits'

const N = TOLU_STOPS.length
// Distant roofline, one path, drawn once for the widest road.
const CITY = (() => {
  const h = [34, 52, 40, 70, 46, 30, 88, 58, 42, 64, 36, 50, 76, 44, 32, 60, 48, 80, 38, 54]
  let d = 'M0 100'
  for (let x = 0, i = 0; x < 2400; i++) {
    const w = 38 + ((i * 29) % 46)
    d += ` V${100 - h[i % h.length]} H${x + w} V${i % 3 ? 100 - h[(i + 7) % h.length] / 2 : 100} H${x + w + 14}`
    x += w + 14
  }
  return `${d} V100 Z`
})()

/** Tolu's journey. Tap a stop and the bus drives there; the number on the bus is the estimate after those topics. */
export function Road() {
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(1200)
  const [n, setN] = useState(0)
  const auto = useRef(true)
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => {
      if (!auto.current || document.hidden) return
      setN((x) => {
        if (x >= N - 1) auto.current = false
        return Math.min(N, x + 1)
      })
    }, 2100)
    return () => clearInterval(t)
  }, [])
  const drive = (to: number) => {
    auto.current = false
    setN(to)
  }

  const phone = w < 720
  const bus = phone ? 218 : Math.min(330, Math.max(260, w * 0.22))
  const pad = phone ? 14 : Math.max(24, (w - 1240) / 2)
  const gap = Math.max(phone ? 166 : 178, (w - 2 * pad - bus) / N)
  const x = pad + n * gap
  const world = 2 * pad + bus + N * gap
  const cam = Math.max(0, Math.min(x - (w - bus) / 2, world - w))
  const last = n ? TOLU_STOPS[n - 1] : null
  const done = n === N
  return (
    <div className="road-wrap">
      <div className="road" ref={box}>
        <svg className="city" style={{ transform: `translateX(${-cam * 0.25}px)` }} width="2400" height="100" aria-hidden><path d={CITY} /></svg>
        <div className="world" style={{ width: world, transform: `translateX(${-cam}px)` }}>
          {TOLU_STOPS.map((t, i) => (
            <button
              key={t.subject + t.name}
              className={`stop ${i < n ? 'won' : ''}`}
              style={{ left: pad + (i + 1) * gap + bus / 2, width: gap - 14 }}
              onClick={() => drive(i + 1)}
              aria-label={`${t.label}, ${label(t.subject)}, worth ${Math.round(t.gain)} marks`}
            >
              <span className="plate">
                <b>{t.label}</b>
                <i>+{Math.round(t.gain)}</i>
              </span>
            </button>
          ))}
          <div className="bus" style={{ width: bus, transform: `translateX(${x}px)` }}>
            <Danfo score={toluAt(n)} board={`JAMB ${TOLU_TARGET}`} roll={((n * gap) / (bus * 0.065 * 6.283)) * 360} />
          </div>
        </div>
      </div>
      <div className="ride">
        <p aria-live="polite">
          {!last ? <><b>Tolu’s estimate is {toluAt(0)}.</b> Each stop is a topic, with the marks it can add.</>
            : done ? <><b>Five topics, {toluAt(0)} to <Count to={toluAt(n)} />.</b> Tolu gets off past {TOLU_TARGET}.</>
            : <><b>{last.label} fixed. Tolu is at <Count to={toluAt(n)} />.</b> It is {Math.round(last.pct)} of every 100 JAMB {label(last.subject)} questions.</>}
          <small> Tolu is an example student.</small>
        </p>
        <button className="quiet" onClick={() => drive(done ? 0 : n + 1)}>{done ? 'Drive again' : 'Next stop'}</button>
      </div>
    </div>
  )
}
