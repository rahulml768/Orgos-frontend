'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Check, Mail, MessageCircle } from 'lucide-react'
import { avatarUrl } from './agentRoster'

/**
 * Alex as the founder's chief of staff, as two live conversations: one with the people the
 * founder works with, one with the founder. Every message says who sent it, so it reads as
 * Alex working - never as the visitor asking.
 *
 * Each scene is a tool Alex has today (app/agents/ceo/tools.py): scheduling from the calendar,
 * inbox replies behind approval, day planning, meeting briefs, web watches. Names are
 * illustrative, never a customer's data. Promises are shown in the approvals section, so
 * they are not repeated here.
 */
type Who = 'alex' | 'you' | { name: string; tag: string; tint: string }

type Line = { who: Who; text: string; approved?: boolean }

type Scene = { channel: string; lines: Line[]; done?: string }

const PRIYA = { name: 'Priya Menon', tag: 'Client', tint: '#e0f2fe' }
const ROHAN = { name: 'Rohan Gupta', tag: 'Lead', tint: '#fef3c7' }

const WITH_CONTACTS: Scene[] = [
  {
    channel: 'Email · Priya Menon',
    lines: [
      { who: PRIYA, text: 'Swamped this week - could we meet next week instead?' },
      { who: 'alex', text: 'Next week works - Tue 11:00, Wed 15:00 or Thu 10:30?', approved: true },
      { who: PRIYA, text: 'Wed 15:00 is perfect.' },
    ],
    done: 'Booked Wed 15:00 - invite sent',
  },
  {
    channel: 'Email · Rohan Gupta',
    lines: [
      { who: ROHAN, text: 'Could you share pricing for 8 seats before Friday?' },
      { who: 'alex', text: 'Hi Rohan - for 8 seats it’s $1,120/month. The breakdown is attached.', approved: true },
    ],
    done: 'Sent from your mailbox · 41 newsletters left alone',
  },
]

const WITH_YOU: Scene[] = [
  {
    channel: 'Chat · You and Alex',
    lines: [
      { who: 'you', text: 'Plan my Tuesday.' },
      { who: 'alex', text: '9:00 Investor deck, focus time\n11:30 Northwind call\n2 small tasks moved to Wednesday' },
    ],
    done: 'Focus time blocked on your calendar',
  },
  {
    channel: 'Chat · You and Alex',
    lines: [
      { who: 'alex', text: 'Northwind in an hour. Renewal due 12 Oct, pricing tier still open, last spoke 9 days ago.' },
      { who: 'you', text: 'What should I push for?' },
      { who: 'alex', text: 'A decision on the tier - it’s been open three weeks.' },
    ],
    done: 'After the call: 2 follow-ups captured',
  },
  {
    channel: 'Chat · You and Alex',
    lines: [
      { who: 'you', text: 'Tell me if Acme changes their pricing.' },
      { who: 'alex', text: 'Watching acme.com daily - you’ll hear only when it changes.' },
      { who: 'alex', text: 'Heads-up: Acme raised Pro from $49 to $59 a seat.' },
    ],
  },
]

/** Pause before each message - Alex's show as "typing" meanwhile. */
const STEP_MS = 1100
/** How long a finished scene stays before the next one plays. */
const HOLD_MS = 3400

const reducedMotion = {
  subscribe(cb: () => void) {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    mq.addEventListener('change', cb)
    return () => mq.removeEventListener('change', cb)
  },
  get: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
}

function Avatar({ who }: { who: Who }) {
  if (who === 'alex') return <Image className="zx-cv-av" src={avatarUrl('alex')} alt="" width={28} height={28} />
  if (who === 'you') return <span className="zx-cv-av is-you">You</span>
  return (
    <span className="zx-cv-av" style={{ background: who.tint }}>
      {who.name.split(' ').map((w) => w[0]).join('')}
    </span>
  )
}

function Conversation({ title, icon, scenes }: { title: string; icon: React.ReactNode; scenes: Scene[] }) {
  const [scene, setScene] = useState(0)
  const [step, setStep] = useState(0)
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(false)
  const still = useSyncExternalStore(reducedMotion.subscribe, reducedMotion.get, () => false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const s = scenes[scene]
  const total = s.lines.length + (s.done ? 1 : 0)

  // step = how many items are out. The next one, if it is Alex's, is "typing" meanwhile.
  useEffect(() => {
    if (still || !visible || paused) return
    const t = step < total
      ? setTimeout(() => setStep(step + 1), step === 0 ? 350 : STEP_MS)
      : setTimeout(() => { setScene((scene + 1) % scenes.length); setStep(0) }, HOLD_MS)
    return () => clearTimeout(t)
  }, [step, total, scene, scenes.length, visible, paused, still])

  const shown = still ? total : step
  const next = s.lines[shown]
  const typing = !still && visible && next?.who === 'alex'

  return (
    <div
      ref={ref}
      className="zx-cv"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="zx-cv-head">
        <span className="zx-cv-icon">{icon}</span>
        <div>
          <strong>{title}</strong>
          <span key={scene} className="zx-cv-channel">{s.channel}</span>
        </div>
      </div>

      <div className="zx-cv-body" aria-live="polite">
        {s.lines.slice(0, shown).map((line, i) => {
          const mine = line.who === 'you'
          const name = line.who === 'alex' ? 'Alex' : line.who === 'you' ? 'You' : line.who.name
          const tag = line.who === 'alex' ? (s.channel.startsWith('Email') ? 'on your behalf' : 'Chief of Staff')
            : line.who === 'you' ? null : line.who.tag
          return (
            <div key={`${scene}-${i}`} className={`zx-cv-msg${mine ? ' is-mine' : ''}${line.who === 'alex' ? ' is-alex' : ''}`}>
              <Avatar who={line.who} />
              <div className="zx-cv-col">
                <span className="zx-cv-name">{name}{tag && <em>{tag}</em>}</span>
                <p>{line.text}</p>
                {line.approved && (
                  <span className="zx-cv-ok"><Check size={11} aria-hidden="true" /> You approved · sent</span>
                )}
              </div>
            </div>
          )
        })}
        {typing && (
          <div key={`typing-${scene}-${shown}`} className="zx-cv-msg is-alex zx-cv-typing">
            <Avatar who="alex" />
            <div className="zx-cv-col"><p aria-label="Alex is typing"><i /><i /><i /></p></div>
          </div>
        )}
        {s.done && shown > s.lines.length && (
          <p key={`done-${scene}`} className="zx-cv-done"><Check size={14} aria-hidden="true" /> {s.done}</p>
        )}
      </div>

      <div className="zx-cv-dots">
        {scenes.map((sc, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Show ${sc.channel}`}
            aria-current={i === scene}
            onClick={() => { setScene(i); setStep(0) }}
          />
        ))}
      </div>
    </div>
  )
}

export function ChiefOfStaff() {
  return (
    <div className="zx-cos-show">
      <Conversation title="Alex with your contacts" icon={<Mail size={16} aria-hidden="true" />} scenes={WITH_CONTACTS} />
      <Conversation title="Alex with you" icon={<MessageCircle size={16} aria-hidden="true" />} scenes={WITH_YOU} />
    </div>
  )
}
