'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { UseCaseCard } from './UseCaseCard'
import { USE_CASES, USE_CASE_TEAMS, type UseCaseTeam } from './useCasesData'

type Filter = 'All' | UseCaseTeam

// The full list of jobs, filterable by who does them.
export function UseCasesClient() {
  const [team, setTeam] = useState<Filter>('All')
  const shown = team === 'All' ? USE_CASES : USE_CASES.filter((j) => j.team === team)

  return (
    <main id="main-content" className="warm-page warm-container">
      <div className="warm-page-heading">
        <span className="warm-eyebrow">WHAT THE TEAM DOES</span>
        <h1>
          Real work,
          <br />
          <em>job by job.</em>
        </h1>
        <p>
          Every job below is something your team does today, and every tool named is one it
          connects to. Anything that leaves the company waits for your approval.
        </p>
      </div>

      <div className="warm-filters" role="group" aria-label="Filter by team">
        {(['All', ...USE_CASE_TEAMS] as Filter[]).map((t) => (
          <button key={t} type="button" aria-pressed={team === t} onClick={() => setTeam(t)}>
            {t}
            <span className="zx-jobs-count">
              {t === 'All' ? USE_CASES.length : USE_CASES.filter((j) => j.team === t).length}
            </span>
          </button>
        ))}
      </div>

      <div className="zx-jobs-grid">
        {shown.map((job) => <UseCaseCard key={job.title} job={job} />)}
      </div>

      <Link className="warm-text-link zx-center-link" href={ROUTES.SIGNUP}>
        Add your website and put them to work <ArrowUpRight size={17} aria-hidden="true" />
      </Link>
    </main>
  )
}
