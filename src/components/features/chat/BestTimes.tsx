'use client'

import { Clock } from 'lucide-react'
import type { ActionTaken } from '@/lib/api/chat.api'
import type { TaskOutput } from '@/types'

export interface BestTimeSlot {
  weekday?: string
  hour?: number
  count?: number
  label?: string
}

export interface BestTimePlatform {
  platform?: string
  basis?: 'our_posts' | 'unknown' | string
  posts_measured?: number
  why?: string
  slots?: BestTimeSlot[]
  plan?: BestTimeSlot[]
}

export interface BestTimesPackage {
  timezone?: string
  card_only?: boolean
  platforms: BestTimePlatform[]
}

function asPack(raw: ActionTaken['best_times'] | TaskOutput['best_times']): BestTimesPackage | null {
  if (!raw || typeof raw !== 'object') return null
  if (!Array.isArray(raw.platforms)) return null
  return {
    timezone: raw.timezone || 'UTC',
    card_only: Boolean(raw.card_only),
    platforms: raw.platforms,
  }
}

export function buildBestTimes(actions?: ActionTaken[]): BestTimesPackage | null {
  for (const a of actions ?? []) {
    const pack = asPack(a.best_times)
    if (pack) return pack
  }
  return null
}

export function buildBestTimesFromTask(output: TaskOutput | null | undefined): BestTimesPackage | null {
  return asPack(output?.best_times)
}

function platformLabel(raw?: string) {
  const p = (raw || '').toLowerCase()
  if (p.includes('linkedin')) return 'LinkedIn'
  if (p.includes('instagram')) return 'Instagram'
  if (p.includes('facebook')) return 'Facebook'
  if (p.includes('twitter') || p === 'x') return 'X'
  return raw || 'Social'
}

function hh(hour?: number) {
  const h = Number.isFinite(hour) ? Number(hour) : 9
  return `${String(h).padStart(2, '0')}:00`
}

export function BestTimes({ pack }: { pack: BestTimesPackage }) {
  return (
    <div className="mt-3 space-y-3 rounded-2xl border border-[#E8E8EC] bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-gray-400">
          <Clock size={13} /> When to post
        </p>
        <span className="text-[11px] text-gray-400">{pack.timezone || 'UTC'}</span>
      </div>
      <p className="text-[12px] text-gray-500">
        Measured = when we actually published. Unknown is not a peak.
        Plan slots are unmeasured — never a fake 10am.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {pack.platforms.map((row, i) => {
          const measured = row.basis === 'our_posts'
          return (
            <section key={`${row.platform}-${i}`} className="rounded-xl border border-gray-100 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-[#0D0D0D]">{platformLabel(row.platform)}</p>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  measured ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
                }`}>
                  {measured ? 'From our posts' : 'Unknown'}
                </span>
              </div>
              {row.why ? <p className="mb-2 text-[12px] text-gray-500">{row.why}</p> : null}
              <ul className="space-y-1">
                {(row.slots ?? []).map((s, j) => (
                  <li key={`m-${j}`} className="text-[13px] text-[#0D0D0D]">
                    {s.weekday} {hh(s.hour)}
                    {s.label ? <span className="text-gray-400"> — {s.label}</span> : null}
                  </li>
                ))}
                {(row.plan ?? []).map((s, j) => (
                  <li key={`p-${j}`} className="text-[13px] text-[#3F3F46]">
                    {s.weekday} {hh(s.hour)}
                    <span className="text-gray-400"> — unmeasured plan</span>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
