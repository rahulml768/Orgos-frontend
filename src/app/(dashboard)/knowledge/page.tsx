'use client'

/**
 * What Alex knows about this company, in one page the founder can read and correct.
 *
 * The understanding was already being built - the profile, the decisions, what each
 * specialist learned, what research turned up - and none of it was visible anywhere. From
 * the outside there was no way to tell "it knows our pricing" from "it has been guessing",
 * which is the difference between trusting an answer and checking it by hand.
 *
 * Deliberately small. Each line says where it came from and when, and can be deleted -
 * because a memory that has drifted is only ever fixed by someone who can see it.
 */

import { useState, useEffect } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { Loader2, Trash2, BookOpen } from 'lucide-react'
import { scrollPage } from '@/components/layout/responsive'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

type Entry = {
  id: string
  title?: string | null
  content?: string | null
  memory_type?: string | null
  source?: string | null
  created_at: string
  verified?: boolean | null
  times_referenced?: number | null
  /** A record of something that happened, not a belief that can be corrected away. */
  readonly?: boolean
}
type Section = { key: string; label: string; entries: Entry[] }

function when(iso: string) {
  try {
    return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return ''
  }
}

/** The line itself, minus the bookkeeping prefix the writer used for its own filing. */
function readable(e: Entry) {
  const raw = (e.title || e.content || '').trim()
  return raw.replace(/^[a-z_]+ learning:\s*/i, '').replace(/^(Insight|Plan|research_brief):\s*/i, '')
}

function EntryRow({ entry, onForget }: { entry: Entry; onForget: (id: string) => void }) {
  const { getToken } = useAuthToken()
  const [busy, setBusy] = useState(false)

  const forget = async () => {
    setBusy(true)
    try {
      const token = await getToken()
      const res = await fetch(`${API_BASE}/knowledge/${entry.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) onForget(entry.id)
    } finally {
      setBusy(false)
    }
  }

  const text = readable(entry)
  return (
    <div className="group flex gap-3 border-b border-neutral-100 py-3 last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-[14px] leading-relaxed text-neutral-800">{text}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-neutral-400">
          <span>{when(entry.created_at)}</span>
          {entry.source && <><span aria-hidden="true">·</span><span>{entry.source}</span></>}
          {entry.verified && <><span aria-hidden="true">·</span><span className="text-green-600">verified</span></>}
          {(entry.times_referenced ?? 0) > 0 && (
            <><span aria-hidden="true">·</span><span>used {entry.times_referenced}×</span></>
          )}
        </p>
      </div>
      {!entry.readonly && (
      <button
        type="button"
        onClick={() => void forget()}
        disabled={busy}
        title="This is wrong - forget it"
        aria-label="Forget this"
        className="mt-0.5 h-7 w-7 shrink-0 rounded-md text-neutral-300 opacity-0 transition hover:bg-red-50 hover:text-red-500 focus:opacity-100 focus-visible:outline focus-visible:outline-2 group-hover:opacity-100 disabled:opacity-40"
      >
        {busy
          ? <Loader2 size={13} className="mx-auto animate-spin" />
          : <Trash2 size={13} className="mx-auto" />}
      </button>
      )}
    </div>
  )
}

export default function KnowledgePage() {
  const { getToken } = useAuthToken()
  const [sections, setSections] = useState<Section[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const token = await getToken()
        const res = await fetch(`${API_BASE}/knowledge`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const json = await res.json()
        if (alive) setSections(json?.data?.sections ?? [])
      } catch {
        if (alive) setSections([])
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => { alive = false }
  }, [getToken])

  const forget = (id: string) =>
    setSections(prev => prev.map(s => ({ ...s, entries: s.entries.filter(e => e.id !== id) })))

  const filled = sections.filter(s => s.entries.length > 0)

  return (
    <div className={scrollPage}>
      <div className="mx-auto w-full max-w-3xl px-5 py-8">
        <div className="mb-1 flex items-center gap-2">
          <BookOpen size={16} className="text-neutral-400" />
          <h1 className="text-[19px] font-semibold text-neutral-900">What Alex knows</h1>
        </div>
        <p className="mb-8 text-[13px] text-neutral-500">
          Built from your own tools and conversations as work happens. Every line says where
          it came from — if one is wrong, delete it and Alex stops using it.
        </p>

        {loading && (
          <div className="flex items-center gap-2 text-[13px] text-neutral-400">
            <Loader2 size={14} className="animate-spin" /> Reading…
          </div>
        )}

        {!loading && filled.length === 0 && (
          <p className="text-[13px] text-neutral-500">
            Nothing recorded yet. As Alex and the team do work, what they learn about the
            company shows up here.
          </p>
        )}

        {filled.map(section => (
          <section key={section.key} className="mb-9">
            <h2 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              {section.label}
            </h2>
            <div>
              {section.entries.map(e => (
                <EntryRow key={e.id} entry={e} onForget={forget} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
