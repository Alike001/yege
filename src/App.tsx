import { useEffect, useState } from 'react'
import { Home } from './screens/Home'
import { Setup } from './screens/Setup'
import { Settings } from './screens/Settings'
import { Check } from './screens/Check'
import { MyRoad } from './screens/Map'
import { Practise } from './screens/Practise'
import { Learn } from './screens/Learn'
import { Nav } from './ui/Nav'
import { Today } from './screens/Today'
import { Snap } from './screens/Snap'
import { Example } from './screens/Example'
import { WhatJambAsks } from './screens/Asks'
import { Mock } from './screens/Mock'
import { Fix } from './screens/Fix'
import { Race } from './screens/Race'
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
  // Answering a race is a page of its own, but the same race: keep it running while Back moves between them.
  const page = h.startsWith('/race/') ? h.split('/').slice(0, 3).join('/') : h
  const screen = h.startsWith('/d/') ? <Duel code={h.slice(3)} />
    : h.startsWith('/race') ? <Race code={h.slice(6).toLowerCase()} />
    : h.startsWith('/setup') ? <Setup next={h.slice(7)} />
    : h === '/practise' ? <Practise />
    : h === '/settings' ? <Settings />
    : h.startsWith('/learn/') ? <Learn key={h} subject={h.split('/')[2]} topic={h.split('/')[3] ?? ''} />
    : h === '/check' ? <Check />
    : h === '/map' ? <MyRoad />
    : h === '/today' ? <Today />
    : h.startsWith('/asks') ? <WhatJambAsks subject={h.slice(6)} />
    : h === '/mock' ? <Mock />
    : h === '/fix' ? <Fix />
    : h === '/example' ? <Example />
    : h === '/snap' ? <Snap />
    : <Home />
  return (
    <>
      <Nav at={h} />
      {!online && <p className="offline" role="status">You are offline. Everything you have already downloaded still works.</p>}
      <main key={page}>{screen}</main>
      <footer className="wrap foot">
        Yege means “to pass” in Yorùbá. Not affiliated with JAMB. Questions by <a href="https://aloc.com.ng" target="_blank" rel="noreferrer">ALOC Station</a>.
        Data used on questions today: {kb(bytes)}.
      </footer>
    </>
  )
}
