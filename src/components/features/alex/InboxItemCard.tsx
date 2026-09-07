'use client'

import { useMemo, useState } from 'react'
import type { AlexItem } from '@/lib/api/alex.api'
import { KindBadge } from './KindBadge'
import { kindStyle, timeAgo } from './kinds'
import { DigestView } from './DigestView'
import { actionCount, parseDigest } from './digest'

/** First real line, stripped of markdown - what the card shows before it's opened. */
export function firstLine(md: string): string {
  return (
    (md || '')
      .split('\n')
      .map(l => l.replace(/^[#>\-*\s•]+/, '').replace(/[*_`#]/g, '').trim())
      .find(l => l.length > 0) || ''
  )
}

/**
 * One thing Alex wrote, collapsed to a line until you want the rest.
 *
 * Collapsed by default because the feed's job is "what happened today" at a glance; a page
 * of four full digests is a wall nobody reads, and the whole point of Alex noticing things
 * is lost if noticing them costs a scroll.
 *
 * Which means the collapsed state has to carry the ONE fact that decides whether to expand:
 * does any of this need the founder. It used to show the digest's first line, so a morning
 * that needed nothing and one holding two decisions looked exactly alike.
 */
export function InboxItemCard({ item }: { item: AlexItem }) {
  const [open, setOpen] = useState(false)
  const style = kindStyle(item.kind, item.label)
  const preview = firstLine(item.content)
  const needsYou = useMemo(() => actionCount(parseDigest(item.content)), [item.content])

  return (
    <div className={`overflow-hidden rounded-2xl border border-black/[0.05] shadow-soft ${style.wash}`}>
      <div className={`h-1 w-full ${style.accent}`} />
      {/* The toggle is the HEADER only. The body sits outside it because a digest carries
          links, and an anchor inside a button is invalid markup that swallows its own
          clicks - the link would open the card instead of the page. */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 px-5 py-4 text-left sm:px-6 sm:py-5"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <KindBadge kind={item.kind} label={item.label} />
            <span className="text-[11.5px] text-[var(--orgos-text-muted)]">{timeAgo(item.sent_at)}</span>
            {!item.opened_at && (
              <span className="text-[11px] font-semibold text-[#7C3AED]">New</span>
            )}
            {needsYou > 0 && (
              <span className="inline-flex items-center rounded-full bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] px-2 py-0.5 text-[10.5px] font-bold text-white shadow-[0_1px_4px_rgba(124,58,237,0.35)]">
                {needsYou} need{needsYou === 1 ? 's' : ''} you
              </span>
            )}
          </div>
          {!open && (
            <>
              <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-[var(--orgos-text)]">
                {preview}
              </p>
              <p className="mt-1 text-[12px] text-[var(--orgos-text-muted)]">{style.blurb}</p>
            </>
          )}
        </div>
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          className={`mt-1 shrink-0 text-[#9CA3AF] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden
        >
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="border-t border-black/[0.05] px-5 pb-5 pt-4 sm:px-6">
          <DigestView content={item.content} />
        </div>
      )}
    </div>
  )
}
