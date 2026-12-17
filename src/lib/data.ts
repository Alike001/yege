// Fetches subject pools once, keeps them on the phone (works with no data afterwards),
// and counts every byte we download so the student can see how little data Yege uses.
import { broken } from '../../api/_broken.ts'
import type { Pool, Q } from './types'

const PKEY = (s: string) => `yege:pool:${s}`
const MAX_AGE = 1000 * 60 * 60 * 24 * 3

export function bytesToday(): number {
  const d = JSON.parse(localStorage.getItem('yege:bytes') || '{}')
  return d.day === new Date().toISOString().slice(0, 10) ? d.n : 0
}
function addBytes(n: number) {
  const day = new Date().toISOString().slice(0, 10)
  const d = JSON.parse(localStorage.getItem('yege:bytes') || '{}')
  localStorage.setItem('yege:bytes', JSON.stringify({ day, n: (d.day === day ? d.n : 0) + n }))
  window.dispatchEvent(new Event('yege:bytes'))
}

export async function getJSON<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init)
  const text = await r.text()
  addBytes(text.length + (init?.body ? String(init.body).length : 0))
  const j = JSON.parse(text)
  if (!r.ok) throw Object.assign(new Error(j.error || r.statusText), { status: r.status })
  return j
}

/** “States Of Matter” reads better as “States of Matter”. */
export const tidy = (s: string) => s.replace(/ (Of|And|As|A|In|The|To|For)\b/g, (w) => w.toLowerCase())

export function cachedPool(subject: string): Pool | null {
  try {
    const p = JSON.parse(localStorage.getItem(PKEY(subject)) || 'null') as Pool | null
    if (p) p.questions = p.questions.filter((q) => !broken(q.id))
    return p
  } catch {
    return null
  }
}

export async function loadPool(subject: string): Promise<Pool> {
  const c = cachedPool(subject)
  if (c && Date.now() - c.at < MAX_AGE) return c
  try {
    const p = await getJSON<Pool>(`/api/pool?subject=${subject}`)
    if (!p.questions?.length) throw new Error('empty pool')
    p.questions = p.questions.filter((q) => !q.image || q.image.startsWith('https://'))
    p.topics.forEach((t) => (t.label = tidy(t.label)))
    // keep questions we already had, so offline practice keeps growing
    if (c) {
      const ids = new Set(p.questions.map((q) => q.id))
      p.questions.push(...c.questions.filter((q) => !ids.has(q.id) && !broken(q.id)).slice(0, 150))
    }
    try {
      localStorage.setItem(PKEY(subject), JSON.stringify(p))
    } catch {}
    return p
  } catch (e) {
    if (c) return c // offline: use what we have
    throw e
  }
}

export const loadPools = (subjects: string[]) => Promise.all(subjects.map(loadPool))

export async function questionsById(subject: string, ids: string[]): Promise<Q[]> {
  const pool = await loadPool(subject).catch(() => null)
  const have = new Map((pool?.questions || []).map((q) => [q.id, q]))
  const missing = ids.filter((id) => !have.has(id))
  if (missing.length) {
    const r = await getJSON<{ questions: Q[] }>(`/api/pool?ids=${missing.join(',')}`).catch(() => ({ questions: [] as Q[] }))
    r.questions.forEach((q) => have.set(q.id, q))
  }
  return ids.map((id) => have.get(id)).filter(Boolean) as Q[]
}

export const kb = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`)
