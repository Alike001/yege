import { useEffect, useState } from 'react'
import { Home } from './screens/Home'
import { Setup } from './screens/Setup'
import { Check } from './screens/Check'
import { MarksMap } from './screens/Map'
import { Today } from './screens/Today'
import { Snap } from './screens/Snap'
import { Example } from './screens/Example'
import { daysToExam } from './lib/exam'
import { WhatJambAsks } from './screens/Asks'
import { Mock } from './screens/Mock'
import { Fix } from './screens/Fix'
import { Duel } from './screens/Duel'
import { bytesToday, kb } from './lib/data'

function useHash() {
  const [h, setH] = useState(location.hash.slice(1) || '/')
  useEffect(() => {
    const f = () => {
      setH(location.hash.slice(1) || '/')
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return h
}

export default function App() {
  const h = useHash()
  const [bytes, setBytes] = useState(bytesToday)
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const f = () => setOnline(navigator.onLine)
    window.addEventListener('online', f)
    window.addEventListener('offline', f)
    const b = () => setBytes(bytesToday())
    window.addEventListener('yege:bytes', b)
    return () => {
      window.removeEventListener('online', f)
      window.removeEventListener('offline', f)
      window.removeEventListener('yege:bytes', b)
    }
  }, [])
  const screen = h.startsWith('/d/') ? <Duel code={h.slice(3)} />
    : h === '/setup' ? <Setup />
    : h === '/check' ? <Check />
    : h === '/map' ? <MarksMap />
    : h === '/today' ? <Today />
    : h.startsWith('/asks') ? <WhatJambAsks subject={h.slice(6)} />
    : h === '/mock' ? <Mock />
    : h === '/fix' ? <Fix />
    : h === '/example' ? <Example />
    : h === '/snap' ? <Snap />
    : <Home />
  if (screen.type === Home) return <Home />
  return (
    <div className={h === '/' ? 'app wide' : 'app'}>
      <header className="top">
        <a className="brand" href="#/">Yege</a>
        <span className="small muted">{!online ? 'Offline, still working' : daysToExam() ? `${daysToExam()} days to UTME` : 'UTME is on'}</span>
      </header>
      <main>{screen}</main>
      <footer className="foot">
        Data used on questions today: {kb(bytes)}. Questions: <a href="https://aloc.com.ng" target="_blank" rel="noreferrer">ALOC Station</a>.
        Yege is not affiliated with JAMB.
      </footer>
    </div>
  )
}
