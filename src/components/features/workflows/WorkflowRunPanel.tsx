'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2, ListChecks, Loader2, X, XCircle } from 'lucide-react'
import type { WorkflowPhase, WorkflowStarted } from '@/lib/api/chat.api'
import { workflowsApi } from '@/lib/api/workflows.api'
import { approvalsApi } from '@/lib/api/approvals.api'
import { useAuthToken } from '@/hooks/useAuthToken'
import { PromptDialog } from '@/components/ui/PromptDialog'

function stepStatusIcon(status: string) {
  if (status === 'done') return <CheckCircle2 size={12} className="text-[#22C55E]" />
  if (status === 'waiting') return <span className="text-[10px] text-[#D97706]">⏸</span>
  if (status === 'failed') return <XCircle size={12} className="text-[#EF4444]" />
  return <span className="flex h-3 w-3 items-center justify-center rounded-full border-2 border-[#E8E8EC]" />
}

function phaseStatusIcon(status: string) {
  if (status === 'done') return <CheckCircle2 size={14} className="text-[#22C55E]" />
  if (status === 'running') return <Loader2 size={14} className="animate-spin text-[#8B5CF6]" />
  if (status === 'waiting') return <span className="text-xs text-[#D97706]">⏸</span>
  if (status === 'failed') return <XCircle size={14} className="text-[#EF4444]" />
  return <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-[#E8E8EC]" />
}

function phaseRing(status: string) {
  if (status === 'done') return 'border-[#BBF7D0] bg-[#F0FDF4]'
  if (status === 'running') return 'border-[#DDD6FE] bg-[#FAF9FF] shadow-[0_1px_4px_rgba(139,92,246,.08)]'
  if (status === 'waiting') return 'border-[#FDE68A] bg-[#FFFBEB]'
  if (status === 'failed') return 'border-[#FECACA] bg-[#FEF2F2]'
  return 'border-[#E8E8EC] bg-white'
}

function PhasesList({ phases }: { phases: WorkflowPhase[] }) {
  const sorted = [...phases].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  return (
    <div className="space-y-2">
      {sorted.map((phase, pidx) => (
        // Phase ids can recur non-contiguously — combine with order for a unique key.
        <div key={`${phase.id}-${phase.order ?? pidx}`} className={`rounded-[12px] border px-3.5 py-3 transition-colors ${phaseRing(phase.status)}`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[#72727E] shadow-sm">
              {pidx + 1}
            </span>
            {phaseStatusIcon(phase.status)}
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold text-[#0D0D0D]">{phase.name}</p>
              {phase.status === 'running' && (
                <p className="text-[10px] font-medium text-[#8B5CF6]">In progress…</p>
              )}
            </div>
          </div>
          {(phase.steps?.length ?? 0) > 0 && (
            <div className="mt-2.5 space-y-1.5 border-t border-black/5 pt-2.5 pl-8">
              {phase.steps!.map((step, sidx) => (
                <div key={step.id ?? `s-${sidx}`} className="flex items-start gap-2">
                  <span className="mt-0.5 shrink-0">
                    {stepStatusIcon(step.status ?? 'pending')}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#374151]">
                      {step.kind === 'approval'
                        ? step.title ?? 'Your approval'
                        : step.agent_name ?? step.role?.replace(/_/g, ' ')}
                    </p>
                    {(step.task_preview || step.summary) && (
                      <p className="truncate text-[10px] text-[#9CA3AF]">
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
  const [approvalBusy, setApprovalBusy] = useState<'approved' | 'rejected' | null>(null)
  const [approvalError, setApprovalError] = useState<string | null>(null)
  const [showRejectDialog, setShowRejectDialog] = useState(false)
  // Latest live value, so polling can merge without a functional setState (which
  // must stay pure — calling onUpdate inside it would setState the parent mid-render).
  const liveRef = useRef(started)

  useEffect(() => {
    setLive(started)
    liveRef.current = started
  }, [started])

  const refresh = useCallback(async () => {
    const runId = liveRef.current.run_id
    if (!runId) return
    const token = await getToken()
    if (!token) return
    try {
      const run = await workflowsApi.getRun(token, runId)
      const base = liveRef.current
      const next: WorkflowStarted = {
        ...base,
        status: run.status,
        progress: run.progress ?? base.progress,
        phases: run.phases ?? base.phases,
        waiting_approval: run.status === 'waiting_approval',
        pending_approval_id: run.pending_approval_id,
      }
      liveRef.current = next
      setLive(next)
      onUpdate?.(next)   // async context, not during render — safe
      setAudit(run.audit_trail ?? [])
    } catch {
      // keep last state
    }
  }, [getToken, onUpdate])

  const reviewApproval = async (status: 'approved' | 'rejected', feedback?: string) => {
    const approvalId = live.pending_approval_id
    if (!approvalId) return
    setApprovalBusy(status)
    setApprovalError(null)
    try {
      const token = await getToken()
      if (!token) return
      await approvalsApi.review(token, approvalId, status, feedback)
      await refresh()
      setShowRejectDialog(false)
    } catch {
      setApprovalError(
        status === 'approved'
          ? "Couldn't approve — try again."
          : "Couldn't send rejection — try again.",
      )
    } finally {
      setApprovalBusy(null)
    }
  }

  useEffect(() => {
    const runId = started.run_id
    if (!runId) return
    const terminal = new Set(['completed', 'failed', 'cancelled'])
    if (terminal.has(started.status)) return

    let cancelled = false
    const poll = async () => {
      if (cancelled) return
      await refresh()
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
    <aside className="fixed inset-0 z-50 flex h-full w-full flex-col border-l border-[#EBEBED] bg-[#FAFAFA] md:relative md:inset-auto md:z-auto md:w-[340px] md:shrink-0">
      <div className="flex shrink-0 items-center justify-between border-b border-[#EBEBED] bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#F5F3FF]">
            <ListChecks size={15} className="text-[#8B5CF6]" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-[#0D0D0D]">{live.workflow_name}</p>
            <p className="truncate text-[11px] text-[#9CA3AF]">
              {isDone ? 'Complete' : isFailed ? 'Stopped' : phaseLabel}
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
        {!isDone && !isFailed && (
          <div className="mb-3 flex items-center gap-2 rounded-[10px] border border-[#DDD6FE] bg-[#FAF9FF] px-3 py-2.5">
            <Loader2 size={14} className="animate-spin text-[#8B5CF6]" />
            <p className="text-[12px] font-medium text-[#6D28D9]">Workflow running…</p>
          </div>
        )}

        {isDone && (
          <div className="mb-3 flex items-center gap-2 rounded-[10px] border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2.5">
            <CheckCircle2 size={14} className="text-[#22C55E]" />
            <p className="text-[12px] font-medium text-[#15803D]">Workflow complete</p>
          </div>
        )}

        {isFailed && (
          <div className="mb-3 flex items-center gap-2 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5">
            <XCircle size={14} className="text-[#EF4444]" />
            <p className="text-[12px] font-medium text-[#B91C1C]">Workflow stopped</p>
          </div>
        )}

        {(live.phases?.length ?? 0) > 0 ? (
          <PhasesList phases={live.phases!} />
        ) : (
          <p className="text-[13px] text-[#9CA3AF]">Loading progress…</p>
        )}

        {live.waiting_approval && !isDone && (
          <div className="mt-3 rounded-[10px] border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5">
            <p className="text-[11px] font-medium text-[#92400E]">
              {live.pending_approval_id
                ? 'Approval needed to continue.'
                : 'Waiting for approval — refreshing…'}
            </p>
            {live.pending_approval_id && (
              <div className="mt-2 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => void reviewApproval('approved')}
                  disabled={approvalBusy !== null}
                  className="flex h-7 flex-1 items-center justify-center rounded-[7px] bg-[#0D0D0D] text-[11.5px] font-semibold text-white transition hover:bg-[#262626] disabled:opacity-50"
                >
                  {approvalBusy === 'approved' ? <Loader2 size={12} className="animate-spin" /> : 'Approve'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowRejectDialog(true)}
                  disabled={approvalBusy !== null}
                  className="flex h-7 flex-1 items-center justify-center rounded-[7px] border border-[#E8E8EC] bg-white text-[11.5px] font-semibold text-[#6B7280] transition hover:bg-[#F8F8FA] disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            )}
            {approvalError && (
              <p className="mt-1.5 text-[10.5px] text-[#B91C1C]">{approvalError}</p>
            )}
          </div>
        )}

        {audit.length > 0 && (
          <div className="mt-4 border-t border-[#EBEBED] pt-3">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
              Action trail
            </p>
            <ul className="max-h-40 space-y-1.5 overflow-y-auto">
              {[...audit].reverse().slice(0, 10).map(entry => (
                <li key={entry.id} className="text-[10px] leading-snug text-[#6B7280]">
                  <span className="font-medium text-[#9CA3AF]">
                    {entry.action_type.replace(/_/g, ' ')}
                  </span>
                  {' — '}{entry.summary}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <PromptDialog
        open={showRejectDialog}
        title="Reject approval"
        description="Optional feedback for the team on what to change."
        placeholder="What should change?"
        confirmLabel="Reject"
        multiline
        loading={approvalBusy === 'rejected'}
        onConfirm={feedback => void reviewApproval('rejected', feedback || undefined)}
        onCancel={() => setShowRejectDialog(false)}
      />
    </aside>
  )
}
