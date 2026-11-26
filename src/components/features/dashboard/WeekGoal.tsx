'use client'

import Link from 'next/link'
import { ArrowUpRight, Target } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import type { WeekData } from '@/lib/api/dashboard.api'
import { Panel } from './parts'

// This week's goal, how far along it is, and what it has led to - every number counted by the backend.
export function WeekGoal({ week }: { week: WeekData | undefined }) {
  // Its own shape while the week loads - a white box pulsing on a white card read as an empty panel.
  if (!week?.results) {
    const bar = 'animate-pulse rounded bg-[#ece6dc]'
    return (
      <Panel title="This week">
        <div aria-hidden="true">
          <div className={`${bar} h-5 w-2/3`} />
          <div className={`${bar} mt-5 h-2.5 w-full`} /><div className={`${bar} mt-4 h-2.5 w-full`} />
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map(i => <div key={i} className={`${bar} h-16`} />)}
          </div>
        </div>
      </Panel>
    )
  }
  const r = week.results
  const tiles: { label: string; value: number | null; empty?: React.ReactNode }[] = [
    { label: 'Work finished', value: r.tasks_done },
    { label: 'You approved', value: r.approved },
    { label: 'New leads', value: r.leads_new, empty: <span className="text-[12px] text-[var(--orgos-text-muted)]">Not in your view</span> },
    {
      label: 'Website visitors', value: r.traffic,
      // Connected but unreadable says why; only a workspace without Analytics is asked to connect it.
      empty: r.traffic_note
        ? <span className="text-[12px] leading-snug text-[var(--orgos-text-muted)]">{r.traffic_note}</span>
        : <Link href={ROUTES.INTEGRATIONS} className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#5B3DF5] hover:underline">Connect Analytics <ArrowUpRight size={12} aria-hidden="true" /></Link>,
    },
  ]
  return (
    <Panel title={<span className="inline-flex items-center gap-2"><Target size={15} className="text-[#5B3DF5]" aria-hidden="true" />This week</span>}
      action={week.goal ? <span className="text-[12px] text-[var(--orgos-text-muted)]">Goal set by {week.goal.set_by}</span> : undefined}>
      {week.goal ? (
        <>
          <p className="font-heading text-[19px] leading-snug tracking-[-0.02em] text-[var(--orgos-text)]">{week.goal.headline}</p>
          <ul className="mt-3 space-y-2.5">
            {week.goal.targets.map(t => (
              <li key={t.metric}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-[12.5px]">
                  <span className="text-[var(--orgos-text-secondary)]">{t.label}</span>
                  <span className="font-semibold tabular-nums text-[var(--orgos-text)]">{t.current} / {t.target}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#F1EEF8]" role="progressbar" aria-label={t.label} aria-valuenow={t.current} aria-valuemin={0} aria-valuemax={t.target}>
                  <div className={`h-full rounded-full transition-[width] duration-700 ${t.pct >= 100 ? 'bg-[#22C55E]' : 'bg-[#5B3DF5]'}`} style={{ width: `${Math.max(t.pct, 3)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-[13.5px] text-[var(--orgos-text-secondary)]">Alex sets a goal once there is work on the board. Ask him for something to get the week going.</p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map(t => (
          <div key={t.label} className="min-w-0 rounded-xl bg-[#f7f4ee] px-3 py-2.5">
            {t.value === null ? <div className="flex min-h-[26px] items-center">{t.empty}</div>
              : <p className="font-heading text-[22px] leading-none tracking-[-0.03em] tabular-nums text-[var(--orgos-text)]">{t.value}</p>}
            <p className="mt-1 text-[11px] font-medium text-[var(--orgos-text-secondary)]">{t.label}</p>
          </div>
        ))}
      </div>
    </Panel>
  )
}
