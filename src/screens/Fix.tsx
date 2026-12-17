import { useState } from 'react'
import { N, usePools, useFocus, Waiting } from '../ui/bits'
import { Quiz } from '../ui/Quiz'
import { FIXED_AFTER, get, record, tickStreak, useSave } from '../lib/store'
import type { Item } from '../lib/engine'
import type { Answer, Pool } from '../lib/types'

/** My corrections: every missed question comes back until it has been answered right twice. */
export function Fix() {
  const s = useSave()
  const { pools, err, retry } = usePools(s.subjects)
  if (!s.subjects.length) return <Empty left={0} />
  return pools ? <Run pools={pools} /> : <Waiting err={err} retry={retry} />
}

const list = (pools: Pool[]): Item[] => {
  const { wrong, seen } = get()
  return pools
    .flatMap((p) => p.questions.filter((q) => wrong[q.id] && (navigator.onLine || !q.image)).map((q) => ({ subject: p.subject, q })))
    .sort((a, b) => (seen[a.q.id] ?? 0) - (seen[b.q.id] ?? 0)) // the ones missed longest ago come first
}

function Empty({ left, more }: { left: number; more?: () => void }) {
  const s = useSave()
  return (
    <div className="slim">
      <h1>{left ? <><N>{left}</N> left to correct</> : 'No corrections waiting'}</h1>
      <p>{left ? `Get each one right ${FIXED_AFTER} times and it leaves this list.` : `Every question you miss waits here until you get it right ${FIXED_AFTER} times.`}</p>
      <div className="go">
        {more && left > 0 && <button className="cta" onClick={more}>Keep going</button>}
        {!left && <a className="cta" href={s.checked ? '#/today' : '#/setup'}>{s.checked ? 'Practise 10 questions' : 'Find my marks'}</a>}
        <a className="quiet" href="#/practise">Back to Practise</a>
      </div>
    </div>
  )
}

function Ask(p: React.ComponentProps<typeof Quiz>) {
  useFocus()
  return <Quiz {...p} />
}

function Run({ pools }: { pools: Pool[] }) {
  const [items, setItems] = useState(() => list(pools).slice(0, 10))
  const [done, setDone] = useState<Answer[] | null>(null)
  if (done || !items.length) return <Empty left={list(pools).length} more={() => { setItems(list(pools).slice(0, 10)); setDone(null) }} />
  return (
    <Ask
      key={items.map((x) => x.q.id).join()}
      items={items}
      canReport
      topicLabel={(sub, t) => pools.find((p) => p.subject === sub)?.topics.find((x) => x.name === t)?.label || t}
      onAnswer={record}
      onDone={(a) => { tickStreak(); setDone(a); window.scrollTo({ top: 0 }) }}
    />
  )
}
