# Yege

**Find the JAMB marks you are losing, and win them back in 15 minutes a day.**

**Try it: [yege.vercel.app](https://yege.vercel.app)** · [See an example result](https://yege.vercel.app/#/example) (one tap, no test needed)

![Yege home page: an example student goes from 189 to 257 by fixing five topics](docs/home.png)

*Yege* means "to pass" in Yorùbá. Built for Zura Hack: Beta Edition, Social Impact track.

## The problem

In UTME 2026, 1,955,069 people registered and more than 75% scored below 200 of 400. About half (983,187) landed between 160 and 199, close to the line ([The Sun, April 2026](https://thesun.ng/poor-performance-familiar-hiccups-overshadow-2026-utme/)).

Most practice apps hand students random past questions. That hides the most useful fact about JAMB: topics are not worth the same. Algebra is about 33 of every 100 Maths questions. Trigonometry is about 3.

## The story

![Four drawings: Tolu scores 189, practises at random, has five topics circled in red, then practises those](docs/story.png)

Tolu is an example student. The topic weights are from real JAMB papers.

## What Yege does

1. **Find.** Answer 12 past questions, 3 from each of your 4 subjects. No sign-up.
2. **See.** Get an estimated score out of 400 and the shortest list of topics that takes you to 150, 200, 250 or 300, with the marks each is worth and dates up to UTME (15 March 2027).
3. **Fix.** Do 10 questions a day. Your estimate moves after every answer.

| Your path | Mock exam | What JAMB asks |
|---|---|---|
| ![Path to 250](docs/path.png) | ![Mock exam with clock](docs/mock.png) | ![Physics topics ranked](docs/asks.png) |

It also has:

- **Mock exam:** 180 questions, 2 hours, 4 subjects, marked over 400, with the real exam's keys. If the battery dies, you continue where you stopped. There is a 27-minute version too.
- **Corrections:** every question you miss comes back until you get it right twice. A bad question can be removed, and it stops counting.
- **What JAMB really asks:** each subject's topics ranked by how often they appear in past papers.
- **Explain am:** any answer explained in English, Pidgin, Yorùbá, Hausa or Igbo.
- **Notes to questions:** photograph a page of notes and get 5 questions from it.
- **Challenge a friend:** a WhatsApp link with the same 10 questions. No account, nothing stored on a server.
- **Result picture:** your score and path as one image, drawn on your phone.
- **Offline:** after the first download, practice and mocks work without data.

## How the score works

No AI is involved. The code is in [`src/lib/engine.ts`](src/lib/engine.ts).

```
marks you are losing on a topic = 100 × (share of JAMB questions on that topic) × (1 − your accuracy)
```

- Topic shares come from ALOC's index of real JAMB papers.
- With few answers, your accuracy is pulled towards your subject average, so one unlucky answer cannot sink the score.
- Recent answers count more. Repeating a question within 3 days does not count, because that tests memory.
- Accuracy never goes below 25%, because guessing between four options already earns that.

### Does the order help?

`pnpm simulate` runs the real engine on 2,000 **simulated** students per row, for 30 days at 10 questions a day. Average marks gained out of 400:

| | Yege | Random past questions | Every topic equally | Best possible |
|---|---|---|---|---|
| Slow learners | **+53** | +47 | +30 | +58 |
| Average | **+91** | +88 | +66 | +96 |
| Fast learners | +123 | +123 | +108 | +130 |

So the gain over well-mixed random practice is small, and largest for students who learn slowly. The gain over covering every topic equally is large. These are made-up students with assumed learning speeds, not evidence from real ones. The first version of our engine lost this test to random practice. That is how we found it was drilling big topics for too long and assuming students knew topics they had never tried. Both are fixed and covered by tests.

## What to know before trusting it

- The score is an estimate. It has not been checked against real JAMB results.
- ALOC's free plan does not tag every question by topic, so Gemini tagged 935 of them. On a check of 276 questions that ALOC had tagged itself, the two agreed on 232 (84%; English was lowest at 71%). The tags only choose which questions you practise. The topic shares are ALOC's own.
- Explanations and questions made from notes are written by AI and can be wrong.
- Past questions come from scanned papers. Yege drops ones with a missing diagram or repeated options, but some typing errors remain.
- JAMB's novel for 2027 is *Wounds to Wings*. No past questions exist for it, so Yege leaves out questions on older novels and tells students to read the book. Literature set books also change, and those questions are not filtered yet.

## Run it on your computer

You need Node 22.18 or newer and [pnpm](https://pnpm.io/installation).

```bash
git clone https://github.com/Alike001/yege.git
cd yege
pnpm install
cp .env.example .env   # then paste your keys into .env
pnpm dev               # open the address it prints
```

Both keys are free, and **the app starts without them**, so you can look around first:

| Variable | Where to get it | Without it |
|---|---|---|
| `ALOC_API_KEY` | Sign up at [aloc.com.ng](https://aloc.com.ng) | About 10 questions per subject, shorter mocks |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) | Explain am and notes to questions are off |

The keys are read only by the server code in `api/`. They never reach the browser. To deploy on Vercel, add the same two variables to the project settings.

```bash
pnpm test       # score, path, plan, mock, corrections and question filters
pnpm simulate   # the table above
pnpm build      # type check and production build
```

To test offline, run `pnpm build && pnpm preview`, or use the live site: load it once, do the 12 questions, then switch off your connection.

| Path | What it is |
|---|---|
| `src/lib/engine.ts` | score, marks at stake, path to the target, study plan, question selection |
| `src/lib/store.ts` | saves answers on the phone, corrections, fading old answers |
| `test/`, `scripts/simulate.ts` | tests and the simulation |
| `api/_clean.ts` | drops questions nobody could answer fairly |
| `api/pool.ts` | builds and caches one question set per subject |
| `api/ai.ts` | explanations and notes to questions, with fallback models and a time limit |
| `api/_tags.ts` | question id to topic |
| `src/lib/duel.ts` | packs a challenge into a link |

## What's next

1. Compare estimates with real results from students who sat UTME 2027, and publish how far off they were.
2. Filter Literature questions by the current set books.
3. A class link, so a teacher can see which topics a whole class is losing.

## Built with

React, TypeScript, Vite, vite-plugin-pwa, Vercel Functions, [ALOC Station](https://aloc.com.ng) for past questions, Google Gemini Flash-Lite for explanations, notes and topic tagging.

Yege is not affiliated with JAMB.
