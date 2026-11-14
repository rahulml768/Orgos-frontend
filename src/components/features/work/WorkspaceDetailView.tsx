'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { ActionTaken } from '@/lib/api/chat.api'
import { useAuthToken } from '@/hooks/useAuthToken'
import { WorkComments } from './WorkComments'
import { approvalsApi } from '@/lib/api/approvals.api'
import { workApi, type WorkspaceDetail } from '@/lib/api/work.api'
import { tasksApi } from '@/lib/api/tasks.api'
import { departmentsApi, type DepartmentManager } from '@/lib/api/departments.api'
import { clearPageCache } from '@/lib/pageCache'
import { ROUTES } from '@/lib/constants'
import { scrollPage } from '@/components/layout/responsive'
import { MarkdownText } from '@/components/ui/MarkdownText'
import { stripDsmlMarkup } from '@/lib/stripDsml'
import {
  WebinarDeliverablePreview,
  buildWebinarPreviewFromTask,
} from '@/components/features/chat/WebinarDeliverablePreview'
import {
  SocialPostPreview,
  buildSocialPreviewFromTask,
  TeamNotesCollapsible,
} from '@/components/features/chat/SocialPostPreview'
import {
  CommunityInbox,
  buildCommunityInboxFromTask,
} from '@/components/features/chat/CommunityInbox'
import {
  BestTimes,
  buildBestTimesFromTask,
} from '@/components/features/chat/BestTimes'
import {
  EvergreenRecycle,
  buildEvergreenFromTask,
} from '@/components/features/chat/EvergreenRecycle'
import { useAuthStore } from '@/stores/auth.store'
import { canAccessAlex } from '@/lib/auth/permissions'
import {
  SocialCampaignApprovalCard,
  isSocialCampaignApproval,
  type CampaignPostEdit,
} from '@/components/features/approvals/SocialCampaignApprovalCard'
import {
  AdsCampaignApprovalCard,
  isAdsCampaignApproval,
  adsEditsToPayload,
  type AdsCampaignEdit,
} from '@/components/features/approvals/AdsCampaignApprovalCard'
import {
  ArrowLeft, CheckCircle2, History, Loader2, MessageSquare, ShieldCheck, Sparkles, XCircle,
} from 'lucide-react'

function fmtDecidedAt(iso?: string | null) {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleString('en-IN', {
    day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  })
}

