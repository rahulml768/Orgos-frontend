import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { MARKETING_ROUTES } from '@/lib/site'
import { ALL_ROSTERS, PLANNED_DEPTS, avatarUrl } from './agentRoster'
import { teamSize } from './orgChart'

// Copy per department. Which ones are live is NOT decided here - it comes from
// ALL_ROSTERS, so this page can never disagree with the roster or the homepage.
export const DEPT_COPY: Record<string, { description: string; roles: string }> = {
  Marketing: {
    description: 'Find the right audience. Create the content. Understand what’s working.',
    roles: 'Content · SEO · Campaigns · Analytics',
  },
  Sales: {
    description: 'Find the right prospects, reach out, and keep the pipeline moving.',
    roles: 'Prospecting · Outreach · Pipeline · Closing',
  },
  'HR & People': {
    description: 'Find your next great hire and make their first days feel effortless.',
    roles: 'Sourcing · Screening · Interviews · Onboarding',
  },
}

export function DepartmentsClient() {
  return (
    <main id="main-content" className="warm-page warm-container">
      <div className="warm-page-heading">
        <span className="warm-eyebrow">A TEAM FOR THE WORK AHEAD</span>
        <h1>
          Start where
          <br />
          <em>you need a hand.</em>
        </h1>
        <p>
          Specialists who work together, with Alex keeping the bigger picture in
          view.
        </p>
      </div>
      <div className="warm-dept-grid">
        {ALL_ROSTERS.map((dept) => (
          <article className={`warm-dept${dept.live ? '' : ' is-soon'}`} key={dept.dept}>
            <span className="warm-eyebrow">
              {dept.live ? 'AVAILABLE NOW' : 'COMING SOON'} · {teamSize(dept)} SPECIALISTS
            </span>
            <h2>{dept.dept}</h2>
            <p>{DEPT_COPY[dept.dept]?.description}</p>
            <div className="warm-dept-portraits">
              {dept.agents.filter((a) => !a.lead).slice(0, 5).map((agent) => (
                <Image
                  key={agent.slug}
                  className="warm-portrait"
                  src={avatarUrl(agent.slug)}
                  alt={agent.name}
                  width={52}
                  height={52}
                />
              ))}
            </div>
            <p>{DEPT_COPY[dept.dept]?.roles}</p>
            <Link
              href={`${MARKETING_ROUTES.team}?department=${encodeURIComponent(dept.dept)}`}
              className="warm-text-link"
            >
              {dept.live ? 'Meet the team' : 'Preview the team'} <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </article>
        ))}
      </div>
      <div className="warm-planned">
        <strong>More teams on the way</strong>
        {PLANNED_DEPTS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
    </main>
  )
}
