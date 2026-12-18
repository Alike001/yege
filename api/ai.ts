// POST /api/ai
//  { mode: "explain", lang, question, options, answer, picked? }  -> { text }
//  { mode: "snap", image: <base64 jpeg>, subject? }               -> { questions: [...] }
// Free Gemini Flash-Lite models with a fallback chain and a hard timeout, so the app never hangs on AI.

export const config = { maxDuration: 60 }

const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite']
const LANGS: Record<string, string> = {
  en: 'simple English',
  pcm: 'Nigerian Pidgin',
  yo: 'Yoruba (with correct tone marks)',
  ha: 'Hausa',
  ig: 'Igbo',
}

const QUIZ_SCHEMA = {
  type: 'OBJECT',
  properties: {
    topic: { type: 'STRING' },
    questions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          q: { type: 'STRING' },
          options: {
            type: 'OBJECT',
            properties: { A: { type: 'STRING' }, B: { type: 'STRING' }, C: { type: 'STRING' }, D: { type: 'STRING' } },
            required: ['A', 'B', 'C', 'D'],
          },
          answer: { type: 'STRING', enum: ['A', 'B', 'C', 'D'] },
          why: { type: 'STRING' },
        },
        required: ['q', 'options', 'answer', 'why'],
      },
    },
  },
  required: ['topic', 'questions'],
}
// For a photo: first say whether it is study material at all, so a selfie or a screenshot never becomes a quiz.
const SNAP_SCHEMA = {
  ...QUIZ_SCHEMA,
  properties: { kind: { type: 'STRING', enum: ['notes', 'not_notes', 'unreadable'] }, ...QUIZ_SCHEMA.properties },
  required: ['kind', 'topic', 'questions'],
}

async function gemini(parts: unknown[], generationConfig: Record<string, unknown>) {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error('no key')
  let last = ''
  for (const model of MODELS) {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 20000)
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ parts }], generationConfig }),
      })
      if (!r.ok) {
        last = `${model} ${r.status}`
        continue
      }
      const j = await r.json()
      const text = (j.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('')
      if (text) return text
      last = `${model} empty`
    } catch (e: any) {
      last = `${model} ${e?.name || e}`
    } finally {
      clearTimeout(t)
    }
  }
  throw new Error(last)
}

const strip = (s: string) => String(s || '').replace(/<[^>]+>/g, '').slice(0, 3000)

export async function POST(request: Request) {
  let body: any
  try {
    body = await request.json()
  } catch {
    return json({ error: 'bad json' }, 400)
  }
  try {
    if (body.mode === 'explain') {
      const lang = LANGS[body.lang] || LANGS.en
      const opts = (body.options || []).map(([k, v]: [string, string]) => `${k}. ${strip(v)}`).join('\n')
      const prompt =
        `You are a warm Nigerian secondary-school teacher helping a student prepare for JAMB.\n` +
        `Question: ${strip(body.question)}\n${body.passage ? `(It is about a reading passage.)\n` : ''}Options:\n${opts}\n` +
        `Correct answer: ${body.answer}.${body.picked && body.picked !== body.answer ? ` The student picked ${body.picked}.` : ''}\n\n` +
        `Explain in ${lang}, in at most 4 short sentences, step by step, why ${body.answer} is correct` +
        `${body.picked && body.picked !== body.answer ? ` and the mistake in ${body.picked}` : ''}. ` +
        `Plain text only, no markdown, no greeting. End with one short tip to remember it.`
      const text = await gemini([{ text: prompt }], { thinkingConfig: { thinkingLevel: 'minimal' } })
      return json({ text: text.trim() })
    }

    if (body.mode === 'snap') {
      const img = String(body.image || '')
      if (!img || img.length > 4_000_000) return json({ error: 'image missing or too big' }, 400)
      const prompt =
        `First set "kind". "notes" ONLY if the photo shows handwritten or printed study material for a school subject ` +
        `(a notebook page, textbook page, past-question paper, or board with lesson notes). ` +
        `Screenshots of apps or websites, user-interface icons, people, objects, memes and adverts are "not_notes". ` +
        `Study material too blurry or dark to read is "unreadable". If kind is not "notes", return an empty questions array and stop. ` +
        `Otherwise: this is a photo of a Nigerian secondary-school student's notes or textbook page${body.subject ? ` (${body.subject})` : ''}. ` +
        `Write 5 JAMB-style multiple-choice questions that test ONLY facts in the photo. ` +
        `One correct option each, three believable wrong options, mix the position of the right answer. ` +
        `"why" = one short sentence a 16-year-old understands. "topic" = 2-4 word title for the page. ` +
        `If the photo has no readable study notes, return an empty questions array.`
      const text = await gemini([{ inline_data: { mime_type: 'image/jpeg', data: img } }, { text: prompt }], {
        responseMimeType: 'application/json',
        responseSchema: SNAP_SCHEMA,
        thinkingConfig: { thinkingLevel: 'low' },
      })
      const r = JSON.parse(text)
      if (r.kind !== 'notes') r.questions = []
      return json(r)
    }
    return json({ error: 'unknown mode' }, 400)
  } catch (e: any) {
    return json({ error: 'ai_unavailable', detail: String(e?.message || e) }, 503)
  }
}

function json(o: unknown, status = 200) {
  return new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } })
}
