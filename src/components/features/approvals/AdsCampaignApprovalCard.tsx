'use client'

import { useMemo, useState } from 'react'
import type { Approval } from '@/types'

export type AdsCampaignEdit = {
  platform: string
  objective: string
  budget: string
  audience: string
  creative_angle: string
  landing_url: string
  keywordsText: string
  headlinesText: string
  descriptionsText: string
}

function asList(v: unknown): string[] {
  if (Array.isArray(v)) {
    return v.map(x => String(x ?? '').trim()).filter(Boolean)
  }
  if (typeof v === 'string') {
    return v.split(/\n|,/).map(s => s.trim()).filter(Boolean)
  }
  return []
}

/** Mirror backend parse_usd — ads budgets are dollar-only. */
export function parseBudgetUsd(value: unknown): number | null {
  if (value == null) return null
  if (typeof value === 'number' && Number.isFinite(value)) return value
  let s = String(value).trim().toLowerCase()
  if (!s) return null
  // Reject rupees — USD only.
  if (s.includes('₹') || s.includes('inr') || s.includes('rupee') || /\brs\.?\b/.test(s)) {
    return null
  }
  s = s
    .replace(/,/g, '')
    .replace(/\$/g, '')
    .replace(/\busd\b/g, '')
    .replace(/\bdollars?\b/g, '')
    .trim()
  s = s.replace(/\b(per\s+)?(month|mo|monthly|day|daily|week|weekly)\b/g, '').replace(/\//g, ' ').trim()
  let mult = 1
  if (s.endsWith('k')) {
    mult = 1000
    s = s.slice(0, -1).trim()
  } else if (s.endsWith('m')) {
    mult = 1000000
    s = s.slice(0, -1).trim()
  }
  const direct = Number(s)
  if (Number.isFinite(direct) && s !== '') return direct * mult
  const m = s.match(/[\d.]+/)
  if (!m) return null
  const n = Number(m[0])
  return Number.isFinite(n) ? n * mult : null
}

function budgetFromTitle(title?: string): number | null {
  if (!title) return null
  const m = title.match(/\$\s*([\d,.]+)/i) || title.match(/\(\s*\$?\s*([\d,.]+)\s*\)/)
  return m ? parseBudgetUsd(m[1]) : null
}

function editFromApproval(ap: Approval): AdsCampaignEdit {
  const p = ap.payload ?? {}
  const parsed = parseBudgetUsd(p.budget) ?? budgetFromTitle(ap.title)
  return {
    platform: String(p.platform ?? 'google_ads'),
    objective: String(p.objective ?? p.goal ?? ''),
    budget: parsed != null ? String(parsed) : (p.budget == null ? '' : String(p.budget)),
    audience: String(p.audience ?? ''),
    creative_angle: String(p.creative_angle ?? ''),
    landing_url: String(p.landing_url ?? p.final_url ?? p.website ?? ''),
    keywordsText: asList(p.keywords).join('\n'),
    headlinesText: asList(p.headlines).join('\n'),
    descriptionsText: asList(p.descriptions).join('\n'),
  }
}

function platformLabel(platform: string) {
  const key = (platform || '').toLowerCase()
  if (key === 'google_ads') return 'Google Ads'
  if (key === 'meta_ads') return 'Meta Ads'
  if (key === 'linkedin_ads') return 'LinkedIn Ads'
  if (key === 'tiktok_ads') return 'TikTok Ads'
  return platform.replace(/_/g, ' ') || 'Ads'
}

/** Payload shape sent as edited_inputs on approve. */
export function adsEditsToPayload(edit: AdsCampaignEdit): Record<string, unknown> {
  const budgetNum = parseBudgetUsd(edit.budget)
  return {
    platform: edit.platform.trim() || 'google_ads',
    objective: edit.objective.trim(),
    budget: budgetNum ?? edit.budget.trim(),
    budget_currency: 'USD',
    audience: edit.audience.trim() || undefined,
    creative_angle: edit.creative_angle.trim() || undefined,
    landing_url: edit.landing_url.trim(),
    keywords: asList(edit.keywordsText),
    headlines: asList(edit.headlinesText),
    descriptions: asList(edit.descriptionsText),
  }
}

type Props = {
  approval: Approval
  busy?: boolean
  onApprove: (edit: AdsCampaignEdit) => void
  onReject: () => void
  compact?: boolean
}

/** Paid ads launch: show + edit plan before money moves. */
export function AdsCampaignApprovalCard({
  approval,
  busy,
  onApprove,
  onReject,
  compact,
}: Props) {
  const [edit, setEdit] = useState(() => editFromApproval(approval))
  const label = useMemo(() => platformLabel(edit.platform), [edit.platform])
  const isGoogle = (edit.platform || '').toLowerCase() === 'google_ads'
  const budgetNum = parseBudgetUsd(edit.budget)
  const budgetOk = budgetNum != null && budgetNum > 0
  const canCreate = budgetOk && (!isGoogle || !!edit.landing_url.trim())
  const dailyHint = budgetOk && budgetNum >= 100
    ? `≈ $${Math.max(Math.round(budgetNum / 30), 1)}/day in Google (monthly ÷ 30)`
    : budgetOk
      ? `≈ $${budgetNum}/day`
      : null

  const set = <K extends keyof AdsCampaignEdit>(key: K, value: AdsCampaignEdit[K]) => {
    setEdit(prev => ({ ...prev, [key]: value }))
  }

  const fieldClass = compact
    ? 'w-full rounded-md border border-[#e6e9ef] bg-white px-2 py-1.5 text-[12px] leading-snug text-[#323338] outline-none focus:border-[#c5cad3] disabled:opacity-60'
    : 'mt-0.5 w-full rounded-md border border-gray-200 px-2 py-1.5 text-sm text-gray-900 outline-none focus:border-gray-300 disabled:opacity-60'

  const labelClass = compact
    ? 'mb-0.5 block text-[11px] font-medium text-[#6B7280]'
    : 'block text-xs font-medium text-gray-500'

  return (
    <div className={compact
      ? 'rounded-xl border border-[#FDE68A]/70 bg-gradient-to-br from-[#FFFBEB] to-[#FEF6E0] p-3 shadow-soft sm:p-[13px]'
      : 'rounded-xl border border-amber-100 bg-white p-4'}
    >
      <div className="mb-2 flex items-start gap-2">
        {compact ? (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="mt-px shrink-0" aria-hidden>
            <path d="M7 1.5L1.5 12.5h11L7 1.5Z" stroke="#F59E0B" strokeWidth="1.3" strokeLinejoin="round"/>
            <path d="M7 6v3M7 10.5v.5" stroke="#F59E0B" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
        ) : null}
        <div className="min-w-0 flex-1">
          <p className={`font-semibold leading-snug text-[#323338] ${compact ? 'text-[12.5px]' : 'text-sm text-gray-900'}`}>
            {approval.title}
          </p>
          <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
            {(approval.department_name ?? 'Marketing')}
            {` · ${label}`}
            {budgetOk ? ` · $${budgetNum}` : ' · budget required'}
            {isGoogle ? ' · creates Search + RSA (paused)' : ''}
          </p>
        </div>
      </div>

      <div className={`space-y-2 overflow-y-auto ${compact ? 'mb-2.5 max-h-[320px]' : 'mt-3 mb-3 max-h-[480px]'}`}>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Budget (USD $) · required</span>
            <input
              type="text"
              inputMode="decimal"
              value={edit.budget}
              disabled={busy}
              placeholder="e.g. 500"
              onChange={e => set('budget', e.target.value)}
              className={fieldClass}
            />
            {dailyHint ? (
              <span className="mt-0.5 block text-[10px] text-[#9CA3AF]">{dailyHint}</span>
            ) : (
              <span className="mt-0.5 block text-[10px] text-[#B45309]">Enter a USD amount before create</span>
            )}
          </label>
          <label className="block">
            <span className={labelClass}>Landing URL {isGoogle ? '(required)' : ''}</span>
            <input
              type="url"
              value={edit.landing_url}
              disabled={busy}
              placeholder="https://…"
              onChange={e => set('landing_url', e.target.value)}
              className={fieldClass}
            />
          </label>
        </div>

        <label className="block">
          <span className={labelClass}>Objective</span>
          <input
            type="text"
            value={edit.objective}
            disabled={busy}
            onChange={e => set('objective', e.target.value)}
            className={fieldClass}
          />
        </label>

        <label className="block">
          <span className={labelClass}>Audience</span>
          <input
            type="text"
            value={edit.audience}
            disabled={busy}
            onChange={e => set('audience', e.target.value)}
            className={fieldClass}
          />
        </label>

        <label className="block">
          <span className={labelClass}>Creative angle</span>
          <input
            type="text"
            value={edit.creative_angle}
            disabled={busy}
            onChange={e => set('creative_angle', e.target.value)}
            className={fieldClass}
          />
        </label>

        {isGoogle && (
          <>
            <label className="block">
              <span className={labelClass}>Keywords (one per line)</span>
              <textarea
                value={edit.keywordsText}
                rows={compact ? 3 : 4}
                disabled={busy}
                onChange={e => set('keywordsText', e.target.value)}
                className={`${fieldClass} resize-y`}
              />
            </label>
            <label className="block">
              <span className={labelClass}>RSA headlines (one per line, ≥3)</span>
              <textarea
                value={edit.headlinesText}
                rows={compact ? 3 : 4}
                disabled={busy}
                onChange={e => set('headlinesText', e.target.value)}
                className={`${fieldClass} resize-y`}
              />
            </label>
            <label className="block">
              <span className={labelClass}>RSA descriptions (one per line, ≥2)</span>
              <textarea
                value={edit.descriptionsText}
                rows={compact ? 2 : 3}
                disabled={busy}
                onChange={e => set('descriptionsText', e.target.value)}
                className={`${fieldClass} resize-y`}
              />
            </label>
          </>
        )}
      </div>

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
          disabled={busy || !canCreate}
          onClick={() => onApprove(edit)}
          className={compact
            ? 'flex h-[30px] flex-1 items-center justify-center rounded-[7px] bg-[#0D0D0D] text-[11.5px] font-bold text-white transition hover:bg-[#262626] disabled:opacity-50'
            : 'inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50'}
        >
          {busy ? '…' : isGoogle ? 'Create campaign' : 'Approve launch'}
        </button>
      </div>
    </div>
  )
}

export function isAdsCampaignApproval(ap: Approval): boolean {
  return (ap.type || '').toLowerCase() === 'ads_campaign'
}
