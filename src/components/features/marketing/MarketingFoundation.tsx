'use client'

import { useEffect, useRef, useState } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { marketingFoundationApi, type MarketingFoundation as Foundation } from '@/lib/api/marketing-foundation.api'
import { MarkdownText } from '@/components/ui/MarkdownText'
import FounderVoice from './FounderVoice'

function message(error: unknown): string {
  const e = error as { response?: { status?: number; data?: { detail?: string; message?: string } } }
  if (e.response?.status === 409) return 'This document changed elsewhere. Copy your edit, then reload before saving.'
  return e.response?.data?.detail || e.response?.data?.message || 'Could not load or save the Marketing documents. Please try again.'
}

/**
 * The five documents the Marketing team works from - what Alex read from the site, with the
 * sources for each, ready to correct. Shown inside the app rather than during onboarding.
 * `quiet` shows nothing until there is something to show (no Marketing, nothing written yet).
 */
export default function MarketingFoundation({ quiet = false }: { quiet?: boolean }) {
  const workspaceId = useAuthStore(s => s.activeWorkspace?.id)
  return <FoundationPanel key={workspaceId || 'no-workspace'} workspaceId={workspaceId} quiet={quiet} />
}

function FoundationPanel({ workspaceId, quiet }: { workspaceId?: string; quiet: boolean }) {
  const { getToken } = useAuthToken()
  const [data, setData] = useState<Foundation | null>(null)
  const [selected, setSelected] = useState(0)
  const [edit, setEdit] = useState<string | null>(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const epoch = useRef(0)

  useEffect(() => {
    const requests = epoch
    const request = ++requests.current
    void (async () => {
      try {
        const token = await getToken()
        if (!token) throw new Error('Sign in to load Marketing documents.')
        const result = await marketingFoundationApi.get(token)
        if (result.documents.some(d => d.company_id !== workspaceId)) throw new Error('Workspace changed. Reload this page.')
        if (epoch.current === request) setData(result)
      } catch (e) { if (epoch.current === request) setError(message(e)) }
      finally { if (epoch.current === request) setBusy(false) }
    })()
    return () => { requests.current++ }
  }, [getToken, workspaceId])

  const doc = data?.documents[selected]
  const setupStatus = data?.setup?.status
  useEffect(() => {
    if (edit !== null || !setupStatus || setupStatus === 'ready') return
    let active = true
    const timer = setInterval(() => {
      void (async () => {
        const request = epoch.current
        try {
          const token = await getToken()
          if (!token) return
          const result = await marketingFoundationApi.get(token)
          if (active && epoch.current === request && result.documents.every(d => d.company_id === workspaceId)) setData(result)
        } catch { /* Keep last known status; Reload reports errors explicitly. */ }
      })()
    }, 10000)
    return () => { active = false; clearInterval(timer) }
  }, [edit, setupStatus, getToken, workspaceId])
  async function perform(action: 'prepare' | 'save' | 'reload' | 'retry') {
    const request = epoch.current
    setBusy(true); setError(''); setNotice('')
    try {
      const token = await getToken()
      if (!token) throw new Error('Sign in to save Marketing documents.')
      if (epoch.current !== request) return
      if (action === 'save' && doc && edit !== null) {
        const saved = await marketingFoundationApi.save(token, doc, edit)
        if (epoch.current !== request) return
        setData(current => current && ({ ...current, documents: current.documents.map(d => d.document_key === saved.document_key ? saved : d) }))
        setEdit(null); setNotice('Saved. New Marketing work will use this document.')
      } else {
        if (!workspaceId) throw new Error('Select a workspace first.')
        const result = action === 'prepare' ? await marketingFoundationApi.prepare(token, workspaceId)
          : action === 'retry' ? await marketingFoundationApi.retry(token, workspaceId) : await marketingFoundationApi.get(token)
        if (result.documents.some(d => d.company_id !== workspaceId)) throw new Error('Workspace changed. Reload this page.')
        if (epoch.current !== request) return
        setData(result); setEdit(null)
      }
    } catch (e) { if (epoch.current === request) setError(message(e)) }
    finally { if (epoch.current === request) setBusy(false) }
  }

  if (quiet && (!data || (data.documents.length === 0 && !data.setup))) return null

  const playbook = <section className="mb-6 rounded-2xl border border-[#eceef2] bg-white p-5 sm:p-6" aria-label="Your playbook">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-[16px] font-semibold text-[#111318]">Your playbook</h2>
        <p className="mt-1 text-[13px] text-[#676879]">The five documents your Marketing team works from, written from what Alex read on your site. Each one lists its sources - correct anything that is wrong.</p></div>
      <button disabled={busy || edit !== null} onClick={() => void perform('reload')} className="text-sm text-violet-700 disabled:opacity-50">Reload</button>
    </div>
    {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
    {notice && <p role="status" className="mt-3 text-sm text-green-700">{notice}</p>}
    {data?.setup && <p role="status" className="mt-3 text-sm text-gray-600">
      {data.setup.status === 'ready' ? 'Research and four-week plan prepared.' : data.setup.status === 'failed'
        ? `Setup paused at ${data.setup.stage}: ${data.setup.error || 'Please try again later.'}`
        : `Preparing your Marketing workspace: ${data.setup.stage}. You can leave this page; work continues in the background.`}
    </p>}
    {data?.can_edit && (!data.setup || data.setup.status === 'failed') && <button disabled={busy || edit !== null}
      onClick={() => void perform('retry')} className="mt-3 rounded-lg bg-violet-600 px-4 py-2 text-sm text-white disabled:opacity-50">
      {data.setup ? 'Retry automatic setup' : 'Research and prepare automatically'}
    </button>}
    {busy && <p role="status" className="mt-3 text-sm text-gray-500">Working…</p>}
    {data && data.documents.length === 0 && <div className="mt-4">
      <p className="mb-3 text-sm text-gray-600">Prepare drafts from your saved profile, audience preferences and recorded research. Existing documents are preserved.</p>
      {data.can_edit ? <button disabled={busy} onClick={() => void perform('prepare')} className="rounded-lg bg-violet-600 px-4 py-2 text-sm text-white disabled:opacity-50">Prepare documents</button>
        : <p className="text-sm text-gray-500">Ask your workspace admin or Marketing head to prepare the documents.</p>}
    </div>}
    {doc && <>
      <div className="my-4 flex flex-wrap gap-2" aria-label="Marketing documents">
        {data?.documents.map((d, i) => <button key={d.document_key} aria-pressed={selected === i} disabled={busy || edit !== null}
          onClick={() => { setSelected(i); setNotice('') }} className={`rounded-lg px-3 py-2 text-sm disabled:opacity-50 ${selected === i ? 'bg-violet-100 text-violet-800' : 'bg-gray-50 text-gray-600'}`}>{d.title}</button>)}
      </div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
        <span>{doc.status === 'draft' ? 'Draft · needs review' : 'Reviewed'} · Updated {new Date(doc.updated_at).toLocaleString()}</span>
        {data?.can_edit && edit === null && <button disabled={busy} onClick={() => setEdit(doc.content)} className="text-sm text-violet-700">Edit document</button>}
      </div>
      {edit === null ? <MarkdownText content={doc.content || 'No guidance recorded.'} /> : <div>
        <label htmlFor="marketing-document" className="sr-only">{doc.title}</label>
        <textarea id="marketing-document" value={edit} disabled={busy} maxLength={30000} onChange={e => setEdit(e.target.value)}
          className="min-h-72 w-full rounded-xl border border-gray-200 p-3 text-sm" />
        <div className="mt-2 flex items-center gap-3">
          <button disabled={busy} onClick={() => void perform('save')} className="rounded-lg bg-violet-600 px-4 py-2 text-sm text-white disabled:opacity-50">Save reviewed document</button>
          <button disabled={busy} onClick={() => setEdit(null)} className="text-sm text-gray-600">Cancel</button>
          <span className="text-xs text-gray-500">{edit.length}/30,000</span>
        </div>
      </div>}
      <div className="mt-4 border-t border-gray-100 pt-3"><p className="mb-2 text-xs font-semibold text-gray-500">Sources used to prepare this document</p>
        <ul className="space-y-1 text-xs text-gray-500">{doc.sources.map((source, i) => <li key={i}>{source.label}
          {source.url && /^https?:\/\//i.test(source.url) && <> · <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-violet-700 underline">Source</a></>}
          {source.recorded_at && <> · {new Date(source.recorded_at).toLocaleDateString()}</>}
        </li>)}</ul>
      </div>
    </>}
  </section>
  // The optional founder answers sit under the playbook they sharpen.
  return <>{playbook}{data && <FounderVoice workspaceId={workspaceId} />}</>
}
