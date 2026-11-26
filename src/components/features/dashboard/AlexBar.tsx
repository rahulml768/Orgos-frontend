'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowUp, Inbox, RefreshCw } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { alexAvatar } from '@/lib/agentAvatars'
import { queueForAlex } from '@/lib/firstTask'
import { KindBadge } from '@/components/features/alex/KindBadge'
import { actionCount, parseDigest } from '@/components/features/alex/digest'
import type { Briefing } from '@/lib/api/briefings.api'
import type { AlexPersonWaiting } from '@/lib/api/alex.api'

type AlexState = { briefing: Briefing | null; running: boolean; note: string; runCheck: () => void }

// First line of a check-in that says something, without markdown. A heading ("## Since
// yesterday", "**Needs you**") is the shelf, not the news - the card showed "Since yesterday".
function firstLine(md: string): string {
  const raw = (md || '').split('\n').map(l => l.trim()).filter(Boolean)
  // "## Title", "*Title*" (how digests are written), "**Title**", "_Title_", "Title:".
  const isHeading = (l: string) => /^#/.test(l) || /^(\*{1,2}|_{1,2})[^*_]+\1:?$/.test(l) || /:$/.test(l)
  const pick = raw.find(l => !isHeading(l)) ?? raw[0] ?? ''
  const line = pick.replace(/^[#>\-*\s]+/, '').replace(/[*_`#]/g, '').trim()
  return line.length > 160 ? `${line.slice(0, 160).trimEnd()}…` : line
}

// What Alex says right now: a person kept waiting beats the day's check-in.
function statusLine(alex: AlexState, waiting: AlexPersonWaiting[]): string {
  if (alex.running) return alex.note || 'Checking the company…'
  const w = waiting[0]
  if (w) return `${w.who || w.address} has been waiting ${w.days_waiting} day${w.days_waiting === 1 ? '' : 's'}${w.subject ? ` - "${w.subject}"` : ''}`
  if (alex.briefing) return firstLine(alex.briefing.content)
  return 'Your Chief of Staff checks the company on his own and flags what needs you.'
}

// After midnight is still the evening until people are up - "Good morning" at 00:23 read wrong.
const greeting = () => {
  const h = new Date().getHours()
  return h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening'
}

/** The top of home: one line of date and greeting - the rest of the page is the work. */
export function Greeting({ firstName }: { firstName: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[12px] font-medium text-[var(--orgos-text-muted)]">
        {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
      </p>
      <h1 className="font-heading text-[24px] font-normal leading-tight tracking-[-0.03em] text-[var(--orgos-text)]">
        {greeting()}{firstName ? `, ${firstName}` : ''}.
      </h1>
    </div>
  )
}

/**
 * Alex in the side rail: what he is saying, what needs you, and a box to hand him anything.
 * It sat across the top of the page at full width and pushed the work below the fold; the full
 * conversation is one click away in chat, so this only has to be the way in.
 */
export function AlexCard({ alex, waiting, onOpenBriefing }: {
  alex: AlexState
  waiting: AlexPersonWaiting[]
  onOpenBriefing: () => void
}) {
  const router = useRouter()
  const [text, setText] = useState('')
  const needsYou = useMemo(() => (alex.briefing ? actionCount(parseDigest(alex.briefing.content)) : 0) + waiting.length, [alex.briefing, waiting.length])
  const ask = (prompt: string) => {
    if (!prompt.trim()) return
    queueForAlex(prompt)
    router.push(ROUTES.CHAT)
  }

  return (
    <section className="rounded-2xl border border-[#ddd4f0] bg-[radial-gradient(140%_120%_at_0%_0%,#f1ecff_0%,#fbf9f5_60%)] p-3.5 shadow-soft">
      <div className="flex items-center gap-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element -- small fixed portrait */}
        <img src={alexAvatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-[#5B3DF5]/25" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5">
            <span className="text-[13.5px] font-bold text-[var(--orgos-text)]">Alex</span>
            <span className="truncate text-[11.5px] text-[var(--orgos-text-muted)]">Chief of Staff</span>
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5">
            {!alex.running && needsYou > 0 && (
              <span className="rounded-full bg-[#5B3DF5] px-2 py-0.5 text-[10.5px] font-bold text-white">{needsYou} need{needsYou === 1 ? 's' : ''} you</span>
            )}
            {alex.briefing?.kind && !alex.running && <KindBadge kind={alex.briefing.kind} />}
          </p>
        </div>
        <button type="button" onClick={alex.runCheck} disabled={alex.running} title={alex.running ? 'Checking…' : 'Check now'} aria-label="Check now"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[var(--orgos-border)] bg-white/80 text-[var(--orgos-text-secondary)] transition hover:text-[var(--orgos-text)] disabled:opacity-60">
          <RefreshCw size={13} className={alex.running ? 'animate-spin' : ''} aria-hidden="true" />
        </button>
        <Link href={ROUTES.ALEX} title="Alex's inbox" aria-label="Alex's inbox"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[var(--orgos-border)] bg-white/80 text-[var(--orgos-text-secondary)] transition hover:text-[var(--orgos-text)]">
          <Inbox size={13} aria-hidden="true" />
        </Link>
      </div>

      <button type="button" onClick={onOpenBriefing} disabled={!alex.briefing}
        className="mt-2.5 block w-full rounded-xl bg-white/70 px-3 py-2 text-left text-[12.5px] leading-snug text-[var(--orgos-text-secondary)] ring-1 ring-[#e7e0f5] transition hover:bg-white disabled:cursor-default">
        <span className="line-clamp-2">{statusLine(alex, waiting)}</span>
      </button>

      <form onSubmit={e => { e.preventDefault(); ask(text) }}
        className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-[#d9cff5] bg-white p-1 pl-3 focus-within:border-[#5B3DF5]">
        <input value={text} onChange={e => setText(e.target.value)} maxLength={2000}
          placeholder="Ask Alex for anything"
          aria-label="Ask Alex"
          className="h-7 min-w-0 flex-1 bg-transparent text-[13px] text-[var(--orgos-text)] outline-none placeholder:text-[var(--orgos-text-muted)]" />
        <button type="submit" disabled={!text.trim()} aria-label="Send to Alex"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#5B3DF5] text-white transition hover:bg-[#4527D6] disabled:opacity-40">
          <ArrowUp size={14} aria-hidden="true" />
        </button>
      </form>
    </section>
  )
}
