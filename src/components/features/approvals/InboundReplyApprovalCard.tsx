'use client'

/**
 * The last thing a founder sees before a reply reaches their customer.
 *
 * Everything upstream of this card is reversible. A draft can be rewritten, a triage can be
 * re-run, an address question can be asked again. This is the one screen where pressing a
 * button does something that cannot be taken back - so it has to show the whole decision,
 * not a summary of it.
 *
 * Before this existed, an inbound reply rendered on the generic approval card: a title, a
 * type, and two buttons. Approving meant sending an email to a customer without having read
 * it. The plumbing was correct and the product was still unusable, because the entire design
 * rests on a person reading the draft first.
 *
 * WHAT IS ON HERE, AND WHY IT IS IN THIS ORDER:
 *
 *   unknowns   first, and loud. It is the one thing on this card that Alex cannot supply
 *              and the founder can - the price, the date, whether Friday works. Anywhere
 *              lower and it gets scrolled past, and the reply goes out with the customer's
 *              real question unanswered.
 *   from/to    a reply from the wrong address breaks the customer's thread. Four steps of
 *              the pipeline exist to get this right; it should be visible that it did.
 *   what they wrote   the reason any of this is here, and the only way to judge the draft.
 *   the draft  editable, because the founder rewriting it IS the review.
 */

import { useEffect, useState } from 'react'
import type { Approval } from '@/types'

export type InboundReplyEdit = { subject: string; body: string }

function str(v: unknown): string {
  return v == null ? '' : String(v)
}

/**
 * The card handles two types, because they are the same object to a reader: a message
 * drafted to somebody outside the company, waiting on a person to press send.
 *
 *   inbound_reply  an answer to what they wrote
 *   chase_ack      an acknowledgment that their message has not been forgotten
 *   promise_reply  what the founder promised them, prepared by Alex from their sent mail
 *
 * Rendering the second one through its own component would mean two places to change
 * every time the send flow moves - and this card is where "Sending cannot be undone"
 * already lives.
 */
const DRAFT_TYPES = new Set(['inbound_reply', 'chase_ack', 'scheduling_offer', 'promise_reply'])

export function isInboundReplyApproval(ap: Approval): boolean {
  return DRAFT_TYPES.has((ap.type || '').toLowerCase())
}

type Props = {
  approval: Approval
  compact?: boolean
  busy?: boolean
  onReject: () => void
  onApprove: (edit: InboundReplyEdit) => void
  /**
   * Keep the edit without sending it.
   *
   * The card has always been editable, but the only way OUT of it was Send - so a founder
   * who fixed a line and wanted a second look before it went to a customer had to either
   * send it or lose the change. Slack and WhatsApp both grew an Edit that saves and leaves
   * the approval open; the app, where the whole text is actually editable, had no way to
   * do the same thing.
   *
   * Optional so a caller that has not wired it simply does not offer it.
   */
  onSave?: (edit: InboundReplyEdit) => Promise<void> | void
}

