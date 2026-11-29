'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, ChevronRight, Loader2, X, Users } from 'lucide-react'
import { agentAvatar } from '@/lib/agentAvatars'
import { useAuthStore } from '@/stores/auth.store'

/** The agent's face with its live status pinned to the corner - you can see WHO is
 *  working, not just that something is. Falls back to initials when we have no portrait. */
function AgentFace({ name, role, status }: { name: string; role?: string; status: 'active' | 'done' }) {
  const src = agentAvatar(name, role)
  const [failed, setFailed] = useState(false)
  const initials = (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  return (
    <span className="relative block h-7 w-7 shrink-0">
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- small fixed avatar
        <img src={src} alt="" onError={() => setFailed(true)} className="h-7 w-7 rounded-[8px] object-cover" />
      ) : (
        <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#F0F0F3] text-[9px] font-bold text-[#72727E]">
          {initials}
        </span>
      )}
      <span className="absolute -bottom-1 -right-1 flex h-[15px] w-[15px] items-center justify-center rounded-full bg-white">
        {status === 'active'
          ? <Loader2 size={11} className="animate-spin text-[#8B5CF6]" />
          : <CheckCircle2 size={12} className="text-[#22C55E]" />}
      </span>
    </span>
  )
}

export interface OrchestrationNode {
  id: string
  parentId?: string
  agent: string
  role?: string
  department?: string
  task?: string
  status: 'active' | 'done'
  durationMs?: number
  startedAt: number
}

export interface ActivityStep {
  id: string
  label: string
  status: 'active' | 'done'
  startedAt: number
  durationMs?: number
}

function formatDuration(ms: number) {
  if (ms < 1000) return `${Math.max(0, Math.round(ms))}ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`
  const m = Math.floor(ms / 60_000)
  const s = ((ms % 60_000) / 1000).toFixed(0)
  return `${m}m ${s}s`
}

function roleLabel(role?: string) {
  if (!role) return ''
  return role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function useLiveClock(active: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(id)
  }, [active])
  return now
}

interface OrchestrationPanelProps {
  nodes: OrchestrationNode[]
  steps: ActivityStep[]
  loading: boolean
  requestStartedAt?: number | null
  onClose: () => void
}

