import { BANDS_SOURCE, CROWD_SOURCE, ofHundred } from '../lib/crowd'

/** 100 candidates. Grey-black: already behind you. Green: passed by the topics you fix. Yellow: you. */
export function Crowd({ from, to }: { from: number; to: number }) {
  const a = ofHundred(from)
  const b = ofHundred(to)
  return (
    <div className="people" role="img" aria-label={`Ahead of about ${b} of every 100 candidates`}>
      {Array.from({ length: 100 }, (_, i) => (
        <svg key={i} viewBox="0 0 20 24" className={i === b ? 'you' : i < Math.min(a, b) ? 'past' : i < b ? 'new' : ''}>
          <circle cx="10" cy="6.5" r="5.5" /><path d="M0 24 v-3 q0 -7 10 -7 t10 7 v3 Z" />
        </svg>
      ))}
    </div>
  )
}
export const CrowdNote = () => (
  <p className="fine">
    Estimate from JAMB’s UTME 2025 results, <a href={CROWD_SOURCE} target="_blank" rel="noreferrer">1.9 million of them</a> and the latest full
    breakdown. We assume scores are spread evenly inside each <a href={BANDS_SOURCE} target="_blank" rel="noreferrer">published band</a>.
  </p>
)
