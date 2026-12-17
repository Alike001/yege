// Diagrams for the lessons, drawn to scale from the numbers in the worked example.
export function Figure({ kind }: { kind: 'chord' | 'speed' | 'wave' }) {
  if (kind === 'chord')
    return (
      <svg className="figure" viewBox="0 0 300 210" role="img" aria-label="Circle with centre O, a chord 5 cm below the centre and a radius of 13 cm to the end of the chord">
        <circle cx="150" cy="104" r="97.5" fill="#fff" stroke="#17181A" strokeWidth="2.5" />
        <path d="M150 104 L240 141.5 L150 141.5 Z" fill="#FBB80F" opacity=".45" />
        <path d="M60 141.5 H240" stroke="#17181A" strokeWidth="3" />
        <path d="M150 104 V141.5 M150 104 L240 141.5" stroke="#17181A" strokeWidth="2" />
        <path d="M150 131.5 h10 v10" fill="none" stroke="#17181A" strokeWidth="1.6" />
        <circle cx="150" cy="104" r="3.5" />
        <text x="142" y="98" textAnchor="end">O</text><text x="142" y="128" textAnchor="end">5</text><text x="200" y="113">13</text><text x="190" y="159" textAnchor="middle">½ chord</text>
      </svg>
    )
  if (kind === 'speed')
    return (
      <svg className="figure" viewBox="0 0 300 190" role="img" aria-label="Speed-time graph: a straight line from 0 to 20 metres per second in 5 seconds, with the average at 10">
        <path d="M50 150 L250 150 L250 30 Z" fill="#FBB80F" opacity=".45" />
        <path d="M50 18 V150 H275" fill="none" stroke="#17181A" strokeWidth="2.5" />
        <path d="M50 150 L250 30" stroke="#17181A" strokeWidth="3" />
        <path d="M50 90 H250" stroke="#0B7A43" strokeWidth="2.5" strokeDasharray="7 5" />
        <text x="42" y="36" textAnchor="end">20</text><text x="42" y="95" textAnchor="end">10</text><text x="42" y="155" textAnchor="end">0</text>
        <text x="250" y="172" textAnchor="middle">5 s</text><text x="60" y="82" fill="#0B7A43">average</text><text x="58" y="26">speed, m/s</text>
      </svg>
    )
  let d = 'M20 85'
  for (let x = 0; x <= 260; x += 4) d += ` L${20 + x} ${(85 - 42 * Math.sin((x / 130) * 2 * Math.PI)).toFixed(1)}`
  return (
    <svg className="figure" viewBox="0 0 300 165" role="img" aria-label="A wave, with one wavelength marked from crest to crest">
      <path d="M20 85 H280" stroke="#9aa1a7" strokeWidth="1.5" />
      <path d={d} fill="none" stroke="#17181A" strokeWidth="3" />
      <path d="M52.5 43 V24 M182.5 43 V24 M52.5 30 H182.5" stroke="#0B7A43" strokeWidth="2.5" fill="none" />
      <text x="117.5" y="20" textAnchor="middle" fill="#0B7A43">one wavelength</text>
      <text x="150" y="156" textAnchor="middle">frequency = waves passing in 1 second</text>
    </svg>
  )
}
