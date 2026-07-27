'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2, ListChecks, Loader2, X, XCircle } from 'lucide-react'
import type { WorkflowPhase, WorkflowPlanStep, WorkflowStarted } from '@/lib/api/chat.api'
import { workflowsApi, type WorkflowReviewItem } from '@/lib/api/workflows.api'
import { approvalsApi } from '@/lib/api/approvals.api'
import { useAuthToken } from '@/hooks/useAuthToken'
import { PromptDialog } from '@/components/ui/PromptDialog'
import { MarkdownText } from '@/components/ui/MarkdownText'
import { agentAvatar } from '@/lib/agentAvatars'

function formatDuration(ms: number) {
  if (ms < 1000) return `${Math.max(0, Math.round(ms))}ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`
  const m = Math.floor(ms / 60_000)
  const s = ((ms % 60_000) / 1000).toFixed(0)
  return `${m}m ${s}s`
}

function useLiveClock(active: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [active])
  return now
}

function stepElapsedMs(step: WorkflowPlanStep, now: number): number | null {
  if (step.duration_ms != null && (step.status === 'done' || step.status === 'failed')) {
    return step.duration_ms
  }
  if ((step.status === 'running' || step.status === 'waiting') && step.started_at) {
    const t = Date.parse(step.started_at)
    if (!Number.isNaN(t)) return Math.max(0, now - t)
  }
  return null
}

