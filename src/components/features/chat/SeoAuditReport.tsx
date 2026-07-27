'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, Copy, Check, Download, ExternalLink } from 'lucide-react'
import type { ActionTaken, DeliverableFile } from '@/lib/api/chat.api'
import { useAuthToken } from '@/hooks/useAuthToken'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

type TeamRef = { name?: string; role?: string }

export type SeoIssuePreview = {
  id?: string
  title: string
  category?: string
  severity?: string
  status?: string
  score_impact?: number
  recommendation?: string
  impact?: string
  why_matters?: string
  evidence?: string
  fix_steps?: string[]
  effort?: string
  affected_pages?: string[]
  schema_code?: string | null
  detected_by?: TeamRef
  verified_by?: TeamRef
  ready_for?: string
  detail?: string
}

export type SeoCategory = {
  id?: string
  name: string
  icon?: string
  index?: number
  score: number
  status?: string
  present?: Array<{ title: string; detail?: string }>
  issues?: Array<{ title: string; detail?: string; severity?: string }>
}

export type SeoPreview = {
  variant?: 'seo_executive' | 'seo_deep_dive' | string
  title?: string
  subtitle?: string
  overall?: number
  overall_label?: string
  grade?: string
  summary_blurb?: string
  scores?: Array<{ label: string; value: number; status?: string }>
  categories?: SeoCategory[]
  counts?: { critical?: number; warnings?: number; info?: number; total?: number }
  top_critical?: SeoIssuePreview[]
  quick_wins?: SeoIssuePreview[]
  long_term_wins?: string[]
  strengths?: string[]
  gaps?: string[]
  issues?: SeoIssuePreview[]
  meta?: { host?: string; pages_audited?: number; audit_date?: string; url?: string }
  team?: { detected_by?: TeamRef; verified_by?: TeamRef }
  deep_dive_available?: boolean
}

function scoreColor(v: number): string {
  if (v >= 90) return '#16A34A'
  if (v >= 75) return '#15803D'
  if (v >= 60) return '#D97706'
  if (v >= 40) return '#EA580C'
  return '#DC2626'
}

function scorePillBg(v: number): string {
  if (v >= 75) return '#DCFCE7'
  if (v >= 60) return '#FEF3C7'
  if (v >= 40) return '#FFEDD5'
  return '#FEE2E2'
}

function severityTone(sev?: string): { bg: string; fg: string; label: string } {
  const s = (sev || '').toLowerCase()
  if (s === 'critical' || s === 'issue') return { bg: '#FEF2F2', fg: '#B91C1C', label: 'Critical' }
  if (s === 'warning') return { bg: '#FFFBEB', fg: '#B45309', label: 'Warning' }
  return { bg: '#F1F5F9', fg: '#334155', label: 'Info' }
}

export function collectSeoPreviews(actions?: ActionTaken[], files?: DeliverableFile[]): SeoPreview[] {
  const out: SeoPreview[] = []
  const seen = new Set<string>()
  const push = (p?: SeoPreview | null) => {
    if (!p || !p.variant) return
    const key = `${p.variant}:${p.title}:${p.overall}`
    if (seen.has(key)) return
    seen.add(key)
    out.push(p)
  }
  for (const a of actions || []) {
    const anyA = a as ActionTaken & { seo_preview?: SeoPreview }
    if (anyA.seo_preview) push(anyA.seo_preview)
    for (const f of a.files || []) {
      const ff = f as DeliverableFile & { seo_preview?: SeoPreview }
      if (ff.seo_preview) push(ff.seo_preview)
    }
  }
  for (const f of files || []) {
    const ff = f as DeliverableFile & { seo_preview?: SeoPreview }
    if (ff.seo_preview) push(ff.seo_preview)
  }
  return out
}

