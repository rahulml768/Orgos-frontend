'use client'

/**
 * Hiring funnel analytics.
 *
 * Two things drive every choice here. The backend never estimates - a figure it could
 * not measure comes back null, and null is not zero - so this renders "not measured yet"
 * where a dash would read as a real value of nothing. And the funnel is ONE measure
 * across ordered stages, so every bar is the same hue: colouring each stage differently
 * would encode rank as colour and double-encode what bar length already says.
 */

import type { HiringAnalytics as Analytics } from '@/lib/api/hiring.api'
import { AlertTriangle, TrendingDown } from 'lucide-react'

// Single series hue, validated against a white surface (lightness band, chroma floor
// and >= 3:1 contrast). Status red is the reserved critical step, always with an icon.
const SERIES = '#2a78d6'
const CRITICAL = '#d03b3b'

const card = 'rounded-[12px] border border-[#E8E8EC] bg-white shadow-[0_1px_3px_rgba(0,0,0,.04)]'

function StageLabel({ stage }: { stage: string }) {
  return <span className="text-[11.5px] font-medium capitalize text-[#374151]">{stage}</span>
}

export function HiringAnalyticsPanel({ data }: { data: Analytics }) {
  const { funnel, time_to_hire: tth, sources, stalls } = data
  const top = funnel.steps[0]?.count ?? 0

  return (
    <div className="mb-5 space-y-4">
      {/* Hero + KPI row. Exactly one hero figure in the view: the number the page leads
          with. The tiles beside it are context, not competition. */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-[12px] bg-[#0D0D0D] p-5 shadow-[0_4px_16px_rgba(0,0,0,.10)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.6px] text-white/45">
            Median time to hire
          </p>
          {tth.median_days != null ? (
            <>
              <p className="mt-2 text-[52px] font-bold leading-none tracking-[-0.02em] text-white">
                {tth.median_days}
                <span className="ml-1.5 text-[17px] font-semibold text-white/50">days</span>
              </p>
              <p className="mt-3 text-[11.5px] text-white/45">
                From {tth.measured_hires} hire{tth.measured_hires === 1 ? '' : 's'}
                {tth.fastest_days != null && ` · fastest ${tth.fastest_days}d, slowest ${tth.slowest_days}d`}
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.01em] text-white/85">
                Not measured yet
              </p>
              <p className="mt-2.5 text-[11.5px] text-white/45">
                Needs at least one hire that ran through the pipeline end to end.
              </p>
            </>
          )}
          {/* Said out loud rather than folded into the median - a number built from four
              of forty rows must never read as if it described all forty. */}
          {tth.not_measurable > 0 && (
            <p className="mt-1.5 text-[11.5px] text-amber-300/70">
              {tth.not_measurable} earlier hire{tth.not_measurable === 1 ? '' : 's'} had no
              timestamps and {tth.not_measurable === 1 ? 'is' : 'are'} excluded.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 lg:col-span-2">
          <StatTile label="Candidates" value={data.candidates} sub={`across ${data.requisitions} role${data.requisitions === 1 ? '' : 's'}`} />
          <StatTile label="Hired" value={funnel.steps.find(s => s.stage === 'hired')?.count ?? 0}
            sub={funnel.steps.find(s => s.stage === 'hired')?.from_applied_pct != null
              ? `${funnel.steps.find(s => s.stage === 'hired')!.from_applied_pct}% of applicants`
              : 'no applicants yet'} />
          <StatTile label="Rejected" value={funnel.rejected} sub={funnel.withdrawn ? `${funnel.withdrawn} withdrew` : 'none withdrew'} />
          <StatTile label="Stalled roles" value={stalls.length}
            sub={stalls.length ? 'no movement in 14+ days' : 'everything is moving'}
            alert={stalls.length > 0} />
        </div>
      </div>

      {/* Funnel */}
      <div className={card}>
        <div className="flex items-center justify-between border-b border-[#F0F0F2] px-4 py-3">
          <h2 className="text-[13px] font-semibold text-[#0D0D0D]">Funnel</h2>
          <span className="text-[11px] text-[#9CA3AF]">counted from what the pipeline recorded</span>
        </div>

        {top === 0 ? (
          <p className="px-4 py-10 text-center text-[12px] text-[#9CA3AF]">
            No candidates yet - nothing to measure.
          </p>
        ) : (
          <div className="space-y-2.5 p-4">
            {funnel.steps.map(step => (
              <div key={step.stage}>
                <div className="mb-1 flex items-baseline justify-between gap-3">
                  <StageLabel stage={step.stage} />
                  {/* Values are direct-labelled, so nothing is carried by colour alone
                      and no hover is needed to read the chart. */}
                  <span className="text-[11.5px] text-[#9CA3AF]">
                    <span className="text-[13px] font-bold text-[#0D0D0D]">{step.count}</span>
                    {step.from_previous_pct != null && ` · ${step.from_previous_pct}% of previous`}
                  </span>
                </div>
                <div
                  className="h-[14px] w-full rounded-[3px] bg-[#F4F4F5]"
                  title={step.from_applied_pct != null
                    ? `${step.count} of ${top} applicants (${step.from_applied_pct}%)`
                    : `${step.count} applicants`}
                >
                  {/* Square at the baseline, 4px rounded at the data end. */}
                  <div
                    className="h-full rounded-l-[0px] rounded-r-[4px]"
                    style={{ width: `${Math.max((step.count / top) * 100, step.count ? 1.5 : 0)}%`, background: SERIES }}
                  />
                </div>
              </div>
            ))}

            {funnel.biggest_drop && (
              <div className="mt-3.5 flex items-start gap-2 rounded-[9px] bg-[#FAFAFA] px-3 py-2.5">
                <TrendingDown size={13} className="mt-px shrink-0 text-[#9CA3AF]" />
                <p className="text-[11.5px] text-[#374151]">
                  Biggest drop is <span className="font-semibold text-[#0D0D0D]">{funnel.biggest_drop.from} → {funnel.biggest_drop.to}</span>
                  {' '}- {funnel.biggest_drop.lost} lost
                  {funnel.biggest_drop.drop_pct != null && ` (${funnel.biggest_drop.drop_pct}%)`}.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Sources: five measures per channel is a table, not a chart. */}
        <div className={`${card} overflow-hidden`}>
          <div className="border-b border-[#F0F0F2] px-4 py-3">
            <h2 className="text-[13px] font-semibold text-[#0D0D0D]">Where hires come from</h2>
            <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
              Applications are easy to get. This ranks by hires.
            </p>
          </div>
          {sources.length === 0 ? (
            <p className="px-4 py-10 text-center text-[12px] text-[#9CA3AF]">No candidates yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[11.5px] [font-variant-numeric:tabular-nums]">
                <thead>
                  <tr className="border-b border-[#F5F5F7] text-[10px] uppercase tracking-[0.4px] text-[#9CA3AF]">
                    <th className="px-4 py-2 text-left font-semibold">Source</th>
                    <th className="px-2 py-2 text-right font-semibold">Applied</th>
                    <th className="px-2 py-2 text-right font-semibold">Interviewed</th>
                    <th className="px-2 py-2 text-right font-semibold">Hired</th>
                    <th className="px-4 py-2 text-right font-semibold">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F5F7]">
                  {sources.map(s => (
                    <tr key={s.source}>
                      <td className="px-4 py-2.5 font-medium capitalize text-[#0D0D0D]">
                        {s.source.replace(/_/g, ' ')}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[#374151]">{s.applied}</td>
                      <td className="px-2 py-2.5 text-right text-[#374151]">{s.interviewed}</td>
                      <td className="px-2 py-2.5 text-right font-semibold text-[#0D0D0D]">{s.hired}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-2">
                          <div className="h-[6px] w-[52px] shrink-0 overflow-hidden rounded-[3px] bg-[#F4F4F5]">
                            <div className="h-full rounded-r-[3px]"
                              style={{ width: `${s.hire_rate_pct ?? 0}%`, background: SERIES }} />
                          </div>
                          <span className="w-[38px] text-right text-[#374151]">
                            {s.hire_rate_pct != null ? `${s.hire_rate_pct}%` : '-'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Stage durations + stalls */}
        <div className={`${card} overflow-hidden`}>
          <div className="border-b border-[#F0F0F2] px-4 py-3">
            <h2 className="text-[13px] font-semibold text-[#0D0D0D]">How long each step takes</h2>
            <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
              Median days, from hires where both ends were timestamped.
            </p>
          </div>
          <div className="divide-y divide-[#F5F5F7]">
            {Object.entries(tth.stages).map(([leg, v]) => (
              <div key={leg} className="flex items-center justify-between px-4 py-2.5">
                <span className="text-[11.5px] capitalize text-[#374151]">
                  {leg.replace('to_', 'to ').replace(/_/g, ' ')}
                </span>
                <span className="text-[11.5px] text-[#9CA3AF] [font-variant-numeric:tabular-nums]">
                  {v.median_days != null ? (
                    <>
                      <span className="text-[13px] font-bold text-[#0D0D0D]">{v.median_days}</span>d
                      {' '}· {v.measured} measured
                    </>
                  ) : 'not measured yet'}
                </span>
              </div>
            ))}
          </div>

          {stalls.length > 0 && (
            <div className="border-t border-[#F0F0F2]">
              <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.4px] text-[#9CA3AF]">
                Stalled
              </p>
              {stalls.slice(0, 5).map(s => (
                <div key={s.requisition_id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    {/* Icon + label, never colour alone - the status step is deliberately
                        low-contrast on a light surface. */}
                    <AlertTriangle size={12} className="shrink-0" style={{ color: CRITICAL }} />
                    <span className="truncate text-[11.5px] font-medium text-[#0D0D0D]">{s.title}</span>
                  </div>
                  <span className="shrink-0 text-[11.5px] [font-variant-numeric:tabular-nums]" style={{ color: CRITICAL }}>
                    idle {s.idle_days}d
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function StatTile({ label, value, sub, alert }: {
  label: string
  value: number
  sub?: string
  alert?: boolean
}) {
  return (
    <div className={`${card} p-4`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.5px] text-[#9CA3AF]">{label}</p>
      <p className="mt-1.5 text-[28px] font-bold leading-none tracking-[-0.01em]"
        style={{ color: alert ? CRITICAL : '#0D0D0D' }}>
        {value}
      </p>
      {sub && <p className="mt-1.5 text-[11px] text-[#9CA3AF]">{sub}</p>}
    </div>
  )
}
