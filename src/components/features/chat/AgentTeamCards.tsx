'use client'

import { Fragment, useEffect, useState } from 'react'
import { Check, ChevronRight, Loader2 } from 'lucide-react'
import { agentAvatar } from '@/lib/agentAvatars'
import type { OrchestrationNode } from './OrchestrationPanel'

/** The chat answers "who is doing this, and where is it now?" — the step-by-step trail
 *  lives in the orchestration panel, so repeating it here just doubled the same text.
 *  Rendered as the actual round trip: Alex routes it → the specialists work → Alex
 *  packages it → you get it back. */

function fmt(ms: number) {
  if (ms < 1000) return `${Math.max(0, Math.round(ms))}ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`
  return `${Math.floor(ms / 60_000)}m ${((ms % 60_000) / 1000).toFixed(0)}s`
}

function roleLabel(role?: string) {
  if (!role) return ''
  return role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function useTick(active: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(id)
  }, [active])
  return now
}

type Phase = 'done' | 'active' | 'waiting'

function Avatar({ src, name, size = 40 }: { src?: string | null; name: string; size?: number }) {
  const [failed, setFailed] = useState(false)
  const initials = (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- small fixed avatar
      <img
        src={src}
        alt=""
        onError={() => setFailed(true)}
        style={{ height: size, width: size }}
        className="rounded-xl object-cover"
      />
    )
  }
  return (
    <span
      style={{ height: size, width: size }}
      className="flex items-center justify-center rounded-xl bg-[#F0F0F3] text-[11px] font-bold text-[#72727E]"
    >
      {initials}
    </span>
  )
}

function StatusDot({ phase }: { phase: Phase }) {
  return (
    <span className="absolute -bottom-1 -right-1 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white ring-2 ring-white">
      {phase === 'done' ? (
        <Check size={11} strokeWidth={3} className="text-emerald-600" />
      ) : phase === 'active' ? (
        <Loader2 size={11} className="animate-spin text-violet-500" />
      ) : (
        <span className="h-1.5 w-1.5 rounded-full bg-[#D4D4D8]" />
      )}
    </span>
  )
}

function Step({
  name,
  caption,
  src,
  phase,
  meta,
}: {
  name: string
  caption: string
  src?: string | null
  phase: Phase
  meta?: string
}) {
  return (
    <li
      className={`flex w-[124px] shrink-0 flex-col items-center gap-2 rounded-2xl border px-3 py-3 text-center transition-colors ${
        phase === 'active'
          ? 'border-violet-200 bg-violet-50/60 shadow-[0_2px_10px_rgba(139,92,246,0.10)]'
          : phase === 'done'
            ? 'border-[#ECECEF] bg-white shadow-[0_1px_3px_rgba(16,24,40,0.04)]'
            : 'border-[#F1F1F4] bg-[#FAFAFB]'
      }`}
    >
      <span className={`relative ${phase === 'waiting' ? 'opacity-45' : ''}`}>
        <Avatar src={src} name={name} />
        <StatusDot phase={phase} />
      </span>
      <span className="min-w-0">
        <span className={`block truncate text-[13px] font-semibold ${phase === 'waiting' ? 'text-[#A1A1AA]' : 'text-[#0D0D0D]'}`}>
          {name}
        </span>
        <span className="block truncate text-[11px] leading-tight text-[#9CA3AF]">{caption}</span>
      </span>
      {meta && (
        <span className={`text-[10px] font-medium tabular-nums ${phase === 'active' ? 'text-violet-600' : 'text-[#B4B4BB]'}`}>
          {meta}
        </span>
      )}
    </li>
  )
}

function Arrow({ lit }: { lit: boolean }) {
  return (
    <li aria-hidden className="flex shrink-0 items-center px-0.5">
      <ChevronRight size={16} className={lit ? 'text-violet-400' : 'text-[#DCDCE0]'} />
    </li>
  )
}

export function AgentTeamCards({
  nodes,
  assistantAvatar,
  assistantName = 'Alex',
}: {
  nodes: OrchestrationNode[]
  assistantAvatar?: string
  assistantName?: string
}) {
  const active = nodes.some(n => n.status === 'active')
  const now = useTick(active)
  if (nodes.length === 0) return null

  const doneCount = nodes.filter(n => n.status === 'done').length
  const allDone = doneCount === nodes.length
  // Alex only starts packaging once every specialist has handed work back.
  const packaging: Phase = allDone ? 'active' : 'waiting'

  return (
    <div className="rounded-2xl border border-[#ECECEF] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.12)]">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
          Your team is on it
        </p>
        <p className="text-[11px] tabular-nums text-[#B4B4BB]">
          {doneCount}/{nodes.length} done
        </p>
      </div>

      {/* A long chain scrolls inside the card rather than widening the chat column. */}
      <ul className="flex items-stretch gap-1 overflow-x-auto pb-1">
        <Step
          name={assistantName}
          caption="routes it"
          src={assistantAvatar}
          phase="done"
        />
        {nodes.map(n => {
          const done = n.status === 'done'
          const elapsed = done && n.durationMs != null ? n.durationMs : now - n.startedAt
          return (
            <Fragment key={n.id}>
              <Arrow lit />
              <Step
                name={n.agent}
                caption={roleLabel(n.role)}
                src={agentAvatar(n.agent, n.role)}
                phase={done ? 'done' : 'active'}
                meta={done ? fmt(elapsed) : 'working…'}
              />
            </Fragment>
          )
        })}
        <Arrow lit={allDone} />
        <Step
          name={assistantName}
          caption="packages it"
          src={assistantAvatar}
          phase={packaging}
        />
        <Arrow lit={false} />
        <Step name="You" caption="get the result" phase="waiting" />
      </ul>
    </div>
  )
}
