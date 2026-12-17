import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { go, N, useFocus, Waiting } from '../ui/bits'
import { Lanes } from '../ui/Lanes'
import { Qr } from '../ui/Qr'
import { Explain, Question, Quiz } from '../ui/Quiz'
import { Html } from '../ui/Html'
import { lessonFor } from '../lib/lessons'
import { bots, classMissed, hardest, keepLast, keepRun, lastRun, merge, myRun, newCode, robotRace, RACE_SIZE, right, sync, type Player, type RaceQs } from '../lib/race'
import { ENGLISH, label, SUBJECTS } from '../lib/subjects'
import { get, record, set, tickStreak, useSave } from '../lib/store'
import { CODE } from '../../api/_race'

// #/race            start or join
// #/race/<code>     the race
// #/race/<code>/pc  the same race against computer buses
export function Race({ code }: { code: string }) {
  const [id, mode] = code.split('/')
  if (!id) return <Start />
  if (!CODE.test(id))
    return (
      <div className="slim">
        <h1>We do not know that race</h1>
        <p>A race code has 6 letters and numbers. Check it, or ask for the link again.</p>
        <a className="cta" href="#/race">Start or join a race</a>
      </div>
    )
  return <Run id={id} pc={mode === 'pc'} />
}

function Name({ onName, value }: { value: string; onName: (s: string) => void }) {
  return (
    <>
      <label htmlFor="nm">Name on your bus</label>
      <input id="nm" className="field" value={value} maxLength={14} autoComplete="given-name" placeholder="First name" onChange={(e) => onName(e.target.value)} />
    </>
  )
}