function ScoreRing({ score, label }: { score: number; label?: string }) {
  const col = scoreColor(score)
  const circ = 2 * Math.PI * 44
  const off = circ * (1 - Math.min(100, Math.max(0, score)) / 100)
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="108" height="108" viewBox="0 0 108 108">
        <circle cx="54" cy="54" r="44" fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="9" />
        <circle
          cx="54" cy="54" r="44" fill="none" stroke={col} strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={off}
          transform="rotate(-90 54 54)"
        />
        <text x="54" y="50" textAnchor="middle" fontSize="28" fontWeight="800" fill="#fff">{score}</text>
        <text x="54" y="70" textAnchor="middle" fontSize="11" fill="rgba(255,255,255,.7)">/ 100</text>
      </svg>
      {label ? <p className="text-xs text-white/70">{label}</p> : null}
    </div>
  )
}

function TeamLine({ preview }: { preview: SeoPreview }) {
  const d = preview.team?.detected_by
  if (!d) return null
  return (
    <div className="flex flex-wrap gap-3 text-[11px] text-[#64748B]">
      <span>Detected by <strong className="text-[#1B2430]">{d.name}</strong>{d.role ? ` · ${d.role}` : ''}</span>
    </div>
  )
}

function CopyButton({ text }: { text: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setOk(true)
          setTimeout(() => setOk(false), 1500)
        } catch { /* ignore */ }
      }}
      className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-[#334155] hover:bg-[#F8FAFC]"
    >
      {ok ? <Check size={12} /> : <Copy size={12} />}
      {ok ? 'Copied' : 'Copy code'}
    </button>
  )
}

