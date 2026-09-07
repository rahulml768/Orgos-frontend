'use client'

import { useState, useEffect } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { Loader2, Trash2 } from 'lucide-react'

import { OnboardingLearnedCard } from '@/components/knowledge/OnboardingLearned'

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
    <div className="group flex gap-3 border-b border-[var(--orgos-border)] py-3.5 last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-[14px] leading-relaxed text-[var(--orgos-text)]">{text}</p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[var(--orgos-text-muted)]">
          <span>{when(entry.created_at)}</span>
          {entry.source && <><span aria-hidden="true">·</span><span>{entry.source}</span></>}
          {entry.verified && <><span aria-hidden="true">·</span><span className="text-emerald-700">verified</span></>}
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
          className="mt-0.5 h-8 w-8 shrink-0 rounded-lg text-[var(--orgos-text-muted)] opacity-0 transition hover:bg-red-50 hover:text-red-600 focus:opacity-100 group-hover:opacity-100 disabled:opacity-40"
        >
          {busy
            ? <Loader2 size={13} className="mx-auto animate-spin" />
            : <Trash2 size={13} className="mx-auto" />}
        </button>
      )}
    </div>
  )
}

/** Company memory, shown on Alex — not a separate nav item. */
export function WhatAlexKnows() {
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
    <div>
      {/* What signup read off the company's own site. It used to open every empty chat,
          which put a wall of category, facts and competitors in front of anyone starting
          a new one; this is the page a founder opens to ask that exact question. */}
      <OnboardingLearnedCard />

      <p className="mb-6 max-w-xl text-[14px] leading-relaxed text-[var(--orgos-text-secondary)]">
        Built from your tools and conversations. Every line says where it came from —
        if one is wrong, delete it and Alex stops using it.
      </p>

      {loading && (
        <div className="flex items-center gap-2 text-[13px] text-[var(--orgos-text-muted)]">
          <Loader2 size={14} className="animate-spin" /> Reading…
        </div>
      )}

      {!loading && filled.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--orgos-border)] bg-[var(--orgos-surface)] px-6 py-10 text-center">
          <p className="font-heading text-[22px] text-[var(--orgos-text)]">Nothing on file yet</p>
          <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-[var(--orgos-text-secondary)]">
            As Alex and the team do work, what they learn about the company shows up here.
          </p>
        </div>
      )}

      {filled.map(section => (
        <section key={section.key} className="mb-7 rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] px-5 py-4 shadow-soft">
          <h2 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--orgos-accent)]">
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
  )
}
