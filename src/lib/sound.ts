// Two short sounds made by the phone itself, so there is nothing to download.
import { get } from './store'

let ctx: AudioContext | undefined
function ready() {
  if (get().mute || typeof AudioContext === 'undefined') return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

/** A danfo's two-note horn. */
export function drawHorn(c: BaseAudioContext, at: number, long = 0.17) {
  const out = c.createGain()
  const soft = c.createBiquadFilter()
  soft.type = 'lowpass'
  soft.frequency.value = 1900
  soft.connect(out).connect(c.destination)
  for (const f of [415, 523]) {
    const o = c.createOscillator()
    o.type = 'sawtooth'
    o.frequency.value = f
    o.connect(soft)
    o.start(at)
    o.stop(at + long + 0.05)
  }
  out.gain.setValueAtTime(0, at)
  out.gain.linearRampToValueAtTime(0.09, at + 0.015)
  out.gain.setValueAtTime(0.09, at + long)
  out.gain.linearRampToValueAtTime(0, at + long + 0.04)
}
/** Air brakes: a short falling hiss. */
export function drawBrake(c: BaseAudioContext, at: number) {
  const n = c.createBufferSource()
  const b = c.createBuffer(1, c.sampleRate * 0.3, c.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  n.buffer = b
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.setValueAtTime(2600, at)
  f.frequency.exponentialRampToValueAtTime(700, at + 0.28)
  const g = c.createGain()
  g.gain.setValueAtTime(0.13, at)
  g.gain.exponentialRampToValueAtTime(0.001, at + 0.28)
  n.connect(f).connect(g).connect(c.destination)
  n.start(at)
}

export function horn(times = 1) {
  const c = ready()
  if (c) for (let i = 0; i < times; i++) drawHorn(c, c.currentTime + 0.01 + i * 0.26, i === times - 1 ? 0.26 : 0.12)
}
export function brake() {
  const c = ready()
  if (c) drawBrake(c, c.currentTime + 0.01)
}
