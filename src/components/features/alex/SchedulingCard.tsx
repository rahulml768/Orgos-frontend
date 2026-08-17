'use client'

/**
 * A meeting Alex is part-way through arranging.
 *
 * The card exists for the case where nothing happens. A booking resolves itself and lands
 * in the calendar; an offer nobody answers is invisible unless something shows it, and
 * "I asked Ritu six days ago and never heard back" is precisely the thing a founder used
 * to have to remember on the product's behalf.
 *
 * So the wait is the headline, and the OFFERED TIMES are on the card rather than a click
 * away. Without them it says "waiting on Ritu" and the immediate next question - waiting
 * on her to pick what? - sends them to their sent mail, which is the errand this page
 * exists to remove.
 */

import type { AlexScheduling } from '@/lib/api/alex.api'

const DAY_MS = 86_400_000

function daysSince(iso: string): number {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return 0
  return Math.max(0, Math.floor((Date.now() - then) / DAY_MS))
}

function daysUntil(iso: string): number {
  const until = new Date(iso).getTime()
  if (Number.isNaN(until)) return 0
  return Math.ceil((until - Date.now()) / DAY_MS)
}

/** An offered time, in the zone it was offered in - never the reader's. */
function slotLabel(iso: string, zone: string | null): string {
  const when = new Date(iso)
  if (Number.isNaN(when.getTime())) return iso
  try {
    return when.toLocaleString('en-GB', {
      weekday: 'short', day: 'numeric', month: 'short',
      hour: 'numeric', minute: '2-digit', hour12: true,
      ...(zone ? { timeZone: zone } : {}),
    })
  } catch {
    // An unknown zone name must not blank the card - the time still matters.
    return when.toLocaleString('en-GB', {
      weekday: 'short', day: 'numeric', month: 'short',
      hour: 'numeric', minute: '2-digit', hour12: true,
    })
  }
}

export function SchedulingCard({ item }: { item: AlexScheduling }) {
  const waiting = daysSince(item.asked_at)
  const expiresIn = daysUntil(item.expires_at)
  // Amber only once it has gone quiet for long enough to be worth a nudge. Colouring it
  // from the first hour makes every card look like a problem, and then none of them do.
  const stale = waiting >= 3

  return (
    <div className="rounded-[14px] border border-[#eceef2] bg-white p-4">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-[13.5px] font-semibold text-[#111318]">{item.contact}</span>
        {waiting > 0 && (
          <span
            className={`rounded-[6px] px-1.5 py-0.5 text-[10.5px] font-semibold ${
              stale
                ? 'bg-[#FEF3C7] text-[#92400E]'
                : 'bg-[#F3F4F6] text-[#6B7280]'
            }`}
          >
            waiting {waiting}d
          </span>
        )}
        {item.round > 1 && (
          <span className="rounded-[6px] bg-[#EDE9FE] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#5B21B6]">
            round {item.round}
          </span>
        )}
      </div>

      <p className="mt-0.5 text-[12.5px] text-[#676879]">
        {item.purpose} · {item.duration_minutes} min · {item.address}
      </p>

      {item.options.length > 0 && (
        <div className="mt-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#9CA3AF]">
            Times offered
          </p>
          <ul className="mt-1 flex flex-col gap-0.5">
            {item.options.map(iso => (
              <li key={iso} className="text-[12.5px] text-[#374151]">
                {slotLabel(iso, item.timezone)}
              </li>
            ))}
          </ul>
          {item.timezone && (
            <p className="mt-1 text-[11px] text-[#9CA3AF]">
              Shown in {item.timezone} — the zone they were offered in.
            </p>
          )}
        </div>
      )}

      {expiresIn <= 2 && (
        <p className="mt-2 text-[11.5px] text-[#92400E]">
          {expiresIn > 0
            ? `Alex stops waiting in ${expiresIn} day${expiresIn === 1 ? '' : 's'}.`
            : 'Alex has stopped waiting on this one.'}
        </p>
      )}
    </div>
  )
}
