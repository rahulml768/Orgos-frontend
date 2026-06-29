'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthToken } from '@/hooks/useAuthToken'
import { approvalsApi, type ApprovalReviewResult } from '@/lib/api/approvals.api'
import { chatApi, type WorkflowPlan } from '@/lib/api/chat.api'
import type { Approval } from '@/types'
import {
  ShieldCheck, CheckCircle2, XCircle, Clock,
  RefreshCw, Building2, Check, X, Loader2, Sparkles,
} from 'lucide-react'
import { PromptDialog } from '@/components/ui/PromptDialog'

const STATUS = {
  pending:  { label: 'Pending',  color: 'text-amber-600 bg-amber-50 border-amber-200',  icon: Clock },
  approved: { label: 'Approved', color: 'text-green-600 bg-green-50 border-green-200',  icon: CheckCircle2 },
  rejected: { label: 'Rejected', color: 'text-red-500 bg-red-50 border-red-200',        icon: XCircle },
} as const

type StatusKey = keyof typeof STATUS

const FILTERS: { label: string; value: string | undefined }[] = [
  { label: 'All', value: undefined },
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
]

export default function ApprovalsPage() {
  const { getToken, accessToken } = useAuthToken()
  const router = useRouter()
  const [approvals, setApprovals] = useState<Approval[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string | undefined>(undefined)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [replans, setReplans] = useState<Record<string, WorkflowPlan>>({})
  const [flash, setFlash] = useState<string | null>(null)
  const [rejectTarget, setRejectTarget] = useState<Approval | null>(null)

  const load = async (status?: string) => {
    setLoading(true)
    try {
      const token = await getToken()
      if (!token) return
      const data = await approvalsApi.getAll(token, status)
      setApprovals(data)
    } catch {
      setApprovals([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load(filter) }, [filter, accessToken])

  const review = async (
    approvalId: string,
    status: 'approved' | 'rejected',
    feedback?: string,
  ) => {
    setActionLoading(approvalId + status)
    setFlash(null)
    try {
      const token = await getToken()
      if (!token) return
      const result: ApprovalReviewResult = await approvalsApi.review(
        token, approvalId, status, feedback,
      )
      setApprovals(prev =>
        prev.map(a => a.id === approvalId ? { ...a, status } : a),
      )

      if (status === 'approved' && result.workflow_resumed) {
        setFlash('Approved — opening chat with live workflow progress.')
        const run = result.workflow_run as { id?: string; chat_session_id?: string } | undefined
        const runId = run?.id
          ?? (result.payload as { workflow_run_id?: string } | undefined)?.workflow_run_id
        const chatSessionId = run?.chat_session_id
        if (runId && chatSessionId) {
          router.push(`/chat/${chatSessionId}?workflow=${runId}`)
        } else if (runId) {
          router.push(`/chat?workflow=${runId}`)
        } else {
          router.push('/chat')
        }
      } else if (status === 'approved' && result.workflow_resume_error) {
        setFlash(`Approved, but resume had an issue: ${result.workflow_resume_error}`)
      } else if (status === 'rejected' && result.workflow_replan) {
        setReplans(prev => ({ ...prev, [approvalId]: result.workflow_replan as WorkflowPlan }))
        setFlash('Rejected — here is a revised plan from the team.')
      } else if (status === 'rejected') {
        setFlash('Rejected — the previous run was stopped.')
      }
    } finally {
      setActionLoading(null)
      setRejectTarget(null)
    }
  }

  const requestReject = (approval: Approval) => setRejectTarget(approval)

  const confirmReject = (feedback: string) => {
    if (!rejectTarget) return
    void review(rejectTarget.id, 'rejected', feedback || undefined)
  }

  const approveReplan = async (approvalId: string, plan: WorkflowPlan) => {
    setActionLoading(approvalId + 'replan')
    try {
      const token = await getToken()
      if (!token) return
      await chatApi.approveWorkflowPlan(token, {
        department_id: plan.department_id,
        plan: { ...plan, type: 'workflow_plan' },
      })
      setReplans(prev => {
        const next = { ...prev }
        delete next[approvalId]
        return next
      })
      setFlash('Revised plan started — check Chat for live progress.')
      router.push('/chat')
    } finally {
      setActionLoading(null)
    }
  }

  const pending = approvals.filter(a => a.status === 'pending').length
  const approved = approvals.filter(a => a.status === 'approved').length
  const rejected = approvals.filter(a => a.status === 'rejected').length

  return (
    <div className="min-h-full bg-gray-50">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Approvals</h1>
            <p className="mt-0.5 text-sm text-gray-500">
              Review gates from your AI team — no expiry; approve anytime to resume
            </p>
          </div>
        </div>

        <div className="mt-5 flex gap-4">
          {[
            { label: 'Pending', count: pending, color: 'text-amber-600' },
            { label: 'Approved', count: approved, color: 'text-green-600' },
            { label: 'Rejected', count: rejected, color: 'text-red-500' },
            { label: 'Total', count: approvals.length, color: 'text-gray-700' },
          ].map(s => (
            <div key={s.label} className="rounded-xl border border-gray-100 bg-white px-4 py-2.5 shadow-sm">
              <p className={`text-xl font-bold ${s.color}`}>{s.count}</p>
              <p className="text-xs text-gray-400">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="px-8 py-6">
        {flash && (
          <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
            {flash}
          </div>
        )}

        <div className="mb-5 flex gap-1.5">
          {FILTERS.map(f => (
            <button
              key={f.label}
              type="button"
              onClick={() => setFilter(f.value)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
                filter === f.value
                  ? 'bg-gray-900 text-white'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300 hover:text-gray-900'
              }`}
            >
              {f.label}
              {f.value === 'pending' && pending > 0 && (
                <span className="ml-1.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {pending}
                </span>
              )}
            </button>
          ))}
        </div>

        {Object.entries(replans).map(([aid, plan]) => (
          <ReplanCard
            key={aid}
            plan={plan}
            loading={actionLoading === aid + 'replan'}
            onApprove={() => void approveReplan(aid, plan)}
          />
        ))}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <RefreshCw size={20} className="animate-spin text-gray-600" />
          </div>
        ) : approvals.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="space-y-2">
            {approvals.map(approval => (
              <ApprovalCard
                key={approval.id}
                approval={approval}
                actionLoading={actionLoading}
                onApprove={id => void review(id, 'approved')}
                onReject={requestReject}
              />
            ))}
          </div>
        )}
      </div>

      <PromptDialog
        open={!!rejectTarget}
        title="Reject approval"
        description={
          rejectTarget
            ? `Tell the team what to change for "${rejectTarget.title}".`
            : undefined
        }
        placeholder="Optional feedback for the team…"
        confirmLabel="Reject"
        multiline
        loading={!!rejectTarget && actionLoading === rejectTarget.id + 'rejected'}
        onConfirm={confirmReject}
        onCancel={() => setRejectTarget(null)}
      />
    </div>
  )
}

function ReplanCard({
  plan,
  loading,
  onApprove,
}: {
  plan: WorkflowPlan
  loading: boolean
  onApprove: () => void
}) {
  return (
    <div className="mb-4 rounded-xl border border-violet-200 bg-gradient-to-b from-violet-50/80 to-white p-4 shadow-sm">
      <div className="mb-2 flex items-center gap-2">
        <Sparkles size={16} className="text-violet-600" />
        <p className="text-sm font-semibold text-gray-900">Revised plan from the team</p>
      </div>
      <p className="mb-1 text-[13px] font-medium text-gray-800">{plan.name}</p>
      {plan.description && (
        <p className="mb-3 text-[12px] text-gray-600">{plan.description}</p>
      )}
      {(plan.phases?.length ?? 0) > 0 && (
        <div className="mb-3 space-y-1">
          {plan.phases!.map((ph, i) => (
            <p key={ph.id} className="text-[11px] text-gray-600">
              {i + 1}. {ph.name}
            </p>
          ))}
        </div>
      )}
      <button
        type="button"
        disabled={loading}
        onClick={onApprove}
        className="flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-[12px] font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
      >
        {loading ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
        Start revised plan
      </button>
    </div>
  )
}

function ApprovalCard({
  approval,
  actionLoading,
  onApprove,
  onReject,
}: {
  approval: Approval
  actionLoading: string | null
  onApprove: (id: string) => void
  onReject: (approval: Approval) => void
}) {
  const cfg = STATUS[approval.status as StatusKey] ?? STATUS.pending
  const Icon = cfg.icon
  const isPending = approval.status === 'pending'
  const isWorkflowGate = approval.type === 'workflow_gate'

  return (
    <div className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white px-5 py-4 shadow-sm transition hover:border-gray-200">
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${cfg.color}`}>
        <Icon size={15} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="truncate text-sm font-semibold text-gray-900">{approval.title}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[11px] text-gray-400">
          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-gray-500">
            {approval.type}
          </span>
          {isWorkflowGate && isPending && (
            <span className="text-amber-700">Pauses workflow until you decide</span>
          )}
          {approval.department_name && (
            <span className="flex items-center gap-1"><Building2 size={10} />{approval.department_name}</span>
          )}
          {approval.created_by && <span>by {approval.created_by}</span>}
          <span>{new Date(approval.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {isPending ? (
          <>
            <button
              type="button"
              disabled={!!actionLoading}
              onClick={() => onReject(approval)}
              className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-[12px] font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
            >
              <X size={12} /> Reject
            </button>
            <button
              type="button"
              disabled={!!actionLoading}
              onClick={() => onApprove(approval.id)}
              className="flex items-center gap-1.5 rounded-lg border border-green-200 bg-green-50 px-3 py-1.5 text-[12px] font-semibold text-green-600 transition hover:bg-green-100 disabled:opacity-50"
            >
              <Check size={12} /> Approve
            </button>
          </>
        ) : (
          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.color}`}>
            {cfg.label}
          </span>
        )}
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50">
        <ShieldCheck size={24} className="text-green-500" />
      </div>
      <p className="text-sm font-semibold text-gray-700">All clear</p>
      <p className="mt-1 text-xs text-gray-400">No approvals pending. Your AI departments are running smoothly.</p>
    </div>
  )
}
