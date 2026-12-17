import { useState } from 'react'
import { go } from '../ui/bits'
import { Result } from '../ui/Result'
import { estimateAll } from '../lib/engine'
import { EXAMPLE_POOLS, EXAMPLE_STATS, EXAMPLE_TARGET } from '../lib/example'
import { useSave } from '../lib/store'

export function Example() {
  const s = useSave()
  const [target, setTarget] = useState(EXAMPLE_TARGET)
  const { total } = estimateAll(EXAMPLE_POOLS, EXAMPLE_STATS)
  return (
    <>
      <div className="center">
        <span className="stamp">Example student</span>
        <p className="muted" style={{ margin: '14px 0 8px' }}>Tolu’s likely JAMB score</p>
        <div className="score">{total} <small>/ 400</small></div>
        <p className="small muted" style={{ marginTop: 14 }}>
          Tolu is made up. The topic shares are from real JAMB papers, and this is the same page you get.
        </p>
      </div>
      <Result pools={EXAMPLE_POOLS} stats={EXAMPLE_STATS} target={target} onTarget={setTarget} />
      <div className="stick">
        <button className="btn" onClick={() => go(s.checked ? '/map' : '/setup')}>{s.checked ? 'Back to my marks' : 'Now find mine'}</button>
      </div>
    </>
  )
}
