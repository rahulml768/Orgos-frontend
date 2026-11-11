'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { ChevronRight, FileText, Loader2, MailQuestion } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { PromptDialog } from '@/components/ui/PromptDialog'
import { GoogleAnalyticsMark, SearchConsoleMark } from '@/components/brand/logos'
import { useIntegrationConnect } from '@/hooks/useIntegrationConnect'
import { useApprovalReview, useConnected, useDismissed, useSetConnected } from '@/hooks/useHome'
import type { MarketingFoundation } from '@/lib/api/marketing-foundation.api'
import type { AlexPersonWaiting } from '@/lib/api/alex.api'
import type { Approval } from '@/types'
import { ApprovalItem } from './ApprovalItem'
import { EmptyNote, Panel, PanelLink, SkeletonRows } from './parts'

type Step = { id: string; icon: ReactNode; title: string; hint: string; action: ReactNode }

const GOOGLE = [
  { provider: 'google_analytics', icon: <GoogleAnalyticsMark size={18} />, title: 'Connect Google Analytics', hint: 'So the plan is built on your real visitors, not guesses.' },
  { provider: 'google_search_console', icon: <SearchConsoleMark size={20} />, title: 'Connect Search Console', hint: 'The Google searches that find you, your positions and clicks.' },
]

// Connects one provider in place and marks it connected for every panel.
function ConnectButton({ provider }: { provider: string }) {
  const connected = useConnected()
  const setConnected = useSetConnected()
  const { connect, connecting, errors } = useIntegrationConnect(new Set(connected.data ?? []), setConnected)
  return (
    <span className="flex flex-col items-end gap-1">
      <button type="button" disabled={!!connecting} onClick={() => void connect(provider)}
        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#5B3DF5] px-3 text-[12px] font-bold text-white hover:bg-[#4527D6] disabled:opacity-60">
        {connecting === provider && <Loader2 size={12} className="animate-spin" aria-hidden="true" />} Connect
      </button>
      {errors[provider] && <span className="max-w-[220px] text-right text-[11px] text-red-600">{errors[provider]}</span>}
    </span>
  )
}

// The small things only the founder can do: connect Google, read the playbook, answer someone.
function useSteps(playbook: MarketingFoundation | null | undefined, waiting: AlexPersonWaiting[]): Step[] {
  const connected = useConnected()
  const steps: Step[] = []
  if (connected.data) {
    for (const g of GOOGLE) {
      if (!connected.data.includes(g.provider)) steps.push({ id: g.provider, icon: g.icon, title: g.title, hint: g.hint, action: <ConnectButton provider={g.provider} /> })
    }
  }
  const toCheck = playbook?.setup?.status === 'ready' ? playbook.documents.filter(d => d.status === 'draft').length : 0
  if (toCheck > 0) {
    steps.push({
      id: 'playbook', icon: <FileText size={18} className="text-[#5B3DF5]" aria-hidden="true" />,
      title: `Your playbook is written - ${toCheck} document${toCheck === 1 ? '' : 's'} to check`,
      hint: 'Everything the team writes is built on these. Edit anything that is off.',
      action: <Link href={ROUTES.DOCUMENTS} className="inline-flex h-8 items-center rounded-lg border border-[var(--orgos-border)] px-3 text-[12px] font-semibold text-[var(--orgos-text)] hover:bg-[#f5f2ec]">Read</Link>,
    })
  }
  const w = waiting[0]
  if (w) {
    steps.push({
      id: `waiting:${w.address}`, icon: <MailQuestion size={18} className="text-[#C2410C]" aria-hidden="true" />,
      title: `${w.who || w.address} has been waiting ${w.days_waiting} day${w.days_waiting === 1 ? '' : 's'}`,
      hint: w.subject ? `"${w.subject}"` : 'They wrote to the company and have not had an answer.',
      action: <Link href={ROUTES.ALEX} className="inline-flex h-8 items-center rounded-lg border border-[var(--orgos-border)] px-3 text-[12px] font-semibold text-[var(--orgos-text)] hover:bg-[#f5f2ec]">Open</Link>,
    })
  }
  return steps
}

// Everything that is waiting on the founder, across every team, in one queue.
export function WaitingOnYou({ approvals, loading, playbook, waiting }: {
  approvals: Approval[]
  loading: boolean
  playbook?: MarketingFoundation | null
  waiting: AlexPersonWaiting[]
}) {
  const review = useApprovalReview()
  const { dismissed, dismiss } = useDismissed()
  const [rejecting, setRejecting] = useState<Approval | null>(null)
  const [showAll, setShowAll] = useState(false)
  const steps = useSteps(playbook, waiting).filter(s => !dismissed.has(s.id))
  const shown = showAll ? approvals : approvals.slice(0, 3)
  const total = steps.length + approvals.length

  return (
    <Panel title="Waiting on you" count={total} action={approvals.length > 0 ? <PanelLink href={ROUTES.APPROVALS} /> : undefined}>
      {loading ? <SkeletonRows rows={3} /> : total === 0 ? (
        <EmptyNote title="Nothing needs you right now." hint="The team is working. Anything to approve shows up here first." />
      ) : (
        <div className="space-y-2.5">
          {steps.map(s => (
            <div key={s.id} className="flex flex-col gap-3 rounded-xl border border-[var(--orgos-border)] bg-white p-3.5 sm:flex-row sm:items-center">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#efeaf8] bg-[#fcfbff]">{s.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold leading-snug text-[var(--orgos-text)]">{s.title}</p>
                <p className="mt-0.5 truncate text-[12px] text-[var(--orgos-text-muted)]">{s.hint}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
                <button type="button" onClick={() => dismiss(s.id)} className="h-8 rounded-lg px-2.5 text-[12px] font-medium text-[var(--orgos-text-muted)] hover:text-[var(--orgos-text)]">Not now</button>
                {s.action}
              </div>
            </div>
          ))}
          {shown.map(ap => (
            <ApprovalItem key={ap.id} approval={ap} busy={review.isBusy(ap.id)}
              onApprove={edited => void review.review(ap.id, 'approved', undefined, edited)}
              onReject={() => setRejecting(ap)}
              onSaveDraft={body => review.saveDraft(ap, body)} />
          ))}
          {approvals.length > 3 && (
            <button type="button" onClick={() => setShowAll(v => !v)}
              className="inline-flex w-full items-center justify-center gap-1 rounded-lg py-2 text-[12.5px] font-semibold text-[var(--orgos-text-secondary)] hover:bg-[#f5f2ec]">
              {showAll ? 'Show less' : `Show ${approvals.length - 3} more`} <ChevronRight size={13} className={showAll ? '-rotate-90' : 'rotate-90'} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      <PromptDialog
        open={!!rejecting}
        title="Reject this"
        description={rejecting ? `Optional feedback for "${rejecting.title}".` : undefined}
        placeholder="What should the team change?"
        confirmLabel="Reject"
        multiline
        loading={!!rejecting && review.busy === rejecting.id + 'rejected'}
        onConfirm={feedback => { if (rejecting) void review.review(rejecting.id, 'rejected', feedback || undefined).then(() => setRejecting(null)) }}
        onCancel={() => setRejecting(null)}
      />
    </Panel>
  )
}
