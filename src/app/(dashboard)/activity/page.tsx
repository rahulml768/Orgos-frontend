'use client'

/**
 * Latest activity: everything that happened in the workspace, newest first, on one timeline.
 * Read from what the workspace already records (tasks, approvals, invitations, the audit
 * log) - see the backend's workspace_activity - so whatever the team does shows up here
 * without each feature having to remember to report itself.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'

import { useAuthToken } from '@/hooks/useAuthToken'
import { teamApi, type ActivityEvent } from '@/lib/api/team.api'
import { ROUTES } from '@/lib/constants'
import { scrollPage } from '@/components/layout/responsive'
import { agentAvatar, avatarFromSlug } from '@/lib/agentAvatars'
import { departmentsApi } from '@/lib/api/departments.api'

const KINDS = [
  { value: '', label: 'Everything' },
  { value: 'task', label: 'Tasks' },
  { value: 'approval', label: 'Approvals' },
  { value: 'team', label: 'Team' },
  { value: 'action', label: 'Actions' },
] as const

/** Where an entry goes when the backend did not say: the page for its kind. */
const FALLBACK_LINKS: Record<ActivityEvent['kind'], string | null> = {
  task: ROUTES.WORK,
  approval: ROUTES.APPROVALS,
  team: ROUTES.TEAM,
  action: null,
}

function initials(name: string): string {
  const parts = name.replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

const AVATAR_COLORS = ['#7C5CF0', '#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#6366F1']
function colorFor(name: string): string {
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}

function dayKey(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

function dayLabels(iso: string): { hint: string; label: string } {
  const d = new Date(iso)
  const now = new Date()
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((start(now) - start(d)) / 86_400_000)
  return {
    hint: diff <= 0 ? 'Today' : diff === 1 ? 'Yesterday' : '',
    label: d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).toUpperCase(),
  }
}

function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase()
}

function Avatar({ event, faces }: { event: ActivityEvent; faces: Map<string, string> }) {
  // An AI employee has a portrait - the one the team page shows; a person (or the system)
  // gets their initials.
  const face = event.actor_type === 'agent'
    ? faces.get(event.actor.toLowerCase()) ?? agentAvatar(event.actor, event.role ?? undefined)
    : null
  if (face) {
    // eslint-disable-next-line @next/next/no-img-element -- small fixed portrait
    return <img src={face} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
  }
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white"
      style={{ background: colorFor(event.actor) }}
      aria-hidden="true"
    >
      {initials(event.actor)}
    </span>
  )
}

function EventCard({ event, faces }: { event: ActivityEvent; faces: Map<string, string> }) {
  const href = event.link ?? FALLBACK_LINKS[event.kind]
  const body = (
    <>
      <div className="flex items-start gap-3">
        <Avatar event={event} faces={faces} />
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] leading-relaxed text-[#374151]">
            <span className="font-bold text-[#1A1A2E]">{event.actor}</span>
            {event.actor_type === 'agent' && <span className="ml-1.5 rounded bg-[#F1EDFF] px-1.5 py-px align-middle text-[10px] font-bold uppercase text-[#5B3DF5]">AI</span>}
            {event.verb ? ` ${event.verb} ` : ' '}
            {event.subject && (
              <span className={href ? 'font-semibold text-[#7C5CF0] underline decoration-[#C9BDF9] underline-offset-2 group-hover:text-[#6842E0]' : 'font-semibold text-[#1A1A2E]'}>
                {event.subject}
              </span>
            )}
          </p>
          {event.role && <p className="text-[11.5px] capitalize text-[#8B8B9A]">{event.role}</p>}
        </div>
        <span className="shrink-0 pt-0.5 text-[11.5px] font-semibold text-[#8B8B9A]">{clock(event.at)}</span>
      </div>
      {event.to && (
        <p className="mt-2 pl-12 text-[12px] text-[#5B5B6B]">
          Now <span className="rounded bg-[#F1F5F9] px-2 py-0.5 font-semibold capitalize text-[#334155]">{event.to}</span>
        </p>
      )}
      {event.department && (
        <p className="mt-2 flex items-center gap-1.5 pl-12 text-[11.5px] font-semibold text-[#8B8B9A]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#7C5CF0]" /> {event.department}
        </p>
      )}
    </>
  )
  const box = 'block rounded-[10px] border border-[#E6EAF0] bg-white px-4 py-3.5'
  // The whole card is the link: clicking it opens the thing the entry is about.
  return href
    ? <Link href={href} className={`group ${box} transition hover:border-[#C9BDF9] hover:shadow-sm`}>{body}</Link>
    : <div className={box}>{body}</div>
}

