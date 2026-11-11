'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowUp, Inbox, RefreshCw } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { alexAvatar } from '@/lib/agentAvatars'
import { queueForAlex } from '@/lib/firstTask'
import { StarterPrompts } from '@/components/features/alex/StarterPrompts'
import { KindBadge } from '@/components/features/alex/KindBadge'
import { actionCount, parseDigest } from '@/components/features/alex/digest'
import type { Briefing } from '@/lib/api/briefings.api'
import type { AlexPersonWaiting } from '@/lib/api/alex.api'

type AlexState = { briefing: Briefing | null; running: boolean; note: string; runCheck: () => void }

// First readable line of a check-in, without markdown.
function firstLine(md: string): string {
  const line = (md || '').split('\n').map(l => l.replace(/^[#>\-*\s]+/, '').replace(/[*_`#]/g, '').trim()).find(Boolean) || ''
  return line.length > 140 ? `${line.slice(0, 140).trimEnd()}…` : line
}

// What Alex says right now: a person kept waiting beats the day's check-in.
function statusLine(alex: AlexState, waiting: AlexPersonWaiting[]): string {
  if (alex.running) return alex.note || 'Checking the company…'
  const w = waiting[0]
  if (w) return `${w.who || w.address} has been waiting ${w.days_waiting} day${w.days_waiting === 1 ? '' : 's'}${w.subject ? ` - "${w.subject}"` : ''}`
  if (alex.briefing) return firstLine(alex.briefing.content)
  return 'Your Chief of Staff checks the company on his own and flags what needs you.'
}

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

// The top of home: who is in charge, what he is saying, and a box to ask him anything.
export function AlexBar({ firstName, alex, waiting, onOpenBriefing }: {
  firstName: string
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
    <section className="relative mb-4 overflow-hidden rounded-3xl border border-[#ddd4f0] bg-[radial-gradient(120%_140%_at_0%_0%,#efe9ff_0%,#faf7f2_55%,#fdf3ec_100%)] p-4 shadow-soft sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-[var(--orgos-text-muted)]">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h1 className="mt-0.5 font-heading text-[28px] font-normal leading-tight tracking-[-0.03em] text-[var(--orgos-text)] sm:text-[32px]">
            {greeting()}{firstName ? `, ${firstName}` : ''}.
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={alex.runCheck} disabled={alex.running}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--orgos-border)] bg-white/80 px-3 text-[12.5px] font-semibold text-[var(--orgos-text-secondary)] transition hover:text-[var(--orgos-text)] disabled:opacity-60">
            <RefreshCw size={13} className={alex.running ? 'animate-spin' : ''} aria-hidden="true" />
            {alex.running ? 'Checking…' : 'Check now'}
          </button>
          <Link href={ROUTES.ALEX} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--orgos-border)] bg-white/80 px-3 text-[12.5px] font-semibold text-[var(--orgos-text-secondary)] transition hover:text-[var(--orgos-text)]">
            <Inbox size={13} aria-hidden="true" /> Inbox
          </Link>
        </div>
      </div>

      <button type="button" onClick={onOpenBriefing} disabled={!alex.briefing}
        className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-white/70 p-3 text-left ring-1 ring-[#e7e0f5] transition hover:bg-white disabled:cursor-default">
        {/* eslint-disable-next-line @next/next/no-img-element -- small fixed portrait */}
        <img src={alexAvatar} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-[#5B3DF5]/25" />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-[13.5px] font-bold text-[var(--orgos-text)]">Alex</span>
            <span className="text-[12px] text-[var(--orgos-text-muted)]">Chief of Staff</span>
            {alex.briefing?.kind && !alex.running && <KindBadge kind={alex.briefing.kind} />}
            {!alex.running && needsYou > 0 && (
              <span className="rounded-full bg-[#5B3DF5] px-2 py-0.5 text-[10.5px] font-bold text-white">{needsYou} need{needsYou === 1 ? 's' : ''} you</span>
            )}
          </span>
          <span className="mt-0.5 block truncate text-[13px] text-[var(--orgos-text-secondary)]">{statusLine(alex, waiting)}</span>
        </span>
      </button>

      <form onSubmit={e => { e.preventDefault(); ask(text) }}
        className="mt-3 flex items-center gap-2 rounded-2xl border border-[#d9cff5] bg-white p-1.5 pl-4 shadow-[0_12px_30px_-22px_rgba(91,61,245,.6)] focus-within:border-[#5B3DF5]">
        <input value={text} onChange={e => setText(e.target.value)} maxLength={2000}
          placeholder="Ask Alex for anything - he hands it to the right person"
          aria-label="Ask Alex"
          className="h-10 min-w-0 flex-1 bg-transparent text-[14px] text-[var(--orgos-text)] outline-none placeholder:text-[var(--orgos-text-muted)]" />
        <button type="submit" disabled={!text.trim()} aria-label="Send to Alex"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#5B3DF5] text-white transition hover:bg-[#4527D6] disabled:opacity-40">
          <ArrowUp size={17} aria-hidden="true" />
        </button>
      </form>
      <div className="mt-2.5"><StarterPrompts variant="chips" onPick={ask} /></div>
    </section>
  )
}
