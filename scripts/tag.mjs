// node scripts/tag.mjs [subject…]  tag every untagged question in the local pools (needs `pnpm dev --port 5199`)
// node scripts/tag.mjs --check f  score the tagger against questions ALOC already tagged (f = saved pool JSON)
import { readFileSync, writeFileSync } from 'node:fs'

const KEY = process.env.GEMINI_API_KEY
const SUBJECTS = ['english-language', 'mathematics', 'physics', 'chemistry', 'biology', 'economics', 'government', 'literature-in-english', 'commerce', 'accounting', 'geography', 'crk']
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** ALOC's own free taxonomy (0 credits): what each topic covers, so we file questions the way they do. */
async function guide(subject, names) {
  const r = await fetch(`https://dev.aloc.com.ng/api/v1/subjects/${subject}/topics?examType=jamb`, { headers: { 'X-API-Key': process.env.ALOC_API_KEY } })
  const d = (await r.json()).data
  const list = Array.isArray(d) ? d : d?.topics || []
  return names
    .map((n) => {
      const t = list.find((x) => (x.name || x.slug || x.topic) === n)
      const subs = (t?.subtopics || []).map((x) => x.name || x.slug || x.subtopic || x)
      return `- ${n}${subs.length ? ': ' + subs.slice(0, 40).join(', ') : ''}`
    })
    .join('\n')
}

async function tag(subject, topics, qs) {
  if (!qs.length) return {}
  const names = topics.filter((t) => t.pct >= 1).map((t) => t.name)
  const g = await guide(subject, names)
  const out = {}
  if (subject === 'english-language') {
    for (const q of qs) if (q.passage || /passage|question number \d+ above/i.test(q.text)) out[q.id] = 'comprehension'
    qs = qs.filter((q) => !out[q.id])
  }
  for (let i = 0; i < qs.length; i += 25) {
    const part = qs.slice(i, i + 25)
    const prompt =
      `Classify each JAMB ${subject} question into exactly one topic, following this syllabus map (topic: what it covers):\n${g}\n\nQuestions:\n` +
      part.map((q, n) => `${n}. ${(q.lead ? `[${q.lead}] ` : '') + (q.passage ? '[about a reading passage] ' : '') + q.text.replace(/<[^>]+>/g, '')} (${q.options.map((o) => o[1].replace(/<[^>]+>/g, '')).join(' / ')})`).join('\n')
    const body = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0,
        responseMimeType: 'application/json',
        responseSchema: { type: 'ARRAY', items: { type: 'OBJECT', properties: { n: { type: 'INTEGER' }, topic: { type: 'STRING', enum: names } }, required: ['n', 'topic'] } },
      },
    }
    for (let a = 0; a < 6; a++) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELS[a % 2]}:generateContent`, {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000),
      }).catch(() => null)
      if (r?.ok) {
        const j = await r.json()
        for (const x of JSON.parse(j.candidates[0].content.parts.map((p) => p.text || '').join(''))) if (part[x.n]) out[part[x.n].id] = x.topic
        break
      }
      console.log('  retry', r?.status)
      await sleep(8000)
    }
    await sleep(4500)
  }
  return out
}

if (process.argv[2] === '--check') {
  for (const f of process.argv.slice(3)) {
    const p = JSON.parse(readFileSync(f, 'utf8'))
    const known = p.questions.filter((q) => q.topic !== 'general' && p.topics.some((t) => t.name === q.topic && t.pct >= 1))
    const got = await tag(p.subject, p.topics, known)
    const miss = known.filter((q) => got[q.id] !== q.topic)
    console.log(p.subject, `${known.length - miss.length}/${known.length} agree`)
    miss.slice(0, 6).forEach((q) => console.log('   ', q.topic, '->', got[q.id], '|', q.text.slice(0, 80)))
  }
} else {
  const file = new URL('../api/_tags.ts', import.meta.url)
  const src = readFileSync(file, 'utf8')
  const tags = JSON.parse(src.slice(src.indexOf('= {') + 2))
  const only = process.argv.slice(2)
  for (const s of only.length ? only : SUBJECTS) {
    let p = {}
    for (let a = 0; a < 5 && !(p.questions?.length >= 30); a++) {
      if (a) await sleep(30000)
      p = await (await fetch(`http://localhost:5199/api/pool?subject=${s}`)).json()
    }
    if (!p.questions) {
      console.log(s, 'SKIPPED', p.error)
      continue
    }
    const todo = p.questions.filter((q) => q.topic === 'general' && !tags[q.id])
    Object.assign(tags, await tag(s, p.topics, todo))
    console.log(s, p.questions.length, 'questions,', todo.length, 'to tag,', todo.filter((q) => !tags[q.id]).length, 'failed')
    writeFileSync(file, src.slice(0, src.indexOf('= {') + 2) + JSON.stringify(tags, null, 1) + '\n')
    await sleep(9000) // ALOC: 30 requests a minute
  }
}
