// Hand-drawn scenes in three inks: blue-black, red pen, pencil. Drawn as SVG so the whole story costs a few KB.
const INK = '#1b2440'
const PEN = '#c0141f'
const SKIN = '#8b5a3c'
const PAPER = '#fffdf6'
const LINE = '#c9d6e6'

function Frame({ title, children, words, id }: { title: string; children: React.ReactNode; words?: React.ReactNode; id: string }) {
  return (
    <svg viewBox="0 0 320 230" role="img" aria-label={title} className="art">
      <defs>
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".025" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" />
        </filter>
      </defs>
      <g filter={`url(#${id})`} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
      {words}
    </svg>
  )
}

/** Tolu from the waist up. `mood`: tired looks down, calm looks ahead, happy smiles. */
function Tolu({ x, y, mood }: { x: number; y: number; mood: 'tired' | 'calm' | 'happy' }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-38 92 C-38 56 -26 46 0 46 C26 46 38 56 38 92 Z" fill="#fff" />
      <path d="M-12 46 L0 60 L12 46" fill={PAPER} />
      <path d="M0 60 L-4 78 L0 86 L4 78 Z" fill={INK} />
      <path d="M-7 34 L-7 47 Q0 53 7 47 L7 34" fill={SKIN} />
      <path d="M-22 12 C-22 -12 22 -12 22 12 C22 32 12 42 0 42 C-12 42 -22 32 -22 12 Z" fill={SKIN} />
      <path d="M-23 12 C-27 -20 27 -20 23 12 C18 0 8 -3 0 -3 C-8 -3 -18 0 -23 12 Z" fill={INK} />
      {mood === 'tired' ? (
        <>
          <path d="M-13 15 Q-9 18 -5 15 M5 15 Q9 18 13 15" strokeWidth="2.2" />
          <path d="M-6 31 Q0 27 6 31" strokeWidth="2.2" />
        </>
      ) : (
        <>
          <circle cx="-9" cy="15" r="2" fill={INK} stroke="none" />
          <circle cx="9" cy="15" r="2" fill={INK} stroke="none" />
          <path d={mood === 'happy' ? 'M-8 27 Q0 36 8 27' : 'M-5 29 Q0 31 5 29'} strokeWidth="2.2" />
        </>
      )}
    </g>
  )
}

const T = ({ x, y, children, size = 15, fill = INK, anchor = 'middle', rot = 0 }: { x: number; y: number; children: React.ReactNode; size?: number; fill?: string; anchor?: 'middle' | 'start'; rot?: number }) => (
  <text x={x} y={y} fontSize={size} fill={fill} stroke="none" textAnchor={anchor} fontFamily="Georgia, serif" fontWeight="700" transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>
    {children}
  </text>
)

export function Scene186({ score }: { score: number }) {
  return (
    <Frame id="w1" title={`Tolu at a desk at night, with last year's result slip of ${score} on the wall`}
      words={<><T x={251} y={80} size={27} fill={PEN} rot={4}>{score}</T><T x={248} y={99} size={10} rot={4}>over 400</T></>}>
      <rect x="22" y="22" width="66" height="62" fill={INK} />
      <path d="M55 22 V84 M22 53 H88" stroke={PAPER} />
      <path d="M68 33 a8 8 0 1 0 8 11 a7 7 0 0 1 -8 -11" fill={PAPER} stroke="none" />
      <g transform="rotate(4 252 62)">
        <rect x="214" y="24" width="78" height="80" fill={PAPER} />
        <path d="M222 40 H284 M222 48 H266" stroke={LINE} strokeWidth="3" />
        <ellipse cx="253" cy="71" rx="32" ry="17" stroke={PEN} />
        <circle cx="253" cy="25" r="3" fill={PEN} stroke={PEN} />
      </g>
      <Tolu x={152} y={72} mood="tired" />
      <path d="M8 164 H312" strokeWidth="4" />
      <path d="M20 164 V222 M300 164 V222" />
      <rect x="216" y="150" width="76" height="13" fill={PEN} />
      <rect x="222" y="137" width="66" height="13" fill={PAPER} />
      <rect x="214" y="124" width="72" height="13" fill={LINE} />
      <path d="M112 163 L122 148 H186 L194 163 Z" fill={PAPER} />
      <path d="M154 148 V163 M128 154 H148 M162 154 H184" strokeWidth="1.6" />
      <path d="M52 163 V136 M40 163 H64 M36 136 H68 L60 114 H44 Z" fill="#f3d98b" />
    </Frame>
  )
}