function DownloadHtml({ file, dark }: { file?: DeliverableFile; dark?: boolean }) {
  const { getToken } = useAuthToken()
  const [busy, setBusy] = useState(false)
  if (!file?.report_id || !file?.name) return null
  const isExternal = Boolean(file.url?.startsWith('http'))

  const onClick = async () => {
    if (busy) return
    if (isExternal && file.url) {
      window.open(file.url, '_blank', 'noopener,noreferrer')
      return
    }
    setBusy(true)
    try {
      const token = await getToken()
      if (!token) return
      const path = `${API_BASE.replace(/\/$/, '')}/deliverables/${file.report_id}/${encodeURIComponent(file.name)}`
      const res = await fetch(path, { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error('download failed')
      const blob = await res.blob()
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = file.name
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(objectUrl)
    } catch { /* retryable */ }
    finally { setBusy(false) }
  }

  return (
    <button
      type="button"
      onClick={() => { void onClick() }}
      disabled={busy}
      className={dark
        ? 'inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-white/20 disabled:opacity-60'
        : 'inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-60'}
    >
      {isExternal ? <ExternalLink size={12} /> : <Download size={12} />}
      Download HTML
    </button>
  )
}

/** Monday-style score strip across the top */
function ScoreStrip({ categories }: { categories: SeoCategory[] }) {
  const chips = categories.filter(c => c.id !== 'overall' || categories.length <= 1)
  const show = categories.length ? categories : chips
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-4">
      {show.map(c => {
        const col = scoreColor(c.score)
        return (
          <div
            key={c.id || c.name}
            className="rounded-xl border bg-white px-3 py-3 text-center shadow-sm"
            style={{ borderColor: `${col}44` }}
          >
            <p className="text-2xl font-extrabold tabular-nums" style={{ color: col }}>{c.score}</p>
            <p className="mt-1 text-[11px] font-semibold text-[#1B2430]">{c.name}</p>
            <p className="mt-0.5 text-[10px] font-medium" style={{ color: col }}>{c.status}</p>
          </div>
        )
      })}
    </div>
  )
}

/** Monday-style category card: What's Present | Issues Found */
function CategorySectionCard({ cat }: { cat: SeoCategory }) {
  if (cat.id === 'overall') return null
  const col = scoreColor(cat.score)
  const present = cat.present || []
  const issues = cat.issues || []
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] px-5 py-4">
        <h4 className="text-[15px] font-bold text-[#0F172A]">
          <span className="mr-1.5">{cat.icon || '📄'}</span>
          {cat.index != null ? `${cat.index}. ` : ''}{cat.name}
        </h4>
        <span
          className="rounded-full px-2.5 py-1 text-[11px] font-bold"
          style={{ background: scorePillBg(cat.score), color: col }}
        >
          Score: {cat.score}/100
        </span>
      </div>
      <div className="grid gap-0 md:grid-cols-2">
        <div className="border-b border-[#F1F5F9] px-5 py-4 md:border-b-0 md:border-r">
          <p className="mb-3 flex items-center gap-1.5 text-[12px] font-bold text-[#15803D]">
            <span>✓</span> What&apos;s Present
          </p>
          {present.length === 0 ? (
            <p className="text-[13px] text-[#94A3B8]">Nothing notable in this crawl for this category.</p>
          ) : (
            <ul className="space-y-3">
              {present.map((p, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#DCFCE7] text-[11px] font-bold text-[#15803D]">✓</span>
                  <div>
                    <p className="text-[13px] font-semibold text-[#0F172A]">{p.title}</p>
                    {p.detail ? <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">{p.detail}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="px-5 py-4">
          <p className="mb-3 flex items-center gap-1.5 text-[12px] font-bold text-[#B45309]">
            <span>⚠</span> Issues Found
          </p>
          {issues.length === 0 ? (
            <p className="text-[13px] text-[#94A3B8]">No issues flagged in this category.</p>
          ) : (
            <ul className="space-y-3">
              {issues.map((iss, i) => {
                const crit = (iss.severity || '').toLowerCase() === 'critical'
                return (
                  <li key={i} className="flex gap-2.5">
                    <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      crit ? 'bg-[#FEE2E2] text-[#B91C1C]' : 'bg-[#FEF3C7] text-[#B45309]'
                    }`}>
                      {crit ? '✕' : '!'}
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold text-[#0F172A]">{iss.title}</p>
                      {iss.detail ? <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">{iss.detail}</p> : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

/** Monday 4-box executive summary */
function ExecutiveSummaryBoxes({ preview }: { preview: SeoPreview }) {
  const boxes = [
    {
      title: 'Key Strengths',
      tone: 'green' as const,
      items: preview.strengths || [],
    },
    {
      title: 'Critical Gaps',
      tone: 'red' as const,
      items: preview.gaps || [],
    },
    {
      title: 'Quick Wins (This Week)',
      tone: 'amber' as const,
      items: (preview.quick_wins || []).map(q => q.title),
    },
    {
      title: 'Long-Term Wins',
      tone: 'blue' as const,
      items: preview.long_term_wins || [],
    },
  ]
  const toneCls = {
    green: { wrap: 'border-[#BBF7D0] bg-[#F0FDF4]', title: 'text-[#15803D]', bullet: 'text-[#16A34A]' },
    red: { wrap: 'border-[#FECACA] bg-[#FEF2F2]', title: 'text-[#B91C1C]', bullet: 'text-[#DC2626]' },
    amber: { wrap: 'border-[#FDE68A] bg-[#FFFBEB]', title: 'text-[#B45309]', bullet: 'text-[#D97706]' },
    blue: { wrap: 'border-[#BFDBFE] bg-[#EFF6FF]', title: 'text-[#1D4ED8]', bullet: 'text-[#2563EB]' },
  }
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
      <div className="border-b border-[#F1F5F9] px-5 py-4">
        <h4 className="text-[15px] font-bold text-[#0F172A]">📊 Executive Summary</h4>
        {preview.summary_blurb ? (
          <p className="mt-2 text-[13px] leading-relaxed text-[#475569]">{preview.summary_blurb}</p>
        ) : null}
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        {boxes.map(b => {
          const t = toneCls[b.tone]
          return (
            <div key={b.title} className={`rounded-xl border px-4 py-3 ${t.wrap}`}>
              <p className={`text-[12px] font-bold ${t.title}`}>{b.title}</p>
              <ul className="mt-2 space-y-1.5">
                {(b.items.length ? b.items : ['—']).map((item, i) => (
                  <li key={i} className="flex gap-2 text-[12px] leading-snug text-[#334155]">
                    <span className={`shrink-0 font-bold ${t.bullet}`}>•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function IssueRow({
  issue,
  defaultOpen = false,
}: {
  issue: SeoIssuePreview
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  const tone = severityTone(issue.severity || issue.status)
  return (
    <div className="overflow-hidden rounded-xl border border-[#E8ECF1] bg-white">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-[#F8FAFC]"
      >
        <span
          className="mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
          style={{ background: tone.bg, color: tone.fg }}
        >
          {tone.label}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#0F172A]">{issue.title}</p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            {issue.category || 'SEO'}
            {issue.score_impact != null ? ` · +${issue.score_impact} potential` : ''}
            {issue.effort ? ` · ${issue.effort}` : ''}
          </p>
        </div>
        <span className="text-[11px] font-medium text-[#1D4ED8]">
          {open ? 'Hide' : 'View details'}
        </span>
        <ChevronDown size={16} className={`mt-0.5 text-[#94A3B8] transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <div className="space-y-3 border-t border-[#EEF2F7] bg-[#FAFBFC] px-4 py-3 text-[13px] text-[#334155]">
          {issue.why_matters ? (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#94A3B8]">Why this matters</p>
              <p className="mt-1 leading-relaxed">{issue.why_matters}</p>
            </div>
          ) : null}
          {issue.evidence ? (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#94A3B8]">Evidence</p>
              <p className="mt-1 leading-relaxed">{issue.evidence}</p>
            </div>
          ) : null}
          {(issue.fix_steps || []).length > 0 ? (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#94A3B8]">Recommended fix</p>
              <ol className="mt-1 list-decimal space-y-1 pl-4">
                {(issue.fix_steps || []).map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            </div>
          ) : issue.recommendation ? (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#94A3B8]">Recommended fix</p>
              <p className="mt-1 leading-relaxed">{issue.recommendation}</p>
            </div>
          ) : null}
          {issue.schema_code ? (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#94A3B8]">Schema snippet</p>
                <CopyButton text={issue.schema_code} />
              </div>
              <pre className="overflow-x-auto rounded-lg bg-[#0F172A] p-3 text-[11px] text-[#E2E8F0]">{issue.schema_code}</pre>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-[#E8ECF1] pt-2 text-[11px] text-[#64748B]">
            {issue.detected_by?.name ? <span>Detected by <strong>{issue.detected_by.name}</strong></span> : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function SeoExecutiveReport({
  preview,
  file,
  onAskDeepDive,
}: {
  preview: SeoPreview
  file?: DeliverableFile
  onAskDeepDive?: () => void
}) {
  const categories = preview.categories || []
  const counts = preview.counts || {}
  const scoreCats = categories.length
    ? categories
    : (preview.scores || []).map(s => ({
        id: s.label, name: s.label, score: s.value, status: s.status, present: [], issues: [],
      }))

  return (
    <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-[#F3F4F6] shadow-sm">
      {/* Header — Monday dark bar */}
      <div className="bg-[#0B1F3A] px-5 py-5 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/55">Comprehensive SEO Audit Report</p>
            <h3 className="mt-1 text-xl font-bold tracking-tight">{preview.title || 'SEO Audit'}</h3>
            <p className="mt-1 text-sm text-white/70">{preview.subtitle}</p>
            <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-[11px] text-white/65 sm:grid-cols-4">
              {preview.meta?.url || preview.meta?.host ? (
                <div>
                  <p className="text-white/45">Target URL</p>
                  <p className="truncate font-medium text-white/90">{preview.meta?.url || preview.meta?.host}</p>
                </div>
              ) : null}
              {preview.meta?.audit_date ? (
                <div>
                  <p className="text-white/45">Audit Date</p>
                  <p className="font-medium text-white/90">{preview.meta.audit_date}</p>
                </div>
              ) : null}
              {preview.meta?.pages_audited != null ? (
                <div>
                  <p className="text-white/45">Pages</p>
                  <p className="font-medium text-white/90">{preview.meta.pages_audited} audited</p>
                </div>
              ) : null}
              <div>
                <p className="text-white/45">Issues</p>
                <p className="font-medium text-white/90">
                  {counts.critical ?? 0} critical · {counts.warnings ?? 0} warnings
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <ScoreRing score={preview.overall ?? 0} label={preview.overall_label} />
            {preview.grade ? (
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold">Grade {preview.grade}</span>
            ) : null}
            <DownloadHtml file={file} dark />
          </div>
        </div>
      </div>

      <div className="space-y-4 p-4">
        <ScoreStrip categories={scoreCats} />

        {categories.filter(c => c.id !== 'overall').map(cat => (
          <CategorySectionCard key={cat.id || cat.name} cat={cat} />
        ))}

        <ExecutiveSummaryBoxes preview={preview} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8ECF1] bg-white px-4 py-3">
        <TeamLine preview={preview} />
        {preview.deep_dive_available && onAskDeepDive ? (
          <button
            type="button"
            onClick={onAskDeepDive}
            className="rounded-lg bg-[#0B1F3A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#123458]"
          >
            View Deep Dive report →
          </button>
        ) : null}
      </div>
    </div>
  )
}

export function SeoDeepDiveReport({
  preview,
  file,
}: {
  preview: SeoPreview
  file?: DeliverableFile
}) {
  const issues = preview.issues || []
  const categories = preview.categories || []
  const sorted = useMemo(
    () => [...issues].sort((a, b) => {
      const rank = (s?: string) => ({ critical: 0, warning: 1, info: 2 }[(s || '').toLowerCase()] ?? 3)
      return rank(a.severity) - rank(b.severity)
    }),
    [issues],
  )

  return (
    <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-[#F3F4F6] shadow-sm">
      <div className="bg-[#0B1F3A] px-5 py-5 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/55">Deep dive report</p>
            <h3 className="mt-1 text-xl font-bold tracking-tight">{preview.title || 'SEO Deep Dive'}</h3>
            <p className="mt-1 text-sm text-white/70">{preview.subtitle}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <ScoreRing score={preview.overall ?? 0} label={preview.overall_label} />
            <DownloadHtml file={file} dark />
          </div>
        </div>
      </div>

      <div className="space-y-4 p-4">
        {categories.length > 0 ? (
          <>
            <ScoreStrip categories={categories} />
            {categories.filter(c => c.id !== 'overall').map(cat => (
              <CategorySectionCard key={cat.id || cat.name} cat={cat} />
            ))}
          </>
        ) : null}

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
            All issues · tap to expand
          </p>
          {sorted.map((i, idx) => (
            <IssueRow key={i.id || idx} issue={i} defaultOpen={idx === 0} />
          ))}
        </div>
      </div>

      <div className="border-t border-[#E8ECF1] bg-white px-4 py-3">
        <TeamLine preview={preview} />
      </div>
    </div>
  )
}

export function SeoAuditReports({
  actions,
  files,
  onAskDeepDive,
}: {
  actions?: ActionTaken[]
  files?: DeliverableFile[]
  onAskDeepDive?: () => void
}) {
  const previews = collectSeoPreviews(actions, files)
  if (!previews.length) return null

  const fileFor = (p: SeoPreview) =>
    (files || []).find(f => {
      const ff = f as DeliverableFile & { seo_preview?: SeoPreview; report_variant?: string }
      return ff.seo_preview?.variant === p.variant || ff.report_variant === p.variant
        || (p.variant === 'seo_executive' && /executive/i.test(f.name || f.title || ''))
        || (p.variant === 'seo_deep_dive' && /deep/i.test(f.name || f.title || ''))
    })

  return (
    <div className="space-y-4">
      {previews.map((p, i) =>
        p.variant === 'seo_deep_dive' ? (
          <SeoDeepDiveReport key={`${p.variant}-${i}`} preview={p} file={fileFor(p)} />
        ) : (
          <SeoExecutiveReport
            key={`${p.variant}-${i}`}
            preview={p}
            file={fileFor(p)}
            onAskDeepDive={p.deep_dive_available ? onAskDeepDive : undefined}
          />
        ),
      )}
    </div>
  )
}
