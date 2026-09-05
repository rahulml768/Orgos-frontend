'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Calendar, List, ChevronLeft, ChevronRight, Loader2, X,
  Mail, Megaphone, FileText, Share2, Trash2, Ban,
  Pause,
  Play,
} from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { GoogleCalendarPanel } from '@/components/features/planner/GoogleCalendarPanel'
import { appPage } from '@/components/layout/responsive'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { matchSearch } from '@/lib/listSearch'
import {
  calendarApi,
  type CalendarItem,
  type CalendarItemStatus,
  type UpdateCalendarItemPayload,
} from '@/lib/api/calendar.api'
import { MarkdownText } from '@/components/ui/MarkdownText'

const STATUS_STYLES: Record<CalendarItemStatus, string> = {
  draft: 'bg-gray-100 text-gray-700 border-gray-200',
  scheduled: 'bg-blue-50 text-blue-800 border-blue-200',
  published: 'bg-green-50 text-green-800 border-green-200',
  cancelled: 'bg-red-50 text-red-600 border-red-100 line-through',
  // Held and failed both need to read as 'not going out', and differently from
  // cancelled - one is waiting on you, the other on us.
  paused: 'border-amber-200 bg-amber-50 text-amber-800',
  failed: 'border-red-200 bg-red-50 text-red-700',
  publishing: 'border-violet-200 bg-violet-50 text-violet-700',
}

const STATUS_PILL: Record<CalendarItemStatus, string> = {
  draft: 'bg-gray-100 text-gray-600',
  scheduled: 'bg-blue-50 text-blue-700',
  published: 'bg-green-50 text-green-700',
  cancelled: 'bg-red-50 text-red-500',
  paused: 'bg-amber-100 text-amber-800',
  failed: 'bg-red-100 text-red-700',
  publishing: 'bg-violet-100 text-violet-700',
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59)
}

function toIso(d: Date) { return d.toISOString() }

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate()
}

function platformIcon(platform?: string | null) {
  const p = (platform || '').toLowerCase()
  if (p.includes('email') || p.includes('mail')) return <Mail size={11} />
  if (p.includes('campaign')) return <Megaphone size={11} />
  if (p.includes('blog')) return <FileText size={11} />
  return <Share2 size={11} />
}

type ViewMode = 'calendar' | 'list'

