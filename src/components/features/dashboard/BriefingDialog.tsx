'use client'

import { RefreshCw, X } from 'lucide-react'
import { alexAvatar } from '@/lib/agentAvatars'
import { KindBadge } from '@/components/features/alex/KindBadge'
import { kindStyle } from '@/components/features/alex/kinds'
import { DigestView, type DigestPerson } from '@/components/features/alex/DigestView'
import type { Briefing } from '@/lib/api/briefings.api'

// Alex's latest check-in in full, over the page.
export function BriefingDialog({ open, briefing, onClose, onRefresh, refreshing, people }: {
  open: boolean
  /** The team, so an update can show who made the work by face. */
  people?: DigestPerson[]
  briefing: Briefing | null
  onClose: () => void
  onRefresh: () => void
  refreshing: boolean
}) {
  if (!open) return null
  const kind = kindStyle(briefing?.kind || 'daily')
  return (
    <>
      <button type="button" aria-label="Close check-in" className="fixed inset-0 z-50 bg-black/40" onClick={onClose} />
      <div className="pointer-events-none fixed inset-0 z-50 flex items-start justify-center p-4 pt-[8vh] sm:pt-[12vh]">
        <div role="dialog" aria-modal="true" aria-label={kind.label}
          className="pointer-events-auto flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e7e3f3] bg-white shadow-soft-lg">
          <div className="flex items-center gap-3 border-b border-[#eceef2] px-5 py-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element -- small fixed portrait */}
            <img src={alexAvatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-[14px] font-bold text-[#111318]">{kind.label}</p>
                {briefing?.kind && <KindBadge kind={briefing.kind} />}
              </div>
              <p className="truncate text-[11.5px] text-[#9CA3AF]">
                {briefing?.sent_at
                  ? `Updated ${new Date(briefing.sent_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`
                  : kind.blurb}
              </p>
            </div>
            <button type="button" onClick={onRefresh} disabled={refreshing}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e6e9ef] px-3 text-[12px] font-semibold text-[#374151] hover:bg-[#f5f6f8] disabled:opacity-50">
              <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" /> {briefing ? 'Refresh' : 'Generate'}
            </button>
            <button type="button" onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-lg text-[#9CA3AF] hover:bg-[#f5f6f8] hover:text-[#111318]">
              <X size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-[13.5px] leading-relaxed text-[#374151]">
            {briefing ? <DigestView content={briefing.content} people={people} /> : <p className="text-[#676879]">Nothing yet today. Tap Check now and Alex will tell you what needs you.</p>}
          </div>
        </div>
      </div>
    </>
  )
}
