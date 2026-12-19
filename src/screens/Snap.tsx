import { useEffect, useRef, useState } from 'react'
import { N, useFocus, Waiting } from '../ui/bits'
import { Quiz } from '../ui/Quiz'
import { getJSON } from '../lib/data'
import { useSave } from '../lib/store'
import type { Item } from '../lib/engine'
import type { Answer } from '../lib/types'

/** Shrink the photo on the phone first: a 4 MB picture becomes about 150 KB of data. */
async function shrink(file: Blob): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(img.naturalWidth * k)
    c.height = Math.round(img.naturalHeight * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.7).split(',')[1]
  } finally {
    URL.revokeObjectURL(url)
  }
}

type Res = { kind?: 'notes' | 'not_notes' | 'unreadable'; topic: string; questions: { q: string; options: Record<string, string>; answer: string; why: string }[] }

// AI text is plain text, but the question card renders HTML, so escape it.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

export function Snap() {
  const s = useSave()
  const [st, setSt] = useState<{ busy?: boolean; err?: string; items?: Item[]; topic?: string; done?: Answer[] }>({})
  const [cam, setCam] = useState(false)
  const [touch] = useState(() => matchMedia('(pointer: coarse)').matches)
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = '' // so the same photo can be tried again
    if (f) run(f)
  }

  const run = async (file: Blob) => {
    if (!navigator.onLine) return setSt({ err: 'You are offline. This one needs a little data.' })
    setSt({ busy: true })
    try {
      const image = await shrink(file)
      const r = await getJSON<Res>('/api/ai', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mode: 'snap', image }),
      })
      if (r.kind === 'not_notes') return setSt({ err: 'That photo does not look like study notes. Snap a page from your notebook, textbook or a past-question paper.' })
      if (!r.questions?.length) return setSt({ err: 'We could not read any notes in that photo. Try again in brighter light, with the page flat.' })
      setSt({
        topic: r.topic,
        items: r.questions.map((x, i) => ({
          subject: 'Your notes',
          q: {
            id: `snap-${i}`, text: esc(x.q), answer: x.answer, why: x.why, year: 0, topic: r.topic,
            options: Object.entries(x.options).sort().map(([k, v]) => [k, esc(v)] as [string, string]),
          },
        })),
      })
    } catch {
      setSt({ err: 'That did not work just now. Please try again in a moment.' })
    }
  }

  // A problem message goes away on its own after a few seconds.
  useEffect(() => {
    if (!st.err) return
    const t = setTimeout(() => setSt((x) => (x.err === st.err ? { ...x, err: undefined } : x)), 7000)
    return () => clearTimeout(t)
  }, [st.err])
  if (st.busy) return <Waiting text="Reading your notes and writing 5 questions. About 10 seconds…" />
  if (st.done)
    return (
      <div className="slim">
        <h1><N>{st.done.filter((a) => a.correct).length}</N> of <N>{st.done.length}</N> on your notes</h1>
        <p>The page was about {st.topic}.</p>
        <div className="go">
          <button className="cta" onClick={() => setSt({})}>Use another page</button>
          <a className="quiet" href={s.checked ? '#/map' : '#/practise'}>{s.checked ? 'Back to my road' : 'Back to Practise'}</a>
        </div>
      </div>
    )
  if (st.items) return <Ask items={st.items} onDone={(done) => setSt({ ...st, done })} />

  return (
    <div className="wrap page split snap">
      <div>
        <h1>Your notes become questions</h1>
        <p>Take a clear photo of one page. You get 5 JAMB-style questions from it in about 10 seconds.</p>
        {st.err && <p className="alert" role="alert">{st.err}</p>}
        <div className="go">
          {touch ? (
            // On a phone this opens the back camera itself.
            <label className="cta filebtn">
              Take a photo
              <input type="file" accept="image/*" capture="environment" onChange={pick} />
            </label>
          ) : <button className="cta" onClick={() => setCam(true)}>Take a photo</button>}
          <label className="btn ghost filebtn">
            Choose a photo
            <input type="file" accept="image/*" onChange={pick} />
          </label>
        </div>
        {cam && <Camera onShot={(b) => { setCam(false); run(b) }} onClose={(err) => { setCam(false); if (err) setSt({ err }) }} />}
        <p className="fine">
          The photo goes to Google Gemini to write the questions, and Yege does not keep it. AI can make mistakes, so check against your notes.
          These do not change your JAMB estimate.
        </p>
      </div>
      <button className="sample" onClick={() => fetch('/sample-notes.jpg').then((r) => r.blob()).then(run, () => setSt({ err: 'Could not load the sample page.' }))}>
        <img src="/sample-notes.jpg" alt="A page of handwritten notes" />
        <span>No notes here? Use this page</span>
      </button>
    </div>
  )
}

function Ask(p: React.ComponentProps<typeof Quiz>) {
  useFocus()
  return <Quiz {...p} />
}

/** The laptop's camera, on the page. Phones use their own camera app instead. The camera is switched off when this closes. */
function Camera({ onShot, onClose }: { onShot: (b: Blob) => void; onClose: (err?: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const close = useRef(onClose)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let stream: MediaStream | undefined
    let gone = false
    const ask = navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } } }) ?? Promise.reject(new Error('none'))
    ask.then((s) => {
      if (gone) return s.getTracks().forEach((t) => t.stop())
      stream = s
      if (video.current) video.current.srcObject = s
    }).catch((e) => {
      if (!gone) close.current(e?.name === 'NotAllowedError' ? 'The camera is blocked. Allow it in your browser, or choose a photo instead.' : 'We could not open a camera here. Choose a photo instead.')
    })
    return () => {
      gone = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])
  const shoot = () => {
    const v = video.current!
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    c.getContext('2d')!.drawImage(v, 0, 0)
    c.toBlob((b) => (b ? onShot(b) : onClose('That photo did not save. Please try again.')), 'image/jpeg', 0.9)
  }
  return (
    <div className="camera">
      <video ref={video} autoPlay playsInline muted onLoadedData={() => setReady(true)} aria-label="Camera view" />
      <div className="go">
        <button className="cta" disabled={!ready} onClick={shoot}>{ready ? 'Snap this page' : 'Opening the camera…'}</button>
        <button className="quiet" onClick={() => onClose()}>Cancel</button>
      </div>
    </div>
  )
}
