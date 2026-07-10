'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, ChevronRight, Loader2, X, Users } from 'lucide-react'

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
        className="relative flex gap-3 border-b border-gray-50 py-2.5 last:border-0"
        style={{ paddingLeft: depth * 14 }}
      >
        {depth > 0 && (
          <span className="absolute left-1 top-0 h-full w-px bg-gray-200" aria-hidden />
        )}
        <div className="mt-0.5 shrink-0">
          {node.status === 'active' ? (
            <Loader2 size={15} className="animate-spin text-gray-700" />
          ) : (
            <CheckCircle2 size={15} className="text-green-600" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-semibold text-gray-900">{node.agent}</span>
                {node.role && (
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600">
                    {roleLabel(node.role)}
                  </span>
                )}
              </div>
              {node.department && (
                <p className="mt-0.5 text-[11px] font-medium text-gray-500">{node.department}</p>
              )}
            </div>
            <span className={`shrink-0 text-[11px] tabular-nums ${
              node.status === 'active' ? 'font-medium text-gray-700' : 'text-gray-400'
            }`}>
              {formatDuration(nodeElapsed(node))}
            </span>
          </div>
          {node.task && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-500">{node.task}</p>
          )}
          {node.status === 'active' && (
            <p className="mt-1 text-[11px] text-gray-400">Working…</p>
          )}
        </div>
      </div>
      {childrenOf(node.id).map(child => renderNode(child, depth + 1))}
    </div>
  )

  return (
    <aside className="fixed inset-0 z-50 flex h-full w-full flex-col border-l border-gray-100 bg-[#fafafa] md:relative md:inset-auto md:z-auto md:w-[340px] md:shrink-0">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <Users size={16} className="text-gray-600" />
          <div>
            <p className="text-sm font-semibold text-gray-900">Agent Team</p>
            <p className="text-[11px] text-gray-500">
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
          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-white hover:text-gray-600"
          aria-label="Close panel"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2">
        {nodes.length === 0 && steps.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
            {loading ? (
              <>
                <Loader2 size={24} className="animate-spin text-gray-400" />
                <p className="mt-3 text-sm text-gray-500">Alex is coordinating your request…</p>
                {totalElapsed > 0 && (
                  <p className="mt-1 text-xs tabular-nums text-gray-400">{formatDuration(totalElapsed)}</p>
                )}
              </>
            ) : (
              <p className="text-sm text-gray-400">Agent activity will appear here</p>
            )}
          </div>
        ) : (
          <>
            {nodes.length > 0 && (
              <div className="mb-4">
                <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                  Orchestration
                </p>
                <div className="rounded-xl border border-gray-100 bg-white px-2 shadow-sm">
                  {(roots.length > 0 ? roots : nodes).map(n => renderNode(n))}
                </div>
              </div>
            )}

            {steps.length > 0 && (
              <div>
                <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                  Activity
                </p>
                <ul className="space-y-0 rounded-xl border border-gray-100 bg-white shadow-sm">
                  {steps.map(step => (
                    <li
                      key={step.id}
                      className="flex items-start justify-between gap-2 border-b border-gray-50 px-3 py-2.5 last:border-0"
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        {step.status === 'active' ? (
                          <Loader2 size={13} className="mt-0.5 shrink-0 animate-spin text-gray-500" />
                        ) : (
                          <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-green-600" />
                        )}
                        <span className={`text-xs leading-relaxed ${
                          step.status === 'active' ? 'text-gray-800' : 'text-gray-500'
                        }`}>
                          {step.label}
                        </span>
                      </div>
                      <span className={`shrink-0 text-[10px] tabular-nums ${
                        step.status === 'active' ? 'font-medium text-gray-600' : 'text-gray-400'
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
        <div className="border-t border-gray-100 px-4 py-3">
          <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
            <span className="flex items-center gap-2">
              <ChevronRight size={12} className="text-gray-400" />
              Work is moving through your AI team…
            </span>
            <span className="tabular-nums font-medium text-gray-600">{formatDuration(totalElapsed)}</span>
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
  const head = label.trim().split(/[·(:]/)[0]?.trim().toLowerCase() ?? ''
  if (!head) return null
  if (['reading', 'thinking', 'writing', 'handing', 'coordinating', 'done', 'suggest', 'plan', 'started', 'need'].includes(head)) {
    return null
  }
  return head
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