export function SceneRandom() {
  const sheets: [number, number, number, string][] = [[26, 26, -14, 'Sets'], [92, 12, 7, '1998'], [222, 14, -8, 'Trig'], [262, 66, 13, '2003'], [16, 100, 10, 'Maps'], [244, 136, -9, 'Sets'], [66, 134, -6, '?']]
  return (
    <Frame id="w2" title="Tolu surrounded by a storm of random past questions"
      words={sheets.map(([x, y, r, t], i) => <T key={i} x={x + 25 + r * 0.12} y={y + 21} size={13} rot={r}>{t}</T>)}>
      {sheets.map(([x, y, r], i) => (
        <g key={i} transform={`rotate(${r} ${x + 24} ${y + 28})`}>
          <rect x={x} y={y} width="50" height="54" fill={PAPER} />
          <path d={`M${x + 9} ${y + 31} H${x + 41} M${x + 9} ${y + 41} H${x + 33}`} stroke={LINE} strokeWidth="3" />
        </g>
      ))}
      <Tolu x={160} y={92} mood="tired" />
      <path d="M128 78 q-9 -9 -2 -18 M192 78 q9 -9 2 -18 M160 66 v-12" stroke={PEN} />
      <path d="M8 206 H312" strokeWidth="4" />
    </Frame>
  )
}

export function SceneMark({ topics }: { topics: string[] }) {
  const rows = [topics[0], 'Waves', topics[1], 'Statistics', topics[2]]
  return (
    <Frame id="w3" title={`A red pen circling the topics that cost Tolu the most: ${topics.join(', ')}`}
      words={<g transform="rotate(-2 150 115)">{rows.map((name, i) => <T key={i} x={72} y={44 + i * 38} size={14} anchor="start">{name}</T>)}</g>}>
      <g transform="rotate(-2 150 115)">
        <rect x="30" y="12" width="212" height="206" fill={PAPER} />
        <path d="M54 12 V218" stroke={PEN} strokeWidth="1.8" />
        {[0, 1, 2, 3, 4].map((i) => {
          const y = 40 + i * 38
          const hot = i !== 1 && i !== 3
          return (
            <g key={i}>
              <path d={`M30 ${y + 19} H242`} stroke={LINE} strokeWidth="2" />
              {hot ? (
                <path d={`M60 ${y} C62 ${y - 19} 234 ${y - 20} 236 ${y} C238 ${y + 18} 60 ${y + 18} 61 ${y - 4}`} stroke={PEN} strokeWidth="3" />
              ) : (
                <path d={`M206 ${y} l6 7 l12 -16`} />
              )}
            </g>
          )
        })}
      </g>
      <g transform="translate(232 190) rotate(38)">
        <path d="M0 0 L12 -9 H86 V9 H12 Z" fill={PEN} />
        <path d="M12 -9 V9 M70 -9 V9" />
      </g>
    </Frame>
  )
}

export function SceneFix() {
  return (
    <Frame id="w4" title="Tolu smiling, holding a phone with no signal, score line going up"
      words={<T x={234} y={68} size={11}>15 minutes</T>}>
      <path d="M18 196 H302" strokeWidth="4" />
      <path d="M18 112 L36 92 L48 98 L70 48" stroke={PEN} strokeWidth="4" />
      <path d="M57 54 L71 46 L76 61" stroke={PEN} strokeWidth="4" />
      <Tolu x={108} y={102} mood="happy" />
      <path d="M140 170 C156 166 172 152 186 132" strokeWidth="12" stroke={INK} />
      <path d="M141 169 C156 165 171 152 185 134" strokeWidth="7" stroke="#fff" />
      <rect x="188" y="34" width="92" height="156" rx="11" fill={INK} />
      <rect x="195" y="46" width="78" height="130" fill={PAPER} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <circle cx="208" cy={88 + i * 24} r="7" fill={i === 1 ? INK : '#fff'} />
          <path d={`M222 ${88 + i * 24} H262`} stroke={LINE} strokeWidth="4" />
        </g>
      ))}
      <path d="M200 112 l6 7 l12 -17" stroke={PEN} strokeWidth="4" />
      <rect x="203" y="152" width="62" height="15" fill={PEN} stroke={PEN} />
      <path d="M290 34 q10 -10 20 0 M295 41 q5 -5 10 0 M300 48 v.5 M289 50 L312 26" strokeWidth="2.2" />
      <circle cx="187" cy="129" r="8" fill={SKIN} />
    </Frame>
  )
}
