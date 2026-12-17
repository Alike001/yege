// A challenge is just a link: name, score and 10 question ids. No accounts, no server storage.
//   #/d/<name>.<score>.<one letter per subject><22-char id>...
import { ENGLISH, SUBJECTS } from './subjects'

const ORDER = [ENGLISH, ...SUBJECTS.map((s) => s.slug)]
export type Duel = { name: string; correct: number; refs: { subject: string; id: string }[] }

const idToShort = (id: string) => {
  const hex = id.replace(/-/g, '')
  const bytes = hex.match(/../g)!.map((h) => parseInt(h, 16))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const shortToId = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  const hex = [...bin].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('')
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
}

export function encodeDuel(d: Duel) {
  const name = encodeURIComponent(d.name.trim().slice(0, 20) || 'A friend').replace(/\./g, '%2E')
  const body = d.refs.map((r) => String.fromCharCode(97 + ORDER.indexOf(r.subject)) + idToShort(r.id)).join('')
  return `${name}.${d.correct}.${body}`
}

export function decodeDuel(s: string): Duel | null {
  try {
    const [n, c, body] = s.split('.')
    const refs = (body.match(/.{23}/g) || []).map((x) => ({ subject: ORDER[x.charCodeAt(0) - 97], id: shortToId(x.slice(1)) }))
    const correct = Number(c)
    if (!refs.length || refs.length > 20 || refs.some((r) => !r.subject)) return null
    if (!Number.isInteger(correct) || correct < 0 || correct > refs.length) return null
    return { name: decodeURIComponent(n).slice(0, 20), correct, refs }
  } catch {
    return null
  }
}
