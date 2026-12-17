import { usePools } from '../ui/bits'
import { estimateAll, todaySet } from '../lib/engine'
import { useSave } from '../lib/store'
import { useState } from 'react'
import type { Pool } from '../lib/types'

/** Everything you can practise, in one place. */
export function Practise() {
  const s = useSave()
  const { pools } = usePools(s.subjects)
  const waiting = Object.keys(s.wrong).length
  return (
    <div className="wrap page">
      <div className="lead-in">
        <h1>Practise</h1>
        {s.checked ? (
          <div>
            <p>{pools ? <Focus pools={pools} /> : 'Ten questions, picked for the marks they can add.'}</p>
            <a className="cta" href="#/today">Start 10 questions</a>
          </div>
        ) : (
          <div>
            <p>Yege needs to know where you lose marks before it can pick your questions. That takes 12 questions, about 6 minutes.</p>
            <a className="cta" href={s.subjects.length ? '#/check' : '#/setup'}>Find my marks</a>
          </div>
        )}
      </div>
      <ul className="lines">
        <li><a href="#/fix"><b>Corrections</b><span>Questions you missed come back until you get them right twice</span><em>{waiting ? `${waiting} waiting` : 'None yet'}</em></a></li>
        <li><a href="#/asks"><b>One topic</b><span>Choose a topic. The biggest ones have a 2-minute lesson</span><em>5 questions</em></a></li>
        <li><a href="#/snap"><b>My notes</b><span>Snap a page of your notes and get questions from it</span><em>5 questions</em></a></li>
        <li><a href={s.checked ? '#/today' : '#/setup'}><b>Challenge a friend</b><span>Finish any 10 questions, then send the same ones on WhatsApp</span><em>No account needed</em></a></li>
      </ul>
    </div>
  )
}

function Focus({ pools }: { pools: Pool[] }) {
  const s = useSave()
  const [names] = useState(() => todaySet(pools, estimateAll(pools, s.stats).subjects, s.seen).focus.map((t) => t.label))
  return <>Today your marks are in <b>{names.slice(0, 3).join(', ')}</b>{names.length > 3 && ` and ${names.length - 3} more`}. About 15 minutes.</>
}
