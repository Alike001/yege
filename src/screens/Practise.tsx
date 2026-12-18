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
      <h2 className="ways-h">More ways to practise</h2>
      <ul className="ways" role="list">
        <Way to="/snap" icon="M4 8 h3 l2 -3 h6 l2 3 h3 v11 H4 Z M12 17 a4 4 0 1 0 -.01 0" name="My notes" what="Take a photo of your notebook or textbook. Get 5 questions on it." size="5 questions, needs data" />
        <Way to="/fix" icon="M4 12 a8 8 0 1 0 3 -6.2 M4 4 v5 h5" name="Corrections" what="The questions you missed, until you get each one right twice." size={waiting ? `${waiting} waiting` : 'None yet'} />
        <Way to="/asks" icon="M5 20 V11 M12 20 V4 M19 20 v-6" name="One topic" what="Pick any topic. The biggest ones start with a 2-minute lesson." size="5 questions" />
        <Way to="/race" icon="M5 21 V4 M5 4 h13 l-3 4.5 l3 4.5 H5" name="Race your class" what="One WhatsApp link. Everybody answers the same 10 questions." size="10 questions" />
      </ul>
    </div>
  )
}

function Way({ to, icon, name, what, size }: { to: string; icon: string; name: string; what: string; size: string }) {
  return (
    <li>
      <a href={`#${to}`}>
        <svg viewBox="0 0 24 24" aria-hidden><path d={icon} /></svg>
        <b>{name}</b>
        <span>{what}</span>
        <em>{size} →</em>
      </a>
    </li>
  )
}

function Focus({ pools }: { pools: Pool[] }) {
  const s = useSave()
  const [names] = useState(() => todaySet(pools, estimateAll(pools, s.stats).subjects, s.seen).focus.map((t) => t.label))
  return <>Today your marks are in <b>{names.slice(0, 3).join(', ')}</b>{names.length > 3 && ` and ${names.length - 3} more`}. About 15 minutes.</>
}
