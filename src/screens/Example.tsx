import { useState } from 'react'
import { RoadView } from '../ui/RoadView'
import { EXAMPLE_POOLS, EXAMPLE_STATS, EXAMPLE_TARGET } from '../lib/example'
import { useSave } from '../lib/store'
import { TOLU_START } from '../lib/tolu'

export function Example() {
  const s = useSave()
  const [target, setTarget] = useState(EXAMPLE_TARGET)
  return (
    <RoadView pools={EXAMPLE_POOLS} stats={EXAMPLE_STATS} target={target} onTarget={setTarget} who="Tolu"
      intro={<>Tolu is an example student, made up by us, at <b>{TOLU_START} of 400</b>. The topic shares are from real JAMB papers. You get this same page.</>}>
      <a className="cta" href={s.checked ? '#/map' : '#/setup'}>{s.checked ? 'Back to my road' : 'Now find mine'}</a>
    </RoadView>
  )
}
