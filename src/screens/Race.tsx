import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { go, N, useFocus, Waiting } from '../ui/bits'
import { Lanes } from '../ui/Lanes'
import { Qr } from '../ui/Qr'
import { Explain, Question, Quiz } from '../ui/Quiz'
import { Html } from '../ui/Html'
import { say } from '../lib/voice'
import { lessonFor } from '../lib/lessons'
import { forgetRace, bots, classMissed, hardest, keepLast, keepRun, keepStart, lastRun, merge, myRaces, myRun, named, newCode, robotRace, RACE_SIZE, right, startDriving, startedAt, stopDriving, subjectsOf, sync, topicKey, type Player, type RaceQs } from '../lib/race'
import { ENGLISH, label, SUBJECTS } from '../lib/subjects'
import { get, record, set, tickStreak, useSave } from '../lib/store'

// #/race                 start, join, or carry on
// #/race/<code>          the race
// #/race/<code>/go       answering its questions
// #/race/<code>/pc[/go]  the same against robots
export function Race({ code }: { code: string }) {
  const [id, ...rest] = code.split('/')
  if (!id) return <Start />
  if (!subjectsOf(id))
    return (
      <div className="slim">
        <h1>We do not know that race</h1>
        <p>A race code has 6 letters and numbers. Check it, or ask for the link again.</p>
        <a className="cta" href="#/race">Start or join a race</a>
      </div>
    )
  return <Run id={id} pc={rest.includes('pc')} driving={rest.includes('go')} />
}

function Name({ onName, value }: { value: string; onName: (s: string) => void }) {
  return (
    <>
      <label htmlFor="nm">Name on your bus</label>
      <input id="nm" className="field" value={value} maxLength={14} autoComplete="given-name" placeholder="First name" onChange={(e) => onName(e.target.value)} />
    </>
  )
}

function create(subjects: string[], pc?: boolean) {
  set({ raceWith: subjects })
  const id = newCode(subjects)
  keepRun(id, '', pc) // whoever starts a race is already in it
  go(`/race/${id}${pc ? '/pc' : ''}`)
}

