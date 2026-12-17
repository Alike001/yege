export type Q = {
  id: string
  text: string
  lead?: string
  passage?: string
  image?: string
  options: [string, string][]
  answer: string
  year: number
  topic: string
  subtopic?: string
  difficulty?: number
  why?: string // only for Snap questions (AI-made)
}

export type Topic = { name: string; label: string; pct: number; count: number; trend?: string }

export type Pool = {
  subject: string
  label: string
  totalQuestions: number
  years: { min: number; max: number }
  topics: Topic[]
  questions: Q[]
  at: number
}

/** c, n: recent-weighted (older answers fade). r, t: plain count, for showing "4 of 7". */
export type Stat = { c: number; n: number; r?: number; t?: number }

export type Answer = { id: string; subject: string; topic: string; picked: string | null; correct: boolean }

export type Save = {
  v: 1
  name: string
  subjects: string[] // includes english-language
  target?: number // the score this student wants
  lang: 'en' | 'pcm' | 'yo' | 'ha' | 'ig'
  stats: Record<string, Record<string, Stat>> // subject -> topic -> stat
  seen: Record<string, number> // question id -> when it was last answered
  wrong: Record<string, { s: string; ok: number }> // my corrections: subject, times right since
  hidden: Record<string, 1> // questions the student reported as bad
  mocks: { at: number; total: number; size: number }[]
  history: { at: number; total: number }[]
  checked: boolean // finished "Find my marks"
  streak: { last: string; days: number }
  best?: number // highest estimate so far, so a milestone is celebrated once
  mute?: boolean // sounds off
  raceWith?: string[] // subjects of the last race this student started
}