export function InboundReplyApprovalCard({
  approval, compact = false, busy = false, onReject, onApprove, onSave,
}: Props) {
  const p = approval.payload ?? {}
  const to = str(p.to)
  const replyFrom = str(p.reply_from)
  const asksFor = str(p.asks_for)
  const unknowns = str(p.unknowns)
  const customerWrote = str(p.customer_wrote)
  // A promise_reply carries the founder's own sentence: the draft is judged against it.
  const promised = str(p.promised)
  const isPromise = (approval.type || '').toLowerCase() === 'promise_reply'

  const [subject, setSubject] = useState(str(p.subject))
  const [body, setBody] = useState(str(p.body))
  const [saving, setSaving] = useState(false)
  // Cleared as soon as they type again: "Saved" over text that has changed since is a
  // reassurance about a version that no longer exists.
  const [saved, setSaved] = useState(false)
  const [showOriginal, setShowOriginal] = useState(!compact)

  // The draft can be rewritten underneath an open card - a re-draft after the founder
  // answered the address question, say. Without this they would edit a draft that no
  // longer exists and send text nobody meant to send.
  useEffect(() => {
    setSubject(str(p.subject))
    setBody(str(p.body))
  }, [p.subject, p.body])

  const edited = subject !== str(p.subject) || body !== str(p.body)
  const canSend = body.trim().length > 0 && subject.trim().length > 0

  return (
    <div className={
      compact
        ? 'rounded-xl border border-[#e6e9ef] bg-white p-3 shadow-soft sm:p-[13px]'
        : 'rounded-2xl border border-[#e6e9ef] bg-white p-5 shadow-soft'
    }>
      {/* Who this is to, and who it comes from. */}
      <div className="mb-2.5 flex items-start gap-2">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="mt-px shrink-0">
          <rect x="1.5" y="3" width="13" height="10" rx="2" stroke="#6366F1" strokeWidth="1.3" />
          <path d="M2 5l6 4 6-4" stroke="#6366F1" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-semibold leading-snug text-[#323338]">
            {isPromise ? 'Send to' : 'Reply to'} {to || 'a customer'}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[#9CA3AF]">
            {replyFrom ? `from ${replyFrom}` : 'from your connected account'}
            {asksFor ? ` · they want ${asksFor}` : ''}
          </p>
        </div>
      </div>

      {/* The one thing only the founder can answer. Loud on purpose. */}
      {unknowns && (
        <div className="mb-2.5 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#B45309]">
            I could not answer this
          </p>
          <p className="mt-0.5 text-[12px] leading-snug text-[#78350F]">{unknowns}</p>
          <p className="mt-1 text-[10.5px] leading-snug text-[#A16207]">
            Add it to the reply below before you send, or send without it.
          </p>
        </div>
      )}

      {/* What the founder promised - the only way to judge whether this keeps it. */}
      {promised && (
        <div className="mb-2.5 rounded-lg border-l-2 border-[#c4b5fd] bg-[#faf9fe] px-2.5 py-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6d28d9]">
            You promised
          </p>
          <p className="mt-0.5 text-[12px] italic leading-snug text-[#4b5563]">“{promised}”</p>
        </div>
      )}

      {/* What the customer actually wrote - the only way to judge the draft. */}
      {customerWrote && (
        <div className="mb-2.5">
          <button
            type="button"
            onClick={() => setShowOriginal(v => !v)}
            className="flex items-center gap-1 text-[11px] font-medium text-[#6B7280] transition hover:text-[#323338]"
          >
            <svg
              width="10" height="10" viewBox="0 0 10 10" fill="none"
              className={`transition-transform ${showOriginal ? 'rotate-90' : ''}`}
            >
              <path d="M3.5 2l3 3-3 3" stroke="currentColor" strokeWidth="1.4"
                    strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            What they wrote
          </button>
          {showOriginal && (
            <div className="mt-1.5 max-h-[160px] overflow-y-auto rounded-lg border-l-2 border-[#e6e9ef] bg-[#fafbfc] px-2.5 py-2">
              <p className="whitespace-pre-wrap text-[12px] leading-relaxed text-[#6B7280]">
                {customerWrote}
              </p>
            </div>
          )}
        </div>
      )}

      {/* The draft. Editable, because rewriting it is the review. */}
      <label className="mb-1.5 block">
        <span className="mb-0.5 block text-[11px] font-medium text-[#6B7280]">Subject</span>
        <input
          value={subject}
          disabled={busy}
          onChange={e => { setSubject(e.target.value); setSaved(false) }}
          className="w-full rounded-md border border-[#e6e9ef] bg-white px-2 py-1.5 text-[12px] text-[#323338] outline-none focus:border-[#c5cad3] disabled:opacity-60"
        />
      </label>
      <label className="mb-2.5 block">
        <span className="mb-0.5 block text-[11px] font-medium text-[#6B7280]">Reply</span>
        <textarea
          value={body}
          rows={compact ? 5 : 8}
          disabled={busy}
          onChange={e => { setBody(e.target.value); setSaved(false) }}
          className="w-full resize-y rounded-md border border-[#e6e9ef] bg-white px-2 py-1.5 text-[12.5px] leading-relaxed text-[#323338] outline-none focus:border-[#c5cad3] disabled:opacity-60"
        />
      </label>

      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[10.5px] text-[#9CA3AF]">
          {saved
            ? 'Saved. Still waiting on you.'
            : edited ? 'Your edits are what gets sent.' : 'Sending cannot be undone.'}
        </p>
      </div>

      <div className={`flex ${compact ? 'flex-col gap-1.5 sm:flex-row' : 'gap-2'}`}>
        <button
          type="button"
          disabled={busy}
          onClick={onReject}
          className={compact
            ? 'flex h-[30px] flex-1 items-center justify-center rounded-[7px] border border-[#e6e9ef] text-[11.5px] font-semibold text-[#6B7280] transition hover:bg-[#f5f6f8] disabled:opacity-50'
            : 'inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50'}
        >
          Don&apos;t send
        </button>
        {/* Only once something has changed. A permanently-visible Save on an unedited draft
            is a third button competing with the two that matter, for an action that would
            do nothing. */}
        {onSave && edited && (
          <button
            type="button"
            disabled={busy || saving || !canSend}
            onClick={async () => {
              setSaving(true)
              try {
                await onSave({ subject, body })
                setSaved(true)
              } finally {
                setSaving(false)
              }
            }}
            className={compact
              ? 'flex h-[30px] flex-1 items-center justify-center rounded-[7px] border border-[#e6e9ef] text-[11.5px] font-semibold text-[#374151] transition hover:bg-[#f5f6f8] disabled:opacity-50'
              : 'inline-flex items-center gap-1.5 rounded-lg border border-[#e6e9ef] px-3 py-1.5 text-sm font-medium text-[#374151] transition hover:bg-[#f5f6f8] disabled:opacity-50'}
          >
            {saving ? 'Saving…' : 'Save, don’t send'}
          </button>
        )}
        <button
          type="button"
          disabled={busy || !canSend}
          onClick={() => onApprove({ subject, body })}
          className={compact
            ? 'flex h-[30px] flex-1 items-center justify-center rounded-[7px] bg-[#0D0D0D] text-[11.5px] font-bold text-white transition hover:bg-[#262626] disabled:opacity-50'
            : 'inline-flex items-center gap-1.5 rounded-lg bg-[#0D0D0D] px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-[#262626] disabled:opacity-50'}
        >
          {busy ? '…' : isPromise ? 'Send' : 'Send reply'}
        </button>
      </div>
    </div>
  )
}
