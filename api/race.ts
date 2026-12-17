// POST /api/race { id, p, n?, r?, q? }
// One call does everything: look at a race, join it, and report answers ("1101": right, right, wrong, right).
// Each phone also sends its own run again every few seconds, so anything still lost repairs itself.
import { createHash } from 'node:crypto'
import { getCache } from '@vercel/functions'
import { GET as pool } from './pool.js'
import { MAX_PLAYERS, RACE_SIZE, cleanName, cleanRun, raceQuestions, subjectsOf, type RaceQ } from './_race.js'

export const config = { maxDuration: 30 }

type Race = { subjects: string[]; topics: Record<string, string>; qs: RaceQ[] } // topics: 'physics/waves' to its name
type Seat = { n: string; r: string }
const TTL = 60 * 60 * 24 * 3
const SLOTS = 8 // seats are spread out so that a class saving at once rarely touches the same slot

export async function POST(request: Request) {
  const b = await request.json().catch(() => null)
  const id = String(b?.id ?? '').toLowerCase()
  const subjects = subjectsOf(id)
  if (!subjects) return json({ error: 'bad code' }, 400)
  const cache = getCache({ namespace: 'yege-race' })

  const slots = Array.from({ length: SLOTS }, (_, i) => `s${i}:${id}`)
  const [found, ...parts] = await Promise.all([cache.get(`race:${id}`), ...slots.map((k) => cache.get(k))])
  let race = found as Race | null
  const seats = Object.assign({}, ...parts) as Record<string, Seat>
  if (!race) {
    const got = await Promise.all(subjects.map((s) => pool(new Request(`https://yege/api/pool?subject=${s}`))))
    const pools = got.every((r) => r.ok) ? await Promise.all(got.map((r) => r.json())) : []
    const qs = raceQuestions(id, pools)
    if (!pools.length || qs.length < RACE_SIZE) return json({ error: 'no questions' }, 502)
    race = { subjects, qs, topics: Object.fromEntries(pools.flatMap((p) => p.topics.map((t: { name: string; label: string }) => [`${p.subject}/${t.name}`, t.label]))) }
    await cache.set(`race:${id}`, race, { ttl: TTL })
  }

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
      // Each player has a record nobody else writes. The slot is only a quick copy of those records,
      // rebuilt from them on every save, then checked, because two phones can save at the same moment.
      const own = (k: string) => `p:${id}:${k}`
      await cache.set(own(me), seats[me], { ttl: TTL })
      const slot = slots[parseInt(me.slice(0, 2), 16) % SLOTS]
      for (let i = 0; i < 4; i++) {
        const now = ((await cache.get(slot)) ?? {}) as Record<string, Seat>
        const keys = [...new Set([...Object.keys(now), me])]
        const real = (await Promise.all(keys.map((k) => cache.get(own(k))))) as (Seat | null)[]
        const next = Object.fromEntries(keys.map((k, j) => [k, real[j] ?? now[k] ?? seats[me]]))
        if (keys.every((k) => now[k]?.r === next[k].r && now[k].n === next[k].n)) break
        await cache.set(slot, next, { ttl: TTL })
        await new Promise((z) => setTimeout(z, 80 + Math.random() * 160))
      }
    }
  }
  return json({
    subjects,
    me,
    players: Object.entries(seats).map(([k, v]) => ({ k, ...v })),
    ...(b.q ? { questions: race.qs, topics: race.topics } : {}),
  })
}

const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