function Start() {
  const s = useSave()
  const [picked, setPicked] = useState(() => s.raceWith ?? [ENGLISH])
  const [mixed, setMixed] = useState(picked.length > 1)
  const [join, setJoin] = useState('')
  const [name, setName] = useState(s.name)
  const [naming, setNaming] = useState(!s.name)
  const [choosing, setChoosing] = useState(!s.raceWith) // last time's subjects are ready, so a new race is one tap
  const [mine, setMine] = useState(() => myRaces())
  const short = mixed ? 4 - picked.length : 0
  const mix = (on: boolean) => {
    setMixed(on)
    setPicked(on ? (s.subjects.length === 4 ? s.subjects : [ENGLISH]) : [picked[1] ?? ENGLISH])
  }
  const tap = (x: string) => {
    if (!mixed) return setPicked([x])
    if (picked.includes(x)) setPicked(picked.filter((y) => y !== x))
    else if (short > 0) setPicked([...picked, x])
  }
  const start = (pc?: boolean) => {
    set({ name: name.trim() })
    create(picked, pc)
  }
  const ready = !!name.trim() && !short
  return (
    <div className="wrap page race-start">
      <div className="race-say">
        <h1>Race your class</h1>
        <p className="big">One link, the same 10 past questions for everybody. Every right answer drives your bus. At the end, see the topic your class misses most.</p>
      </div>
      <div className="race-form">
        {mine.length > 0 && <Mine races={mine} remove={(id) => { forgetRace(id); setMine(myRaces()) }} />}
        <form className="card" onSubmit={(e) => { e.preventDefault(); start() }}>
          {mine.length > 0 && <h2>New race</h2>}
          {naming ? <Name value={name} onName={setName} /> : <p className="driver">Your bus: <b>{name}</b> <button type="button" className="quiet" onClick={() => setNaming(true)}>Change</button></p>}
          {!choosing && <p className="driver">{picked.length > 1 ? 'Subjects' : 'Subject'}: <b>{named(picked)}</b> <button type="button" className="quiet" onClick={() => setChoosing(true)}>Change</button></p>}
          {choosing && <><div className="kind" role="group" aria-label="Kind of race">
            <button type="button" aria-pressed={!mixed} onClick={() => mix(false)}>One subject</button>
            <button type="button" aria-pressed={mixed} onClick={() => mix(true)}>Mix of four</button>
          </div>
          <div className="chips" role="group" aria-label={mixed ? 'Three subjects to go with English' : 'Subject'}>
            {[ENGLISH, ...SUBJECTS.map((x) => x.slug)].map((x) => {
              const on = picked.includes(x)
              return <button type="button" key={x} className="chip" aria-pressed={on} disabled={mixed && (x === ENGLISH || (!on && !short))} onClick={() => tap(x)}>{label(x)}</button>
            })}
          </div></>}
          <button className="cta wide" disabled={!ready}>{!name.trim() ? 'Type your name first' : short ? `Choose ${short} more` : 'Start a race'}</button>
          <button type="button" className="quiet" disabled={!ready} onClick={() => start(true)}>Nobody around? Race the robots</button>
        </form>
        <div className="join">
          <label htmlFor="code">Got a race code?</label>
          <div>
            <input id="code" className="field" value={join} maxLength={6} autoCapitalize="none" autoComplete="off" spellCheck={false} placeholder="6 letters" onChange={(e) => setJoin(e.target.value.trim().toLowerCase())} />
            <button type="button" className="btn ghost" disabled={join.length !== 6} onClick={() => go(`/race/${join}`)}>Join</button>
          </div>
        </div>
      </div>
      <div className="race-sample">
        <Sample />
        <p className="fine">Example names. Right answers count, not speed. No account, no prizes, nothing to pay.</p>
      </div>
    </div>
  )
}

/** Every race this student is in, so going back never loses one. */
function Mine({ races, remove }: { races: ReturnType<typeof myRaces>; remove: (id: string) => void }) {
  const [all, setAll] = useState(false)
  return (
    <section className="mine">
      <h2>Your races</h2>
      <ul className="lines plain">
        {races.slice(0, all ? undefined : 3).map((m) => {
          const subjects = subjectsOf(m.id)!
          return (
            <li key={m.id}>
              <a href={`#/race/${m.id}${m.pc ? '/pc' : ''}`}>
                <b>{subjects.length > 1 ? 'Mixed' : label(subjects[0])}{m.pc && ' with robots'}</b>
                <em>{m.r.length >= RACE_SIZE ? 'See result' : m.r ? 'Carry on' : 'Open'}</em>
                <span>{m.r.length >= RACE_SIZE ? `${right(m.r)} of ${RACE_SIZE} right` : m.r ? `${m.r.length} of ${RACE_SIZE} answered` : 'Not started'}, code {m.id}</span>
              </a>
              <button className="quiet drop" aria-label={`Remove race ${m.id} from my list`} onClick={() => remove(m.id)}>Remove</button>
            </li>
          )
        })}
      </ul>
      {races.length > 3 && !all && <button className="quiet" onClick={() => setAll(true)}>Show all {races.length}</button>}
    </section>
  )
}

const CAST: [string, string][] = [['Ada', '1101111011'], ['Musa', '1011101101'], ['Tolu', '1110011010'], ['Zainab', '0111110111'], ['Emeka', '1001011101']]
/** A sample race that drives itself. The names are examples and are labelled so wherever this is used. */
export function Sample() {
  const [t, setT] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 10 : 0))
  useEffect(() => {
    if (t >= 10) return
    const x = setTimeout(() => !document.hidden && setT(t + 1), 1100)
    return () => clearTimeout(x)
  }, [t])
  return <Lanes players={CAST.map(([n, r], i) => ({ k: String(i), n, r: r.slice(0, t) }))} />
}

