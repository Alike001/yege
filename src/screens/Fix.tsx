import { useState } from 'react'
import { go, usePools, Waiting } from '../ui/bits'
import { Quiz } from '../ui/Quiz'
import { FIXED_AFTER, get, record, tickStreak, useSave } from '../lib/store'
import type { Item } from '../lib/engine'
import type { Answer, Pool } from '../lib/types'

/** My corrections: every missed question comes back until it has been answered right twice. */
export function Fix() {
  const s = useSave()
  const { pools, err, retry } = usePools(s.subjects)
  if (!s.subjects.length) {
    go('/')
    return null
  }
  return pools ? <Run pools={pools} /> : <Waiting err={err} retry={retry} />
}

const list = (pools: Pool[]): Item[] => {
  const { wrong, seen } = get()
  return pools
    .flatMap((p) => p.questions.filter((q) => wrong[q.id] && (navigator.onLine || !q.image)).map((q) => ({ subject: p.subject, q })))
    .sort((a, b) => (seen[a.q.id] ?? 0) - (seen[b.q.id] ?? 0)) // the ones missed longest ago come first
}

function Run({ pools }: { pools: Pool[] }) {
  const [items, setItems] = useState(() => list(pools).slice(0, 10))
  const [done, setDone] = useState<Answer[] | null>(null)
  if (done || !items.length) {
    const left = list(pools).length
    return (
      <div className="center">
        <h1>{left ? `${left} left to correct` : 'No corrections left'}</h1>
        <p>{left ? `Get each one right ${FIXED_AFTER} times and it leaves this list.` : 'Questions you miss will wait for you here.'}</p>
        <div className="btn-col">
          {left > 0 && <button className="btn" onClick={() => { setItems(list(pools).slice(0, 10)); setDone(null) }}>Keep going</button>}
          <button className="btn ghost" onClick={() => go('/map')}>Back to my marks</button>
        </div>
      </div>
    )
  }
  return (
    <Quiz
      key={items.map((x) => x.q.id).join()}
      items={items}
      canReport
      topicLabel={(sub, t) => pools.find((p) => p.subject === sub)?.topics.find((x) => x.name === t)?.label || t}
      onAnswer={record}
      onDone={(a) => { tickStreak(); setDone(a); window.scrollTo({ top: 0 }) }}
    />
  )
}