export function WorkspaceDetailView({
  workspace,
  onRefresh,
}: {
  workspace: WorkspaceDetail
  onRefresh: () => void
}) {
  const router = useRouter()
  const { getToken } = useAuthToken()
  const activeWorkspace = useAuthStore(s => s.activeWorkspace)
  const workspaceAccess = useAuthStore(s => s.workspaceAccess)
  const alexAllowed = canAccessAlex(workspaceAccess)
  const [approvalBusy, setApprovalBusy] = useState<string | null>(null)
  const [editedInputs, setEditedInputs] = useState<Record<string, Record<string, string>>>({})
  const [managers, setManagers] = useState<DepartmentManager[]>([])
  const [taskBusy, setTaskBusy] = useState(false)
  const [completionNote, setCompletionNote] = useState(workspace.output?.note ?? '')
  const [estimateMinutes, setEstimateMinutes] = useState(
    workspace.estimated_minutes != null ? String(workspace.estimated_minutes) : '',
  )
  const [assisting, setAssisting] = useState(false)
  const [reassigning, setReassigning] = useState(false)

  const isHumanTask = Boolean(workspace.workflow_run_id) && workspace.status !== 'done'
  const isFullAccess = Boolean(workspaceAccess?.is_full_access)

  useEffect(() => {
    if (!isHumanTask || !workspace.department_id) return
    let cancelled = false
    ;(async () => {
      const token = await getToken()
      if (!token) return
      const depts = await departmentsApi.list(token)
      if (cancelled) return
      const dept = depts.find(d => d.id === workspace.department_id)
      setManagers(dept?.managers ?? [])
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHumanTask, workspace.department_id])

  const assignedName = managers.find(m => m.user_id === workspace.assigned_to)?.name
    ?? workspace.assigned_to

  const assignHumanTask = async (userId: string) => {
    setTaskBusy(true)
    try {
      const token = await getToken()
      if (!token) return
      await tasksApi.update(token, workspace.id, { assigned_to: userId })
      onRefresh()
    } finally {
      setTaskBusy(false)
    }
  }

  const completeHumanTask = async () => {
    setTaskBusy(true)
    try {
      const token = await getToken()
      if (!token) return
      await tasksApi.update(token, workspace.id, {
        status: 'completed',
        output: { note: completionNote },
      })
      onRefresh()
    } finally {
      setTaskBusy(false)
    }
  }

  const saveEstimate = async () => {
    const minutes = parseInt(estimateMinutes, 10)
    if (!Number.isFinite(minutes) || minutes <= 0) return
    const token = await getToken()
    if (!token) return
    await tasksApi.update(token, workspace.id, { estimated_minutes: minutes })
    onRefresh()
  }

  const requestAssist = async () => {
    setAssisting(true)
    try {
      const token = await getToken()
      if (!token) return
      const { draft } = await tasksApi.assist(token, workspace.id)
      setCompletionNote(draft)
    } finally {
      setAssisting(false)
    }
  }

  const deliverable = workspace.output?.deliverable
    ? stripDsmlMarkup(workspace.output.deliverable)
    : undefined
  const socialPreview = buildSocialPreviewFromTask(
    workspace.output,
    activeWorkspace?.name ?? 'Agentra',
  )
  // When the work IS a post, the post is the page: it comes first and the page is a little wider for it.
  const postFirst = !!socialPreview
  const originalRequest = workspace.description ? (
    <details className="rounded-xl border border-gray-100 bg-white open:shadow-sm">
      <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-gray-700">
        Original request
      </summary>
      <div className="border-t border-gray-100 px-4 py-3 text-sm text-gray-600">
        {workspace.description}
      </div>
    </details>
  ) : null
  const communityInbox = buildCommunityInboxFromTask(workspace.output)
  const bestTimes = buildBestTimesFromTask(workspace.output)
  const evergreen = buildEvergreenFromTask(workspace.output)
  const webinarPreview = buildWebinarPreviewFromTask({
    ...workspace.output,
    description: workspace.description || workspace.title,
  })
  const delegations = workspace.output?.delegations ?? []
  const chatId = workspace.chat_session_id
  // Coming back to a workspace after the call was made should still show the call:
  // who decided, when, and why - newest first.
  const decidedApprovals = (workspace.approvals ?? [])
    .filter(a => a.status === 'approved' || a.status === 'rejected')
    .sort((a, b) =>
      new Date(b.reviewed_at ?? b.created_at).getTime()
      - new Date(a.reviewed_at ?? a.created_at).getTime())

  const reviewApproval = async (
    approvalId: string,
    status: 'approved' | 'rejected',
    editsOverride?: Record<string, unknown>,
  ) => {
    setApprovalBusy(approvalId)
    try {
      const token = await getToken()
      if (!token) return
      const edits = editsOverride ?? editedInputs[approvalId]
      await approvalsApi.review(token, approvalId, status, undefined, edits)
      // The Work list + Dashboard cache the now-changed approval/task state.
      clearPageCache('work:')
      clearPageCache('dashboard:')
      onRefresh()
    } finally {
      setApprovalBusy(null)
    }
  }

  const approveCampaign = (approvalId: string, posts: CampaignPostEdit[]) => {
    void reviewApproval(approvalId, 'approved', { posts })
  }

  const approveAdsCampaign = (approvalId: string, edit: AdsCampaignEdit) => {
    void reviewApproval(approvalId, 'approved', adsEditsToPayload(edit))
  }

  const completeWorkspace = async () => {
    const token = await getToken()
    if (!token) return
    await workApi.complete(token, workspace.id)
    clearPageCache('work:')
    clearPageCache('dashboard:')
    onRefresh()
  }

  return (
    <div className={scrollPage}>
      <div className="border-b border-gray-100 bg-white px-4 py-4 sm:px-6 lg:px-8 lg:py-5">
        <button
          type="button"
          onClick={() => router.push(ROUTES.WORK)}
          className="mb-3 flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800"
        >
          <ArrowLeft size={16} /> Back to Work
        </button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#E8915A]">Workspace</p>
            <h1 className="mt-1 text-xl font-bold text-gray-900">
              {workspace.workspace_title || workspace.title.replace(/^\[.+?\]\s*/, '')}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {[workspace.department_name, workspace.assigned_to].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {chatId && alexAllowed && (
              <Link
                href={`${ROUTES.CHAT}/${chatId}`}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <MessageSquare size={15} /> Open chat
              </Link>
            )}
            {workspace.is_active && (
              <button
                type="button"
                onClick={() => completeWorkspace()}
                className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
              >
                <CheckCircle2 size={15} /> Mark complete
              </button>
            )}
          </div>
        </div>
      </div>

      <div className={`mx-auto w-full ${postFirst ? 'max-w-none' : 'max-w-3xl'} space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8`}>
        {(workspace.pending_approvals ?? []).length > 0 && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
              <ShieldCheck size={16} /> Needs your approval
            </h2>
            <ul className="mt-3 space-y-3">
              {workspace.pending_approvals!.map(a => {
                if (isSocialCampaignApproval(a)) {
                  return (
                    <li key={a.id}>
                      <SocialCampaignApprovalCard
                        approval={a}
                        busy={approvalBusy === a.id}
                        onReject={() => void reviewApproval(a.id, 'rejected')}
                        onApproveAll={posts => approveCampaign(a.id, posts)}
                      />
                    </li>
                  )
                }
                if (isAdsCampaignApproval(a)) {
                  return (
                    <li key={a.id}>
                      <AdsCampaignApprovalCard
                        approval={a}
                        busy={approvalBusy === a.id}
                        onReject={() => void reviewApproval(a.id, 'rejected')}
                        onApprove={edit => approveAdsCampaign(a.id, edit)}
                      />
                    </li>
                  )
                }
                const stageLabel = a.approval_stage === 'department_authority'
                  ? 'Awaiting manager'
                  : 'Awaiting CEO'
                const inputs = a.payload?.inputs as Record<string, unknown> | undefined
                return (
                <li key={a.id} className="rounded-xl border border-amber-100 bg-white p-4">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900">{a.title}</p>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                      {stageLabel}
                    </span>
                  </div>
                  {inputs && Object.keys(inputs).length > 0 && (
                    <div className="mt-3 space-y-2 rounded-lg border border-gray-100 bg-gray-50 p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                        Edit before approving
                      </p>
                      {Object.entries(inputs).map(([key, value]) => (
                        <label key={key} className="block text-sm">
                          <span className="text-xs font-medium text-gray-500">{key}</span>
                          <input
                            type="text"
                            defaultValue={String(value ?? '')}
                            onChange={e => setEditedInputs(prev => ({
                              ...prev,
                              [a.id]: { ...prev[a.id], [key]: e.target.value },
                            }))}
                            className="mt-0.5 w-full rounded-md border border-gray-200 px-2 py-1 text-sm"
                          />
                        </label>
                      ))}
                    </div>
                  )}
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      disabled={approvalBusy === a.id}
                      onClick={() => reviewApproval(a.id, 'approved')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                    >
                      {approvalBusy === a.id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={approvalBusy === a.id}
                      onClick={() => reviewApproval(a.id, 'rejected')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <XCircle size={14} /> Reject
                    </button>
                  </div>
                </li>
                )
              })}
            </ul>
          </section>
        )}

        {decidedApprovals.length > 0 && (
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <History size={16} className="text-gray-400" /> Decisions
            </h2>
            <ul className="mt-3 space-y-3">
              {decidedApprovals.map(a => {
                const approved = a.status === 'approved'
                const when = fmtDecidedAt(a.reviewed_at)
                const who = a.reviewer_name
                return (
                  <li key={a.id} className="flex gap-3 border-t border-gray-50 pt-3 first:border-0 first:pt-0">
                    {approved
                      ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green-600" />
                      : <XCircle size={16} className="mt-0.5 shrink-0 text-red-500" />}
                    <div className="min-w-0">
                      <p className="text-sm text-gray-900">
                        <span className={`font-semibold ${approved ? 'text-green-700' : 'text-red-600'}`}>
                          {approved ? 'Approved' : 'Rejected'}
                        </span>
                        {' · '}{a.title}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {[who, when].filter(Boolean).join(' · ') || 'Reviewer not recorded'}
                      </p>
                      {a.feedback && (
                        <p className="mt-1.5 border-l-2 border-gray-200 pl-2.5 text-xs italic text-gray-600">
                          {a.feedback}
                        </p>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {isHumanTask && (
          <section className="rounded-2xl border border-blue-200 bg-blue-50/80 p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-blue-900">
              <Sparkles size={16} /> Manual step in a running workflow
            </h2>
            <div className="mt-2 flex items-center gap-2 text-xs text-blue-900/70">
              <span>Estimated time:</span>
              <input
                type="number"
                min={1}
                value={estimateMinutes}
                onChange={e => setEstimateMinutes(e.target.value)}
                onBlur={saveEstimate}
                placeholder="minutes"
                className="w-20 rounded border border-blue-200 px-1.5 py-0.5"
              />
              <span>min</span>
            </div>
            {!workspace.assigned_to ? (
              <div className="mt-3 space-y-2">
                <p className="text-sm text-blue-900/80">Assign this to someone in the department:</p>
                {managers.length === 0 ? (
                  <p className="text-sm text-blue-900/60">
                    No team members set up for this department yet - invite one first.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {managers.map(m => (
                      <button
                        key={m.user_id}
                        type="button"
                        disabled={taskBusy || !m.user_id}
                        onClick={() => m.user_id && assignHumanTask(m.user_id)}
                        className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-sm font-medium text-blue-800 hover:bg-blue-100 disabled:opacity-50"
                      >
                        {m.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : reassigning ? (
              <div className="mt-3 space-y-2">
                <p className="text-sm text-blue-900/80">Reassign this to someone else in the department:</p>
                <div className="flex flex-wrap gap-2">
                  {managers.map(m => (
                    <button
                      key={m.user_id}
                      type="button"
                      disabled={taskBusy || !m.user_id}
                      onClick={() => { m.user_id && assignHumanTask(m.user_id); setReassigning(false) }}
                      className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-sm font-medium text-blue-800 hover:bg-blue-100 disabled:opacity-50"
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setReassigning(false)}
                  className="text-xs text-blue-900/60 underline"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                <p className="text-sm text-blue-900/80">
                  Assigned to {assignedName}. Submit your update
                  {isFullAccess && (
                    <>
                      {' '}(stuck?{' '}
                      <button
                        type="button"
                        onClick={() => setReassigning(true)}
                        className="text-blue-700 underline"
                      >
                        reassign
                      </button>
                      {' '}or complete it yourself below)
                    </>
                  )}
                  :
                </p>
                <textarea
                  value={completionNote}
                  onChange={e => setCompletionNote(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-blue-200 px-3 py-2 text-sm"
                  placeholder="What did you do? (e.g. updated campaign data)"
                />
                {workspace.used_ai_assistance && (
                  <p className="text-xs text-blue-900/60">
                    This used AI assistance - it will go to the CEO for a final check before the workflow continues.
                  </p>
                )}
                <div className="flex gap-2">
                <button
                  type="button"
                  disabled={assisting}
                  onClick={requestAssist}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                >
                  {assisting ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                  Ask AI for help
                </button>
                <button
                  type="button"
                  disabled={taskBusy}
                  onClick={completeHumanTask}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {taskBusy ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  Mark done
                </button>
                </div>
              </div>
            )}
          </section>
        )}

        {workspace.description && !postFirst && originalRequest}

        {communityInbox && <CommunityInbox pack={communityInbox} />}
        {evergreen && <EvergreenRecycle pack={evergreen} />}
        {bestTimes && !postFirst && <BestTimes pack={bestTimes} />}
        {webinarPreview ? (
          <WebinarDeliverablePreview pack={webinarPreview} />
        ) : socialPreview ? (
          <>
            <SocialPostPreview pack={socialPreview} />
            {bestTimes && (
              <details className="rounded-xl border border-gray-100 bg-white open:shadow-sm">
                <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-gray-700">
                  When to post
                </summary>
                <div className="border-t border-gray-100 p-3"><BestTimes pack={bestTimes} /></div>
              </details>
            )}
            {workspace.description && originalRequest}
            <TeamNotesCollapsible
              actions={[{
                type: 'department_delegated',
                delegations: delegations as ActionTaken['delegations'],
              }]}
            />
          </>
        ) : (
          <>
            {delegations.length > 0 && (
              <div className="rounded-xl border border-gray-100 bg-white p-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">Team</p>
                <div className="space-y-2">
                  {delegations.map((d, i) => (
                    <div key={i} className="text-sm text-gray-700">
                      <span className="font-medium">{d.name ?? d.to}</span>
                      {d.subtask && <span className="text-gray-400"> - {d.subtask}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {deliverable ? (
              <div className="rounded-xl border border-violet-100 bg-white p-5">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-violet-500">
                  <Sparkles size={11} /> Deliverable
                </p>
                <MarkdownText content={deliverable} />
              </div>
            ) : (
              <p className="rounded-xl bg-white px-4 py-3 text-sm text-gray-400">
                No deliverable yet - continue in chat with Alex.
              </p>
            )}
          </>
        )}

        <WorkComments workId={workspace.id} />
      </div>
    </div>
  )
}
