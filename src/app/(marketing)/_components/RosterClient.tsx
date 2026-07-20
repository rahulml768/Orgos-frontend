'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ALEX, ALL_ROSTERS, avatarUrl, type Agent } from './agentRoster'
import { PageGlow } from './PageGlow'

/**
 * The roster reads portrait-first: at a glance you meet people, and only when one is
 * opened does the detail arrive. The alternative — every capability visible at once —
 * turns fourteen agents into a wall of bullets nobody reads.
 */
export function RosterClient() {
  const [open, setOpen] = useState<Agent | null>(null)
  const [dept, setDept] = useState(ALL_ROSTERS[0].dept)

  const active = ALL_ROSTERS.find(d => d.dept === dept) ?? ALL_ROSTERS[0]
  const total = ALL_ROSTERS.reduce((n, d) => n + d.agents.length, 0)

  return (
    <>
      <PageGlow />
      <main className="roster">
        <div className="section-label">The team</div>
        <h1 className="roster__title">
          {total} specialists.<br />
          <span className="roster__title-dim">Three departments, one company.</span>
        </h1>
        <p className="roster__lede">
          Not a chatbot with {total} personalities — separate specialists who hand work to
          each other. Reese finds the keyword, Blake writes the post, Jordan makes the
          image, Sage builds the page that captures the lead, Noa tells you which one
          worked. Then Sales picks it up.
        </p>

        {/* Alex comes before the tabs, not inside them. The tabs are departments; Alex
            is who you brief, and burying them in a grid of fourteen would misrepresent
            how the product is actually used. */}
        <section className="chief">
          <div className="chief__portrait">
            <Image src={avatarUrl(ALEX.slug)} alt="" width={600} height={600} priority />
          </div>
          <div className="chief__body">
            <span className="chief__eyebrow">Start here</span>
            <h2>
              {ALEX.name} <span className="chief__role">· {ALEX.role}</span>
            </h2>
            <p className="chief__tagline">{ALEX.tagline}</p>

            <div className="chief__grid">
              {ALEX.does.map(d => (
                <div key={d.title} className="chief__item">
                  <h3>{d.title}</h3>
                  <p>{d.body}</p>
                </div>
              ))}
            </div>

            <Link href="/demo" className="chief__cta">
              Brief Alex on something real →
            </Link>
          </div>
        </section>

        <div className="chief__handoff">
          <span>Alex hands the work to</span>
        </div>

        <div className="roster__tabs" role="tablist" aria-label="Departments">
          {ALL_ROSTERS.map(d => (
            <button
              key={d.dept}
              role="tab"
              aria-selected={d.dept === dept}
              className={`roster__tab${d.dept === dept ? ' roster__tab--on' : ''}`}
              onClick={() => setDept(d.dept)}
            >
              {d.dept}
              <span className="roster__tab-count">{d.agents.length}</span>
            </button>
          ))}
        </div>

        <div className="roster__grid">
          {active.agents.map(agent => (
            <button
              key={agent.slug}
              className={`agent-card${agent.lead ? ' agent-card--lead' : ''}`}
              style={{ ['--accent' as string]: agent.accent }}
              onClick={() => setOpen(agent)}
              aria-label={`${agent.name}, ${agent.role} — see what they do`}
            >
              <div className="agent-card__portrait">
                <Image
                  src={avatarUrl(agent.slug)}
                  alt=""
                  width={600}
                  height={600}
                  sizes="(max-width: 640px) 45vw, (max-width: 1100px) 30vw, 240px"
                />
              </div>
              <div className="agent-card__meta">
                <span className="agent-card__name">{agent.name}</span>
                <span className="agent-card__role">{agent.role}</span>
                <span className="agent-card__more">
                  Show details
                  <span className="agent-card__arrow" aria-hidden="true">→</span>
                </span>
              </div>
            </button>
          ))}
        </div>
      </main>

      {open && (
        <div className="agent-modal" role="dialog" aria-modal="true"
             aria-label={`${open.name}, ${open.role}`} onClick={() => setOpen(null)}>
          <div className="agent-modal__panel" style={{ ['--accent' as string]: open.accent }}
               onClick={e => e.stopPropagation()}>
            <button className="agent-modal__close" onClick={() => setOpen(null)} aria-label="Close">
              ×
            </button>

            {/* The portrait stays large here — this is the moment someone is deciding
                whether this feels like a colleague or a feature list. */}
            <div className="agent-modal__portrait">
              <Image src={avatarUrl(open.slug)} alt="" width={600} height={600} priority />
            </div>

            <div className="agent-modal__body">
              <span className="agent-modal__role">{open.role}</span>
              <h2>{open.name}</h2>
              <p className="agent-modal__owns">{open.owns}</p>

              <h3>What {open.name} actually does</h3>
              <ul>
                {open.does.map((d, i) => <li key={i}>{d}</li>)}
              </ul>

              <Link href="/demo" className="agent-modal__cta">
                See {open.name} work on your brief →
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
