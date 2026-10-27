'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Search, X } from 'lucide-react'
import { ALEX, ALL_ROSTERS, MARKETING_LEADS, avatarUrl, type Agent } from './agentRoster'
import { MARKETING_ROUTES } from '@/lib/site'
import { orgFor, teamSize } from './orgChart'
import { RosterTree } from './RosterTree'

export function RosterClient({
  initialDepartment = 'Marketing',
}: {
  initialDepartment?: string
}) {
  const [open, setOpen] = useState<Agent | null>(null)
  const [dept, setDept] = useState(
    ALL_ROSTERS.some((team) => team.dept === initialDepartment)
      ? initialDepartment
      : 'Marketing'
  )
  const [query, setQuery] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const active =
    ALL_ROSTERS.find((team) => team.dept === dept) ?? ALL_ROSTERS[0]
  // Marketing's grid is its leads; the people under them are in the tree above it. A search
  // still reaches everyone, leads included.
  const pool =
    active.dept === 'Marketing'
      ? query.trim()
        ? [...MARKETING_LEADS, ...active.agents.filter((a) => !MARKETING_LEADS.some((l) => l.slug === a.slug))]
        : MARKETING_LEADS
      : active.agents
  const agents = pool.filter((agent) =>
    `${agent.name} ${agent.role}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  )

  useEffect(() => {
    if (!open) return
    const modal = dialog.current
    const previousOverflow = document.body.style.overflow
    modal?.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      modal?.close()
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  return (
    <main id="main-content" className="warm-page warm-container">
      <div className="warm-page-heading">
        <span className="warm-eyebrow">MEET YOUR NEW COLLEAGUES</span>
        <h1>
          Different talents.
          <br />
          <em>One team.</em>
        </h1>
        <p>
          Named AI specialists, each with a clear role. Get to know the people
          behind the work.
        </p>
      </div>
      <div className="warm-chief">
        <Image
          className="warm-portrait"
          src={avatarUrl(ALEX.slug)}
          alt="Alex, AI chief of staff"
          width={140}
          height={140}
          priority
        />
        <div>
          <span className="warm-eyebrow">YOUR CHIEF OF STAFF</span>
          <h2>Start with Alex.</h2>
          <p>
            Share the goal. Alex brings in the right specialists and keeps
            everything moving.
          </p>
        </div>
        <Link className="warm-text-link" href={MARKETING_ROUTES.demo}>
          Meet Alex <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <div className="warm-roster-controls">
        <div
          className="warm-filters"
          role="group"
          aria-label="Filter by department"
        >
          {ALL_ROSTERS.map((team) => (
            <button
              key={team.dept}
              aria-pressed={team.dept === dept}
              onClick={() => {
                setDept(team.dept)
                setQuery('')
              }}
            >
              {team.dept}
              {team.live ? '' : ' · Soon'}
            </button>
          ))}
        </div>
        <label className="warm-search">
          <Search size={16} aria-hidden="true" />
          <input
            aria-label="Search agents by name or role"
            placeholder="Find a name or role"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      <p className="warm-roster-status" role="status">
        {!active.live
          ? 'Coming soon · Preview the planned team'
          : active.dept === 'Marketing' && !query.trim()
            ? `${agents.length} leads · ${teamSize(active)} specialists in all`
            : `${agents.length} ${agents.length === 1 ? 'specialist' : 'specialists'} · Explore a profile to learn more`}
      </p>
      {active.live && !query.trim() && (() => {
        const root = orgFor(active.dept, active.agents)
        return root ? <RosterTree dept={active.dept} root={root} /> : null
      })()}
      <div className="warm-roster-grid">
        {agents.map((agent) => (
          <button
            key={agent.slug}
            className="warm-person"
            onClick={() => setOpen(agent)}
            aria-label={`Meet ${agent.name}, ${agent.role}`}
            aria-haspopup="dialog"
          >
            <div className="warm-person-photo">
              <Image
                src={avatarUrl(agent.slug)}
                alt=""
                width={600}
                height={600}
                sizes="(max-width: 900px) 44vw, 260px"
              />
              <span className="warm-person-arrow">
                <ArrowUpRight size={19} aria-hidden="true" />
              </span>
            </div>
            <div className="warm-person-info">
              <h3>{agent.name}</h3>
              <span>{agent.role}</span>
            </div>
          </button>
        ))}
      </div>
      {agents.length === 0 && (
        <p className="warm-empty">
          No matching specialists. Try another name or role.
        </p>
      )}
      <div className="warm-invite">
        <div>
          <h2>Your people belong here, too.</h2>
          <p>Bring your teammates into the same workspace.</p>
        </div>
        <Link href={MARKETING_ROUTES.demo} className="warm-text-link">
          Explore together <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <dialog
        ref={dialog}
        className="warm-agent-dialog"
        aria-labelledby="agent-dialog-title"
        onCancel={() => setOpen(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(null)
        }}
      >
        {open && (
          <div className="warm-dialog-inner">
            <button
              autoFocus
              className="warm-dialog-close"
              onClick={() => setOpen(null)}
              aria-label="Close profile"
            >
              <X size={18} />
            </button>
            <Image
              className="warm-portrait"
              src={avatarUrl(open.slug)}
              alt={open.name}
              width={190}
              height={220}
            />
            <div>
              <span className="warm-eyebrow">
                {open.role}
                {active.live ? '' : ' · Coming soon'}
              </span>
              <h2 id="agent-dialog-title">{open.name}</h2>
              <p>{open.owns}</p>
              <ul>
                {open.does.map((task) => (
                  <li key={task}>{task}</li>
                ))}
              </ul>
              <Link href={MARKETING_ROUTES.demo} className="warm-text-link">
                See the team in action{' '}
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </dialog>
    </main>
  )
}
