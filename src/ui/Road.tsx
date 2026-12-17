import { useLayoutEffect, useRef, useState } from 'react'
import { Danfo } from './Danfo'

export type Stop = { id: string; label: string; sub: string; gain?: number }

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

/** A road with a danfo and bus stops. `at` is how many stops the bus has reached; `score` is painted on its side. */
export function Road({ stops, at, onAt, score, board }: {
  stops: Stop[]
  at: number
  onAt: (n: number) => void
  score: number | string
  board: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(() => window.innerWidth)
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])
  const N = Math.max(1, stops.length)
  const phone = w < 720
  const bus = phone ? 218 : Math.min(340, Math.max(260, w * 0.235))
  const pad = phone ? 14 : Math.max(24, (w - 1240) / 2)
  const gap = Math.max(phone ? 166 : 178, (w - 2 * pad - bus) / Math.max(N, 4))
  const x = pad + at * gap
  const world = Math.max(w, 2 * pad + bus + N * gap)
  const cam = Math.max(0, Math.min(x - (w - bus) / 2, world - w))
  return (
    <div className="road" ref={box}>
      <svg className="city" style={{ transform: `translateX(${-cam * 0.25}px)` }} width="2400" height="100" aria-hidden><path d={CITY} /></svg>
      <div className="world" style={{ width: world, transform: `translateX(${-cam}px)` }}>
        {stops.map((t, i) => t.gain == null ? (
          <div key={t.id} className={`stop ${i < at ? 'won' : ''}`} style={{ left: pad + (i + 1) * gap + bus / 2 }}><span className="plate"><b>{t.label}</b></span></div>
        ) : (
          <button
            key={t.id}
            className={`stop ${i < at ? 'won' : ''}`}
            style={{ left: pad + (i + 1) * gap + bus / 2, width: Math.min(gap - 14, 220) }}
            onClick={() => onAt(i + 1)}
            aria-label={`${t.label}, ${t.sub}, worth ${Math.round(t.gain)} marks`}
          >
            <span className="plate">
              <b>{t.label}</b>
              <i>+{Math.round(t.gain)}</i>
            </span>
          </button>
        ))}
        <div className="bus" style={{ width: bus, transform: `translateX(${x}px)` }}>
          <Danfo score={score} board={board} roll={((at * gap) / (bus * 0.065 * 6.283)) * 360} />
        </div>
      </div>
    </div>
  )
}

/** The bus pulls in with a new score: after the 12 questions, a practice or a mock. */
export function Arrive({ score, board, children }: { score: number; board: string; children: React.ReactNode }) {
  return (
    <section className="arrive">
      <div className="wrap arrive-in">
        <div>{children}</div>
        <div className="arrive-bus"><Danfo score={score} board={board} /></div>
      </div>
    </section>
  )
}
