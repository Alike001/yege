# Yege

**Find the topics that will raise your JAMB score, then race your class on them.**

**Try it: [yege.vercel.app](https://yege.vercel.app)** · [Watch the 86-second video](https://x.com/IamAlikeX/status/2134317241986412633) · [See an example result](https://yege.vercel.app/#/example) (one tap, no test needed) · [Race robots in one minute](https://yege.vercel.app/#/race)

![Yege home page: answer a real past question and the danfo drives on](docs/home.png)

*Yege* means "to pass" in Yorùbá. Built for Zura Hack: Beta Edition, Social Impact track.

## The problem

In UTME 2025, 1,931,467 people got a result and 71 of every 100 scored below 200 of 400 ([The Nation, May 2025](https://thenationonlineng.net/2025-utme-result-ranks-best-in-12-years-despite-glitches-says-jamb/)). In JAMB's first release that year, half of everybody landed between 160 and 199, close to the line ([TheCable](https://www.thecable.ng/jamb-says-over-75-of-2025-utme-candidates-scored-below-200/)). 2025 is the latest year we found a full breakdown for.

Most practice apps hand students random past questions. That hides the most useful fact about JAMB: topics are not worth the same. Algebra is about 33 of every 100 Maths questions. Trigonometry is about 3.

## The idea: your score is a danfo

Your estimated score is painted on a Lagos danfo. Each weak topic is a bus stop with the marks it can add. Fix a topic and the bus drives on.

| Your road | Learn the topic | Exam hall |
|---|---|---|
| ![The road, with the score on the bus and topics as stops](docs/road.png) | ![A 2-minute lesson on chords in a circle](docs/learn.png) | ![Full-screen mock exam with a clock](docs/hall.png) |

1. **Find.** Pick your course (364 courses from JAMB's own list for 10 large universities, each with a note on how many of them accept the subjects) or your 4 subjects, then answer 12 past questions, 3 from each. No sign-up. You get an estimated score out of 400, and the road page shows in 3 steps how it is worked out.
2. **See.** The shortest list of topics that takes you to 150, 200, 250 or 300, what each is worth, how many candidates it moves you past, and a timetable up to UTME (15 March 2027).
3. **Learn and fix.** A 2-minute lesson for the 3 biggest topics in English, Maths, Physics and Chemistry, then past questions on it. Ten questions a day move the bus.

## Race your class

![The end of a race: every bus on one road, and the topic the class missed most](docs/race.png)

Students already study in WhatsApp groups. One person starts a race and sends the link. Everybody gets the same 10 past questions, and every right answer drives their danfo along one live road. No app, no account.

- **It ends with a lesson, not a trophy.** "All 4 of you missed Modern Physics", then straight to that topic.
- **Right answers count, not speed.** There are no prizes, no stakes and no national ranking.
- **Nobody has to wait.** Up to 60 people can join, and a race stays open for about 3 days. One screen in class? Point phones at the QR code.
- **Nothing gets lost.** Your races stay on the Race page. Go back, close the page or lose your battery, and you carry on at the same question.
- **Different subjects in one class?** A mixed race takes 10 questions from English and three more.
- **On your own?** Three robots, clearly marked, drive with you until a classmate joins. They never count in the class result. You can also race them offline after one race in that subject.

How it works: the race code decides the 10 questions, so everyone gets the same set ([`api/_race.ts`](api/_race.ts)). Positions live in Vercel's cache for about 3 days ([`api/race.ts`](api/race.ts)): the name you type, and which questions you got right. Each phone resends its own answers every few seconds, so a lost save repairs itself. In two runs on the live site with 25 scripted players answering together, one ended exact and the other had 2 buses one answer behind, before that repair.

## It also has

- **Exam hall:** 180 questions, 2 hours, 4 subjects, marked over 400. If the battery dies, you continue where you stopped. There is a 27-minute version too. The calculator sits next to the question, as in the real CBT.
- **8-key trainer:** JAMB's exam can be done with A, B, C, D, N, P, S and R. Students who have never used a computer learn them in a minute.
- **Topics:** what JAMB asks in 12 subjects, shown as 100 answer-sheet bubbles.
- **Corrections:** every question you miss comes back until you get it right twice.
- **Explain am:** any answer explained in English, Pidgin, Yorùbá, Hausa or Igbo.
- **Notes to questions:** take a photo of a page of notes, with a phone or laptop camera, or choose one you have, and get 5 questions from it. A photo that is not study material (a screenshot, a selfie) is refused instead of turned into a quiz.
- **Challenge a friend:** a WhatsApp link to a set you just finished. Nothing is stored on a server.
- **Sounds and milestones:** a danfo horn for a right answer, air brakes for a wrong one, and a cheer when your estimate first passes 150, 200, 250 or 300. A Lagos bus conductor (an AI voice) cheers three right answers in a row, calms you after two wrong ones, and starts and ends each race. One tap turns sound off.
- **Offline:** after the first download, lessons, practice and mocks work without data.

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
- "Ahead of 58 of every 100 candidates" is also an estimate. It uses UTME 2025 totals and assumes scores are spread evenly inside each published band ([`src/lib/crowd.ts`](src/lib/crowd.ts)).
- ALOC's free plan does not tag every question by topic, so Gemini tagged 935 of them. On a check of 276 questions that ALOC had tagged itself, the two agreed on 232 (84%; English was lowest at 71%). The tags only choose which questions you practise. The topic shares are ALOC's own.
- Explanations and questions made from notes are written by AI and can be wrong.
- Some published answer keys are wrong. A second AI model answered 896 of our questions without seeing the key, and each of the 151 disagreements was then reviewed, also with AI help. 91 questions were removed: wrong key, two right answers, a formula that prints wrongly, or a missing picture ([`api/_broken.ts`](api/_broken.ts)). Then each of the 23 questions with a picture was checked the same way and judged by hand: one picture did not belong to its question and was removed, and so was one whose picture link could never load. Some mistakes will remain.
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
pnpm test       # race, score, path, plan, mock, corrections and question filters
pnpm simulate   # the table above
pnpm build      # type check and production build
```

To test offline, run `pnpm build && pnpm preview`, or use the live site: load it once, do the 12 questions, then switch off your connection.

| Path | What it is |
|---|---|
| `src/lib/engine.ts` | score, marks at stake, path to the target, study plan, question selection |
| `src/lib/lessons.ts` | the 12 lessons, written by hand |
| `src/lib/crowd.ts` | how a score compares with other candidates, with sources |
| `DESIGN.md` | colours, type and rules for the look |
| `src/lib/store.ts` | saves answers on the phone, corrections, fading old answers |
| `test/`, `scripts/simulate.ts` | tests and the simulation |
| `api/_clean.ts` | drops questions nobody could answer fairly |
| `api/pool.ts` | builds and caches one question set per subject |
| `api/ai.ts` | explanations and notes to questions, with fallback models and a time limit |
| `api/_tags.ts` | question id to topic |
| `api/_race.ts`, `api/race.ts` | picks a race's questions and keeps everybody's position |
| `src/lib/race.ts` | robots, order of buses, what the class missed |
| `src/lib/duel.ts` | packs a challenge into a link |

## What's next

1. Compare estimates with real results from students who sat UTME 2027, and publish how far off they were.
2. Filter Literature questions by the current set books.
3. A teacher page that follows one class over a term. A race already shows what a class missed today.
4. Move races from the cache to a database, so they cannot disappear early.

## Built with

React, TypeScript, Vite, vite-plugin-pwa, Vercel Functions, [ALOC Station](https://aloc.com.ng) for past questions, JAMB's [IBASS](https://ibass.jamb.gov.ng/) course list, Google Gemini Flash-Lite for explanations, notes and topic tagging, and Gemini's speech model for the conductor's voice (a voice designed from a written description, not a real person; the lines are kept as small files in `public/voice`). Lettering is [Danfo](https://github.com/Afrotype/danfo) by Afrotype and text is [Onest](https://fonts.google.com/specimen/Onest), both under the SIL Open Font License.

Yege is not affiliated with JAMB.
