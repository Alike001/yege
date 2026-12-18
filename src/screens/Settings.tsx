import { go } from '../ui/bits'
import { reset, set, useSave } from '../lib/store'
import { label, LANGS } from '../lib/subjects'

/** Everything you can change, in plain sight. */
export function Settings() {
  const s = useSave()
  return (
    <section className="wrap page settings" aria-labelledby="settings">
      <h1 id="settings">Settings</h1>
      <ul className="rows">
        <li>
          <div><b>Your subjects</b><span>{s.subjects.length ? s.subjects.map(label).join(', ') : 'Not chosen yet'}</span></div>
          <a className="btn ghost" href="#/setup">Change</a>
        </li>
        <li>
          <div><b>Explain answers in</b><span>When you tap “Explain am” after an answer</span></div>
          <div className="seg" role="group" aria-label="Language">
            {LANGS.map((l) => <button key={l.id} aria-pressed={s.lang === l.id} onClick={() => set({ lang: l.id })}>{l.label}</button>)}
          </div>
        </li>
        <li>
          <div><b>Sound and voice</b><span>The horn, the brakes and the conductor’s voice</span></div>
          <div className="seg" role="group" aria-label="Sound">
            <button aria-pressed={!s.mute} onClick={() => set({ mute: false })}>On</button>
            <button aria-pressed={!!s.mute} onClick={() => set({ mute: true })}>Off</button>
          </div>
        </li>
        <li>
          <div><b>Start again from zero</b><span>Deletes your answers and score on this phone. It cannot be undone.</span></div>
          <button className="btn ghost danger" onClick={() => { if (confirm('Delete your answers and start again?')) { reset(); go('/') } }}>Start again</button>
        </li>
      </ul>
    </section>
  )
}
