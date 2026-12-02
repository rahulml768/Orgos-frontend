'use client'

import { useState } from 'react'
import { ChevronDown, ShieldCheck } from 'lucide-react'
import { SocialCampaignApprovalCard, isSocialCampaignApproval } from '@/components/features/approvals/SocialCampaignApprovalCard'
import { AdsCampaignApprovalCard, adsEditsToPayload, isAdsCampaignApproval } from '@/components/features/approvals/AdsCampaignApprovalCard'
import { InboundReplyApprovalCard, isInboundReplyApproval } from '@/components/features/approvals/InboundReplyApprovalCard'
import type { Approval } from '@/types'

// The lines a person reads before saying yes, in reading order. First key present wins.
const FACTS: [string[], string][] = [
  [['to', 'recipient', 'recipients', 'email'], 'To'],
  [['segment', 'audience', 'list_name', 'list'], 'Audience'],
  [['platform', 'channel'], 'Where'],
  [['send_at_label', 'scheduled_for_label', 'publish_at_label', 'schedule'], 'When'],
  [['team'], 'Team'],
  [['subject_line', 'subject'], 'Subject'],
  [['preview_text'], 'Preview'],
  [['cta_text'], 'Button'],
]
const BODY = ['body', 'content', 'text', 'message', 'post', 'copy', 'caption', 'draft', 'description']

const text = (v: unknown): string =>
  typeof v === 'string' ? v.trim()
  : Array.isArray(v) && v.every(x => typeof x === 'string') ? v.join(', ')
  : ''

// What is being approved, as words: who it goes to, when, and the text itself.
function contents(p: Record<string, unknown>) {
  const facts = FACTS.flatMap(([keys, label]) => {
    const value = keys.map(k => text(p[k])).find(Boolean)
    return value ? [{ label, value }] : []
  })
  const body = BODY.map(k => text(p[k])).find(Boolean) ?? ''
  // Bold/italic markers a reader would see as stray asterisks in a plain email.
  return { facts, body: body.replace(/\*\*(.+?)\*\*/g, '$1').replace(/__(.+?)__/g, '$1') }
}

// One approval, drawn by the card made for its kind; anything else gets the plain card.
export function ApprovalItem({ approval, busy, onApprove, onReject, onSaveDraft }: {
  approval: Approval
  busy: boolean
  onApprove: (edited?: Record<string, unknown>) => void
  onReject: () => void
  onSaveDraft: (body: string) => Promise<void>
}) {
  const [open, setOpen] = useState(false)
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
  const { facts, body } = contents(approval.payload ?? {})
  const readable = facts.length > 0 || !!body
  const when = facts.find(f => f.label === 'When')?.value
  return (
    <div className="rounded-xl border border-[var(--orgos-border)] bg-white">
      <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
        <button type="button" disabled={!readable} onClick={() => setOpen(v => !v)} aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-default">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f1edff] text-[#5B3DF5]"><ShieldCheck size={17} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-semibold leading-snug text-[var(--orgos-text)]">{approval.title}</span>
            <span className="mt-0.5 block text-[12px] text-[var(--orgos-text-muted)]">
              {approval.department_name ?? (text(approval.payload?.team) || 'General')} · {approval.type.replace(/_/g, ' ')}{when ? ` · ${when}` : ''}
            </span>
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
          {readable && (
            <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open}
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[12px] font-semibold text-[#5B3DF5] hover:bg-[#f1edff]">
              {open ? 'Hide' : 'Read'} <ChevronDown size={13} className={`transition ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          )}
          <button type="button" disabled={busy} onClick={onReject}
            className="h-8 rounded-lg border border-[var(--orgos-border)] px-3 text-[12px] font-semibold text-[var(--orgos-text-secondary)] hover:bg-[#f5f2ec] disabled:opacity-50">Reject</button>
          <button type="button" disabled={busy} onClick={() => onApprove()}
            className="h-8 rounded-lg bg-[#5B3DF5] px-3.5 text-[12px] font-bold text-white hover:bg-[#4527D6] disabled:opacity-50">{busy ? '…' : 'Approve'}</button>
        </div>
      </div>
      {open && readable && (
        <div className="border-t border-[var(--orgos-border)] bg-[#fcfbf8] px-4 py-3.5 sm:pl-[62px]">
          {facts.length > 0 && (
            <dl className="grid grid-cols-[84px_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[12.5px]">
              {facts.map(f => (
                <div key={f.label} className="contents">
                  <dt className="text-[var(--orgos-text-muted)]">{f.label}</dt>
                  <dd className="break-words font-medium text-[var(--orgos-text)]">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {body && (
            <div className={`max-h-[340px] overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-[var(--orgos-border)] bg-white px-3.5 py-3 text-[13px] leading-relaxed text-[var(--orgos-text)] ${facts.length ? 'mt-3' : ''}`}>
              {body}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
