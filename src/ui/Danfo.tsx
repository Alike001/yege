import { Count } from './bits'
// A high-roof Volkswagen LT danfo, drawn from photographs. The board shows the target, the body shows the score.
export function Danfo({ score, board, roll = 0 }: { score?: number | string; board?: string; roll?: number }) {
  const named = score != null ? { role: 'img', 'aria-label': `Danfo bus showing ${score}${board ? `, going to ${board}` : ''}` } : { 'aria-hidden': true }
  return (
    <svg viewBox="0 0 400 200" className="danfo" {...named}>
      <ellipse cx="200" cy="190" rx="186" ry="7" fill="#000" opacity=".28" />
      {/* body */}
      <path d="M30 14 Q32 6 42 5 L292 3 Q304 3 309 12 L327 46 L356 94 Q381 103 385 118 L388 152 Q388 163 378 163 L337 163 A33 33 0 0 0 273 163 L126 163 A33 33 0 0 0 62 163 L24 163 Q13 163 13 152 L14 54 Z" fill="#FBB80F" />
      {/* shade under the roof gutter and along the sill */}
      <path d="M14 50 L329 48 L332 54 L14 56 Z" fill="#D99400" />
      <path d="M13 146 H387 L388 152 Q388 163 378 163 L337 163 A33 33 0 0 0 333 146 Z M13 146 V152 Q13 163 24 163 L62 163 A33 33 0 0 1 66 146 Z M122 146 A33 33 0 0 1 126 163 H273 A33 33 0 0 1 277 146 Z" fill="#E7A505" />
      {/* glass */}
      <path d="M34 62 H110 Q114 62 114 66 V92 Q114 96 110 96 H34 Q30 96 30 92 V66 Q30 62 34 62 Z M132 62 H208 Q212 62 212 66 V92 Q212 96 208 96 H132 Q128 96 128 92 V66 Q128 62 132 62 Z M262 62 H313 Q317 62 319 65 L336 93 Q337 96 333 96 H262 Q258 96 258 92 V66 Q258 62 262 62 Z" fill="#22313C" />
      <path d="M46 62 H62 L44 96 H30 V94 Z M146 62 H164 L146 96 H129 Z M282 62 H296 L279 96 H265 Z" fill="#5E7F93" opacity=".55" />
      {/* door lines, handle, mirror */}
      <path d="M246 58 V146 M120 58 V140" stroke="#B87C00" strokeWidth="1.8" fill="none" />
      <path d="M253 118 h13" stroke="#17181A" strokeWidth="4" strokeLinecap="round" />
      <path d="M336 84 q12 -2 12 8 v10 q-9 2 -12 -4 Z" fill="#17181A" />
      {/* the two black lines every danfo wears */}
      <path d="M14 103 H350 M14 109.5 H358" stroke="#17181A" strokeWidth="3" />
      {/* lamps and bumpers */}
      <path d="M374 118 h9 l2 14 h-9 q-4 -7 -2 -14 Z" fill="#FFF6D8" />
      <path d="M14 116 h7 v18 h-7 Z" fill="#C8281E" />
      <path d="M352 152 H392 Q396 152 396 157 V163 Q396 167 391 167 H346 Z M6 152 H50 L46 167 H9 Q4 167 4 162 V156 Q4 152 6 152 Z" fill="#2B2E31" />
      {/* destination board */}
      <rect x="158" y="14" width="130" height="28" rx="4" fill="#17181A" />
      <text x="223" y="35" textAnchor="middle" fill="#FBB80F" className="nz" fontSize="20">{board}</text>
      <text x="36" y="39" fill="#17181A" className="dz" fontSize="31">Yege</text>
      {/* the score, painted on the side */}
      <text x="182" y="144" textAnchor="middle" fill="#17181A" className="nz" fontSize="40">{typeof score === 'number' ? <Count to={score} /> : score}</text>
      {[94, 305].map((x) => (
        <g key={x} transform={`translate(${x} 163)`}>
          <circle r="26" fill="#17181A" />
          <g className="wheel" style={{ transform: `rotate(${roll}deg)` }}>
            <circle r="14" fill="#B9BEC3" />
            <circle r="5" fill="#4B5157" />
            <path d="M0 -12 V-8 M0 12 V8 M-12 0 H-8 M12 0 H8" stroke="#4B5157" strokeWidth="3.4" strokeLinecap="round" />
          </g>
        </g>
      ))}
    </svg>
  )
}
