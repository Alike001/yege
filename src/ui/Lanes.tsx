import { RACE_SIZE, ranked, right, type Player } from '../lib/race'
import { Danfo } from './Danfo'

/** Everybody's bus on one road. One right answer moves a bus one tenth of the way. Buses slide past each other when the order changes. */
export function Lanes({ players, me, show, small }: { players: Player[]; me?: string; show?: number; small?: boolean }) {
  const order = ranked(players)
  // With little room: the leaders, and always you.
  const top = show ? order.slice(0, show) : order
  const mine = order.find((p) => p.k === me)
  if (show && mine && !top.includes(mine)) top[show - 1] = mine
  return (
    <ul className={`lanes ${small ? 'small' : ''}`} style={{ '--lanes': top.length } as React.CSSProperties} aria-label="Race positions">
      {/* Same DOM order every time, so a bus slides to its new lane instead of jumping. */}
      {[...top].sort((a, b) => (a.k < b.k ? -1 : 1)).map((p) => {
        const done = right(p.r)
        return (
          <li key={p.k} className={p.k === me ? 'me' : ''} style={{ '--lane': top.indexOf(p), '--far': done / RACE_SIZE } as React.CSSProperties}>
            <b>{p.k === me ? 'You' : p.n}</b>
            <span className="lane-road"><i><Danfo /></i></span>
            <em>{done}{!small && <small>{p.r.length < RACE_SIZE ? ` right, ${p.r.length} answered` : ' right, finished'}</small>}</em>
          </li>
        )
      })}
    </ul>
  )
}
