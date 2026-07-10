'use client'

import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, ListChecks, Loader2, X, XCircle } from 'lucide-react'
import type { WorkflowPhase, WorkflowStarted } from '@/lib/api/chat.api'
import { workflowsApi } from '@/lib/api/workflows.api'
import { useAuthToken } from '@/hooks/useAuthToken'

function stepStatusIcon(status: string) {
  if (status === 'done') return <CheckCircle2 size={12} className="text-green-600" />
  if (status === 'waiting') return <span className="text-amber-600 text-[10px]">⏸</span>
  if (status === 'failed') return <XCircle size={12} className="text-red-500" />
  return <span className="flex h-3 w-3 items-center justify-center rounded-full border-2 border-neutral-300" />
}

function phaseStatusIcon(status: string) {
  if (status === 'done') return <CheckCircle2 size={14} className="text-green-600" />
  if (status === 'running') return <Loader2 size={14} className="animate-spin text-violet-600" />
  if (status === 'waiting') return <span className="text-amber-600 text-xs">⏸</span>
  if (status === 'failed') return <XCircle size={14} className="text-red-500" />
  return <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-neutral-300" />
}

function phaseRing(status: string) {
  if (status === 'done') return 'border-green-300 bg-green-50'
  if (status === 'running') return 'border-violet-400 bg-violet-50'
  if (status === 'waiting') return 'border-amber-300 bg-amber-50'
  if (status === 'failed') return 'border-red-300 bg-red-50'
  return 'border-neutral-200 bg-white'
}

function PhasesList({ phases }: { phases: WorkflowPhase[] }) {
  const sorted = [...phases].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  return (
    <div className="space-y-2">
      {sorted.map((phase, pidx) => (
        // Phase ids can recur non-contiguously — combine with order for a unique key.
        <div key={`${phase.id}-${phase.order ?? pidx}`} className={`rounded-lg border px-3 py-2.5 ${phaseRing(phase.status)}`}>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-neutral-500 shadow-sm">
              {pidx + 1}
            </span>
            {phaseStatusIcon(phase.status)}
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold text-neutral-900">{phase.name}</p>
              {phase.status === 'running' && (
                <p className="text-[10px] text-violet-600">In progress…</p>
              )}
            </div>
          </div>
          {(phase.steps?.length ?? 0) > 0 && (
            <div className="mt-2 space-y-1 border-t border-neutral-100/80 pt-2 pl-8">
              {phase.steps!.map((step, sidx) => (
                <div key={step.id ?? `s-${sidx}`} className="flex items-start gap-2">
                  <span className="mt-0.5 shrink-0">
                    {stepStatusIcon(step.status ?? 'pending')}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-neutral-800">
                      {step.kind === 'approval'
                        ? step.title ?? 'Your approval'
                        : step.agent_name ?? step.role?.replace(/_/g, ' ')}
                    </p>
                    {(step.task_preview || step.summary) && (
                      <p className="truncate text-[10px] text-neutral-500">
                        {step.summary ?? step.task_preview}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

type Props = {
  started: WorkflowStarted
  onClose: () => void
  onUpdate?: (run: WorkflowStarted) => void
}

export default function WorkflowRunPanel({ started, onClose, onUpdate }: Props) {
  const { getToken } = useAuthToken()
  const [live, setLive] = useState(started)
  const [audit, setAudit] = useState<import('@/lib/api/workflows.api').AuditEntry[]>([])
  // Latest live value, so polling can merge without a functional setState (which
  // must stay pure — calling onUpdate inside it would setState the parent mid-render).
  const liveRef = useRef(started)

  useEffect(() => {
    setLive(started)
    liveRef.current = started
  }, [started])

  useEffect(() => {
    const runId = started.run_id
    if (!runId) return
    const terminal = new Set(['completed', 'failed', 'cancelled'])
    if (terminal.has(started.status)) return

    let cancelled = false
    const poll = async () => {
      const token = await getToken()
      if (!token || cancelled) return
      try {
        const run = await workflowsApi.getRun(token, runId)
        if (cancelled) return
        const base = liveRef.current
        const next: WorkflowStarted = {
          ...base,
          status: run.status,
          progress: run.progress ?? base.progress,
          phases: run.phases ?? base.phases,
          waiting_approval: run.status === 'waiting_approval',
        }
        liveRef.current = next
        setLive(next)
        onUpdate?.(next)   // async context, not during render — safe
        setAudit(run.audit_trail ?? [])
      } catch {
        // keep last state
      }
    }

    void poll()
    const id = window.setInterval(() => void poll(), 2500)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [started.run_id, started.status, getToken, onUpdate])

  const progress = live.progress
  const phaseLabel = progress?.current_phase_name
    ?? (progress?.completed_phases != null && progress?.total_phases
      ? `Phase ${progress.completed_phases}/${progress.total_phases}`
      : progress?.total_steps
        ? `${progress.completed_steps ?? 0}/${progress.total_steps} steps`
        : live.status.replace(/_/g, ' '))

  const isDone = live.status === 'completed'
  const isFailed = live.status === 'failed' || live.status === 'cancelled'

  return (
    <aside className="fixed inset-0 z-50 flex h-full w-full flex-col border-l border-gray-100 bg-[#fafafa] md:relative md:inset-auto md:z-auto md:w-[340px] md:shrink-0">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <ListChecks size={16} className="shrink-0 text-violet-600" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900">{live.workflow_name}</p>
            <p className="text-[11px] text-gray-500">
              {isDone ? 'Complete' : isFailed ? 'Stopped' : phaseLabel}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-lg p-1.5 text-gray-400 transition hover:bg-white hover:text-gray-600"
          aria-label="Close panel"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {!isDone && !isFailed && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2">
            <Loader2 size={14} className="animate-spin text-violet-600" />
            <p className="text-[12px] font-medium text-violet-800">Workflow running…</p>
          </div>
        )}

        {(live.phases?.length ?? 0) > 0 ? (
          <PhasesList phases={live.phases!} />
        ) : (
          <p className="text-sm text-gray-500">Loading progress…</p>
        )}

        {live.waiting_approval && !isDone && (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
            Waiting for your approval — check Approvals to continue.
          </p>
        )}

        {audit.length > 0 && (
          <div className="mt-4 border-t border-gray-200 pt-3">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
              Action trail
            </p>
            <ul className="max-h-40 space-y-1 overflow-y-auto">
              {[...audit].reverse().slice(0, 10).map(entry => (
                <li key={entry.id} className="text-[10px] leading-snug text-gray-600">
                  <span className="font-medium text-gray-500">
                    {entry.action_type.replace(/_/g, ' ')}
                  </span>
                  {' — '}{entry.summary}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </aside>
  )
}