export default function PlannerPage() {
  const { getToken, accessToken } = useAuthToken()
  const [cursor, setCursor] = useState(() => new Date())
  const [items, setItems] = useState<CalendarItem[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<CalendarItem | null>(null)
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined)
  const [search, setSearch] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('calendar')
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const token = await getToken()
      if (!token) return
      const start = startOfMonth(cursor)
      const end = endOfMonth(cursor)
      const data = await calendarApi.listItems(token, toIso(start), toIso(end), {
        status: statusFilter,
      })
      setItems(data)
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [cursor, getToken, statusFilter])

  useEffect(() => { void load() }, [load, accessToken])

  const gridDays = useMemo(() => {
    const first = startOfMonth(cursor)
    const last = endOfMonth(cursor)
    const startPad = (first.getDay() + 6) % 7
    const days: Date[] = []
    const start = new Date(first)
    start.setDate(start.getDate() - startPad)
    for (let i = 0; i < 42; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      if (d > last && d.getMonth() !== cursor.getMonth() && i > 27) break
      days.push(d)
      if (days.length >= 35 && d >= last) break
    }
    while (days.length < 35) {
      const d = new Date(days[days.length - 1])
      d.setDate(d.getDate() + 1)
      days.push(d)
    }
    return days
  }, [cursor])

  const visibleItems = useMemo(() => {
    return items.filter(i => matchSearch(search, i.title, i.author_name, i.platform, i.status))
  }, [items, search])

  const itemsForDay = (day: Date) =>
    visibleItems.filter(i => i.scheduled_at && sameDay(new Date(i.scheduled_at), day))

  const unscheduledDrafts = visibleItems.filter(i => !i.scheduled_at && i.status === 'draft')

  const updateItem = async (item: CalendarItem, patch: UpdateCalendarItemPayload) => {
    const token = await getToken()
    if (!token) return
    setActionLoading(item.id)
    try {
      const updated = await calendarApi.updateItem(token, item.id, patch)
      setItems(prev => prev.map(i => i.id === item.id ? updated : i))
      if (selected?.id === item.id) setSelected(updated)
    } finally {
      setActionLoading(null)
    }
  }

  const deleteItem = async (item: CalendarItem) => {
    const token = await getToken()
    if (!token) return
    setActionLoading(item.id)
    try {
      await calendarApi.deleteItem(token, item.id)
      setItems(prev => prev.filter(i => i.id !== item.id))
      if (selected?.id === item.id) setSelected(null)
    } finally {
      setActionLoading(null)
    }
  }

  // Formatting a slot in one place. The grid needs the time alone; the panel needs the
  // whole sentence, and they must never disagree about which minute they mean.
  const timeOf = (iso: string) =>
    new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  const fullWhen = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      weekday: 'long', day: 'numeric', month: 'long',
      hour: 'numeric', minute: '2-digit',
    })
  /** "in 3 days" / "2 hours ago" - how soon reads faster than a date does. */
  const relativeWhen = (iso: string) => {
    const ms = new Date(iso).getTime() - Date.now()
    const mins = Math.round(ms / 60000)
    const abs = Math.abs(mins)
    const unit: [number, Intl.RelativeTimeFormatUnit][] =
      [[60, 'minute'], [1440, 'hour'], [43200, 'day'], [525600, 'month']]
    const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
    if (abs < 60) return rtf.format(mins, 'minute')
    if (abs < 1440) return rtf.format(Math.round(mins / 60), 'hour')
    if (abs < 43200) return rtf.format(Math.round(mins / 1440), 'day')
    void unit
    return rtf.format(Math.round(mins / 43200), 'month')
  }

  // One switch for the whole month ahead. Per-post Hold is right for editing one post
  // and useless for the moment this is actually wanted, which is never about one post.
  const [holding, setHolding] = useState(false)
  const heldCount = items.filter(i => i.status === 'paused').length
  const upcomingScheduled = items.filter(
    i => i.status === 'scheduled' && i.scheduled_at && new Date(i.scheduled_at) > new Date(),
  ).length

  const holdAll = async (resume: boolean) => {
    const token = await getToken()
    if (!token) return
    setHolding(true)
    try {
      await calendarApi.holdUpcoming(token, resume)
      await load()
    } catch (e) {
      console.error('hold all failed', e)
    } finally {
      setHolding(false)
    }
  }

  const markPublished = (item: CalendarItem) => updateItem(item, { status: 'published' })
  const cancelItem = (item: CalendarItem) => updateItem(item, { status: 'cancelled' })
  // Hold and release. The publisher checks status at SEND time, not at approval
  // time, so pausing an already-approved post genuinely stops it.
  const pauseItem = (item: CalendarItem) => updateItem(item, { status: 'paused' })
  const resumeItem = (item: CalendarItem) => updateItem(item, { status: 'scheduled' })
  // Approved AND still due to fire. This is the row that goes out on its own.
  const isArmed = (item: CalendarItem) =>
    !!item.approval_id && item.status === 'scheduled' && !!item.scheduled_at

  const sortedItems = [...visibleItems].sort((a, b) => {
    const ta = a.scheduled_at ? new Date(a.scheduled_at).getTime() : 0
    const tb = b.scheduled_at ? new Date(b.scheduled_at).getTime() : 0
    return ta - tb
  })

  return (
    <div className={appPage}>
      {/* Header */}
      <div className="shrink-0 border-b border-[#EBEBED] bg-white px-4 py-4 sm:px-6 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#F4F4F5]">
              <Calendar size={17} className="text-[#0D0D0D]" />
            </div>
            <div>
              <h1 className="text-[17px] font-extrabold tracking-[-0.3px] text-[#0D0D0D]">
                Marketing Calendar
              </h1>
              <p className="text-[12px] text-[#72727E]">
                draft → scheduled → published
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* View toggle */}
            <div className="flex rounded-lg border border-[#E4E4E8] bg-white p-0.5">
              <button
                type="button"
                title="Calendar view"
                onClick={() => setViewMode('calendar')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11.5px] font-medium transition-all ${
                  viewMode === 'calendar' ? 'bg-[#0D0D0D] text-white' : 'text-[#6B7280] hover:text-[#0D0D0D]'
                }`}
              >
                <Calendar size={12} /> Calendar
              </button>
              <button
                type="button"
                title="List view"
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11.5px] font-medium transition-all ${
                  viewMode === 'list' ? 'bg-[#0D0D0D] text-white' : 'text-[#6B7280] hover:text-[#0D0D0D]'
                }`}
              >
                <List size={12} /> List
              </button>
            </div>

            {/* Whole-schedule hold. Next to the month controls because it is about the
                calendar, not about whichever post happens to be selected. */}
            {(upcomingScheduled > 0 || heldCount > 0) && (
              <button
                type="button"
                disabled={holding}
                onClick={() => void holdAll(heldCount > 0 && upcomingScheduled === 0)}
                title={
                  heldCount > 0 && upcomingScheduled === 0
                    ? 'Put every held slot back on its time'
                    : 'Hold every upcoming slot - they keep their times and send nothing'
                }
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11.5px] font-semibold transition-colors disabled:opacity-50 ${
                  heldCount > 0 && upcomingScheduled === 0
                    ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                    : 'border-amber-200 text-amber-700 hover:bg-amber-50'
                }`}
              >
                {holding ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : heldCount > 0 && upcomingScheduled === 0 ? (
                  <><Play size={12} /> Resume all ({heldCount})</>
                ) : (
                  <><Pause size={12} /> Hold all ({upcomingScheduled})</>
                )}
              </button>
            )}

            {/* Month nav (calendar only) */}
            {viewMode === 'calendar' && (
              <div className="flex items-center rounded-lg border border-gray-200 bg-white">
                <button
                  type="button"
                  onClick={() => setCursor(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                  className="p-2 text-gray-500 hover:text-gray-900"
                  aria-label="Previous month"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="min-w-[140px] text-center text-sm font-semibold text-gray-900">
                  {monthLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setCursor(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                  className="p-2 text-gray-500 hover:text-gray-900"
                  aria-label="Next month"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        </div>

        <PageListToolbar
          className="mt-4"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search calendar items…"
          filterValue={statusFilter ?? 'all'}
          onFilterChange={v => setStatusFilter(v === 'all' ? undefined : v)}
          filterOptions={[
            { value: 'all', label: 'All status' },
            { value: 'draft', label: 'Draft' },
            { value: 'scheduled', label: 'Scheduled' },
            { value: 'published', label: 'Published' },
            { value: 'paused', label: 'Paused' },
            { value: 'cancelled', label: 'Cancelled' },
          ]}
          filterAriaLabel="Filter by status"
        />
      </div>

      {/* Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="min-w-0 flex-1 overflow-y-auto p-4 md:p-6">
          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="animate-spin text-gray-400" size={24} />
            </div>
          ) : viewMode === 'calendar' ? (
            <div className="overflow-x-auto">
            <div className="min-w-[560px]">
              <div className="mb-2 grid grid-cols-7 gap-1">
                {WEEKDAYS.map(w => (
                  <div key={w} className="py-1 text-center text-[10px] font-bold uppercase text-gray-400">
                    {w}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {gridDays.map(day => {
                  const inMonth = day.getMonth() === cursor.getMonth()
                  const dayItems = itemsForDay(day)
                  return (
                    <div
                      key={day.toISOString()}
                      className={`min-h-[100px] rounded-lg border p-1.5 ${
                        inMonth ? 'border-gray-200 bg-white' : 'border-transparent bg-gray-50/50'
                      }`}
                    >
                      <p className={`mb-1 text-[11px] font-semibold ${inMonth ? 'text-gray-800' : 'text-gray-300'}`}>
                        {day.getDate()}
                      </p>
                      <div className="space-y-1">
                        {dayItems.slice(0, 3).map(item => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelected(item)}
                            className={`flex w-full items-start gap-1 rounded border px-1 py-0.5 text-left text-[10px] font-medium leading-tight ${STATUS_STYLES[item.status]}`}
                          >
                            <span className="mt-0.5 shrink-0">{platformIcon(item.platform)}</span>
                            <span className="min-w-0">
                              {/* The time, on the pill. A publishing calendar that shows
                                  only titles answers 'what' and leaves 'when' - which is
                                  the question the page exists for - to a second click. */}
                              {item.scheduled_at && (
                                <span className="mr-1 font-semibold tabular-nums opacity-70">
                                  {timeOf(item.scheduled_at)}
                                </span>
                              )}
                              <span className="line-clamp-2">{item.title}</span>
                              {isArmed(item) && (
                                <span
                                  title="Approved - this publishes itself"
                                  className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 align-middle"
                                />
                              )}
                            </span>
                          </button>
                        ))}
                        {dayItems.length > 3 && (
                          <p className="text-[9px] text-gray-400">+{dayItems.length - 3} more</p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
            </div>
          ) : (
            /* List view */
            <div className="rounded-[11px] border border-[#EBEBED] bg-white">
              {sortedItems.length === 0 ? (
                <div className="py-12 text-center text-[13px] text-[#9CA3AF]">
                  No items for this month
                </div>
              ) : (
                <ul className="divide-y divide-[#F5F5F7]">
                  {sortedItems.map(item => (
                    <li key={item.id} className="flex flex-col gap-2 px-4 py-3.5 hover:bg-[#FAFAFA] sm:flex-row sm:items-center sm:gap-4 sm:px-5">
                      <button
                        type="button"
                        onClick={() => setSelected(item)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span className="shrink-0 text-[#9CA3AF]">{platformIcon(item.platform)}</span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-[#0D0D0D]">{item.title}</p>
                          <p className="text-[11.5px] text-[#9CA3AF]">
                            {item.author_name || 'Team'}
                            {item.platform ? ` · ${item.platform}` : ''}
                            {item.scheduled_at
                              ? ` · ${new Date(item.scheduled_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                              : ' · Unscheduled'}
                          </p>
                        </div>
                      </button>
                      {/* Approved with a future slot publishes itself. Two rows both
                          reading 'scheduled' used to mean the same thing and now do not,
                          and nobody should have to remember which they approved. */}
                      {isArmed(item) && (
                        <span
                          title="Approved - this publishes itself at its slot"
                          className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700"
                        >
                          Will post
                        </span>
                      )}
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold capitalize ${STATUS_PILL[item.status]}`}>
                        {item.status}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        {item.status === 'paused' ? (
                          <button
                            type="button"
                            title="Put it back on its slot"
                            disabled={actionLoading === item.id}
                            onClick={() => void resumeItem(item)}
                            className="rounded p-1 text-[#9CA3AF] hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-40"
                          >
                            <Play size={14} />
                          </button>
                        ) : item.status === 'scheduled' ? (
                          <button
                            type="button"
                            title="Hold it - keeps the slot, sends nothing"
                            disabled={actionLoading === item.id}
                            onClick={() => void pauseItem(item)}
                            className="rounded p-1 text-[#9CA3AF] hover:bg-amber-50 hover:text-amber-600 disabled:opacity-40"
                          >
                            <Pause size={14} />
                          </button>
                        ) : null}
                        {item.status !== 'cancelled' && item.status !== 'published' && (
                          <button
                            type="button"
                            title="Cancel event"
                            disabled={actionLoading === item.id}
                            onClick={() => void cancelItem(item)}
                            className="rounded p-1 text-[#9CA3AF] hover:bg-amber-50 hover:text-amber-600 disabled:opacity-40"
                          >
                            <Ban size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Delete event"
                          disabled={actionLoading === item.id}
                          onClick={() => void deleteItem(item)}
                          className="rounded p-1 text-[#9CA3AF] hover:bg-red-50 hover:text-red-500 disabled:opacity-40"
                        >
                          {actionLoading === item.id
                            ? <Loader2 size={14} className="animate-spin" />
                            : <Trash2 size={14} />}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Drafts sidebar (calendar view only) */}
        {viewMode === 'calendar' && (
          <aside className="hidden w-[280px] shrink-0 flex-col border-l border-gray-200 bg-white md:flex">
            {/* Above the drafts on purpose: whether the real diary is connected changes
                how everything below it should be read. */}
            <div className="border-b border-gray-100 p-3">
              <GoogleCalendarPanel getToken={getToken} onChanged={() => void load()} />
            </div>
            <div className="border-b border-gray-100 px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Drafts (no date)</p>
              <p className="text-[11px] text-gray-400">From Blake - assign a slot in chat</p>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 p-3">
              {unscheduledDrafts.length === 0 ? (
                <p className="px-1 text-xs text-gray-400">No unscheduled drafts</p>
              ) : (
                unscheduledDrafts.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelected(item)}
                    className="w-full rounded-lg border border-gray-200 p-2.5 text-left hover:bg-gray-50"
                  >
                    <p className="line-clamp-2 text-xs font-semibold text-gray-900">{item.title}</p>
                    <p className="mt-1 text-[10px] text-gray-500">
                      {item.author_name ?? 'Team'} · {item.platform ?? item.content_type}
                    </p>
                  </button>
                ))
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Detail panel */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/30"
          onClick={() => setSelected(null)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col bg-white shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-gray-100 p-4">
              <div>
                <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_STYLES[selected.status]}`}>
                  {selected.status}
                </span>
                <h2 className="mt-2 text-lg font-semibold text-gray-900">{selected.title}</h2>
                <p className="mt-1 text-xs text-gray-500">
                  {selected.author_name ?? 'Team'}
                  {selected.author_role ? ` · ${selected.author_role.replace(/_/g, ' ')}` : ''}
                  {selected.platform ? ` · ${selected.platform}` : ''}
                </p>
                {selected.scheduled_at ? (
                  <div className="mt-2 rounded-lg bg-gray-50 px-3 py-2">
                    <p className="text-[12.5px] font-semibold text-gray-900">
                      {fullWhen(selected.scheduled_at)}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-gray-500">
                      {relativeWhen(selected.scheduled_at)}
                      {selected.platform ? ` · ${selected.platform}` : ''}
                    </p>
                    {/* WHAT HAPPENS AT THAT MOMENT. An approved row publishes itself; an
                        unapproved one waits however long it sits there. The two used to
                        be indistinguishable, and the difference is the whole feature. */}
                    <p className="mt-1.5 text-[11.5px] font-medium">
                      {isArmed(selected) ? (
                        <span className="text-emerald-700">
                          Approved - this publishes itself at that time
                        </span>
                      ) : selected.status === 'paused' ? (
                        <span className="text-amber-700">
                          Held - it keeps its slot and sends nothing until you resume it
                        </span>
                      ) : selected.status === 'cancelled' ? (
                        <span className="text-red-600">Cancelled - it will not be sent</span>
                      ) : (
                        <span className="text-gray-500">
                          Planned only - nothing sends this until it is approved
                        </span>
                      )}
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-gray-400">
                    No slot yet - it sits in Drafts until it gets one
                  </p>
                )}
              </div>
              <button type="button" aria-label="Close" onClick={() => setSelected(null)} className="rounded p-1 text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {selected.body ? (
                <div className="prose prose-sm max-w-none text-gray-700">
                  <MarkdownText content={selected.body} />
                </div>
              ) : (
                <p className="text-sm text-gray-400">No copy yet - ask Blake to write this slot.</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2 border-t border-gray-100 p-4">
              {selected.status === 'paused' && (
                <button
                  type="button"
                  disabled={actionLoading === selected.id}
                  onClick={() => void resumeItem(selected)}
                  className="flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                >
                  <Play size={12} /> Resume
                </button>
              )}
              {selected.status === 'scheduled' && (
                <button
                  type="button"
                  disabled={actionLoading === selected.id}
                  onClick={() => void pauseItem(selected)}
                  className="flex items-center gap-1.5 rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                >
                  <Pause size={12} /> Hold
                </button>
              )}
              {selected.status === 'scheduled' && (
                <button
                  type="button"
                  disabled={actionLoading === selected.id}
                  onClick={() => void markPublished(selected)}
                  className="flex-1 rounded-lg bg-green-600 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {actionLoading === selected.id ? <Loader2 size={13} className="mx-auto animate-spin" /> : 'Mark published'}
                </button>
              )}
              {selected.status !== 'cancelled' && selected.status !== 'published' && (
                <button
                  type="button"
                  disabled={actionLoading === selected.id}
                  onClick={() => void cancelItem(selected)}
                  className="flex items-center gap-1.5 rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                >
                  <Ban size={12} /> Cancel
                </button>
              )}
              <button
                type="button"
                disabled={actionLoading === selected.id}
                onClick={() => void deleteItem(selected)}
                className="flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 size={12} /> Delete
              </button>
              {selected.status === 'draft' && (
                <p className="text-xs text-gray-500 self-center">Ask Quinn to schedule this in chat.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
