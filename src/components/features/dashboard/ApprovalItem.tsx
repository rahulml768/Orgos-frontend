'use client'

import { ShieldCheck } from 'lucide-react'
import { SocialCampaignApprovalCard, isSocialCampaignApproval } from '@/components/features/approvals/SocialCampaignApprovalCard'
import { AdsCampaignApprovalCard, adsEditsToPayload, isAdsCampaignApproval } from '@/components/features/approvals/AdsCampaignApprovalCard'
import { InboundReplyApprovalCard, isInboundReplyApproval } from '@/components/features/approvals/InboundReplyApprovalCard'
import type { Approval } from '@/types'

// One approval, drawn by the card made for its kind; anything else gets the plain card.
export function ApprovalItem({ approval, busy, onApprove, onReject, onSaveDraft }: {
  approval: Approval
  busy: boolean
  onApprove: (edited?: Record<string, unknown>) => void
  onReject: () => void
  onSaveDraft: (body: string) => Promise<void>
}) {
  if (isSocialCampaignApproval(approval)) {
    return <SocialCampaignApprovalCard approval={approval} compact busy={busy} onReject={onReject} onApproveAll={posts => onApprove({ posts })} />
  }
  if (isInboundReplyApproval(approval)) {
    // The founder's rewrite is what gets sent, so it travels with the approval.
    return <InboundReplyApprovalCard approval={approval} compact busy={busy} onReject={onReject}
      onApprove={edit => onApprove({ subject: edit.subject, body: edit.body })} onSave={edit => onSaveDraft(edit.body)} />
  }
  if (isAdsCampaignApproval(approval)) {
    return <AdsCampaignApprovalCard approval={approval} compact busy={busy} onReject={onReject} onApprove={edit => onApprove(adsEditsToPayload(edit))} />
  }
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[var(--orgos-border)] bg-white p-3.5 sm:flex-row sm:items-center">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f1edff] text-[#5B3DF5]"><ShieldCheck size={17} aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-semibold leading-snug text-[var(--orgos-text)]">{approval.title}</p>
        <p className="mt-0.5 text-[12px] text-[var(--orgos-text-muted)]">{approval.department_name ?? 'General'} · {approval.type.replace(/_/g, ' ')}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button type="button" disabled={busy} onClick={onReject}
          className="h-8 rounded-lg border border-[var(--orgos-border)] px-3 text-[12px] font-semibold text-[var(--orgos-text-secondary)] hover:bg-[#f5f2ec] disabled:opacity-50">Reject</button>
        <button type="button" disabled={busy} onClick={() => onApprove()}
          className="h-8 rounded-lg bg-[#5B3DF5] px-3.5 text-[12px] font-bold text-white hover:bg-[#4527D6] disabled:opacity-50">{busy ? '…' : 'Approve'}</button>
      </div>
    </div>
  )
}
