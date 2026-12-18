// The conductor: short lines spoken by an AI voice (Gemini speech), made once and kept as small files in public/voice.
import { get } from './store'

export type Line = 'go' | 'sharp' | 'calm' | 'p200' | 'p250' | 'p300' | 'done'
let now: HTMLAudioElement | undefined

/** One line at a time; a newer line cuts the older one off. Silent when sound is off. */
export function say(line: Line, after = 0) {
  if (get().mute || typeof Audio === 'undefined') return
  setTimeout(() => {
    now?.pause()
    now = new Audio(`/voice/${line}.m4a`)
    now.play().catch(() => {})
  }, after)
}

/** How many answers in a row ended the same way as the last one. */
export const streak = (oks: boolean[]) => {
  let n = 0
  for (let i = oks.length - 1; i >= 0 && oks[i] === oks[oks.length - 1]; i--) n++
  return n
}
