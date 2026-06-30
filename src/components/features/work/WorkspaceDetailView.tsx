'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { ActionTaken } from '@/lib/api/chat.api'
import { useAuthToken } from '@/hooks/useAuthToken'
import { approvalsApi } from '@/lib/api/approvals.api'
import { workApi, type WorkspaceDetail } from '@/lib/api/work.api'
import { ROUTES } from '@/lib/constants'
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
import { useAuthStore } from '@/stores/auth.store'
import { canAccessAlex } from '@/lib/auth/permissions'
import {
  ArrowLeft, CheckCircle2, Loader2, MessageSquare, ShieldCheck, Sparkles, XCircle,
} from 'lucide-react'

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

  const deliverable = workspace.output?.deliverable
    ? stripDsmlMarkup(workspace.output.deliverable)
    : undefined
  const socialPreview = buildSocialPreviewFromTask(
    workspace.output,
    activeWorkspace?.name ?? 'OrgOS',
  )
  const webinarPreview = buildWebinarPreviewFromTask({
    ...workspace.output,
    description: workspace.description || workspace.title,
  })
  const delegations = workspace.output?.delegations ?? []
  const chatId = workspace.chat_session_id

  const reviewApproval = async (approvalId: string, status: 'approved' | 'rejected') => {
    setApprovalBusy(approvalId)
    try {
      const token = await getToken()
      if (!token) return
      await approvalsApi.review(token, approvalId, status)
      onRefresh()
    } finally {
      setApprovalBusy(null)
    }
  }

  const completeWorkspace = async () => {
    const token = await getToken()
    if (!token) return
    await workApi.complete(token, workspace.id)
    onRefresh()
  }

  return (
    <div className="min-h-full bg-gray-50">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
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

      <div className="mx-auto max-w-3xl space-y-6 px-6 py-8">
        {(workspace.pending_approvals ?? []).length > 0 && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
              <ShieldCheck size={16} /> Needs your approval
            </h2>
            <ul className="mt-3 space-y-3">
              {workspace.pending_approvals!.map(a => (
                <li key={a.id} className="rounded-xl border border-amber-100 bg-white p-4">
                  <p className="font-medium text-gray-900">{a.title}</p>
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
              ))}
            </ul>
          </section>
        )}

        {workspace.description && (
          <details className="rounded-xl border border-gray-100 bg-white open:shadow-sm">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-gray-700">
              Original request
            </summary>
            <div className="border-t border-gray-100 px-4 py-3 text-sm text-gray-600">
              {workspace.description}
            </div>
          </details>
        )}

        {webinarPreview ? (
          <WebinarDeliverablePreview pack={webinarPreview} />
        ) : socialPreview ? (
          <>
            <SocialPostPreview pack={socialPreview} />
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
                      {d.subtask && <span className="text-gray-400"> — {d.subtask}</span>}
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
                No deliverable yet — continue in chat with Alex.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}
