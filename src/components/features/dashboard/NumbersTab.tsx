'use client'

import { AlertTriangle, Check, Sparkles } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { useBudget, useForecasts } from '@/hooks/useHome'
import type { DepartmentForecast } from '@/lib/api/forecasts.api'
import type { Department, Task } from '@/types'
import { DashboardCharts } from './DashboardCharts'
import { EmptyNote, Panel, PanelLink, SkeletonRows } from './parts'

type Insight = { good: boolean; title: string; sub: string }

// A plain read of each department's forecast; every line maps to a real field.
function insightsFrom(departments: Department[], forecasts: Record<string, DepartmentForecast>): Insight[] {
  const out: Insight[] = []
  for (const d of departments) {
    const fc = forecasts[d.id]
    if (!fc) continue
    const sr = Math.round(fc.success_rate <= 1 ? fc.success_rate * 100 : fc.success_rate)
    if (fc.trend === 'declining') out.push({ good: false, title: `${d.name} is trending down`, sub: `${sr}% success rate - worth a look` })
    else if (fc.trend === 'improving') out.push({ good: true, title: `${d.name} is improving`, sub: `${sr}% success rate and climbing` })
    if (fc.bottleneck_role) out.push({ good: false, title: `${d.name}: ${fc.bottleneck_role} is the bottleneck`, sub: 'Slowing throughput this week' })
    if (sr >= 85 && fc.trend !== 'declining') out.push({ good: true, title: `${d.name} is performing well`, sub: `${sr}% success rate` })
  }
  return out.filter((x, i, all) => all.findIndex(y => y.title === x.title) === i).slice(0, 6)
}

const STATUS: Record<string, { label: string; cls: string }> = {
  done: { label: 'Done', cls: 'bg-[#F0FDF4] text-[#16A34A]' },
  in_progress: { label: 'In progress', cls: 'bg-[#EFF6FF] text-[#2563EB]' },
  pending: { label: 'Pending', cls: 'bg-[#F3F4F6] text-[#6B7280]' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-50 text-red-500' },
}

// Share of dated tasks that are not overdue.
function OnTrack({ tasks }: { tasks: Task[] }) {
  const dated = tasks.filter(t => t.due_date)
  if (!dated.length) return null
  const overdue = dated.filter(t => t.is_overdue).length
  const pct = Math.round(((dated.length - overdue) / dated.length) * 100)
  return (
    <Panel title="On track" action={<span className="font-heading text-[26px] leading-none tracking-[-0.03em] text-[var(--orgos-text)]">{pct}%</span>}>
      <div className="h-2.5 overflow-hidden rounded-full bg-[#eef0f3]"><div className="h-full rounded-full bg-[#22C55E]" style={{ width: `${pct}%` }} /></div>
      <p className="mt-2 text-[12px] text-[var(--orgos-text-secondary)]"><b className="text-[#16A34A]">{dated.length - overdue}</b> on time{overdue > 0 && <> · <b className="text-[#DC2626]">{overdue}</b> overdue</>}</p>
    </Panel>
  )
}

// The numbers view: spend, work charts, forecasts and recent work - loaded only when opened.
export function NumbersTab({ tasks, departments, loading }: { tasks: Task[]; departments: Department[]; loading: boolean }) {
  const budget = useBudget(true)
  const forecasts = useForecasts(departments.map(d => d.id), true)
  const insights = insightsFrom(departments, forecasts.data ?? {})
  return (
    <div className="space-y-4">
      {budget.data && (
        <p className="text-[12.5px] text-[var(--orgos-text-secondary)]">AI spend this month: <b className="text-[var(--orgos-text)]">${Math.round(budget.data.used_cost_usd).toLocaleString('en-US')}</b></p>
      )}
      {loading ? <SkeletonRows rows={4} /> : tasks.length > 0 && <DashboardCharts tasks={tasks} />}
      <div className="grid gap-4 lg:grid-cols-2">
        <OnTrack tasks={tasks} />
        {insights.length > 0 && (
          <Panel title={<span className="inline-flex items-center gap-2"><Sparkles size={14} className="text-[#5B3DF5]" aria-hidden="true" />From the forecasts</span>}>
            <ul className="space-y-2">
              {insights.map(i => (
                <li key={i.title} className="flex items-start gap-2.5">
                  {i.good ? <Check size={15} className="mt-0.5 shrink-0 text-[#16A34A]" aria-hidden="true" /> : <AlertTriangle size={15} className="mt-0.5 shrink-0 text-[#D97706]" aria-hidden="true" />}
                  <span><span className="block text-[13px] font-semibold text-[var(--orgos-text)]">{i.title}</span><span className="text-[12px] text-[var(--orgos-text-muted)]">{i.sub}</span></span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
      <Panel title="Recent work" action={<PanelLink href={`${ROUTES.WORK}?tab=all`} />}>
        {loading ? <SkeletonRows rows={5} /> : tasks.length === 0 ? <EmptyNote title="No work yet." hint="Teams create tasks as they go." /> : (
          <ul className="divide-y divide-[#f1ede6]">
            {tasks.slice(0, 8).map(t => {
              const s = STATUS[t.status] ?? { label: t.status, cls: 'bg-[#F3F4F6] text-[#6B7280]' }
              return (
                <li key={t.id} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-[var(--orgos-text)]">{t.title}</span>
                    <span className="block truncate text-[11.5px] text-[var(--orgos-text-muted)]">{t.department_name ?? 'Unassigned'}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${s.cls}`}>{s.label}</span>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
    </div>
  )
}
