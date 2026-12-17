// GET /api/pool?subject=physics
// One cached bundle per subject: JAMB topic weights (26 years of papers) + a pool of real past questions.
// Cached at Vercel's CDN for 48h (allowed by ALOC terms), so every student shares the same few credits.

import { getCache } from '@vercel/functions'
import { TAGS } from './_tags.js'
import { broken } from './_broken.js'
import { normalize, type Q, type RawQ } from './_clean.js'

const ALOC = 'https://dev.aloc.com.ng/api/v1'
const PAPERS = 5 // 5 recent papers x 15 questions = 5 credits. No cursor paging: ALOC charges extra for it.
const PASSAGE_YEARS = [2018, 2019] // English papers whose first 15 questions hold a full reading passage
const PAPERS_ENGLISH = 9 // a mock needs 60 English questions, and the old-novel ones are dropped

export const config = { maxDuration: 30 }



// The shared cache outlives a deploy. Raise a subject's number when its question set changes.
const VERSION: Record<string, number> = { 'english-language': 2, mathematics: 2 }
const TTL = 60 * 60 * 48 // seconds

/** Cleaned, then filed under a topic (ours when ALOC sends none). */
const clean = (rq: RawQ): Q | null => {
  const q = broken(rq.id) ? null : normalize(rq)
  return q && { ...q, topic: q.topic === 'general' ? TAGS[q.id] || 'general' : q.topic }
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
        const q = r?.data ? clean(r.data) : null
        if (q) await cache.set(`q:${id}`, q, { ttl: TTL })
        return q
      }),
    )
    return raw(JSON.stringify({ questions: out.filter(Boolean) }), out.every(Boolean) ? undefined : 30)
  }

  if (!/^[a-z-]{2,40}$/.test(subject)) return json({ error: 'bad subject' }, 400)

  const slot = `pool:${subject}:${VERSION[subject] || 1}`.replace(/:1$/, '')
  const hit = (await cache.get(slot)) as string | null
  if (hit) {
    // The saved set may be older than our list of broken questions.
    const p = JSON.parse(hit)
    return raw(JSON.stringify({ ...p, questions: p.questions.filter((q: Q) => !broken(q.id)) }))
  }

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
      const q = clean(rq)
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
    await cache.set(slot, body, { ttl: TTL })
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
