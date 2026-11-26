'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { ROUTES } from '@/lib/constants'

type Stat = { value: number | null | undefined; label: string; href?: string; onClick?: () => void; accent?: boolean }

function Pill({ stat }: { stat: Stat }) {
  const body: ReactNode = (
    <>
      <span className={`font-heading text-[17px] leading-none tracking-[-0.02em] tabular-nums ${stat.accent ? 'text-[#5B3DF5]' : 'text-[var(--orgos-text)]'}`}>
        {stat.value ?? '-'}
      </span>
      <span className="text-[11.5px] leading-none text-[var(--orgos-text-muted)]">{stat.label}</span>
    </>
  )
  const cls = 'flex items-baseline gap-1.5 rounded-xl px-2.5 py-2 transition hover:bg-white/70'
  if (stat.onClick) return <button type="button" onClick={stat.onClick} className={cls}>{body}</button>
  if (stat.href) return <Link href={stat.href} className={cls}>{body}</Link>
  return <span className={cls}>{body}</span>
}

/**
 * The week in four numbers, in the header beside the greeting - what a founder checks first,
 * without scrolling to the cards. Each opens where the number comes from. A number that is not
 * counted for this viewer (leads outside their departments, traffic with no Analytics) shows "-",
 * never 0.
 */
export function HeaderStats({ visitors, waiting, done, leads, onVisitors }: {
  visitors: number | null | undefined
  waiting: number | undefined
  done: number | undefined
  leads: number | null | undefined
  onVisitors: () => void
}) {
  const stats: Stat[] = [
    { value: visitors, label: 'visitors this week', onClick: onVisitors },
    { value: waiting, label: 'waiting on you', href: `${ROUTES.WORK}?tab=active`, accent: !!waiting },
    { value: done, label: 'done this week', href: `${ROUTES.WORK}?tab=all` },
    { value: leads, label: 'new leads', href: ROUTES.DEPARTMENTS },
  ]
  return (
    <div className="hidden items-center gap-0.5 rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)]/70 p-0.5 min-[1440px]:flex" aria-label="This week">
      {stats.map(s => <Pill key={s.label} stat={s} />)}
    </div>
  )
}
