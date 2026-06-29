'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Calendar, ChevronLeft, ChevronRight, Loader2, Plus, X,
  Mail, Megaphone, FileText, Share2,
} from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import {
  calendarApi,
  type CalendarItem,
  type CalendarItemStatus,
} from '@/lib/api/calendar.api'
import { MarkdownText } from '@/components/ui/MarkdownText'

const STATUS_STYLES: Record<CalendarItemStatus, string> = {
  draft: 'bg-gray-100 text-gray-700 border-gray-200',
  scheduled: 'bg-blue-50 text-blue-800 border-blue-200',
  published: 'bg-green-50 text-green-800 border-green-200',
  cancelled: 'bg-red-50 text-red-600 border-red-100 line-through',
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59)
}

function toIso(d: Date) {
  return d.toISOString()
}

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

export default function PlannerPage() {
  const { getToken, accessToken } = useAuthToken()
  const [cursor, setCursor] = useState(() => new Date())
  const [items, setItems] = useState<CalendarItem[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<CalendarItem | null>(null)
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined)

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

  useEffect(() => {
    void load()
  }, [load, accessToken])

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

  const itemsForDay = (day: Date) =>
    items.filter(i => i.scheduled_at && sameDay(new Date(i.scheduled_at), day))

  const unscheduledDrafts = items.filter(i => !i.scheduled_at && i.status === 'draft')

  const markPublished = async (item: CalendarItem) => {
    const token = await getToken()
    if (!token) return
    const updated = await calendarApi.updateItem(token, item.id, { status: 'published' })
    setItems(prev => prev.map(i => (i.id === item.id ? updated : i)))
    setSelected(updated)
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#F8F8FA]">
      <div className="shrink-0 border-b border-[#EBEBED] bg-white px-6 py-4 md:px-8">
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
                Blake drafts · Quinn schedules · draft → scheduled → published
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['', 'draft', 'scheduled', 'published'] as const).map(s => (
              <button
                key={s || 'all'}
                type="button"
                onClick={() => setStatusFilter(s || undefined)}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold capitalize transition ${
                  (statusFilter || '') === s
                    ? 'bg-gray-900 text-white'
                    : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {s || 'all'}
              </button>
            ))}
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
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="min-w-0 flex-1 overflow-y-auto p-4 md:p-6">
          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="animate-spin text-gray-400" size={24} />
            </div>
          ) : (
            <>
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
                      <p className={`mb-1 text-[11px] font-semibold ${
                        inMonth ? 'text-gray-800' : 'text-gray-300'
                      }`}>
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
                            <span className="line-clamp-2">{item.title}</span>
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
            </>
          )}
        </div>

        <aside className="hidden w-[280px] shrink-0 flex-col border-l border-gray-200 bg-white lg:flex">
          <div className="border-b border-gray-100 px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Drafts (no date)</p>
            <p className="text-[11px] text-gray-400">From Blake — assign a slot in chat</p>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {unscheduledDrafts.length === 0 ? (
              <p className="text-xs text-gray-400 px-1">No unscheduled drafts</p>
            ) : (
              unscheduledDrafts.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item)}
                  className="w-full rounded-lg border border-gray-200 p-2.5 text-left hover:bg-gray-50"
                >
                  <p className="text-xs font-semibold text-gray-900 line-clamp-2">{item.title}</p>
                  <p className="mt-1 text-[10px] text-gray-500">
                    {item.author_name ?? 'Team'} · {item.platform ?? item.content_type}
                  </p>
                </button>
              ))
            )}
          </div>
        </aside>
      </div>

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
                {selected.scheduled_at && (
                  <p className="mt-1 text-xs text-gray-500">
                    {new Date(selected.scheduled_at).toLocaleString()}
                  </p>
                )}
              </div>
              <button type="button" onClick={() => setSelected(null)} className="rounded p-1 text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {selected.body ? (
                <div className="prose prose-sm max-w-none text-gray-700">
                  <MarkdownText content={selected.body} />
                </div>
              ) : (
                <p className="text-sm text-gray-400">No copy yet — ask Blake to write this slot.</p>
              )}
            </div>
            <div className="flex gap-2 border-t border-gray-100 p-4">
              {selected.status === 'scheduled' && (
                <button
                  type="button"
                  onClick={() => void markPublished(selected)}
                  className="flex-1 rounded-lg bg-green-600 py-2 text-xs font-semibold text-white hover:bg-green-700"
                >
                  Mark published
                </button>
              )}
              {selected.status === 'draft' && (
                <p className="text-xs text-gray-500">Ask Quinn to schedule this in chat.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