function Run({ id, pc, driving }: { id: string; pc: boolean; driving: boolean }) {
  const s = useSave()
  const [race, setRace] = useState<RaceQs | null>(null)
  const [others, setOthers] = useState<Player[]>([])
  const [me, setMe] = useState('')
  const [run, setRun] = useState(() => myRun(id) ?? '')
  const [joined, setJoined] = useState(() => myRun(id) != null)
  const [err, setErr] = useState<'' | 'net' | 'full'>('')
  const [last] = useState(() => (pc ? lastRun(id) : null)) // my previous run in this subject
  const [tries, setTries] = useState(0)
  const [t0, setT0] = useState(() => startedAt(id))
  const [now, setNow] = useState(() => Date.now())
  const latest = useRef({ run, joined, name: s.name })
  latest.current = { run, joined, name: s.name }

  const beat = useCallback(async (withQuestions = false) => {
    const l = latest.current
    if (pc) {
      // Robots need no server: save the subject on the phone, so the next race works without data.
      const local = await robotRace(id)
      setMe('me')
      return setRace(local)
    }
    const r = await sync(id, { withQuestions, ...(l.joined ? { name: l.name || 'Me', run: l.run } : {}) })
    setMe(r.me || 'me')
    setOthers((old) => merge(old, r.players))
    if (r.questions) setRace({ subjects: r.subjects, questions: r.questions, topics: r.topics ?? {} })
  }, [id, pc])

  useEffect(() => {
    setErr('')
    beat(true).catch((e) => setErr(e.status === 409 ? 'full' : 'net'))
  }, [beat, tries])

  // Robots fill the road until a classmate joins.
  const classmates = others.filter((p) => p.k !== me)
  const robots = pc || (joined && !classmates.length)
  useEffect(() => {
    if (!robots || !t0) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [robots, t0])

  // Often while the race is on, rarely when the page is only left open.
  useEffect(() => {
    if (!race || pc) return
    let n = 0
    let timer = 0
    const loop = () => {
      timer = window.setTimeout(async () => {
        if (!document.hidden) await beat().catch((e) => e.status === 409 && setErr('full'))
        n++
        loop()
      }, n < 200 ? 3000 : 15000)
    }
    loop()
    return () => clearTimeout(timer)
  }, [race, beat, pc])

  const answer = (ok: boolean) => {
    const r = latest.current.run + (ok ? '1' : '0')
    latest.current.run = r
    keepRun(id, r)
    setRun(r)
    if (r.length === RACE_SIZE) keepLast(id, r)
    if (!pc) beat().catch(() => {}) // offline: the next beat carries it
  }
  const join = () => {
    latest.current.joined = true
    keepRun(id, run)
    setJoined(true)
    beat().catch((e) => e.status === 409 && setErr('full'))
  }
  const drive = () => {
    if (!t0) {
      keepStart(id)
      setT0(Date.now())
    }
    if (!run) say('go')
    startDriving(id, pc)
  }

  const players: Player[] = [
    ...(joined ? [{ k: me, n: s.name || 'Me', r: run }] : []),
    ...classmates,
    ...(robots ? bots(id, t0, now, last) : []),
  ]

  // Once the last question is answered its explanation stays until the student moves on.
  // Coming back to this page later (forward button, reload) shows the result instead.
  const asking = useRef(false)
  if (!driving) asking.current = false
  else if (run.length < RACE_SIZE) asking.current = true

  if (err === 'full')
    return (
      <div className="slim">
        <h1>This race is full</h1>
        <p>A race takes 60 buses. Start another one for the rest of the class.</p>
        <a className="cta" href="#/race">Start a race</a>
      </div>
    )
  if (!race) return <Waiting err={!!err} retry={() => setTries((x) => x + 1)} text="Opening the race…" />

  const done = run.length >= RACE_SIZE
  if (joined && asking.current)
    return <Drive race={race} run={run} players={players} me={me} onAnswer={answer} onDone={() => { tickStreak(); say('done'); stopDriving() }} />
  if (done) return <Finish id={id} pc={pc} race={race} run={run} players={players} me={me} />

  const what = race.subjects.length > 1 ? 'mixed' : label(race.subjects[0])
  return (
    <div className="wrap page race-lobby">
      <div>
        {joined && <p className="back"><a className="quiet" href="#/race">All my races</a></p>}
        <h1>{!joined ? `You are invited to a ${what} race` : pc ? `${what[0].toUpperCase()}${what.slice(1)} race` : 'Bring your class'}</h1>
        {race.subjects.length > 1 && <p className="big">{named(race.subjects)}, in one race.</p>}
        {joined ? (
          <>
            <p className="big">
              {run ? `You have answered ${run.length} of ${RACE_SIZE}. Your place is kept.` : pc ? `${last ? 'Three robots and your own last run are' : 'Three robots, played by the computer, are'} waiting. They start when you start.` : 'Send the link, then start. Nobody needs to wait: the race stays open for up to 3 days, so friends can join later.'}
            </p>
            {!pc && <Invite id={id} subjects={race.subjects} />}
            <button className="cta wide" onClick={drive}>{run ? 'Carry on' : 'Start driving'}</button>
          </>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); join(); drive() }}>
            <p className="big">10 past JAMB questions. Every right answer drives your bus. Take your time: speed does not count.</p>
            <Name value={s.name} onName={(name) => set({ name })} />
            <button className="cta wide" disabled={!s.name.trim()}>Join the race</button>
          </form>
        )}
      </div>
      <div>
        <h2>{!players.length ? 'No bus on the road yet. Be the first.' : `${players.length} ${players.length === 1 ? 'bus' : 'buses'} on the road`}</h2>
        {players.length > 0 && <Lanes players={players} me={joined ? me : undefined} />}
        {robots && !pc && <p className="fine">The robots are played by the computer. They leave when a classmate joins.</p>}
      </div>
    </div>
  )
}

