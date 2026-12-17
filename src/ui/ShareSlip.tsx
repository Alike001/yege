import { useEffect, useState } from 'react'
import type { TopicEst } from '../lib/engine'
import { daysToExam } from '../lib/exam'
import { drawSlip } from '../lib/slip'
import { useSave } from '../lib/store'

/** A picture of the score and path. Made on the phone; the phone's own share sheet sends it to WhatsApp or X. */
export function ShareSlip({ total, target, path }: { total: number; target: number; path: TopicEst[] }) {
  const { name } = useSave()
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  const make = async () => {
    const f = new File([await drawSlip({ name, total, target, path, days: daysToExam() })], 'yege-result.png', { type: 'image/png' })
    setFile(f)
    setUrl(URL.createObjectURL(f))
  }
  const text = `My likely JAMB score is ${total}, and I know the topics that take me to ${target}. Find yours: ${location.origin}`
  const canShare = !!file && !!navigator.canShare?.({ files: [file] })
  if (!file) return <button className="btn ghost" onClick={make}>Make my result picture</button>
  return (
    <div className="box center">
      <img src={url} alt={`Result slip: ${total} over 400, path to ${target}`} style={{ width: '100%', maxWidth: 300, display: 'block', margin: '0 auto 12px' }} />
      {canShare && <button className="btn red" onClick={() => navigator.share({ files: [file], text }).catch(() => {})}>Share</button>}
      <a className={canShare ? 'link' : 'btn'} href={url} download="yege-result.png">Save picture</a>
      {!canShare && <p className="small muted" style={{ margin: '10px 0 0' }}>Then post it on your WhatsApp status or X.</p>}
    </div>
  )
}
