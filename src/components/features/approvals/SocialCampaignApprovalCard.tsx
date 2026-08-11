'use client'

import { useState } from 'react'
import type { Approval } from '@/types'

export type CampaignPostEdit = {
  platform: string
  post_copy: string
  scheduled_at?: string
  calendar_item_id?: string
  asset_id?: string | null
  title?: string
  image_url?: string | null
}

function postsFromApproval(ap: Approval): CampaignPostEdit[] {
  const payload = ap.payload ?? {}
  const raw = payload.posts
  if (!Array.isArray(raw)) return []
  return raw
    .filter((p): p is Record<string, unknown> => !!p && typeof p === 'object')
    .map(p => ({
      platform: String(p.platform ?? ''),
      post_copy: String(p.post_copy ?? ''),
      scheduled_at: p.scheduled_at != null ? String(p.scheduled_at) : undefined,
      calendar_item_id: p.calendar_item_id != null ? String(p.calendar_item_id) : undefined,
      asset_id: p.asset_id != null ? String(p.asset_id) : null,
      title: p.title != null ? String(p.title) : undefined,
      image_url: p.image_url != null ? String(p.image_url) : null,
    }))
}

function fmtSlot(iso?: string) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  })
}

type Props = {
  approval: Approval
  busy?: boolean
  onApproveAll: (posts: CampaignPostEdit[]) => void
  onReject: () => void
  compact?: boolean
}

/** One-week social campaign: edit copies once, Approve all. */
export function SocialCampaignApprovalCard({
  approval,
  busy,
  onApproveAll,
  onReject,
  compact,
}: Props) {
  const [posts, setPosts] = useState(() => postsFromApproval(approval))
  const campaign = String(approval.payload?.campaign ?? '').trim()

  const setCopy = (idx: number, post_copy: string) => {
    setPosts(prev => prev.map((p, i) => (i === idx ? { ...p, post_copy } : p)))
  }

  return (
    <div className={compact
      ? 'rounded-xl border border-[#FDE68A]/70 bg-gradient-to-br from-[#FFFBEB] to-[#FEF6E0] p-3 shadow-soft sm:p-[13px]'
      : 'rounded-xl border border-amber-100 bg-white p-4'}
    >
      <div className="mb-2 flex items-start gap-2">
        {!compact ? null : (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="mt-px shrink-0" aria-hidden>
            <path d="M7 1.5L1.5 12.5h11L7 1.5Z" stroke="#F59E0B" strokeWidth="1.3" strokeLinejoin="round"/>
            <path d="M7 6v3M7 10.5v.5" stroke="#F59E0B" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
        )}
        <div className="min-w-0 flex-1">
          <p className={`font-semibold leading-snug text-[#323338] ${compact ? 'text-[12.5px]' : 'text-sm text-gray-900'}`}>
            {approval.title}
          </p>
          <p className={`mt-0.5 text-[11px] text-[#9CA3AF] ${compact ? '' : 'text-gray-500'}`}>
            {(approval.department_name ?? 'Marketing')}
            {campaign ? ` · ${campaign}` : ''}
            {` · ${posts.length} post${posts.length === 1 ? '' : 's'}`}
          </p>
        </div>
      </div>

      {posts.length > 0 && (
        <div
          className={`space-y-2 overflow-y-auto ${compact ? 'mb-2.5 max-h-[280px]' : 'mt-3 mb-3 max-h-[420px]'}`}
        >
          {posts.map((p, idx) => (
            <label key={`${p.calendar_item_id ?? idx}-${p.platform}`} className="block">
              <span className="mb-0.5 flex flex-wrap items-baseline gap-x-2 text-[11px] font-medium text-[#6B7280]">
                <span className="capitalize">{p.platform || 'social'}</span>
                <span className="font-normal text-[#9CA3AF]">{fmtSlot(p.scheduled_at)}</span>
              </span>
              <textarea
                value={p.post_copy}
                rows={compact ? 3 : 4}
                disabled={busy}
                onChange={e => setCopy(idx, e.target.value)}
                className="w-full resize-y rounded-md border border-[#e6e9ef] bg-white px-2 py-1.5 text-[12px] leading-snug text-[#323338] outline-none focus:border-[#c5cad3] disabled:opacity-60"
              />
            </label>
          ))}
        </div>
      )}

      <div className={`flex ${compact ? 'flex-col gap-1.5 sm:flex-row' : 'gap-2'}`}>
        <button
          type="button"
          disabled={busy}
          onClick={onReject}
          className={compact
            ? 'flex h-[30px] flex-1 items-center justify-center rounded-[7px] border border-[#e6e9ef] text-[11.5px] font-semibold text-[#6B7280] transition hover:bg-[#f5f6f8] disabled:opacity-50'
            : 'inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50'}
        >
          Reject
        </button>
        <button
          type="button"
          disabled={busy || posts.length === 0}
          onClick={() => onApproveAll(posts)}
          className={compact
            ? 'flex h-[30px] flex-1 items-center justify-center rounded-[7px] bg-[#0D0D0D] text-[11.5px] font-bold text-white transition hover:bg-[#262626] disabled:opacity-50'
            : 'inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50'}
        >
          {busy ? '…' : 'Approve all'}
        </button>
      </div>
    </div>
  )
}

export function isSocialCampaignApproval(ap: Approval): boolean {
  return (ap.type || '').toLowerCase() === 'social_campaign'
}