function Start() {
  const s = useSave()
  const all = [ENGLISH, ...SUBJECTS.map((x) => x.slug)]
  const [subject, setSubject] = useState(ENGLISH)
  const [join, setJoin] = useState('')
  const [name, setName] = useState(s.name)
  const start = (pc?: boolean) => {
    set({ name: name.trim() || 'Me' })
    const id = newCode(subject)
    keepRun(id, '') // whoever starts a race is already in it
    go(`/race/${id}${pc ? '/pc' : ''}`)
  }
  return (
    <div className="wrap page race-start">
      <div>
        <h1>Race your class</h1>
        <p className="big">Send one link to your WhatsApp group. Everybody answers the same 10 past questions, and every right answer drives your bus. At the end, see the topic your class misses most.</p>
        <Sample />
        <p className="fine">Example names. Right answers count, not speed. No account, no prizes, nothing to pay.</p>
      </div>
      <form className="card" onSubmit={(e) => { e.preventDefault(); start() }}>
        <Name value={name} onName={setName} />
        <p className="label">Subject</p>
        <div className="chips" role="group" aria-label="Subject">
          {all.map((x) => <button type="button" key={x} className="chip" aria-pressed={x === subject} onClick={() => setSubject(x)}>{label(x)}</button>)}
        </div>
        <button className="cta wide" disabled={!name.trim()}>{name.trim() ? 'Start a race' : 'Type your name first'}</button>
        <button type="button" className="quiet" onClick={() => start(true)}>Nobody around? Race the computer</button>
        <div className="join">
          <label htmlFor="code">Got a race code?</label>
          <div>
            <input id="code" className="field" value={join} maxLength={6} autoCapitalize="none" autoComplete="off" spellCheck={false} placeholder="6 letters" onChange={(e) => setJoin(e.target.value.trim().toLowerCase())} />
            <button type="button" className="btn ghost" disabled={join.length !== 6} onClick={() => go(`/race/${join}`)}>Join</button>
          </div>
        </div>
      </form>
    </div>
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

function Run({ id, pc }: { id: string; pc: boolean }) {
  const s = useSave()
  const [race, setRace] = useState<RaceQs | null>(null)
  const [others, setOthers] = useState<Player[]>([])
  const [me, setMe] = useState('')
  const [run, setRun] = useState(() => myRun(id) ?? '')
  const [joined, setJoined] = useState(() => myRun(id) != null)
  const [driving, setDriving] = useState(false)
  const [err, setErr] = useState<'' | 'net' | 'full'>('')
  const [last] = useState(() => (pc ? lastRun(id) : null)) // my previous run in this subject
  const [tries, setTries] = useState(0)
  const [t0] = useState(() => Number(sessionStorage.getItem(`yege:t:${id}`)) || 0)
  const started = useRef(t0)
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
    if (r.questions) setRace({ subject: r.subject, questions: r.questions, topics: r.topics ?? {} })
  }, [id, pc])

  useEffect(() => {
    setErr('')
    beat(true).catch((e) => setErr(e.status === 409 ? 'full' : 'net'))
  }, [beat, tries])

  // Often while the race is on, rarely when the page is only left open.
  useEffect(() => {
    if (!race) return
    let n = 0
    let timer = 0
    const loop = () => {
      timer = window.setTimeout(async () => {
        if (pc) setNow(Date.now())
        else if (!document.hidden) await beat().catch((e) => e.status === 409 && setErr('full'))
        n++
        loop()
      }, pc ? 1000 : n < 200 ? 3000 : 15000)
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
    if (!started.current) sessionStorage.setItem(`yege:t:${id}`, String((started.current = Date.now())))
    setDriving(true)
    window.scrollTo({ top: 0 })
  }

  const players = useMemo<Player[]>(() => {
    const rest = pc ? bots(id, started.current, now, last) : others.filter((p) => p.k !== me)
    return joined ? [{ k: me, n: s.name || 'Me', r: run }, ...rest] : rest
  }, [pc, id, now, last, others, me, joined, run, s.name])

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
  // Stays on the last question, with its explanation, until the student moves on.
  if (joined && driving)
    return <Drive race={race} run={run} players={players} me={me} onAnswer={answer} onDone={() => { setDriving(false); tickStreak(); window.scrollTo({ top: 0 }) }} />
  if (done) return <Finish id={id} pc={pc} race={race} run={run} players={players} me={me} />

  const link = `${location.origin}/#/race/${id}`
  return (
    <div className="wrap page race-lobby">
      <div>
        <h1>{joined ? (pc ? `${label(race.subject)} race` : 'Bring your class') : `You are invited to a ${label(race.subject)} race`}</h1>
        {joined ? (
          <>
            <p className="big">
              {run ? `You have answered ${run.length} of ${RACE_SIZE}.` : pc ? `${last ? 'Three robots and your own last run are' : 'Three robots, played by the computer, are'} waiting. They start when you start.` : 'Send the link, then start. Nobody needs to wait: the race stays open for 3 days, so friends can join later.'}
            </p>
            {!pc && <Invite id={id} link={link} subject={race.subject} />}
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
        <h2>{players.length === 0 ? 'No bus on the road yet. Be the first.' : players.length === 1 && joined ? 'Your bus is first on the road' : `${players.length} ${players.length === 1 ? 'bus' : 'buses'} on the road`}</h2>
        {players.length > 0 && <Lanes players={players} me={joined ? me : undefined} />}
      </div>
    </div>
  )
}

function Invite({ id, link, subject }: { id: string; link: string; subject: string }) {
  const [copied, setCopied] = useState(false)
  const text = `Our ${label(subject)} race for JAMB. Same 10 past questions for everybody. Put your bus on the road: ${link}`
  return (
    <div className="invite">
      <Qr text={link} />
      <div>
        <p>Race code <b className="code">{id}</b></p>
        <a className="btn whats" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
        <button className="quiet" onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true), () => {})}>{copied ? 'Link copied' : 'Copy the link'}</button>
      </div>
    </div>
  )
}

type InRace = { race: RaceQs; run: string; players: Player[]; me: string }

function Drive({ race, run, players, me, onAnswer, onDone }: InRace & { onAnswer: (ok: boolean) => void; onDone: () => void }) {
  useFocus()
  const [from] = useState(run.length)
  const items = useMemo(() => race.questions.slice(from).map((q) => ({ subject: race.subject, q })), [race, from])
  return (
    <Quiz
      items={items}
      from={from}
      road={<div className="strip"><Lanes players={players} me={me} show={3} small /></div>}
      topicLabel={(_, t) => race.topics[t] ?? t}
      onAnswer={(a) => { record(a); onAnswer(a.correct) }}
      onDone={onDone}
    />
  )
}

function Finish({ id, pc, race, run, players, me }: InRace & { id: string; pc: boolean }) {
  const people = players.filter((p) => !p.bot)
  const still = players.filter((p) => p.r.length < RACE_SIZE).length
  const missed = classMissed(race.questions, players)
  const worst = missed[0]
  const hard = hardest(players)
  const q = hard && race.questions[hard.i]
  const name = (t: string) => race.topics[t] ?? t
  const alone = people.length < 2
  const lesson = worst && lessonFor(race.subject, worst.topic)
  const to = worst ? `/learn/${race.subject}/${worst.topic}` : ''
  const tell = worst && `${worst.missed} of ${worst.of} of us missed ${name(worst.topic)} in our ${label(race.subject)} race. ${lesson ? 'Learn it in 2 minutes' : 'Practise it here'}: ${location.origin}/#${to}`
  return (
    <>
      <section className="race-end">
        <div className="wrap">
          <div className="race-head">
            <h1>You got <N>{right(run)}</N> of <N>{RACE_SIZE}</N></h1>
            <p>{still ? `${still} ${still === 1 ? 'bus is' : 'buses are'} still driving. This page updates by itself.` : alone && !pc ? 'You are the only bus so far. Send the link and watch them join.' : 'Everybody has finished.'}</p>
          </div>
          <Lanes players={players} me={me} />
          {!pc && <Invite id={id} link={`${location.origin}/#/race/${id}`} subject={race.subject} />}
        </div>
      </section>
      <section className="wrap split">
        <div>
          {worst ? (
            <>
              <h2>{alone ? `You missed ${name(worst.topic)}` : `${worst.missed === worst.of ? `All ${worst.of}` : `${worst.missed} of ${worst.of}`} of you missed ${name(worst.topic)}`}</h2>
              <p>{alone ? 'Fix it while it is fresh.' : 'This is what your class should learn next.'}</p>
              <div className="go">
                <a className="cta" href={`#${to}`}>{lesson ? `Learn ${name(worst.topic)} in 2 minutes` : `Practise ${name(worst.topic)}`}</a>
                {!alone && <a className="quiet" href={`https://wa.me/?text=${encodeURIComponent(tell!)}`} target="_blank" rel="noreferrer">Send it to the group</a>}
              </div>
              {missed.length > 1 && (
                <ul className="lines plain">
                  {missed.slice(1, 5).map((m) => (
                    <li key={m.topic}><a href={`#/learn/${race.subject}/${m.topic}`}><b>{name(m.topic)}</b><em>{alone ? (lessonFor(race.subject, m.topic) ? 'Learn it, 2 min' : '5 questions') : `${m.missed} of ${m.of} missed it`}</em></a></li>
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
          <a className="btn ghost again" href="#/race">Start another race</a>
        </div>
        {q && (
          <div className="card hard">
            <h3>{alone ? 'One you missed' : `The hardest one: ${hard.wrong} of ${hard.of} missed it`}</h3>
            <Question q={q} />
            <p className="final">Answer: <b>{q.answer}, <Html as="span" html={q.options.find(([k]) => k === q.answer)![1]} /></b></p>
            <Explain item={{ subject: race.subject, q }} picked={null} />
          </div>
        )}
      </section>
      {!get().checked && (
        <section className="end">
          <div className="wrap"><h2>Which topics will raise your own score?</h2><a className="cta dark" href="#/setup">Find my marks</a></div>
        </section>
      )}
    </>
  )
}
