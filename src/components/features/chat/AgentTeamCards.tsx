'use client'

import { useEffect, useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { agentAvatar } from '@/lib/agentAvatars'
import type { OrchestrationNode } from './OrchestrationPanel'

/** The chat answers "who is doing this, and are they done?" — the step-by-step
 *  trail lives in the orchestration panel, so repeating it here just doubled the
 *  same text on screen. One card per agent, marked done as each finishes. */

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

function AgentCard({ node, now }: { node: OrchestrationNode; now: number }) {
  const src = agentAvatar(node.agent, node.role)
  const [failed, setFailed] = useState(false)
  const done = node.status === 'done'
  const elapsed = done && node.durationMs != null ? node.durationMs : now - node.startedAt
  const initials = (node.agent || '?')
    .split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <li
      className={`relative flex w-[132px] shrink-0 flex-col gap-2 rounded-2xl p-3 transition-colors ${
        done ? 'bg-white/[0.04]' : 'bg-white/[0.08] ring-1 ring-inset ring-violet-400/30'
      }`}
    >
      <div className="relative h-11 w-11">
        {src && !failed ? (
          // eslint-disable-next-line @next/next/no-img-element -- small fixed avatar
          <img
            src={src}
            alt=""
            onError={() => setFailed(true)}
            className={`h-11 w-11 rounded-xl object-cover transition-opacity ${done ? 'opacity-70' : ''}`}
          />
        ) : (
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[11px] font-bold text-white/70">
            {initials}
          </span>
        )}
        <span className="absolute -bottom-1 -right-1 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#12151F] ring-2 ring-[#12151F]">
          {done
            ? <Check size={11} strokeWidth={3} className="text-emerald-400" />
            : <Loader2 size={11} className="animate-spin text-violet-300" />}
        </span>
      </div>

      <div className="min-w-0">
        <p className="truncate text-[13px] font-semibold text-white">{node.agent}</p>
        <p className="truncate text-[11px] leading-tight text-white/45">
          {roleLabel(node.role)}
        </p>
      </div>

      {node.task && (
        <p className="line-clamp-2 text-[11px] leading-snug text-white/60">{node.task}</p>
      )}

      <p className={`text-[10px] font-medium tabular-nums ${done ? 'text-white/35' : 'text-violet-300'}`}>
        {done ? fmt(elapsed) : 'working…'}
      </p>
    </li>
  )
}

export function AgentTeamCards({ nodes }: { nodes: OrchestrationNode[] }) {
  const active = nodes.some(n => n.status === 'active')
  const now = useTick(active)
  if (nodes.length === 0) return null

  const done = nodes.filter(n => n.status === 'done').length

  return (
    <div className="rounded-2xl bg-[#12151F] p-4 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-white/45">
          Your team is on it
        </p>
        <p className="text-[11px] tabular-nums text-white/35">
          {done}/{nodes.length} done
        </p>
      </div>
      {/* Wide teams scroll inside the card rather than stretching the chat column. */}
      <ul className="flex gap-2.5 overflow-x-auto pb-1">
        {nodes.map(n => <AgentCard key={n.id} node={n} now={now} />)}
      </ul>
    </div>
  )
}
