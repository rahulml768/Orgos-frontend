'use client'

/**
 * Dashboard charts - a donut of work by status and a 7-day activity line.
 * Both are built from REAL data (task statuses + created_at timestamps); nothing
 * is invented. Recharts lives behind the shared viz wrappers, imported here so the
 * dashboard gets pie + line without re-implementing charting.
 */

import { PieViz, LineViz } from '@/components/features/chat/visualizations/Charts'
import type { Task } from '@/types'

function ChartCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[#eceef2] bg-white p-4 shadow-soft sm:p-5">
      <div className="mb-3">
        <h2 className="text-[13.5px] font-bold tracking-[-0.01em] text-[#111318] sm:text-[14px]">{title}</h2>
        <p className="mt-0.5 text-[12px] text-[#676879]">{subtitle}</p>
      </div>
      {children}
    </div>
  )
}

const STATUS_LABELS: { key: string; label: string }[] = [
  { key: 'done', label: 'Done' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'pending', label: 'Pending' },
  { key: 'cancelled', label: 'Cancelled' },
]

export function DashboardCharts({ tasks }: { tasks: Task[] }) {
  // Work by status - a donut. Only statuses that actually occur appear.
  const statusData = STATUS_LABELS
    .map(s => ({ label: s.label, value: tasks.filter(t => t.status === s.key).length }))
    .filter(d => d.value > 0)

  // Work activity over the last 7 days, bucketed by created_at (real timestamps).
  const today = new Date()
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today)
    d.setDate(today.getDate() - (6 - i))
    return {
      key: d.toISOString().slice(0, 10),
      x: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    }
  })
  const byDay = new Map(days.map(d => [d.key, 0]))
  for (const t of tasks) {
    const k = (t.created_at || '').slice(0, 10)
    if (byDay.has(k)) byDay.set(k, (byDay.get(k) ?? 0) + 1)
  }
  const lineSeries = [{ name: 'Tasks created', points: days.map(d => ({ x: d.x, y: byDay.get(d.key) ?? 0 })) }]
  const hasActivity = lineSeries[0].points.some(p => p.y > 0)

  return (
    <div className="mb-4 grid items-start gap-4 lg:grid-cols-2">
      <ChartCard title="Work by status" subtitle={`${tasks.length} recent task${tasks.length === 1 ? '' : 's'}`}>
        {statusData.length > 0 ? (
          <PieViz data={statusData} />
        ) : (
          <p className="py-6 text-center text-[12.5px] text-[#9CA3AF]">No tasks to break down yet</p>
        )}
      </ChartCard>

      <ChartCard title="Work activity" subtitle="Tasks created · last 7 days">
        {hasActivity ? (
          <LineViz series={lineSeries} />
        ) : (
          <p className="py-6 text-center text-[12.5px] text-[#9CA3AF]">No task activity in the last 7 days</p>
        )}
      </ChartCard>
    </div>
  )
}
