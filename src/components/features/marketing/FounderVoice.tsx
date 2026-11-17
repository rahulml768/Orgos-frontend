'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, PenLine, Sparkles } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { founderVoiceApi, type VoiceQuestion } from '@/lib/api/marketing-foundation.api'

function message(error: unknown): string {
  const e = error as { response?: { status?: number; data?: { detail?: string; message?: string } } }
  if (e.response?.status === 409) return 'Your workspace changed. Reload the page before saving.'
  return e.response?.data?.detail || e.response?.data?.message || 'Could not save that answer. Please try again.'
}

// Optional answers only the founder can give; posts take their angle from them when they exist.
export default function FounderVoice({ workspaceId }: { workspaceId?: string }) {
  const { getToken } = useAuthToken()
  const [items, setItems] = useState<VoiceQuestion[] | null>(null)
  const [canEdit, setCanEdit] = useState(false)
  const [maxChars, setMaxChars] = useState(1200)
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [savedKey, setSavedKey] = useState<string | null>(null)
  const epoch = useRef(0)

  useEffect(() => {
    const requests = epoch
    const request = ++requests.current
    void (async () => {
      try {
        const token = await getToken()
        if (!token) return
        const data = await founderVoiceApi.get(token)
        if (epoch.current !== request) return
        setItems(data.questions); setCanEdit(data.can_edit); setMaxChars(data.max_chars || 1200)
      } catch { /* Optional card: without it the posts are written as before. */ }
    })()
    return () => { requests.current++ }
  }, [getToken, workspaceId])

  if (!items) return null
  const answered = items.filter(q => q.answer.trim()).length

  async function save(key: string, answer: string) {
    if (!workspaceId) { setError('Select a workspace first.'); return }
    const request = epoch.current
    setBusy(true); setError('')
    try {
      const token = await getToken()
      if (!token) throw new Error('Sign in to save your answer.')
      const saved = await founderVoiceApi.save(token, workspaceId, key, answer)
      if (epoch.current !== request) return
      setItems(current => current && current.map(q => q.key === key ? { ...q, ...saved } : q))
      setEditing(null); setSavedKey(key)
    } catch (e) { if (epoch.current === request) setError(message(e)) }
    finally { if (epoch.current === request) setBusy(false) }
  }

  return <section className="mb-6 rounded-2xl border border-[#eceef2] bg-white" aria-label="Your story, for better posts">
    <button type="button" onClick={() => setExpanded(v => !v)} aria-expanded={expanded}
      className="flex w-full items-start gap-3 rounded-2xl p-5 text-left sm:p-6">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700"><Sparkles size={16} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[16px] font-semibold text-[#111318]">Make your posts sound like you</span>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">Optional</span>
        </span>
        <span className="mt-1 block text-[13px] text-[#676879]">Three short answers only you can give. Your team uses them as the angle and the proof in posts - skip any you like.</span>
        <span className="mt-3 flex items-center gap-2" aria-label={`${answered} of ${items.length} answered`}>
          {items.map(q => <span key={q.key} className={`h-1.5 w-8 rounded-full ${q.answer.trim() ? 'bg-violet-500' : 'bg-gray-200'}`} />)}
          <span className="text-[12px] text-gray-500">{answered} of {items.length} answered</span>
        </span>
      </span>
      <ChevronDown size={18} className={`mt-1 shrink-0 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`} />
    </button>

    {expanded && <div className="border-t border-gray-100 px-5 pb-5 sm:px-6">
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      <ol className="mt-1 divide-y divide-gray-100">
        {items.map((q, i) => {
          const done = Boolean(q.answer.trim())
          const open = editing === q.key
          return <li key={q.key} className="py-4">
            <div className="flex items-start gap-3">
              <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${done ? 'bg-violet-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
                {done ? <Check size={13} /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-[#111318]">{q.question}</p>
                {!open && <p className="mt-0.5 text-[12.5px] text-[#676879]">{q.hint}</p>}
                {!open && done && <p className="mt-2 line-clamp-3 whitespace-pre-line rounded-lg bg-gray-50 px-3 py-2 text-[13px] text-[#30323d]">{q.answer}</p>}
                {!open && savedKey === q.key && <p role="status" className="mt-1.5 text-[12px] text-green-700">Saved. New posts can use this.</p>}
                {open && <div className="mt-2">
                  <label htmlFor={`voice-${q.key}`} className="sr-only">{q.question}</label>
                  <textarea id={`voice-${q.key}`} value={draft} maxLength={maxChars} rows={4} disabled={busy} autoFocus
                    placeholder={q.hint} onChange={e => setDraft(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 p-3 text-[13.5px] leading-relaxed focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100" />
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <button type="button" disabled={busy || !draft.trim()} onClick={() => void save(q.key, draft)}
                      className="rounded-lg bg-violet-600 px-4 py-2 text-sm text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save answer'}</button>
                    <button type="button" disabled={busy} onClick={() => setEditing(null)} className="text-sm text-gray-600">Cancel</button>
                    {done && <button type="button" disabled={busy} onClick={() => void save(q.key, '')} className="text-sm text-red-600">Remove answer</button>}
                    <span className="ml-auto text-xs text-gray-400">{draft.length}/{maxChars.toLocaleString()}</span>
                  </div>
                </div>}
              </div>
              {canEdit && !open && <button type="button" disabled={busy || editing !== null}
                onClick={() => { setEditing(q.key); setDraft(q.answer); setSavedKey(null); setError('') }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] text-violet-700 hover:bg-violet-50 disabled:opacity-50">
                <PenLine size={14} /> {done ? 'Edit' : 'Add'}
              </button>}
            </div>
          </li>
        })}
      </ol>
      {!canEdit && <p className="mt-1 text-[12.5px] text-gray-500">Your workspace admin or Marketing head can add these answers.</p>}
      <p className="mt-2 text-[12px] text-gray-400">Used only as you write them - nothing is added to what you say.</p>
    </div>}
  </section>
}
