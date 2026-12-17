// POST /api/race { id, p, n?, r?, q? }
// One call does everything: look at a race, join it, and report answers ("1101": right, right, wrong, right).
// Each phone sends its own run again every few seconds, so a lost write repairs itself.
import { createHash } from 'node:crypto'
import { getCache } from '@vercel/functions'
import { GET as pool } from './pool.js'
import { CODE, MAX_PLAYERS, RACE_SIZE, cleanName, cleanRun, raceSet, subjectOf } from './_race.js'
import type { Q } from './_clean.js'

export const config = { maxDuration: 30 }

type Race = { subject: string; topics: Record<string, string>; qs: Q[] }
type Seat = { n: string; r: string }
const TTL = 60 * 60 * 24 * 3

export async function POST(request: Request) {
  const b = await request.json().catch(() => null)
  const id = String(b?.id ?? '').toLowerCase()
  if (!CODE.test(id)) return json({ error: 'bad code' }, 400)
  const cache = getCache({ namespace: 'yege-race' })

  let [race, seats] = (await Promise.all([cache.get(`q:${id}`), cache.get(`s:${id}`)])) as [Race | null, Record<string, Seat> | null]
  if (!race) {
    const subject = subjectOf(id)
    const r = await pool(new Request(`https://yege/api/pool?subject=${subject}`))
    const p = r.ok ? await r.json() : null
    const qs: Q[] = p ? raceSet(id, p) : []
    if (qs.length < RACE_SIZE) return json({ error: 'no questions' }, 502)
    race = { subject, qs, topics: Object.fromEntries(p.topics.map((t: { name: string; label: string }) => [t.name, t.label])) }
    await cache.set(`q:${id}`, race, { ttl: TTL })
  }
  seats ??= {}

  // The phone's own id stays secret; others only see a short fingerprint of it.
  const me = /^[a-z0-9]{12,40}$/.test(String(b.p)) ? createHash('sha256').update(id + b.p).digest('hex').slice(0, 8) : ''
  const n = cleanName(b.n)
  if (me && n) {
    const old = seats[me]
    if (!old && Object.keys(seats).length >= MAX_PLAYERS) return json({ error: 'full' }, 409)
    const sent = cleanRun(b.r)
    const r = old && old.r.length > sent.length ? old.r : sent // answers are never taken back
    if (!old || old.r !== r || old.n !== n) {
      seats[me] = { n, r }
      await cache.set(`s:${id}`, seats, { ttl: TTL })
    }
  }
  return json({
    subject: race.subject,
    me,
    players: Object.entries(seats).map(([k, v]) => ({ k, ...v })),
    ...(b.q ? { questions: race.qs, topics: race.topics } : {}),
  })
}

const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
