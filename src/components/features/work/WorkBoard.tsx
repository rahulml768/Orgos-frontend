'use client'

import Link from 'next/link'
import { Briefcase, Presentation, ShieldAlert } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import type { WorkspaceSummary } from '@/lib/api/work.api'

export type WorkLane = 'pending' | 'waiting' | 'progress' | 'done'

export function workLane(item: WorkspaceSummary): WorkLane {
  const status = (item.status || '').toLowerCase()
  if (item.workspace_status === 'done' || status === 'done' || status === 'completed') return 'done'
  if (item.needs_approval) return 'waiting'
  if (status === 'pending' && !item.has_deliverable) return 'pending'
  return 'progress'
}

const LANES: {
  id: WorkLane
  label: string
  empty: string
  dot: string
  wash: string
}[] = [
  { id: 'pending', label: 'Pending', empty: 'Nothing queued', dot: 'bg-[#6b82d4]', wash: 'bg-[#f3f6fd]' },
  { id: 'waiting', label: 'Needs you', empty: 'No approvals waiting', dot: 'bg-[#d4a05a]', wash: 'bg-[#fbf6ee]' },
  { id: 'progress', label: 'In progress', empty: 'Nothing in motion', dot: 'bg-[#b9a3e8]', wash: 'bg-[#f6f3fc]' },
  { id: 'done', label: 'Done', empty: 'Nothing completed yet', dot: 'bg-[#6b8f74]', wash: 'bg-[#f3f7f4]' },
]

export function WorkBoard({ items }: { items: WorkspaceSummary[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
      {LANES.map(lane => {
        const cards = items.filter(i => workLane(i) === lane.id)
        return (
          <section key={lane.id} className={`flex min-h-[320px] flex-col rounded-2xl ${lane.wash} p-3`}>
            <div className="mb-3 flex items-center gap-2 px-1">
              <span className={`h-2 w-2 rounded-full ${lane.dot}`} />
              <h3 className="text-[13px] font-semibold text-[var(--orgos-text)]">{lane.label}</h3>
              <span className="text-[12px] text-[var(--orgos-text-muted)]">{cards.length}</span>
            </div>
            <div className="flex flex-1 flex-col gap-2.5">
              {cards.length === 0 ? (
                <p className="px-1 pt-8 text-center text-[12.5px] text-[var(--orgos-text-muted)]">{lane.empty}</p>
              ) : (
                cards.map(item => <BoardCard key={item.id} item={item} />)
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function BoardCard({ item }: { item: WorkspaceSummary }) {
  const Icon = item.slide_count > 0 ? Presentation : Briefcase
  return (
    <Link
      href={`${ROUTES.WORK}/${item.id}`}
      className="rounded-xl border border-black/[0.05] bg-white p-3.5 shadow-soft transition hover:border-[#d6cfc4]"
    >
      <div className="mb-2 flex items-start gap-2">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--orgos-surface-subtle)] text-[var(--orgos-text-secondary)]">
          <Icon size={13} />
        </span>
        <p className="min-w-0 flex-1 text-[13px] font-semibold leading-snug text-[var(--orgos-text)]">
          {item.title}
        </p>
      </div>
      {(item.department_name || item.assigned_to) && (
        <p className="truncate text-[11.5px] text-[var(--orgos-text-muted)]">
          {[item.department_name, item.assigned_to].filter(Boolean).join(' · ')}
        </p>
      )}
      {item.preview && (
        <p className="mt-1.5 line-clamp-2 text-[12px] leading-snug text-[var(--orgos-text-secondary)]">
          {item.preview}
        </p>
      )}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {item.needs_approval && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f8eee2] px-2 py-0.5 text-[10px] font-semibold text-[#8a5a28]">
            <ShieldAlert size={9} /> Approval
          </span>
        )}
        {item.slide_count > 0 && (
          <span className="rounded-full bg-[#eee8fa] px-2 py-0.5 text-[10px] font-semibold text-[#5b3d9e]">
            {item.slide_count} slides
          </span>
        )}
      </div>
    </Link>
  )
}