function Invite({ id, subjects }: { id: string; subjects: string[] }) {
  const [copied, setCopied] = useState(false)
  const link = `${location.origin}/#/race/${id}`
  const text = `Our ${subjects.length > 1 ? `JAMB race: ${named(subjects)}` : `${label(subjects[0])} race for JAMB`}. Same 10 past questions for everybody. Put your bus on the road: ${link}`
  return (
    <div className="invite">
      <a className="btn whats" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
      <button className="quiet" onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true), () => {})}>{copied ? 'Link copied' : 'Copy the link'}</button>
      <details>
        <summary>In the same room? Show the code</summary>
        <div><Qr text={link} /><p>Point a phone camera at it, or type <b className="code">{id}</b> on the Race page.</p></div>
      </details>
    </div>
  )
}

type InRace = { race: RaceQs; run: string; players: Player[]; me: string }

function Drive({ race, run, players, me, onAnswer, onDone }: InRace & { onAnswer: (ok: boolean) => void; onDone: () => void }) {
  useFocus()
  const [from] = useState(run.length)
  const items = useMemo(() => race.questions.slice(from).map((q) => ({ subject: q.subject, q })), [race, from])
  return (
    <Quiz
      items={items}
      from={from}
      road={<div className="strip"><Lanes players={players} me={me} show={3} small /></div>}
      topicLabel={(subject, topic) => race.topics[topicKey({ subject, topic })] ?? topic}
      onAnswer={(a) => { record(a); onAnswer(a.correct) }}
      onDone={onDone}
    />
  )
}

