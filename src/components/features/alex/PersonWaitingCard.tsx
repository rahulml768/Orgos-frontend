'use client'

import { useState } from 'react'
import type { AlexPersonWaiting } from '@/lib/api/alex.api'
import { timeAgo } from './kinds'

/**
 * One person who wrote in and has heard nothing back.
 *
 * WHY THE CONTEXT IS ON THE CARD RATHER THAN A CLICK AWAY. "Adam Giriunas - 3 days" is a
 * reminder to go and do the work: open the mailbox, find the thread, remember who Adam is,
 * work out what he asked. That errand is the thing this page exists to remove, so what Alex
 * already knows about him - built from his own emails, not from anything the founder typed -
 * travels with the row.
 *
 * COLLAPSED BY DEFAULT because five of these open at once is a wall. The name, the wait and
 * what they last wrote are always visible; the rest is one tap for the one they care about.
 *
 * The wait is stated in days and never dressed up. A number that says three when it is three
 * is the whole value of the row - "recently" would be kinder and useless.
 */
export function PersonWaitingCard({ person }: { person: AlexPersonWaiting }) {
  const [open, setOpen] = useState(false)

  const links = person.works_on ?? []
  const promises = person.open_promises ?? []
  const extraAddresses = Math.max(0, (person.emails?.length ?? 1) - 1)
  const hasMore = links.length > 0 || promises.length > 0 || extraAddresses > 0

  // Past a week the number stops being a nudge and becomes a problem, so it is coloured
  // rather than merely printed. Two steps only: a scale of severities would ask the founder
  // to decode a legend to read one line.
  const urgent = person.days_waiting >= 5

  return (
    <div className="rounded-[14px] border border-[#e7e3f3] bg-white p-3.5 shadow-soft sm:p-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-[13px] font-semibold tracking-[-0.01em] text-[#111318]">
          {person.who || person.address}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            urgent ? 'bg-[#FEF2F2] text-[#B91C1C]' : 'bg-[#F3F4F6] text-[#6B7280]'
          }`}
        >
          waiting {person.days_waiting}d
        </span>
        <span className="text-[11.5px] text-[#9CA3AF]">
          wrote {timeAgo(person.last_message_at)}
        </span>
      </div>

      <p className="mt-1.5 text-[13px] leading-relaxed text-[#4B5563]">
        “{person.subject || '(no subject)'}”
      </p>

      {hasMore && (
        <button
          type="button"
          onClick={() => setOpen(v => !v)}
          className="mt-2 text-[11.5px] font-semibold text-[#8B5CF6] transition hover:text-[#7C3AED]"
        >
          {open ? 'Hide what we know' : 'What we know about them'}
        </button>
      )}

      {open && (
        <div className="mt-2.5 space-y-2 border-t border-[#f0eef8] pt-2.5">
          {promises.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
                Still open on this thread
              </p>
              <ul className="mt-1 space-y-0.5">
                {promises.map(p => (
                  <li key={p} className="text-[12.5px] leading-relaxed text-[#4B5563]">
                    · {p}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {links.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
                From their own emails
              </p>
              <ul className="mt-1 space-y-0.5">
                {links.map(l => (
                  <li
                    key={`${l.relation}-${l.what}`}
                    className="text-[12.5px] leading-relaxed text-[#4B5563]"
                  >
                    · {l.relation} <span className="text-[#111318]">{l.what}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-[11.5px] text-[#9CA3AF]">
            {person.address}
            {/* Said out loud: one human writing from nine addresses is what a project tool
                does, and a founder who sees only one would reasonably think we lost the
                rest. */}
            {extraAddresses > 0 && ` +${extraAddresses} more address${
              extraAddresses > 1 ? 'es' : ''
            }, same person`}
          </p>
        </div>
      )}
    </div>
  )
}