export function OrchestrationPanel({
  nodes,
  steps,
  loading,
  requestStartedAt,
  onClose,
}: OrchestrationPanelProps) {
  const now = useLiveClock(loading || nodes.some(n => n.status === 'active'))
  // The panel is THIS company's team at work, so it carries the company's name rather
  // than a generic "Agent Team". Falls back only when the workspace hasn't loaded yet.
  const companyName = useAuthStore(s => s.activeWorkspace?.name)?.trim()
  const teamTitle = companyName ? `${companyName} Team` : 'Agent Team'
  const activeCount = nodes.filter(n => n.status === 'active').length
  const doneCount = nodes.filter(n => n.status === 'done').length
  const totalElapsed = requestStartedAt ? now - requestStartedAt : 0

  const roots = nodes.filter(n => !n.parentId)
  const childrenOf = (parentId: string) => nodes.filter(n => n.parentId === parentId)

  const nodeElapsed = (node: OrchestrationNode) =>
    node.status === 'done' && node.durationMs != null
      ? node.durationMs
      : now - node.startedAt

  const stepElapsed = (step: ActivityStep) =>
    step.status === 'done' && step.durationMs != null
      ? step.durationMs
      : now - step.startedAt

  const renderNode = (node: OrchestrationNode, depth = 0) => (
    <div key={node.id}>
      <div
        className="relative flex gap-3 border-b border-black/5 py-2.5 last:border-0"
        style={{ paddingLeft: depth * 14 }}
      >
        {depth > 0 && (
          <span className="absolute left-1 top-0 h-full w-px bg-[#E8E8EC]" aria-hidden />
        )}
        <div className="mt-0.5 shrink-0">
          <AgentFace name={node.agent} role={node.role} status={node.status} />
        </div>
        <div className="min-w-0 flex-1">
          {/* Nothing here wraps, and the timer keeps one width: it ticks every second, and with a
              wrapping row beside it the status pill and team line hopped between lines on each
              tick - the card visibly shook while the agent worked. */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-[13px] font-semibold text-[#0D0D0D]">{node.agent}</span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  node.status === 'active'
                    ? 'bg-[#F5F3FF] text-[#7C3AED]'
                    : 'bg-[#F0FDF4] text-[#16A34A]'
                }`}>
                  {node.status === 'active' ? 'running' : 'done'}
                </span>
              </div>
              {(node.role || node.department) && (
                <p className="mt-0.5 truncate text-[11px] font-medium text-[#9CA3AF]">
                  {[roleLabel(node.role), node.department].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
            <span className={`w-14 shrink-0 text-right text-[11px] tabular-nums ${
              node.status === 'active' ? 'font-medium text-[#72727E]' : 'text-[#C4C4CC]'
            }`}>
              {formatDuration(nodeElapsed(node))}
            </span>
          </div>
          {node.task && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#72727E]">{node.task}</p>
          )}
        </div>
      </div>
      {childrenOf(node.id).map(child => renderNode(child, depth + 1))}
    </div>
  )

  return (
    <aside className="fixed inset-0 z-50 flex h-full w-full flex-col border-l border-[#EBEBED] bg-[#FAFAFA] md:relative md:inset-auto md:z-auto md:w-[340px] md:shrink-0">
      <div className="flex shrink-0 items-center justify-between border-b border-[#EBEBED] bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#F5F3FF]">
            <Users size={15} className="text-[#8B5CF6]" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-[#0D0D0D]">{teamTitle}</p>
            <p className="truncate text-[11px] text-[#9CA3AF]">
              {loading
                ? activeCount > 0
                  ? `${activeCount} working · ${formatDuration(totalElapsed)} total`
                  : `Orchestrating · ${formatDuration(totalElapsed)}`
                : doneCount > 0
                  ? `${doneCount} completed · ${formatDuration(totalElapsed)}`
                  : 'Live flow'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-[8px] p-1.5 text-[#9CA3AF] transition hover:bg-[#F4F4F5] hover:text-[#72727E]"
          aria-label="Close panel"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {nodes.length === 0 && steps.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
            {loading ? (
              <>
                <Loader2 size={22} className="animate-spin text-[#8B5CF6]" />
                <p className="mt-3 text-[13px] text-[#72727E]">Alex is coordinating your request…</p>
                {totalElapsed > 0 && (
                  <p className="mt-1 text-xs tabular-nums text-[#C4C4CC]">{formatDuration(totalElapsed)}</p>
                )}
              </>
            ) : (
              <p className="text-[13px] text-[#C4C4CC]">Agent activity will appear here</p>
            )}
          </div>
        ) : (
          <>
            {nodes.length > 0 && (
              <div className="mb-4">
                <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
                  Orchestration
                </p>
                <div className="rounded-[12px] border border-[#EBEBED] bg-white px-2 shadow-sm">
                  {(roots.length > 0 ? roots : nodes).map(n => renderNode(n))}
                </div>
              </div>
            )}

            {steps.length > 0 && (
              <div>
                <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
                  Activity
                </p>
                <ul className="space-y-0 rounded-[12px] border border-[#EBEBED] bg-white shadow-sm">
                  {steps.map(step => (
                    <li
                      key={step.id}
                      className="flex items-start justify-between gap-2 border-b border-black/5 px-3 py-2.5 last:border-0"
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        {/* A step that names an agent shows that agent's face - you can
                            scan who did what instead of reading every line. */}
                        <StepIcon label={step.label} status={step.status} />
                        <span className={`text-xs leading-relaxed ${
                          step.status === 'active' ? 'text-[#0D0D0D]' : 'text-[#72727E]'
                        }`}>
                          {step.label}
                        </span>
                      </div>
                      <span className={`w-12 shrink-0 text-right text-[10px] tabular-nums ${
                        step.status === 'active' ? 'font-medium text-[#72727E]' : 'text-[#C4C4CC]'
                      }`}>
                        {formatDuration(stepElapsed(step))}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>

      {loading && (nodes.some(n => n.status === 'active') || steps.some(s => s.status === 'active')) && (
        <div className="shrink-0 border-t border-[#EBEBED] bg-white px-4 py-3">
          <div className="flex items-center justify-between gap-2 text-xs text-[#72727E]">
            <span className="flex items-center gap-2">
              <ChevronRight size={12} className="text-[#9CA3AF]" />
              Work is moving through your AI team…
            </span>
            <span className="tabular-nums font-medium text-[#0D0D0D]">{formatDuration(totalElapsed)}</span>
          </div>
        </div>
      )}
    </aside>
  )
}

export function applyOrchestrationEvent(
  nodes: OrchestrationNode[],
  event: Record<string, unknown>,
): OrchestrationNode[] {
  const kind = event.event as string
  if (kind === 'activity') {
    return nodes
  }
  if (kind === 'node_start') {
    const id = String(event.id)
    if (nodes.some(n => n.id === id)) return nodes
    return [
      ...nodes,
      {
        id,
        parentId: event.parent_id ? String(event.parent_id) : undefined,
        agent: String(event.agent ?? 'Agent'),
        role: event.role ? String(event.role) : undefined,
        department: event.department ? String(event.department) : undefined,
        task: event.task ? String(event.task) : undefined,
        status: 'active',
        startedAt: Date.now(),
      },
    ]
  }
  if (kind === 'node_done') {
    const id = String(event.id)
    const updated = nodes.map(n =>
      n.id === id
        ? {
            ...n,
            status: 'done' as const,
            durationMs: typeof event.duration_ms === 'number'
              ? event.duration_ms
              : Date.now() - n.startedAt,
          }
        : n,
    )
    return updated
  }
  return nodes
}

/** Close generic delegation/status steps once named agents appear in the flow. */
export function closeGenericDelegationSteps(steps: ActivityStep[]): ActivityStep[] {
  return steps.map(s => {
    if (s.status !== 'active') return s
    const lower = s.label.toLowerCase()
    if (
      lower.includes('delegate')
      || lower.startsWith('running ')
      || lower.includes('handing off')
      || lower.includes('coordinating with')
    ) {
      return { ...s, status: 'done' as const, durationMs: Date.now() - s.startedAt }
    }
    return s
  })
}

export function activityLabelForNode(event: Record<string, unknown>, done = false): string {
  const agent = String(event.agent ?? 'Agent')
  const role = event.role ? String(event.role).replace(/_/g, ' ') : ''
  const rolePart = role ? ` · ${role.replace(/\b\w/g, c => c.toUpperCase())}` : ''
  if (done && typeof event.duration_ms === 'number') {
    return `${agent}${rolePart} finished (${(event.duration_ms / 1000).toFixed(1)}s)`
  }
  if (done) {
    return `${agent}${rolePart} finished`
  }
  const task = event.task ? String(event.task).slice(0, 60) : ''
  return task ? `${agent}${rolePart} is working on it…` : `${agent}${rolePart} is working…`
}

function agentKeyFromLabel(label: string): string | null {
  // "Taylor → Blake: …" - the actor whose face we want is BEFORE the arrow. Splitting on
  // ":" first returned "taylor → blake" (the ":" sits after Blake), which matched no
  // avatar, so the director showed no face. Take the pre-arrow actor, then trim its role.
  const actor = label.trim().split(/[→›]/)[0] ?? label
  const head = actor.split(/[·(:]/)[0]?.trim().toLowerCase() ?? ''
  if (!head) return null
  if (['reading', 'thinking', 'writing', 'handing', 'coordinating', 'done', 'suggest', 'plan', 'started', 'need'].includes(head)) {
    return null
  }
  return head
}

/** Avatar when the step names an agent, otherwise the plain status icon. */
function StepIcon({ label, status }: { label: string; status: 'active' | 'done' }) {
  const key = agentKeyFromLabel(label)
  const src = key ? agentAvatar(key) : null
  const [failed, setFailed] = useState(false)
  if (src && !failed) {
    return (
      <span className="relative mt-0.5 block h-[18px] w-[18px] shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny fixed avatar */}
        <img src={src} alt="" onError={() => setFailed(true)} className="h-[18px] w-[18px] rounded-[5px] object-cover" />
        {status === 'active' && (
          <span className="absolute -bottom-1 -right-1 h-2 w-2 rounded-full border border-white bg-[#8B5CF6]" />
        )}
      </span>
    )
  }
  return status === 'active'
    ? <Loader2 size={13} className="mt-0.5 shrink-0 animate-spin text-[#8B5CF6]" />
    : <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#22C55E]" />
}

function isAgentProgressLabel(label: string): boolean {
  const l = label.toLowerCase()
  return (
    l.includes('is working')
    || l.includes('is on it')
    || l.includes('started on the task')
    || l.includes('is creating')
    || l.includes(': creating')
    || l.includes(': generating')
    || l.includes(': writing')
    || l.includes('handing off to')
  )
}

function dropRedundantProgressSteps(steps: ActivityStep[], newLabel: string): ActivityStep[] {
  const agent = agentKeyFromLabel(newLabel)
  if (!agent || !isAgentProgressLabel(newLabel)) return steps
  return steps.filter(s => {
    if (agentKeyFromLabel(s.label) !== agent) return true
    return !isAgentProgressLabel(s.label)
  })
}

function isMemoryCheckLabel(label: string): boolean {
  return label.toLowerCase().includes('checking memory')
}

export function applyActivityEvent(
  steps: ActivityStep[],
  message: string,
  nextId: () => string,
): ActivityStep[] {
  const trimmed = message.trim()
  if (!trimmed) return steps

  const norm = trimmed.toLowerCase()
  // Keepalive / idle heartbeats are not real work — never put them in the trail.
  if (norm === 'still working' || norm === 'keepalive') {
    return steps
  }
  // Don't stack identical generic status lines (e.g. "Reading your message" ×3).
  if (
    ['reading your message', 'thinking', 'writing response'].includes(norm)
    && steps.some(s => s.label.trim().toLowerCase() === norm)
  ) {
    return steps
  }

  const agent = agentKeyFromLabel(trimmed)
  if (agent && isMemoryCheckLabel(trimmed)) {
    const already = steps.some(
      s => agentKeyFromLabel(s.label) === agent && isMemoryCheckLabel(s.label),
    )
    if (already) return steps
  }

  if (agent && isAgentProgressLabel(trimmed)) {
    const activeIdx = steps.findIndex(
      s => s.status === 'active'
        && agentKeyFromLabel(s.label) === agent
        && isAgentProgressLabel(s.label),
    )
    if (activeIdx >= 0) {
      const updated = [...steps]
      updated[activeIdx] = { ...updated[activeIdx], label: trimmed }
      return updated
    }
  }

  const closed = steps.map(s =>
    s.status === 'active'
      ? {
          ...s,
          status: 'done' as const,
          durationMs: Date.now() - s.startedAt,
        }
      : s,
  )
  const collapsed = dropRedundantProgressSteps(closed, trimmed)
  return [...collapsed, { id: nextId(), label: trimmed, status: 'active', startedAt: Date.now() }]
}
