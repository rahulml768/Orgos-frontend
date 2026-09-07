'use client'

/**
 * Dashboard charts - a donut of work by status and a 7-day activity line.
 * Both are built from REAL data (task statuses + created_at timestamps); nothing
 * is invented. Kept compact so Recent Work / Approvals sit higher on the page.
 */

import { PieViz, LineViz } from '@/components/features/chat/visualizations/Charts'
import type { Task } from '@/types'

function ChartCard({
  title,
  subtitle,
  children,
  wash,
}: {
  title: string
  subtitle: string
  children: React.ReactNode
  wash?: string
}) {
  return (
    <div className={`rounded-xl border border-black/[0.05] p-3.5 shadow-soft sm:p-4 ${wash ?? 'bg-[var(--orgos-surface)]'}`}>
      <div className="mb-2">
        <h2 className="font-heading text-[16px] font-normal tracking-[-0.02em] text-[var(--orgos-text)]">{title}</h2>
        <p className="mt-0.5 text-[11.5px] text-[var(--orgos-text-secondary)]">{subtitle}</p>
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
  const statusData = STATUS_LABELS
    .map(s => ({ label: s.label, value: tasks.filter(t => t.status === s.key).length }))
    .filter(d => d.value > 0)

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

  // Canvas-style: activity wider, status donut compact on the right.
  return (
    <div className="mb-3 grid items-stretch gap-3 lg:grid-cols-[1.35fr_0.9fr]">
      <ChartCard title="Work activity" subtitle="Tasks created · last 7 days" wash="bg-[#f3f6fd]">
        {hasActivity ? (
          <LineViz series={lineSeries} height={148} />
        ) : (
          <p className="py-5 text-center text-[12px] text-[#9CA3AF]">No task activity in the last 7 days</p>
        )}
      </ChartCard>

      <ChartCard title="Work by status" subtitle={`${tasks.length} recent`} wash="bg-[#f6f3fc]">
        {statusData.length > 0 ? (
          <PieViz data={statusData} height={140} />
        ) : (
          <p className="py-5 text-center text-[12px] text-[#9CA3AF]">No tasks to break down yet</p>
        )}
      </ChartCard>
    </div>
  )
}
