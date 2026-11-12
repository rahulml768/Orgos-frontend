'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Image from 'next/image'
import { CalendarCheck, Mail, Megaphone, PenLine, Search, Target, type LucideIcon } from 'lucide-react'
import { avatarUrl } from './agentRoster'

// Who does what, each in their own colour - the rows of both weeks.
const ROWS: { slug: string; name: string; work: string; color: string; icon: LucideIcon }[] = [
  { slug: 'alex', name: 'Alex', work: 'Plans', color: '#141414', icon: CalendarCheck },
  { slug: 'quinn', name: 'Quinn', work: 'Social', color: '#0FA3A3', icon: Megaphone },
  { slug: 'blake', name: 'Blake', work: 'Articles', color: '#c04fa8', icon: PenLine },
  { slug: 'reese', name: 'Reese', work: 'SEO', color: '#E0A400', icon: Search },
  { slug: 'sales-casey', name: 'Casey', work: 'Emails', color: '#3B82F6', icon: Mail },
  { slug: 'sales-dana', name: 'Dana', work: 'Leads', color: '#2FA84F', icon: Target },
]
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
// An example week: alone, the odd thing when there is an evening; with the team, most days, every row.
const ALONE = new Set(['1-0', '2-3', '4-1', '0-6'])
const TEAM_OFF = new Set(['0-5', '2-5', '2-6', '3-6', '4-5', '4-6', '5-6', '3-1'])

// One example week drawn twice: on your own, and with the team.
export function WeekGrid() {
  const root = useRef<HTMLElement>(null)
  const [seen, setSeen] = useState(false)

  // The team's week fills in when it scrolls into view.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const week = (team: boolean) => (
    <div className={`zx-week-card${team ? ' is-team' : ''}`}>
      <header className="zx-week-head">
        {team ? (
          <span className="zx-week-faces" aria-hidden="true">
            {ROWS.map(r => <Image key={r.slug} src={avatarUrl(r.slug)} alt="" width={26} height={26} />)}
          </span>
        ) : (
          <Image className="zx-week-me" src={avatarUrl('human-founder')} alt="" width={30} height={30} />
        )}
        <span>
          <strong>{team ? 'A week with your team' : 'A week on your own'}</strong>
          <small>{team ? 'Each thing owned by someone, every day' : 'Whatever fits around everything else'}</small>
        </span>
      </header>
      <div className="zx-week-grid" role="img" aria-label={team ? 'Most days, every kind of work gets done' : 'A few things get done, on a few days'}>
        <span />
        {DAYS.map((d, i) => <span key={i} className="zx-week-day">{d}</span>)}
        {ROWS.map((r, row) => (
          <RowCells key={r.slug} row={row} team={team} />
        ))}
      </div>
    </div>
  )

  return (
    <section ref={root} className={`zx-week warm-container${seen ? ' is-in' : ''}`} aria-labelledby="zx-week-title">
      <div className="zx-head zx-head-center">
        <span className="warm-eyebrow">EVERY DAY, NOT EVERY OTHER WEEKEND</span>
        <h2 id="zx-week-title">One person can&apos;t show up every day. <em>A team can.</em></h2>
      </div>
      <div className="zx-week-pair" data-nosnippet>
        {week(false)}
        {week(true)}
      </div>
      <p className="zx-week-note">An example week. Everything that goes out still waits for your approval.</p>
    </section>
  )
}

// One row: who (or what) on the left, then a cell per day.
function RowCells({ row, team }: { row: number; team: boolean }) {
  const r = ROWS[row]
  return (
    <>
      <span className="zx-week-who">
        {team ? <Image src={avatarUrl(r.slug)} alt="" width={22} height={22} /> : <r.icon size={13} aria-hidden="true" />}
        <span>{team ? r.name : r.work}</span>
      </span>
      {DAYS.map((_, day) => {
        const key = `${row}-${day}`
        const on = team ? !TEAM_OFF.has(key) : ALONE.has(key)
        return (
          <span key={day} className={`zx-week-cell${on ? ' is-on' : ''}`}
            style={{ '--c': team ? r.color : '#b9b1a6', '--d': day, '--r': row } as CSSProperties}>
            {on && <r.icon size={13} aria-hidden="true" />}
          </span>
        )
      })}
    </>
  )
}