export default function ActivityPage() {
  const { getToken, accessToken } = useAuthToken()
  const [events, setEvents] = useState<ActivityEvent[] | null>(null)
  const [next, setNext] = useState<string | null>(null)
  const [kind, setKind] = useState('')
  const [error, setError] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [faces, setFaces] = useState<Map<string, string>>(new Map())

  useEffect(() => {
    let alive = true
    void (async () => {
      const token = await getToken()
      if (!token) return
      const depts = await departmentsApi.list(token).catch(() => [])
      const map = new Map<string, string>()
      for (const d of depts) {
        for (const e of d.employees ?? []) {
          const src = avatarFromSlug(e.avatar) ?? agentAvatar(e.name, e.role)
          if (src && e.name) map.set(e.name.toLowerCase(), src)
        }
      }
      if (alive) setFaces(map)
    })()
    return () => { alive = false }
  }, [getToken])
  const alive = useRef(true)

  const fetchPage = useCallback(async (before?: string) => {
    const token = await getToken()
    if (!token) return null
    return teamApi.activity(token, { before, kind: kind || undefined, limit: 40 })
  }, [getToken, kind])

  useEffect(() => {
    alive.current = true
    void (async () => {
      try {
        const page = await fetchPage()
        if (!alive.current || !page) return
        setEvents(page.events)
        setNext(page.next_before)
        setError('')
      } catch {
        if (alive.current) setError('Activity is not loading right now. Check your connection and try again.')
      }
    })()
    return () => { alive.current = false }
  }, [accessToken, fetchPage, attempt])

  const more = async () => {
    if (!next || loadingMore) return
    setLoadingMore(true)
    try {
      const page = await fetchPage(next)
      if (!page) return
      setEvents(prev => [...(prev ?? []), ...page.events])
      setNext(page.next_before)
    } catch {
      setError('Could not load more.')
    } finally {
      setLoadingMore(false)
    }
  }

  const days = useMemo(() => {
    const out: { key: string; at: string; rows: ActivityEvent[] }[] = []
    for (const e of events ?? []) {
      const key = dayKey(e.at)
      const last = out[out.length - 1]
      if (last?.key === key) last.rows.push(e)
      else out.push({ key, at: e.at, rows: [e] })
    }
    return out
  }, [events])

  return (
    <div className={scrollPage}>
      <div className="w-full px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 text-center">
          <h1 className="text-[26px] font-bold tracking-tight text-[#1A1A2E]">Latest Activity</h1>
          <p className="mt-1 text-[13px] text-[#8B8B9A]">Everything happening across your agents, teammates and tasks.</p>
        </div>

        <div className="mb-8 flex justify-center">
          <div className="inline-flex flex-wrap justify-center gap-0.5 rounded-xl border border-[#E7E2EF] bg-white p-1" role="tablist" aria-label="Filter activity">
            {KINDS.map(k => (
              <button
                key={k.value}
                type="button"
                role="tab"
                aria-selected={kind === k.value}
                onClick={() => { setEvents(null); setKind(k.value) }}
                className={`rounded-lg px-3.5 py-1.5 text-[12.5px] font-semibold transition ${
                  kind === k.value ? 'bg-[#F1EDFF] text-[#6D2DF3]' : 'text-[#64748B] hover:text-[#0F172A]'}`}
              >
                {k.label}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-center text-[13px] text-red-600" role="alert">
            {error}{' '}
            <button type="button" className="font-semibold underline" onClick={() => { setError(''); setEvents(null); setAttempt(n => n + 1) }}>Try again</button>
          </div>
        ) : events === null ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm text-gray-400"><Loader2 size={16} className="animate-spin" /> Loading activity…</div>
        ) : events.length === 0 ? (
          <p className="py-16 text-center text-[13.5px] text-[#8B8B9A]">Nothing has happened yet. Brief Alex and the work will show up here.</p>
        ) : (
          <>
            {days.map(day => {
              const { hint, label } = dayLabels(day.at)
              return (
                <section key={day.key} className="mb-8" aria-label={label}>
                  <div className="mb-5 flex flex-col items-center">
                    {hint && <span className="mb-1 text-[11px] font-bold uppercase tracking-[0.03em] text-[#9CA3AF]">{hint}</span>}
                    <span className="relative rounded-md bg-[#323C52] px-4 py-1.5 text-[11.5px] font-bold tracking-[0.06em] text-white after:absolute after:left-1/2 after:top-full after:-translate-x-1/2 after:border-x-[5px] after:border-t-[5px] after:border-x-transparent after:border-t-[#323C52]">
                      {label}
                    </span>
                  </div>
                  {/* One line down the middle on wide screens, cards alternating either side. */}
                  <div className="relative lg:before:absolute lg:before:bottom-0 lg:before:left-1/2 lg:before:top-0 lg:before:w-[1.5px] lg:before:-translate-x-1/2 lg:before:bg-[#D4D8E1] lg:before:content-['']">
                    {day.rows.map((row, i) => {
                      const left = i % 2 === 0
                      return (
                        <div key={row.id} className="relative mb-5 flex lg:items-start">
                          <div className={`w-full lg:w-[calc(50%-24px)] ${left ? '' : 'lg:ml-auto'}`}>
                            <EventCard event={row} faces={faces} />
                          </div>
                          <span className="absolute left-1/2 top-6 hidden h-[9px] w-[9px] -translate-x-1/2 rounded-full border-2 border-white bg-[#6D2DF3] shadow lg:block" aria-hidden="true" />
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })}
            {next && (
              <div className="flex justify-center pb-6">
                <button type="button" onClick={() => void more()} disabled={loadingMore}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E7E2EF] bg-white px-5 py-2 text-[13px] font-semibold text-[#3F3F46] hover:border-[#5B3DF5] disabled:opacity-60">
                  {loadingMore && <Loader2 size={13} className="animate-spin" />} Load older activity
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
