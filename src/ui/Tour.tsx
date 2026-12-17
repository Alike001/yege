import { useEffect, useRef, useState } from 'react'
import { TOLU_STOPS, TOLU_TARGET, toluAt } from '../lib/tolu'
import { passed } from '../lib/crowd'
import { label } from '../lib/subjects'
import { Road } from './Road'
import { Count } from './bits'

const N = TOLU_STOPS.length
const STOPS = TOLU_STOPS.map((t) => ({ id: t.subject + t.name, label: t.label, sub: label(t.subject), gain: t.gain }))

/** The home page story: an example student's journey. It drives itself once, until somebody taps a stop. */
export function Tour() {
  const [n, setN] = useState(0)
  const auto = useRef(true)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => {
      if (!auto.current || document.hidden) return
      setN((x) => {
        if (x >= N - 1) auto.current = false
        return Math.min(N, x + 1)
      })
    }, 2300)
    return () => clearInterval(t)
  }, [])
  const drive = (to: number) => {
    auto.current = false
    setN(to)
  }
  const last = n ? TOLU_STOPS[n - 1] : null
  return (
    <>
      <Road stops={STOPS} at={n} onAt={drive} score={toluAt(n)} board={`JAMB ${TOLU_TARGET}`} />
      <div className="ride-band">
        <div className="ride">
          <p aria-live="polite">
            {!last ? <><b>Tolu boards at {toluAt(0)}.</b> Each stop is a topic, with the marks it can add.</>
              : n === N ? <><b>Five topics, {toluAt(0)} to <Count to={toluAt(n)} />.</b> That passes about {passed(toluAt(0), toluAt(n))} candidates.</>
              : <><b>{last.label} fixed. Tolu is at <Count to={toluAt(n)} />.</b> It is {Math.round(last.pct)} of every 100 JAMB {label(last.subject)} questions.</>}
            <small> Tolu is an example student.</small>
          </p>
          <button className="quiet" onClick={() => drive(n === N ? 0 : n + 1)}>{n === N ? 'Drive again' : 'Next stop'}</button>
        </div>
      </div>
    </>
  )
}
