'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import {
  BellRing, CalendarClock, Check, Handshake, Inbox, ListTodo, NotebookPen,
  type LucideIcon,
} from 'lucide-react'
import { avatarUrl } from './agentRoster'

/**
 * Alex as the founder's chief of staff, in two cards: what he takes off a founder's plate,
 * and one worked example at a time - the ask, what Alex did, how it ended.
 *
 * Every row is a tool Alex has today (app/agents/ceo/tools.py). The examples are the shape
 * of what that tool does - illustrative names, never a customer's data. The meetings one
 * is the flow seen end to end in a live test: "busy this week, next week?" answered with
 * next week's times from the calendar, not a holding line.
 */
type Example = {
  icon: LucideIcon
  title: string
  line: string
  ask: string
  alex: string
  done: string
}

const EXAMPLES: Example[] = [
  {
    icon: CalendarClock, title: 'Meetings, arranged', line: 'Finds the time, books it',
    ask: 'Priya says she’s busy this week - can we do next week?',
    alex: 'Sent her Tue 11:00, Wed 15:00 and Thu 10:30 from your free slots.',
    done: 'Priya picked Wed 15:00 - booked and invited.',
  },
  {
    icon: ListTodo, title: 'Your day, planned', line: 'Tasks and calendar in one plan',
    ask: 'Plan my Tuesday.',
    alex: '9:00–11:00 investor deck (focus, blocked) · 11:30 Northwind call · 2 tasks moved to Wed.',
    done: 'Focus time is on your calendar.',
  },
  {
    icon: Handshake, title: 'Promises you made', line: 'Kept before they’re due',
    ask: 'From your sent mail: “I’ll send Rohan the pricing deck by Friday.”',
    alex: 'Jordan designed the deck, Sam pulled the numbers, the email is drafted.',
    done: 'Due tomorrow - one tap to send.',
  },
  {
    icon: Inbox, title: 'Inbox, handled', line: 'People first, noise out',
    ask: 'Who’s waiting on me?',
    alex: '3 people - replies drafted in your voice. 41 newsletters and job alerts set aside.',
    done: 'Approve and they go from your mailbox.',
  },
  {
    icon: NotebookPen, title: 'Meetings, prepared', line: 'A brief before, follow-ups after',
    ask: 'Your 3pm with Northwind starts in an hour.',
    alex: 'Renewal is due 12 Oct, pricing tier still open, last spoke 9 days ago.',
    done: 'Afterwards: 2 follow-ups captured.',
  },
  {
    icon: BellRing, title: 'Nothing slips', line: 'Reminders and web watches',
    ask: 'Tell me when Acme publishes their pricing.',
    alex: 'Watching acme.com daily - you hear only when it changes.',
    done: 'Also: bank call reminder, Fri 17:00.',
  },
]

/** How long each example stays before the next one plays. */
const EVERY_MS = 5200

export function ChiefOfStaff() {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Only while on screen, and never for someone who asked for less motion: without the
  // observer `visible` stays false, so nothing advances; CSS stills the rest.
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!visible || paused) return
    const t = setTimeout(() => setActive((i) => (i + 1) % EXAMPLES.length), EVERY_MS)
    return () => clearTimeout(t)
  }, [active, visible, paused])

  const ex = EXAMPLES[active]
  return (
    <div
      ref={ref}
      className={`zx-cos-show${paused ? ' is-paused' : ''}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <ul className="zx-cos-list" role="tablist" aria-label="What Alex takes off your plate">
        {EXAMPLES.map(({ icon: Icon, title, line }, i) => (
          <li key={title}>
            <button
              type="button"
              role="tab"
              aria-selected={i === active}
              className={i === active ? 'is-active' : undefined}
              onClick={() => setActive(i)}
            >
              <span className="zx-cos-icon"><Icon size={16} aria-hidden="true" /></span>
              <span className="zx-cos-text">
                <strong>{title}</strong>
                <span>{line}</span>
              </span>
              {/* Restarts with the key so the bar shows time left on THIS example. */}
              {i === active && (
                <i key={active} className="zx-cos-bar" style={{ animationDuration: `${EVERY_MS}ms` }} />
              )}
            </button>
          </li>
        ))}
      </ul>

      <div className="zx-cos-panel" role="tabpanel" aria-live="polite">
        <div className="zx-cos-panel-head">
          <Image src={avatarUrl('alex')} alt="" width={30} height={30} />
          <div>
            <strong>Alex</strong>
            <span>{ex.title}</span>
          </div>
          <em>Example</em>
        </div>
        {/* Keyed so each example plays its own entrance: ask, then Alex, then the result. */}
        <div key={active} className="zx-cos-chat">
          <p className="zx-cos-ask">{ex.ask}</p>
          <p className="zx-cos-alex">{ex.alex}</p>
          <p className="zx-cos-done"><Check size={14} aria-hidden="true" /> {ex.done}</p>
        </div>
      </div>
    </div>
  )
}
