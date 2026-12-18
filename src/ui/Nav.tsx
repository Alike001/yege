import { useSave } from '../lib/store'
import { stopDriving } from '../lib/race'

const TABS = [
  { to: '/map', name: 'My road', d: 'M6 21 C6 14 18 15 18 8 M18 8 a3 3 0 1 0 -.01 0 M6 21 h.01' },
  { to: '/practise', name: 'Practise', d: 'M4 20 l1 -5 L16 4 l4 4 L9 19 Z M13.5 6.5 l4 4' },
  { to: '/race', name: 'Race', d: 'M5 21 V4 M5 4 h13 l-3 4.5 l3 4.5 H5' },
  { to: '/mock', name: 'Mock exam', d: 'M12 21 a8 8 0 1 0 -.01 0 M12 9 v4 l3 2 M9 2 h6' },
  { to: '/asks', name: 'Topics', d: 'M5 20 V11 M12 20 V4 M19 20 v-6' },
]

// Screens that live under a tab, so the menu always shows where you are.
const UNDER: Record<string, string> = { example: '/map', check: '/map', today: '/practise', fix: '/practise', snap: '/practise', learn: '/asks', d: '/race' }

export function Nav({ at }: { at: string }) {
  const s = useSave()
  const first = at.split('/')[1]
  const tab = UNDER[first] ?? `/${first}`
  const links = TABS.map((t) => (
    <a key={t.to} href={`#${t.to}`} aria-current={tab === t.to ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" aria-hidden><path d={t.d} /></svg>
      {t.name}
    </a>
  ))
  return (
    <>
      <header className="topnav">
        <a className="word" href="#/">Yege</a>
        <nav className="bar-links" aria-label="Main">{links}</nav>
        {at.startsWith('/race/')
          ? <button className="leave quiet" onClick={stopDriving}>Back to the race</button>
          : <a className="leave quiet" href={s.checked ? '#/map' : '#/'}>Stop and leave</a>}
        <a className="gear" href="#/settings" aria-label="Settings" title="Settings" aria-current={first === 'settings' ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M12 15.5 a3.5 3.5 0 1 0 -.01 0 M19.4 15 a1.7 1.7 0 0 0 .3 1.8 l.1 .1 a2 2 0 1 1 -2.8 2.8 l-.1 -.1 a1.7 1.7 0 0 0 -1.8 -.3 a1.7 1.7 0 0 0 -1 1.5 V21 a2 2 0 1 1 -4 0 v-.1 a1.7 1.7 0 0 0 -1.1 -1.5 a1.7 1.7 0 0 0 -1.8 .3 l-.1 .1 a2 2 0 1 1 -2.8 -2.8 l.1 -.1 a1.7 1.7 0 0 0 .3 -1.8 a1.7 1.7 0 0 0 -1.5 -1 H3 a2 2 0 1 1 0 -4 h.1 a1.7 1.7 0 0 0 1.5 -1.1 a1.7 1.7 0 0 0 -.3 -1.8 l-.1 -.1 a2 2 0 1 1 2.8 -2.8 l.1 .1 a1.7 1.7 0 0 0 1.8 .3 H9 a1.7 1.7 0 0 0 1 -1.5 V3 a2 2 0 1 1 4 0 v.1 a1.7 1.7 0 0 0 1 1.5 a1.7 1.7 0 0 0 1.8 -.3 l.1 -.1 a2 2 0 1 1 2.8 2.8 l-.1 .1 a1.7 1.7 0 0 0 -.3 1.8 V9 a1.7 1.7 0 0 0 1.5 1 H21 a2 2 0 1 1 0 4 h-.1 a1.7 1.7 0 0 0 -1.5 1 Z" /></svg>
        </a>
        <a className="cta sm" href={s.checked ? '#/today' : '#/setup'}>{s.checked ? 'Practise now' : 'Find my marks'}</a>
      </header>
      <nav className="tabbar" aria-label="Main">{links}</nav>
    </>
  )
}
