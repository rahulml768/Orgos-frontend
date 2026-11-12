import Image from 'next/image'
import type { CSSProperties } from 'react'
import { ALL_ROSTERS, avatarUrl } from './agentRoster'

// Each department's colour, and one example of what it is doing right now.
const LOOK: Record<string, { bg: string; work: { by: string; what: string }[] }> = {
  Marketing: {
    bg: '#FF5A36',
    work: [
      { by: 'blake', what: 'Drafting the launch post' },
      { by: 'quinn', what: 'Lining up 5 LinkedIn posts' },
      { by: 'reese', what: 'Fixing the homepage title' },
    ],
  },
  Sales: {
    bg: '#0FA3A3',
    work: [
      { by: 'sales-jordan', what: 'Finding 20 companies that fit' },
      { by: 'sales-casey', what: 'Writing the first emails' },
    ],
  },
}

// The hero's picture: you ask once, Alex runs whole departments - not a row of separate bots.
export function OrgWall() {
  const live = ALL_ROSTERS.filter(d => d.live && LOOK[d.dept])
  const next = ALL_ROSTERS.filter(d => !d.live)
  return (
    <div className="zx-org" aria-label="Your departments at work - an example">
      <div className="zx-wall-ask" aria-hidden="true">
        <p className="zx-wall-you">Launch our new product next week.</p>
        <p className="zx-wall-alex">
          <Image src={avatarUrl('alex')} alt="" width={22} height={22} /> On it - Marketing and Sales are both on it.
        </p>
      </div>

      <div className="zx-org-alex">
        <Image src={avatarUrl('alex')} alt="" width={44} height={44} priority />
        <span><strong>Alex</strong><small>Chief of Staff - runs your departments as one company</small></span>
      </div>
      <div className="zx-org-wires" aria-hidden="true"><i /><i /></div>

      <div className="zx-org-depts">
        {live.map((d, i) => {
          const lead = d.agents.find(a => a.lead)
          const look = LOOK[d.dept]
          return (
            <section key={d.dept} className="zx-org-dept" style={{ '--bg': look.bg, '--i': i } as CSSProperties}>
              <header>
                <span className="zx-org-name">{d.dept}</span>
                <span className="zx-org-meta">{d.agents.length} people{lead ? ` · led by ${lead.name}` : ''}</span>
              </header>
              <span className="zx-org-faces" aria-hidden="true">
                {d.agents.slice(0, 5).map(a => <Image key={a.slug} src={avatarUrl(a.slug)} alt="" width={30} height={30} />)}
                {d.agents.length > 5 && <b>+{d.agents.length - 5}</b>}
              </span>
              <ul>
                {look.work.map((w, j) => (
                  <li key={w.what} style={{ '--j': j } as CSSProperties}>
                    <Image src={avatarUrl(w.by)} alt="" width={22} height={22} />
                    <span>{w.what}</span>
                    <i aria-hidden="true" />
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>

      {next.map(d => (
        <div key={d.dept} className="zx-org-next">
          <span className="zx-org-faces" aria-hidden="true">
            {d.agents.slice(0, 3).map(a => <Image key={a.slug} src={avatarUrl(a.slug)} alt="" width={22} height={22} />)}
          </span>
          {d.dept} <small>coming soon</small>
        </div>
      ))}
      <p className="zx-wall-note">Example. Every post, email and ad waits for your approval.</p>
    </div>
  )
}
