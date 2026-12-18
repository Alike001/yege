import { useState } from 'react'
// The JAMB CBT has an on-screen calculator; so do we.
export function Calc({ close }: { close?: () => void }) {
  const [d, setD] = useState('')
  const press = (k: string) => {
    if (k === 'C') return setD('')
    if (k === '⌫') return setD(d.slice(0, -1))
    if (k === '=') {
      try {
        const expr = d.replace(/×/g, '*').replace(/÷/g, '/').replace(/√\(/g, 'Math.sqrt(')
        if (!/^[\d+\-*/().\sMathsqrt]*$/.test(expr)) return
        const v = Function(`"use strict";return (${expr})`)()
        setD(Number.isFinite(v) ? String(Math.round(v * 1e8) / 1e8) : 'Error')
      } catch {
        setD('Error')
      }
      return
    }
    setD((d === 'Error' ? '' : d) + k)
  }
  const keys = ['C', '⌫', '√(', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '(', ')']
  return (
    <div className="calc" role="group" aria-label="Calculator">
      {close && <div className="calc-top"><b>Calculator</b><button type="button" className="quiet" onClick={close}>Close</button></div>}
      <div className="disp" aria-live="polite">{d || '0'}</div>
      {keys.map((k) => (
        <button key={k} type="button" onClick={() => press(k)}>{k}</button>
      ))}
      <button type="button" style={{ gridColumn: '1 / -1' }} onClick={() => press('=')}>=</button>
    </div>
  )
}
