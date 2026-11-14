'use client'

import Link from 'next/link'
import { Briefcase, Presentation, ShieldAlert } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import type { WorkspaceSummary } from '@/lib/api/work.api'
import { AssigneeAvatar } from './AssigneeAvatar'

export type WorkLane = 'pending' | 'waiting' | 'progress' | 'done'

export function workLane(item: WorkspaceSummary): WorkLane {
  const status = (item.status || '').toLowerCase()
  if (item.workspace_status === 'done' || status === 'done' || status === 'completed') return 'done'
  if (item.needs_approval) return 'waiting'
  // The team has handed something back and nobody has closed it: it is waiting on the founder to read,
  // approve or publish it - not "in progress", which is for work still being made.
  if (item.has_deliverable) return 'waiting'
  if (status === 'pending') return 'pending'
  return 'progress'
}

/** Why a card sits where it does, in the words of the lane. */
export function laneReason(item: WorkspaceSummary): string {
  switch (workLane(item)) {
    case 'done': return 'Marked complete'
    case 'waiting': return item.needs_approval ? 'Waiting for your approval' : 'Ready - read it, then approve, publish or mark complete'
    case 'pending': return 'Queued - nobody has started yet'
    default: return 'The team is working on it'
  }
}

export function ago(iso?: string): string {
  if (!iso) return ''
  const t = new Date(iso).getTime()
  if (Number.isNaN(t)) return ''
  const mins = Math.max(0, Math.round((Date.now() - t) / 60000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  return days === 1 ? 'yesterday' : `${days} days ago`
}

export const LANE_LABEL: Record<WorkLane, string> = {
  pending: 'Pending', waiting: 'Needs you', progress: 'In progress', done: 'Done',
}

const LANES: {
  id: WorkLane
  label: string
  empty: string
  dot: string
  wash: string
}[] = [
  { id: 'pending', label: 'Pending', empty: 'Nothing queued', dot: 'bg-[#6b82d4]', wash: 'bg-[#f3f6fd]' },
  { id: 'waiting', label: 'Needs you', empty: 'Nothing waiting on you', dot: 'bg-[#d4a05a]', wash: 'bg-[#fbf6ee]' },
  { id: 'progress', label: 'In progress', empty: 'Nothing in motion', dot: 'bg-[#b9a3e8]', wash: 'bg-[#f6f3fc]' },
  { id: 'done', label: 'Done', empty: 'Nothing completed yet', dot: 'bg-[#6b8f74]', wash: 'bg-[#f3f7f4]' },
]

export function WorkBoard({ items }: { items: WorkspaceSummary[] }) {
  return (
    <>
    <p className="mb-2 px-1 text-[12px] text-[var(--orgos-text-muted)]">
      Pending: queued, not started. In progress: the team is making it. Needs you: ready for your approval or review.
      Done: you marked it complete.
    </p>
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
    </>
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
        <div className="flex items-center gap-2">
          <AssigneeAvatar name={item.assigned_to} department={item.department_name} size={22} />
          <p className="truncate text-[11.5px] text-[var(--orgos-text-muted)]">
            {[item.department_name, item.assigned_to].filter(Boolean).join(' · ')}
          </p>
        </div>
      )}
      {item.preview && (
        <p className="mt-1.5 line-clamp-2 text-[12px] leading-snug text-[var(--orgos-text-secondary)]">
          {item.preview}
        </p>
      )}
      <p className="mt-1.5 text-[11px] text-[var(--orgos-text-muted)]">
        {laneReason(item)}
        {(item.updated_at || item.created_at) && ` · ${ago(item.updated_at || item.created_at)}`}
      </p>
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
