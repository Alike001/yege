// GET /api/topics?subject=physics
// What JAMB asks: every topic's share of past papers, and its share of the last 5 papers.
// Uses ALOC's free benchmark index only, so it never spends question credits.
export const config = { maxDuration: 20 }

export async function GET(request: Request) {
  const subject = (new URL(request.url).searchParams.get('subject') || '').toLowerCase()
  if (!/^[a-z-]{2,40}$/.test(subject)) return json({ error: 'bad subject' }, 400)
  for (let i = 0; i < 3; i++) {
    const r = await fetch(`https://dev.aloc.com.ng/api/v1/benchmarks/topics?subject=${subject}&examType=jamb`, {
      signal: AbortSignal.timeout(6000),
    }).catch(() => null)
    if (r?.ok) {
      const b = (await r.json()).data
      const years = [...new Set<number>((b.topics || []).flatMap((t: any) => (t.yearBreakdown || []).map((y: any) => y.year)))].sort((a, z) => z - a)
      const last = new Set(years.slice(0, 5))
      const recent = (t: any) => (t.yearBreakdown || []).filter((y: any) => last.has(y.year)).reduce((a: number, y: any) => a + y.count, 0)
      const all = (b.topics || []).reduce((a: number, t: any) => a + recent(t), 0) || 1
      return json(
        {
          subject,
          total: b.totalQuestions,
          years: b.yearRange,
          papers: years.length,
          topics: (b.topics || []).map((t: any) => ({
            name: t.name,
            label: t.displayName,
            pct: t.percentage,
            count: t.questionCount,
            recent: Math.round((recent(t) / all) * 1000) / 10,
          })),
        },
        200,
        'public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400',
      )
    }
    await new Promise((ok) => setTimeout(ok, 1000))
  }
  return json({ error: 'unavailable' }, 502)
}

function json(o: unknown, status = 200, cache = 'no-store') {
  return new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': cache } })
}
