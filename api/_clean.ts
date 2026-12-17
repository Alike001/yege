// Turns a raw ALOC record into a question a student can fairly answer, or drops it.
export type RawQ = {
  id: string
  text: string
  options: Record<string, string | null>
  correctAnswer: string
  year: number
  section?: string | null
  hasPassage?: boolean
  imageUrl?: string | null
  metadata?: { topic?: string; subtopic?: string; difficultyScore?: number }
}

export type Q = {
  id: string
  text: string
  lead?: string // short instruction e.g. "choose the option nearest in meaning"
  passage?: string // comprehension passage
  image?: string
  options: [string, string][]
  answer: string
  year: number
  topic: string
  subtopic?: string
  difficulty?: number
}

// JAMB sets one novel and changes it (2027: Wounds to Wings). Questions on older novels cannot come up again,
// and missing them says nothing about a student, so they must not touch the score.
const OLD_NOVEL = /(based on|from the)[\s\S]{0,60}(novel|sweet sixteen|life changer|headmaster|in dependence|independence|last days at forcados)/i
// Some records hold only the instruction ("choose the option nearest in meaning to the word underlined.") and no sentence.
const ONLY_INSTRUCTION = /^\s*(from the words lettered[^.]*|choose the[^.]*(underlined|in italics|the gap|the gaps))\W*$/i
// Typing slips in the source, corrected by question id.
const TYPOS: Record<string, [string, string]> = {
  '208205f1-26d9-4491-8a86-fb89386f6307': ['nsecurity has', 'Insecurity has'],
}

// Past questions whose printed options do not contain the right answer, found by working them out.
export const BROKEN = new Set([
  'c4da2db6-5f0a-4a3c-9f81-828ae187d6fd', // 81^(3/4) - 27^(1/3) is 24, which is not an option
])

export function normalize(q: RawQ): Q | null {
  if (BROKEN.has(q.id)) return null
  const options = Object.entries(q.options || {})
    .filter(([, v]) => v != null && String(v).trim() !== '')
    .map(([k, v]) => [k.toUpperCase(), String(v)] as [string, string])
    .sort((a, b) => a[0].localeCompare(b[0]))
  const typo = TYPOS[q.id]
  if (typo && q.text.startsWith(typo[0])) q = { ...q, text: q.text.replace(typo[0], typo[1]) }
  const words = q.text.replace(/<[^>]+>/g, ' ')
  if (ONLY_INSTRUCTION.test(words) || OLD_NOVEL.test(`${q.section || ''} ${words}`.replace(/<[^>]+>/g, ' '))) return null
  const answer = (q.correctAnswer || '').toUpperCase()
  if (options.length < 2 || !options.some(([k]) => k === answer)) return null
  // Scanning errors sometimes leave two identical options (CO and CO2 both as "CO"): not answerable.
  if (new Set(options.map(([, v]) => v.replace(/\s+/g, ' ').trim())).size < options.length) return null
  // A bare file name instead of a link can never load, so the question cannot be answered.
  if (q.imageUrl && !q.imageUrl.startsWith('https://')) return null
  // Some ALOC images are worked SOLUTIONS, not the question: never show those as the question.
  const image = q.imageUrl && !/solution/i.test(q.imageUrl) ? q.imageUrl : undefined
  // A question that refers to a diagram we don't have is unfair: drop it.
  if (!image && /\b(diagrams?|(?<!significant )figures?|graphs?|shown (above|below)|(table|compound|structure|circuit|diagram) (above|below)|in the fig)\b/i.test(q.text)) return null
  const sec = (q.section || '').trim()
  let lead: string | undefined
  let passage: string | undefined
  if (sec && !sec.includes('<math')) {
    if (q.hasPassage || sec.length > 220) passage = sec
    else lead = sec
  }
  return {
    id: q.id,
    text: q.text,
    lead,
    passage,
    image,
    options,
    answer,
    year: q.year,
    topic: q.metadata?.topic || 'general',
    subtopic: q.metadata?.subtopic,
    difficulty: q.metadata?.difficultyScore,
  }
}
