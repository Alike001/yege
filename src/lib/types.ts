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

export type Stat = { c: number; n: number }

export type Answer = { id: string; subject: string; topic: string; picked: string | null; correct: boolean }

export type Save = {
  v: 1
  name: string
  subjects: string[] // includes english-language
  target?: number // the score this student wants
  lang: 'en' | 'pcm' | 'yo' | 'ha' | 'ig'
  stats: Record<string, Record<string, Stat>> // subject -> topic -> stat
  seen: Record<string, 1>
  history: { at: number; total: number }[]
  checked: boolean // finished "Find my marks"
  streak: { last: string; days: number }
}
