// GET /api/pool?subject=physics
// One cached bundle per subject: JAMB topic weights (26 years of papers) + a pool of real past questions.
// Cached at Vercel's CDN for 48h (allowed by ALOC terms), so every student shares the same few credits.

import { getCache } from '@vercel/functions'
import { TAGS } from './_tags.js'

const ALOC = 'https://dev.aloc.com.ng/api/v1'
const PAPERS = 5 // 5 recent papers x 15 questions = 5 credits. No cursor paging: ALOC charges extra for it.
const PASSAGE_YEARS = [2018, 2019] // English papers whose first 15 questions hold a full reading passage
const PAPERS_ENGLISH = 9 // a mock needs 60 English questions, and the old-novel ones are dropped

export const config = { maxDuration: 30 }

type RawQ = {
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

const TTL = 60 * 60 * 48 // seconds

// JAMB sets one novel and changes it (2027: Wounds to Wings). Questions on older novels cannot come up again,
// and missing them says nothing about a student, so they must not touch the score.
const OLD_NOVEL = /(based on|from the)[\s\S]{0,60}(novel|sweet sixteen|life changer|headmaster|in dependence|independence|last days at forcados)/i
// Some records hold only the instruction ("choose the option nearest in meaning to the word underlined.") and no sentence.
const ONLY_INSTRUCTION = /^\s*(from the words lettered[^.]*|choose the[^.]*(underlined|in italics|the gap|the gaps))\W*$/i
// Typing slips in the source, corrected by question id.
const TYPOS: Record<string, [string, string]> = {
  '208205f1-26d9-4491-8a86-fb89386f6307': ['nsecurity has', 'Insecurity has'],
}

export function normalize(q: RawQ): Q | null {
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
    topic: q.metadata?.topic || TAGS[q.id] || 'general',
    subtopic: q.metadata?.subtopic,
    difficulty: q.metadata?.difficultyScore,
  }
}

async function alocJson(path: string, key?: string) {
  const ask = () =>
    fetch(ALOC + path, { headers: key ? { 'X-API-Key': key } : {}, signal: AbortSignal.timeout(8000) }).catch(() => null)
  let r = await ask()
  // Wait out short outages and the free tier's 30-requests-a-minute limit.
  for (let i = 0; (!r || r.status === 429 || r.status >= 500) && i < 2; i++) {
    await new Promise((ok) => setTimeout(ok, 1500 * (i + 1)))
    r = await ask()
  }
  if (!r) throw new Error(`ALOC unreachable ${path}`)
  if (!r.ok) throw new Error(`ALOC ${r.status} ${path}`)
  return r.json()
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const cache = getCache({ namespace: 'yege' }) // shared by every server instance, so credits are spent once
  const subject = (url.searchParams.get('subject') || '').toLowerCase()
  // Duel fallback: a friend's link holds question ids; fetch any that left the cached pool.
  const ids = (url.searchParams.get('ids') || '').split(',').filter((x) => /^[0-9a-f-]{32,36}$/i.test(x)).slice(0, 10)
  if (ids.length) {
    const key = process.env.ALOC_API_KEY
    const out = await Promise.all(
      ids.map(async (id) => {
        const c = (await cache.get(`q:${id}`)) as Q | null
        if (c) return c
        const r = await alocJson(`/questions/${id}`, key).catch(() => null)
        const q = r?.data ? normalize(r.data) : null
        if (q) await cache.set(`q:${id}`, q, { ttl: TTL })
        return q
      }),
    )
    return raw(JSON.stringify({ questions: out.filter(Boolean) }), out.every(Boolean) ? undefined : 30)
  }

  if (!/^[a-z-]{2,40}$/.test(subject)) return json({ error: 'bad subject' }, 400)

  const hit = (await cache.get(`pool:${subject}`)) as string | null
  if (hit) return raw(hit)

  const key = process.env.ALOC_API_KEY
  try {
    const bench = await alocJson(`/benchmarks/topics?subject=${subject}&examType=jamb`)
    const b = bench.data
    const topics = (b.topics || []).map((t: any) => ({
      name: t.name,
      label: t.displayName,
      pct: t.percentage,
      count: t.questionCount,
      trend: t.trend,
    }))

    // ALOC's random=N always returns the same questions, so we read whole papers instead.
    // Same papers for everyone, so a challenge link always finds its questions.
    const perYear = new Map<number, number>()
    for (const t of b.topics || []) for (const y of t.yearBreakdown || []) perYear.set(y.year, (perYear.get(y.year) || 0) + y.count)
    // Recent papers first; subjects with few recent papers (Biology, Economics) fall back to older ones.
    const years = [...perYear].filter(([, n]) => n >= 10).map(([y]) => y).sort((x, y) => y - x)
    const papers = years.slice(0, subject === 'english-language' ? PAPERS_ENGLISH : PAPERS)

    const readPaper = async (year: number): Promise<RawQ[]> => {
      if (!key) return []
      // English papers open with long passages. Read two papers with them, and the rest without.
      const noPassage = subject === 'english-language' && !PASSAGE_YEARS.includes(year) ? '&excludePassages=true' : ''
      const r = await alocJson(`/questions?subject=${subject}&examType=jamb&year=${year}&limit=15${noPassage}`, key).catch(() => null)
      return r?.data || []
    }
    // Free (no credits): 2 representative questions for each big topic, so no heavy topic is ever empty.
    const readSamples = async (topic: string): Promise<RawQ[]> => {
      const r = await alocJson(`/benchmarks/sample?subject=${subject}&topic=${topic}&examType=jamb`).catch(() => null)
      return (r?.data?.questions || []).map((x: any) => ({ ...x, metadata: { topic, subtopic: x.subtopic, difficultyScore: x.difficultyScore } }))
    }
    const raws = (
      await Promise.all([...papers.map((y) => readPaper(y)), ...topics.filter((t: any) => t.pct >= 2).slice(0, 10).map((t: any) => readSamples(t.name))])
    ).flat()

    const seen = new Set<string>()
    const questions: Q[] = []
    for (const rq of raws) {
      if (!rq?.id || seen.has(rq.id)) continue
      seen.add(rq.id)
      const q = normalize(rq)
      if (q) questions.push(q)
    }

    const body = JSON.stringify({
      subject,
      label: b.subjectDisplayName,
      totalQuestions: b.totalQuestions,
      years: b.yearRange,
      topics,
      questions,
      at: Date.now(),
    })
    // Never keep a thin pool (ALOC hiccup or credits finished) for two days.
    if (questions.length < 30) return raw(body, 300)
    await cache.set(`pool:${subject}`, body, { ttl: TTL })
    return raw(body)
  } catch (e: any) {
    return json({ error: String(e?.message || e) }, 502)
  }
}

function raw(body: string, secs = 86400) {
  return new Response(body, {
    headers: {
      'content-type': 'application/json',
      'cache-control': `public, max-age=${Math.min(3600, secs)}, s-maxage=${secs}, stale-while-revalidate=${secs}`,
    },
  })
}
function json(o: unknown, status = 200) {
  return new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } })
}
