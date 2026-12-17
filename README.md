# Yege

**Find the JAMB marks you are losing, and win them back in 15 minutes a day.**

*Yege* means "to pass" in Yorùbá. Built for Zura Hack: Beta Edition, Social Impact track.

## The problem

In UTME 2026, 1,955,069 people registered and more than 75% scored below 200 of 400. About half (983,187) landed between 160 and 199, close to the line ([The Sun, April 2026](https://thesun.ng/poor-performance-familiar-hiccups-overshadow-2026-utme/)).

Most practice apps hand students random past questions. That hides the most useful fact about JAMB: topics are not worth the same. Algebra is about 33 of every 100 Maths questions. Trigonometry is about 3.

## What Yege does

1. **Find.** Answer 12 past questions, 3 from each of your 4 subjects. No sign-up.
2. **See.** Get an estimated score out of 400 and your path to 200: the fewest topics that would get you there, with the marks each one is worth.
3. **Fix.** Do 10 questions a day on those topics. Your estimate moves after every answer.

It also has:

- **Explain am:** any answer explained in English, Pidgin, Yorùbá, Hausa or Igbo.
- **Notes to questions:** photograph a page of notes and get 5 questions from it.
- **Challenge a friend:** a WhatsApp link with the same 10 questions. No account, nothing stored on a server.
- **Offline practice:** after the first download, questions stay on the phone. The app is about 80 KB compressed.
- **CBT habits:** A to D and N keys, and an on-screen calculator, like the real exam.

## How the score works

No AI is involved. The code is in [`src/lib/engine.ts`](src/lib/engine.ts).

```
marks you are losing on a topic = 100 × (share of JAMB questions on that topic) × (1 − your accuracy)
```

- Topic shares come from ALOC's index of real JAMB papers.
- With few answers, your accuracy is pulled towards your subject average, so one unlucky answer cannot sink the score.
- Accuracy never goes below 25%, because guessing between four options already earns that.

## What to know before trusting it

- The score is an estimate. It has not been checked against real JAMB results.
- ALOC's free plan does not tag every question by topic, so Gemini tagged 859 of them once. On 276 questions that ALOC had tagged itself, the two agreed on 232 (84%; English was lowest at 71%). The tags only choose which questions you practise. The topic shares are ALOC's own.
- Explanations and questions made from notes are written by AI and can be wrong.
- Past questions come from scanned papers. Yege drops ones with a missing diagram or repeated options, but some typing errors remain.

## Run it

```bash
pnpm install
# put ALOC_API_KEY and GEMINI_API_KEY in .env (both have free plans)
pnpm dev
```

| Path | What it is |
|---|---|
| `src/lib/engine.ts` | score, marks at stake, path to 200, question selection |
| `api/pool.ts` | builds and caches one question set per subject |
| `api/ai.ts` | explanations and notes to questions, with fallback models and a time limit |
| `api/_tags.ts` | question id to topic |
| `src/lib/duel.ts` | packs a challenge into a link |

## Built with

React, TypeScript, Vite, vite-plugin-pwa, Vercel Functions, [ALOC Station](https://aloc.com.ng) for past questions, Google Gemini Flash-Lite for explanations, notes and topic tagging.

Yege is not affiliated with JAMB.
