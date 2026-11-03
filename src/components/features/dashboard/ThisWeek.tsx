'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Check, CircleDot, Target } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { dashboardApi, type WeekData } from '@/lib/api/dashboard.api'
import { ROUTES } from '@/lib/constants'

/**
 * The top of the dashboard, answering what a founder opens it to find out: what are we
 * aiming at this week, how far along is it, what got done, what did it lead to, and who is
 * on what right now. Replaces counts of departments and AI employees, which describe our
 * setup rather than their growth.
 *
 * Every number is counted by the backend from real rows since Monday. One we cannot count
 * - traffic without an analytics connection - says so and links to connect it; it is never
 * shown as 0.
 */
export function ThisWeek({ spend }: { spend?: string | null }) {
  const { getToken } = useAuthToken()
  const [week, setWeek] = useState<WeekData | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const token = await getToken()
        if (!token || cancelled) return
        const w = await dashboardApi.week(token)
        if (!cancelled) setWeek(w)
      } catch {
        if (!cancelled) setFailed(true)
      }
    })()
    return () => { cancelled = true }
  }, [getToken])

  if (failed) return null
  if (!week) {
    return <div className="mb-3 h-[188px] animate-pulse rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)]" />
  }

  const r = week.results
  const tiles: { label: string; value: number | null; empty: React.ReactNode }[] = [
    { label: 'Work finished', value: r.tasks_done, empty: null },
    { label: 'You approved', value: r.approved, empty: null },
    { label: 'New leads', value: r.leads_new, empty: <span className="text-[12px] text-[var(--orgos-text-muted)]">Not in your view</span> },
    {
      label: 'Website visitors', value: r.traffic,
      empty: (
        <Link href={ROUTES.INTEGRATIONS} className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7C3AED] hover:underline">
          Connect Google Analytics <ArrowUpRight size={12} aria-hidden="true" />
        </Link>
      ),
    },
  ]

  return (
    <section className="mb-3 grid grid-cols-1 gap-3 lg:grid-cols-5">
      {/* Goal + results */}
      <div className="rounded-2xl border border-[#ddd4f0] bg-[var(--orgos-surface)] p-4 shadow-soft lg:col-span-3 sm:p-5">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[#7C3AED]">
          <Target size={13} aria-hidden="true" /> This week&apos;s goal
          {week.goal && <span className="font-medium normal-case tracking-normal text-[var(--orgos-text-muted)]">· set by {week.goal.set_by}</span>}
        </div>
        {week.goal ? (
          <>
            <h2 className="mt-1.5 font-heading text-[20px] font-normal leading-snug tracking-[-0.02em] text-[var(--orgos-text)]">
              {week.goal.headline}
            </h2>
            <ul className="mt-3 space-y-2.5">
              {week.goal.targets.map(t => (
                <li key={t.metric}>
                  <div className="mb-1 flex items-baseline justify-between gap-3 text-[12.5px]">
                    <span className="text-[var(--orgos-text-secondary)]">{t.label}</span>
                    <span className="font-semibold tabular-nums text-[var(--orgos-text)]">
                      {t.current} / {t.target}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#F1EEF8]" role="progressbar"
                    aria-label={t.label} aria-valuenow={t.current} aria-valuemin={0} aria-valuemax={t.target}>
                    <div className={`h-full rounded-full transition-[width] duration-700 ${t.pct >= 100 ? 'bg-[#22C55E]' : 'bg-[#7C3AED]'}`}
                      style={{ width: `${Math.max(t.pct, 3)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-1.5 text-[13.5px] text-[var(--orgos-text-secondary)]">
            Alex sets one when there is work on the board. Ask Alex for something to get the week going.
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {tiles.map(t => (
            <div key={t.label} className="min-w-0 rounded-xl bg-[#f7f5fb] px-3 py-2.5">
              {t.value === null ? (
                <div className="flex min-h-[26px] items-center">{t.empty}</div>
              ) : (
                <p className="font-heading text-[22px] leading-none tracking-[-0.03em] tabular-nums text-[var(--orgos-text)]">{t.value}</p>
              )}
              <p className="mt-1 text-[11px] font-medium text-[var(--orgos-text-secondary)]">{t.label}</p>
            </div>
          ))}
        </div>
        {spend && (
          <p className="mt-2.5 text-[11.5px] text-[var(--orgos-text-muted)]">AI spend this month: {spend}</p>
        )}
      </div>

      {/* Done + working */}
      <div className="flex flex-col gap-3 lg:col-span-2">
        <div className="rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-4 shadow-soft">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--orgos-text-muted)]">Done this week</h3>
            {week.waiting > 0 && (
              <Link href={ROUTES.APPROVALS} className="rounded-full bg-[#FFFBEB] px-2.5 py-1 text-[11px] font-semibold text-[#B45309] hover:bg-[#FEF3C7]">
                {week.waiting} waiting for you
              </Link>
            )}
          </div>
          {week.done.length ? (
            <ul className="space-y-1.5">
              {week.done.slice(0, 5).map((d, i) => (
                <li key={`${d.title}-${i}`} className="flex items-start gap-2 text-[13px]">
                  <Check size={14} strokeWidth={2.6} className="mt-[3px] shrink-0 text-[#22C55E]" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="text-[var(--orgos-text)]">{d.title}</span>
                    <span className="text-[var(--orgos-text-muted)]"> · {d.kind === 'approved' ? 'approved by you' : d.who || d.team}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12.5px] text-[var(--orgos-text-muted)]">Nothing finished yet this week.</p>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-4 shadow-soft">
          <h3 className="mb-2 text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--orgos-text-muted)]">Working on now</h3>
          {week.working.length ? (
            <ul className="space-y-1.5">
              {week.working.slice(0, 4).map((w, i) => (
                <li key={`${w.title}-${i}`} className="flex items-start gap-2 text-[13px]">
                  <CircleDot size={14} className="mt-[3px] shrink-0 animate-pulse text-[#7C3AED]" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="text-[var(--orgos-text)]">{w.title}</span>
                    {(w.who || w.team) && <span className="text-[var(--orgos-text-muted)]"> · {w.who || w.team}</span>}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12.5px] text-[var(--orgos-text-muted)]">No one is mid-task right now.</p>
          )}
        </div>
      </div>
    </section>
  )
}
