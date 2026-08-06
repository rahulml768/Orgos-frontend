'use client'

import { useState } from 'react'
import type { AlexItem } from '@/lib/api/alex.api'
import { KindBadge } from './KindBadge'
import { kindStyle, timeAgo } from './kinds'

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
 */
export function InboxItemCard({ item }: { item: AlexItem }) {
  const [open, setOpen] = useState(false)
  const style = kindStyle(item.kind, item.label)
  const preview = firstLine(item.content)

  return (
    <div className="rounded-[14px] border border-[#eceef2] bg-white shadow-soft transition hover:border-[#e0e2e9]">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 p-3.5 text-left sm:p-4"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <KindBadge kind={item.kind} label={item.label} />
            <span className="text-[11.5px] text-[#9CA3AF]">{timeAgo(item.sent_at)}</span>
            {!item.opened_at && (
              <span className="text-[11px] font-semibold text-[#7C3AED]">New</span>
            )}
          </div>
          <p
            className={`mt-1.5 text-[13px] leading-relaxed text-[#374151] ${open ? '' : 'line-clamp-2'}`}
          >
            {open ? '' : preview}
          </p>
          {open && (
            <div className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-[#374151]">
              {item.content}
            </div>
          )}
          {!open && (
            <p className="mt-1 text-[11.5px] text-[#9CA3AF]">{style.blurb}</p>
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
    </div>
  )
}
