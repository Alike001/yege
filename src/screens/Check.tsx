import { useState } from 'react'
import { go, N, usePools, useFocus, Waiting } from '../ui/bits'
import { Quiz } from '../ui/Quiz'
import { Arrive } from '../ui/Road'
import { Crowd, CrowdNote } from '../ui/Crowd'
import { record, set, tickStreak, useSave } from '../lib/store'
import { checkSet, aimFor, estimateAll, pathTo, type Item } from '../lib/engine'
import { aboutOf, ofHundred } from '../lib/crowd'
import type { Answer, Pool } from '../lib/types'

export function Check() {
  const s = useSave()
  const { pools, err, retry } = usePools(s.subjects)
  if (!s.subjects.length) {
    go('/setup')
    return null
  }
  return pools ? <Run pools={pools} /> : <Waiting err={err} retry={retry} />
}

function Ask({ items, pools, onDone }: { items: Item[]; pools: Pool[]; onDone: (a: Answer[]) => void }) {
  useFocus()
  return (
    <Quiz
      items={items}
      topicLabel={(sub, t) => pools.find((p) => p.subject === sub)?.topics.find((x) => x.name === t)?.label || t}
      canReport
      onAnswer={record}
      onDone={onDone}
    />
  )
}

function Run({ pools }: { pools: Pool[] }) {
  const s = useSave()
  const [items] = useState(() => checkSet(pools))
  const [done, setDone] = useState(false)
  const { subjects, total } = estimateAll(pools, s.stats)
  if (!done)
    return (
      <Ask items={items} pools={pools} onDone={() => {
        set((x) => ({ checked: true, history: [...x.history, { at: Date.now(), total: estimateAll(pools, x.stats).total }] }))
        tickStreak()
        setDone(true)
        window.scrollTo({ top: 0 })
      }} />
    )
  const target = aimFor(total, s.target)
  const { path, reachable } = pathTo(target, subjects, total)
  return (
    <>
      <Arrive score={total} board={`JAMB ${target}`}>
        <h1>You board at <N>{total}</N></h1>
        <p>
          {reachable ? `You are ${path.length} ${path.length === 1 ? 'topic' : 'topics'} away from ${target}. ` : ''}
          {path[0] && <>Your first stop is <b>{path[0].label}</b>, worth about {Math.round(path[0].gain)} marks.</>}
        </p>
        <a className="cta" href="#/map">Show me my road to {target}</a>
      </Arrive>
      <section className="wrap page">
        <h2>Reach {target} and you are ahead of about {ofHundred(target)} of every 100 candidates</h2>
        <p>Today it is {aboutOf(total)}. The green ones are the people you would pass.</p>
        <Crowd from={total} to={target} />
        <CrowdNote />
        <p>This is a first estimate from {items.length} answers. It gets sharper as you practise.</p>
      </section>
    </>
  )
}
