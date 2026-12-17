import { useState } from 'react'
import { Count, go, usePools, Waiting } from '../ui/bits'
import { Quiz } from '../ui/Quiz'
import { record, set, tickStreak, useSave } from '../lib/store'
import { checkSet, aimFor, estimateAll, pathTo } from '../lib/engine'
import { label } from '../lib/subjects'
import type { Pool } from '../lib/types'

export function Check() {
  const s = useSave()
  const { pools, err, retry } = usePools(s.subjects)
  if (!s.subjects.length) {
    go('/setup')
    return null
  }
  return pools ? <Run pools={pools} /> : <Waiting err={err} retry={retry} />
}

function Run({ pools }: { pools: Pool[] }) {
  const s = useSave()
  const [items] = useState(() => checkSet(pools))
  const [done, setDone] = useState(false)
  const { subjects, total } = estimateAll(pools, s.stats)

  if (!done)
    return (
      <Quiz
        items={items}
        topicLabel={(sub, t) => pools.find((p) => p.subject === sub)?.topics.find((x) => x.name === t)?.label || t}
        canReport
        onAnswer={record}
        onDone={() => {
          set((x) => ({ checked: true, history: [...x.history, { at: Date.now(), total: estimateAll(pools, x.stats).total }] }))
          tickStreak()
          setDone(true)
          window.scrollTo({ top: 0 })
        }}
      />
    )

  const target = aimFor(total, s.target)
  const { path, reachable } = pathTo(target, subjects, total)
  return (
    <div className="center">
      <h2>Your likely JAMB score today</h2>
      <div className="score" style={{ margin: '10px 0 18px' }}>
        <Count to={total} /> <small>/ 400</small>
      </div>
      <p className="small muted">A first estimate from a few answers. It gets sharper as you practise.</p>
      <div className="page" style={{ textAlign: 'left' }}>
        <h3>{reachable ? `You are ${path.length} ${path.length === 1 ? 'topic' : 'topics'} away from ${target}` : `Your biggest wins`}</h3>
        <ul className="topics">
          {path.slice(0, 3).map((t) => (
            <li key={t.subject + t.name}>
              <span className="t">{t.label}</span>
              <span className="s">{label(t.subject)}</span>
              <span className="m">+{Math.round(t.gain)}<small>marks</small></span>
            </li>
          ))}
        </ul>
      </div>
      <button className="btn" onClick={() => go('/map')}>Show me the path to {target}</button>
    </div>
  )
}