function stepStatusIcon(status: string) {
  if (status === 'done') return <CheckCircle2 size={12} className="text-[#22C55E]" />
  if (status === 'running') return <Loader2 size={12} className="animate-spin text-[#8B5CF6]" />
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

// A single produced deliverable, shown at the approval gate so the founder reads
// the actual work (post copy, report) before approving - not just the gate title.
function ReviewCard({ item }: { item: WorkflowReviewItem }) {
  const [open, setOpen] = useState(false)
  const [imgOk, setImgOk] = useState(true)
  const src = agentAvatar(item.agent ?? null, item.role ?? null)
  const label = item.agent || (item.role ?? '').replace(/_/g, ' ') || 'Team'
  const initials = label.slice(0, 2).toUpperCase()
  const isLong = item.output.length > 300

  return (
    <div className="rounded-[10px] border border-[#EBEBED] bg-white px-3 py-2.5">
      <div className="mb-1.5 flex items-center gap-2">
        {src && imgOk ? (
          <img
            src={src}
            alt=""
            className="h-6 w-6 shrink-0 rounded-full object-cover"
            onError={() => setImgOk(false)}
          />
        ) : (
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[9px] font-semibold text-[#6366F1]">
            {initials}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold capitalize text-[#374151]">{label}</p>
          {item.title && <p className="truncate text-[10px] text-[#9CA3AF]">{item.title}</p>}
        </div>
      </div>
      <div
        className={`overflow-hidden text-[11.5px] leading-relaxed text-[#4B5563] ${
          !open && isLong ? 'max-h-28' : ''
        }`}
      >
        <MarkdownText content={item.output} />
      </div>
      {isLong && (
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          className="mt-1 text-[10.5px] font-semibold text-[#8B5CF6] hover:underline"
        >
          {open ? 'Show less' : 'Show full'}
        </button>
      )}
    </div>
  )
}

function PhasesList({ phases, now }: { phases: WorkflowPhase[]; now: number }) {
  const sorted = [...phases].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  return (
    <div className="space-y-2">
      {sorted.map((phase, pidx) => {
        const working = (phase.steps ?? [])
          .filter(s => s.status === 'running' && s.kind !== 'approval')
          .map(s => s.agent_name ?? s.role?.replace(/_/g, ' '))
          .filter(Boolean)
        return (
        // Phase ids can recur non-contiguously - combine with order for a unique key.
        <div key={`${phase.id}-${phase.order ?? pidx}`} className={`rounded-[12px] border px-3.5 py-3 transition-colors ${phaseRing(phase.status)}`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[#72727E] shadow-sm">
              {pidx + 1}
            </span>
            {phaseStatusIcon(phase.status)}
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold text-[#0D0D0D]">{phase.name}</p>
              {phase.status === 'running' && (
                <p className="text-[10px] font-medium text-[#8B5CF6]">
                  {working.length > 0 ? `${working.join(', ')} working…` : 'In progress…'}
                </p>
              )}
            </div>
          </div>
          {(phase.steps?.length ?? 0) > 0 && (
            <div className="mt-2.5 space-y-1.5 border-t border-black/5 pt-2.5 pl-8">
              {phase.steps!.map((step, sidx) => {
                const elapsed = stepElapsedMs(step, now)
                return (
                <div key={step.id ?? `s-${sidx}`} className="flex items-start gap-2">
                  <span className="mt-0.5 shrink-0">
                    {stepStatusIcon(step.status ?? 'pending')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] font-medium text-[#374151]">
                        {step.kind === 'approval'
                          ? step.title ?? 'Your approval'
                          : step.agent_name ?? step.role?.replace(/_/g, ' ')}
                      </p>
                      {elapsed != null && (
                        <span className={`shrink-0 text-[10px] tabular-nums ${
                          step.status === 'running' || step.status === 'waiting'
                            ? 'font-medium text-[#72727E]'
                            : 'text-[#C4C4CC]'
                        }`}>
                          {formatDuration(elapsed)}
                        </span>
                      )}
                    </div>
                    {step.status === 'running' && step.kind !== 'approval' && (
                      <p className="text-[10px] text-[#8B5CF6]">Working…</p>
                    )}
                    {step.status === 'waiting' && step.kind === 'approval' && (
                      <p className="text-[10px] text-[#D97706]">Waiting for you</p>
                    )}
                    {(step.task_preview || step.summary) && (
                      <p className="truncate text-[10px] text-[#9CA3AF]">
                        {step.summary ?? step.task_preview}
                      </p>
                    )}
                  </div>
                </div>
                )
              })}
            </div>
          )}
        </div>
        )
      })}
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
  // must stay pure - calling onUpdate inside it would setState the parent mid-render).
  const liveRef = useRef(started)
  // Poll sequence guard - a slow response must not overwrite a newer one
  // (e.g. the pre-approve snapshot landing after the post-approve refresh).
  const pollSeqRef = useRef(0)

  useEffect(() => {
    // Parent often re-passes a payload persisted at start time (no approval id,
    // stale phases) - merge instead of replace so polling gains aren't lost.
    const prev = liveRef.current
    const next: WorkflowStarted = prev.run_id === started.run_id
      ? {
          ...prev,
          ...started,
          progress: started.progress ?? prev.progress,
          phases: started.phases ?? prev.phases,
          pending_approval_id: started.pending_approval_id ?? prev.pending_approval_id,
          pending_review: started.pending_review ?? prev.pending_review,
        }
      : started
    liveRef.current = next
    setLive(next)
  }, [started])

  const refresh = useCallback(async () => {
    const runId = liveRef.current.run_id
    if (!runId) return
    const token = await getToken()
    if (!token) return
    const seq = ++pollSeqRef.current
    try {
      const run = await workflowsApi.getRun(token, runId)
      if (seq !== pollSeqRef.current) return  // a newer refresh already landed
      const base = liveRef.current
      const stillWaiting = run.status === 'waiting_approval'
      const next: WorkflowStarted = {
        ...base,
        status: run.status,
        progress: run.progress ?? base.progress,
        phases: run.phases ?? base.phases,
        waiting_approval: stillWaiting,
        // Keep the known id if one response omits it while the gate is still open.
        pending_approval_id: run.pending_approval_id
          ?? (stillWaiting ? base.pending_approval_id : undefined),
        // Same for the produced work - keep showing it while the gate is open.
        pending_review: stillWaiting
          ? (run.pending_review ?? base.pending_review)
          : undefined,
      }
      liveRef.current = next
      setLive(next)
      onUpdate?.(next)   // async context, not during render - safe
      setAudit(run.audit_trail ?? [])
    } catch {
      // keep last state
    }
  }, [getToken, onUpdate])

  const reviewApproval = async (status: 'approved' | 'rejected', feedback?: string) => {
    setApprovalBusy(status)
    setApprovalError(null)
    try {
      const token = await getToken()
      if (!token) return
      // The id may not have reached the panel yet - resolve it from the run itself.
      let approvalId = liveRef.current.pending_approval_id
      if (!approvalId && liveRef.current.run_id) {
        const run = await workflowsApi.getRun(token, liveRef.current.run_id)
        approvalId = run.pending_approval_id
      }
      if (!approvalId) {
        setApprovalError('Approval not ready yet - try again in a moment.')
        return
      }
      await approvalsApi.review(token, approvalId, status, feedback)
      await refresh()
      setShowRejectDialog(false)
    } catch {
      setApprovalError(
        status === 'approved'
          ? "Couldn't approve - try again."
          : "Couldn't send rejection - try again.",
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
  const isActive = !isDone && !isFailed
  const now = useLiveClock(isActive)

  // Total elapsed = earliest step start → now (or sum of durations once finished).
  const allSteps = (live.phases ?? []).flatMap(p => p.steps ?? [])
  const startTimes = allSteps
    .map(s => (s.started_at ? Date.parse(s.started_at) : Number.NaN))
    .filter(t => !Number.isNaN(t))
  const runStartedAt = startTimes.length > 0 ? Math.min(...startTimes) : null
  const totalElapsed = runStartedAt != null && isActive ? Math.max(0, now - runStartedAt) : null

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
        {isActive && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-[10px] border border-[#DDD6FE] bg-[#FAF9FF] px-3 py-2.5">
            <span className="flex items-center gap-2">
              <Loader2 size={14} className="animate-spin text-[#8B5CF6]" />
              <p className="text-[12px] font-medium text-[#6D28D9]">
                {live.status === 'waiting_approval' ? 'Waiting on your review' : 'Workflow running…'}
              </p>
            </span>
            {totalElapsed != null && (
              <span className="shrink-0 text-[11px] font-medium tabular-nums text-[#8B5CF6]">
                {formatDuration(totalElapsed)}
              </span>
            )}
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
          <PhasesList phases={live.phases!} now={now} />
        ) : (
          <p className="text-[13px] text-[#9CA3AF]">Loading progress…</p>
        )}

        {live.waiting_approval && !isDone && !isFailed && (live.pending_review?.length ?? 0) > 0 && (
          <div className="mt-3">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
              Review what the team made
            </p>
            <div className="space-y-2">
              {live.pending_review!.map((item, i) => (
                <ReviewCard key={item.step_id ?? i} item={item} />
              ))}
            </div>
          </div>
        )}

        {live.waiting_approval && !isDone && !isFailed && (
          <div className="mt-3 rounded-[10px] border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5">
            <p className="text-[11px] font-medium text-[#92400E]">Approval needed to continue.</p>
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
                  {' - '}{entry.summary}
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
