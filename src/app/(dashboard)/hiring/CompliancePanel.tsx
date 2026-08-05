'use client'

import { ShieldCheck, AlertTriangle, Trash2, Info } from 'lucide-react'
import type { BiasAuditReport, RetentionPolicy } from '@/lib/api/hiring.api'

/**
 * The compliance view: who the automatic screen selects, and how long their data is kept.
 *
 * The presentation rule that matters here is the same one the service follows - a group
 * too small to measure is shown with its exact counts and NO percentage. A greyed-out
 * dash is read as "zero" by anyone in a hurry, so the reason is spelled out in the row
 * instead. Nothing on this screen should be quotable out of context, because everything
 * on it will eventually be quoted out of context.
 */

const CARD = 'rounded-[12px] border border-[#e6e9ef] bg-white shadow-soft'

const GROUP_LABEL: Record<string, string> = {
  unknown: 'Did not answer',
  declined: 'Declined to answer',
}

function groupName(group: string) {
  return GROUP_LABEL[group]
    ?? group.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())
}

export function CompliancePanel({ audit, retention, loading, onSweep, sweeping }: {
  audit: BiasAuditReport | null
  retention: RetentionPolicy | null
  loading: boolean
  onSweep: () => void
  sweeping: boolean
}) {
  if (loading) {
    return (
      <div className={`mb-4 px-4 py-10 text-center ${CARD}`}>
        <p className="text-[12px] text-[#9aa0b3]">Working out the numbers…</p>
      </div>
    )
  }
  if (!audit) {
    return (
      <div className={`mb-4 px-4 py-10 text-center ${CARD}`}>
        <p className="text-[12px] text-[#9aa0b3]">The compliance report could not be loaded.</p>
      </div>
    )
  }

  return (
    <div className="mb-4 space-y-4">
      {/* Headline */}
      <div className={`p-4 ${CARD}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-[#323338]">
              <ShieldCheck size={14} className="text-[#0073ea]" /> Fairness of the automatic screen
            </h2>
            <p className="mt-0.5 text-[11.5px] text-[#9aa0b3]">
              Last {audit.window_days} days · {audit.applicants} applicant
              {audit.applicants === 1 ? '' : 's'} · {audit.self_identified} answered the
              voluntary questions
              {audit.self_identification_rate_pct != null
                && ` (${audit.self_identification_rate_pct}%)`}
            </p>
          </div>
          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
            audit.flagged.length
              ? 'border-amber-200 bg-amber-50 text-amber-700'
              : audit.reportable
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-[#e6e9ef] bg-[#f5f6f8] text-[#676879]'
          }`}>
            {audit.flagged.length
              ? `${audit.flagged.length} to investigate`
              : audit.reportable ? 'Nothing below the threshold' : 'Not enough data'}
          </span>
        </div>
        <p className="mt-2 rounded-[8px] bg-[#f5f6f8] p-2.5 text-[11.5px] leading-snug text-[#676879]">
          {audit.note}
        </p>
        <p className="mt-2 flex gap-1.5 text-[10.5px] leading-snug text-[#9aa0b3]">
          <Info size={11} className="mt-px shrink-0" />
          Impact ratio compares each group&rsquo;s selection rate with the highest-selected
          group. Below {audit.impact_ratio_floor} is the four-fifths threshold. Groups under{' '}
          {audit.minimum_group_for_rate} applicants get counts only — a percentage over a
          handful of people would not mean anything.
        </p>
      </div>

      {/* Decision points */}
      {audit.decision_points.map(point => (
        <div key={point.key} className={`overflow-hidden ${CARD}`}>
          <div className="border-b border-[#f0f1f4] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[12.5px] font-semibold text-[#323338]">{point.title}</h3>
              <span className={`rounded-full px-1.5 py-px text-[9.5px] font-semibold ${
                point.automated
                  ? 'bg-[#e7f1ff] text-[#0060b9]'
                  : 'bg-[#f5f6f8] text-[#676879]'
              }`}>
                {point.automated ? 'Automated' : 'Human decision'}
              </span>
              <span className="text-[11px] text-[#9aa0b3]">
                {point.selected} of {point.eligible}
                {point.selection_rate_pct != null && ` · ${point.selection_rate_pct}% overall`}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-[#9aa0b3]">{point.description}</p>
          </div>

          {point.categories.map(category => (
            <div key={category.category} className="border-b border-[#f0f1f4] last:border-0">
              <p className="px-4 pt-2.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#9aa0b3]">
                {category.category.replace(/_/g, ' / ')}
              </p>
              {category.note && (
                <p className="px-4 pb-2.5 pt-1 text-[11px] text-[#9aa0b3]">{category.note}</p>
              )}
              <div className="scroll-region-x">
                <table className="w-full min-w-[440px] border-collapse">
                  <thead>
                    <tr className="text-left">
                      {['Group', 'Applicants', 'Selected', 'Rate', 'Impact ratio'].map(h => (
                        <th key={h} className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#9aa0b3]">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f1f4]">
                    {category.groups.map(g => (
                      <tr key={g.group} className={g.flagged ? 'bg-amber-50/50' : ''}>
                        <td className="px-4 py-2 text-[11.5px] font-medium text-[#323338]">
                          <span className="flex items-center gap-1.5">
                            {g.flagged && <AlertTriangle size={11} className="shrink-0 text-amber-600" />}
                            {groupName(g.group)}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-[11.5px] text-[#676879]">{g.eligible}</td>
                        <td className="px-4 py-2 text-[11.5px] text-[#676879]">{g.selected}</td>
                        <td className="px-4 py-2 text-[11.5px] text-[#323338]">
                          {g.selection_rate_pct != null
                            ? `${g.selection_rate_pct}%`
                            : <span className="text-[10.5px] text-[#9aa0b3]">{g.note}</span>}
                        </td>
                        <td className={`px-4 py-2 text-[11.5px] font-medium ${
                          g.flagged ? 'text-amber-700' : 'text-[#676879]'
                        }`}>
                          {g.impact_ratio != null ? g.impact_ratio.toFixed(2) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      ))}

      {/* Retention */}
      {retention && (
        <div className={`p-4 ${CARD}`}>
          <h3 className="text-[12.5px] font-semibold text-[#323338]">Data retention</h3>
          <p className="mt-1 text-[11.5px] leading-snug text-[#676879]">{retention.explanation}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-3">
            <span className="rounded-[7px] bg-[#f5f6f8] px-2.5 py-1 text-[11.5px] font-medium text-[#323338]">
              {retention.retention_days} days
            </span>
            <span className="text-[11.5px] text-[#676879]">
              {retention.due.length} application{retention.due.length === 1 ? '' : 's'} past the clock
            </span>
            {retention.due.length > 0 && (
              <button onClick={onSweep} disabled={sweeping}
                className="ml-auto inline-flex items-center gap-1.5 rounded-[8px] border border-[#e6e9ef] px-3 py-1.5 text-[11.5px] font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50">
                <Trash2 size={12} />
                {sweeping ? 'Erasing…' : `Erase ${retention.due.length} now`}
              </button>
            )}
          </div>
          <p className="mt-2 text-[10.5px] leading-snug text-[#9aa0b3]">
            Erasing destroys the name, contact details and résumé, and cannot be undone.
            The stage reached and the scores stay as an anonymous record, so fairness
            reporting published earlier does not change afterwards. Candidates still in an
            active pipeline are never swept.
          </p>
        </div>
      )}
    </div>
  )
}