function Finish({ id, pc, race, run, players, me }: InRace & { id: string; pc: boolean }) {
  const people = players.filter((p) => !p.bot)
  const alone = people.length < 2
  const still = (alone ? players : people).filter((p) => p.r.length < RACE_SIZE).length
  const missed = classMissed(race.questions.map((q) => ({ topic: topicKey(q) })), players) // topic is 'physics/waves' here
  const worst = missed[0]
  const hard = hardest(players)
  const q = hard && race.questions[hard.i]
  const name = (t: string) => race.topics[t] ?? t.split('/')[1]
  const has = (t: string) => lessonFor(t.split('/')[0], t.split('/')[1])
  const lesson = worst && has(worst.topic)
  const tell = worst && `${worst.missed} of ${worst.of} of us missed ${name(worst.topic)} in our JAMB race. ${lesson ? 'Learn it in 2 minutes' : 'Practise it here'}: ${location.origin}/#/learn/${worst.topic}`
  const invite = <Invite id={id} subjects={race.subjects} />
  return (
    <>
      <section className="race-end">
        <div className="wrap">
          <div className="race-head">
            <p className="back"><a className="quiet" href="#/race">All my races</a></p>
            <h1>You got <N>{right(run)}</N> of <N>{RACE_SIZE}</N></h1>
            <p>{still ? `${still} ${alone ? (still === 1 ? 'robot is' : 'robots are') : still === 1 ? 'bus is' : 'buses are'} still driving. This page updates by itself.` : alone ? 'Everybody has finished. Can you beat this next time?' : 'Everybody has finished.'}</p>
          </div>
          <Lanes players={players} me={me} />
          {!alone && invite}
        </div>
      </section>
      <section className="wrap split">
        <div>
          {worst ? (
            <>
              <h2>{alone ? `You missed ${name(worst.topic)}` : `${worst.missed < worst.of ? `${worst.missed} of ${worst.of}` : worst.of === 2 ? 'Both' : `All ${worst.of}`} of you missed ${name(worst.topic)}`}</h2>
              <p>{alone ? 'Fix it while it is fresh.' : 'This is what your class should learn next.'}</p>
              <div className="go">
                <a className="cta" href={`#/learn/${worst.topic}`}>{lesson ? `Learn ${name(worst.topic)} in 2 minutes` : `Practise ${name(worst.topic)}`}</a>
                {!alone && <a className="quiet" href={`https://wa.me/?text=${encodeURIComponent(tell!)}`} target="_blank" rel="noreferrer">Send it to the group</a>}
              </div>
              {missed.length > 1 && (
                <ul className="lines plain">
                  {missed.slice(1, 5).map((m) => (
                    <li key={m.topic}><a href={`#/learn/${m.topic}`}><b>{name(m.topic)}</b><em>{alone ? (has(m.topic) ? 'Learn it, 2 min' : '5 questions') : `${m.missed} of ${m.of} missed it`}</em></a></li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <>
              <h2>Nothing missed</h2>
              <p>{alone ? 'A clean run.' : 'Nobody has missed a topic so far.'} Try a harder subject.</p>
            </>
          )}
          <div className="go again">
            <button className="btn ghost" onClick={() => create(race.subjects, pc)}>Race again, new questions</button>
            <a className="quiet" href="#/race">Change subject</a>
          </div>
        </div>
        <div>
          {alone && !pc && (
            <div className="bring">
              <h2>Now bring your class</h2>
              <p>They get the same 10 questions, and their buses join yours on this road.</p>
              {invite}
            </div>
          )}
          {q && (
            <div className="card hard">
              <h3>{alone ? 'One you missed' : `The hardest one: ${hard.wrong} of ${hard.of} missed it`}</h3>
              <Question q={q} />
              <p className="final">Answer: <b>{q.answer}, <Html as="span" html={q.options.find(([k]) => k === q.answer)![1]} /></b></p>
              <Explain item={{ subject: q.subject, q }} picked={null} />
            </div>
          )}
        </div>
      </section>
      {!get().checked && (
        <section className="end">
          <div className="wrap"><h2>Which topics will raise your own score?</h2><a className="cta dark" href="#/setup">Find my marks</a></div>
        </section>
      )}
    </>
  )
}
