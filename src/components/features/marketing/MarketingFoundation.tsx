'use client'

import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { BookOpen, ChevronDown, Download, ExternalLink, FileText, Link2, Loader2, Maximize2, Minimize2, PenLine, RefreshCw, TriangleAlert } from 'lucide-react'

const PRINT_CSS = `
  @page { size: A4; margin: 18mm 16mm }
  * { box-sizing: border-box }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1f2330;
         font-size: 11pt; line-height: 1.55; margin: 0 }
  header { border-bottom: 2px solid #6d4aff; padding-bottom: 10px; margin-bottom: 18px }
  header .brand { font-size: 9pt; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #6d4aff }
  header h1 { font-size: 21pt; margin: 4px 0 2px; color: #111318 }
  header .meta { font-size: 9pt; color: #6b7280 }
  h1, h2, h3, h4 { color: #111318; break-after: avoid; line-height: 1.3 }
  h3 { font-size: 13.5pt; margin: 20px 0 6px } h4 { font-size: 11.5pt; margin: 14px 0 4px }
  p { margin: 6px 0 } ul, ol { margin: 6px 0; padding-left: 20px } li { margin: 3px 0 }
  table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 9.5pt; break-inside: auto }
  th, td { border: 1px solid #e5e7eb; padding: 5px 7px; text-align: left; vertical-align: top }
  th { background: #f5f3ff } tr { break-inside: avoid }
  pre, code { font-family: Consolas, Menlo, monospace; font-size: 8.5pt; white-space: pre-wrap }
  pre { background: #f8fafc; border: 1px solid #e5e7eb; padding: 8px; border-radius: 4px }
  a { color: #4f46e5; text-decoration: none } section + section { border-top: 1px solid #eee; padding-top: 6px }
`

/** The open document as a clean, printable page, handed to the browser's print dialog, where
 *  "Save as PDF" makes the file. Printed from the rendered document, so the PDF reads exactly as
 *  the page does; done in a throwaway frame, so the app itself is never printed. */
function printDocument(source: HTMLElement | null, title: string) {
  if (!source) return
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(frame)
  const page = frame.contentDocument
  const win = frame.contentWindow
  if (!page || !win) { frame.remove(); return }
  const date = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
  page.open()
  page.write(`<!doctype html><html><head><meta charset="utf-8"><title></title><style>${PRINT_CSS}</style></head><body></body></html>`)
  page.close()
  page.title = title
  const header = page.createElement('header')
  header.innerHTML = '<div class="brand">Agentra · Playbook</div><h1></h1><div class="meta"></div>'
  header.querySelector('h1')!.textContent = title
  header.querySelector('.meta')!.textContent = date
  const body = page.importNode(source.cloneNode(true), true) as HTMLElement
  body.removeAttribute('class')
  body.querySelectorAll<HTMLElement>('[class]').forEach(el => el.removeAttribute('class'))
  body.querySelectorAll('[data-section]').forEach(el => {
    const section = page.createElement('section')
    section.append(...Array.from(el.childNodes))
    el.replaceWith(section)
  })
  page.body.append(header, body)
  const cleanup = () => setTimeout(() => frame.remove(), 1000)
  win.addEventListener('afterprint', cleanup, { once: true })
  setTimeout(() => { win.focus(); win.print(); setTimeout(() => frame.remove(), 60_000) }, 50)
}
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { marketingFoundationApi, type MarketingFoundation as Foundation } from '@/lib/api/marketing-foundation.api'
import { MarkdownText } from '@/components/ui/MarkdownText'
import { timeAgo } from '@/components/features/alex/kinds'
import FounderVoice from './FounderVoice'

function message(error: unknown): string {
  const e = error as { response?: { status?: number; data?: { detail?: string; message?: string } } }
  if (e.response?.status === 409) return 'This document changed elsewhere. Copy your edit, then reload before saving.'
  return e.response?.data?.detail || e.response?.data?.message || 'Could not load or save the Marketing documents. Please try again.'
}

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '')

// A document split at its "## " headings, without a first "# " line that only repeats the tab's title.
function sectionsOf(content: string, title: string) {
  const lines = (content || '').split('\n')
  let start = 0
  while (start < lines.length && !lines[start].trim()) start++
  const first = lines[start]?.match(/^#\s+(.*)$/)
  if (first && (squash(first[1]).includes(squash(title)) || squash(title).includes(squash(first[1])))) start++
  const out: { id: string; title: string; body: string[] }[] = [{ id: 's0', title: '', body: [] }]
  for (const line of lines.slice(start)) {
    const heading = line.match(/^##\s+(.*)$/)
    if (heading) out.push({ id: `s${out.length}`, title: heading[1].replace(/\*\*/g, '').trim(), body: [] })
    else out[out.length - 1].body.push(line)
  }
  return out.filter(s => s.title || s.body.join('').trim())
}

/**
 * The five documents the Marketing team works from - what Alex read from the site, with the
 * sources for each, ready to correct. Shown inside the app rather than during onboarding.
 * `quiet` shows nothing until there is something to show (no Marketing, nothing written yet).
 */
export default function MarketingFoundation({ quiet = false, openKey }: { quiet?: boolean; openKey?: string }) {
  const workspaceId = useAuthStore(s => s.activeWorkspace?.id)
  return <FoundationPanel key={workspaceId || 'no-workspace'} workspaceId={workspaceId} quiet={quiet} openKey={openKey} />
}

function FoundationPanel({ workspaceId, quiet, openKey }: { workspaceId?: string; quiet: boolean; openKey?: string }) {
  const { getToken } = useAuthToken()
  // What the dashboard already read (its playbook card shares this call): the page opens on it at
  // once and refreshes underneath, instead of a blank card for as long as the request takes.
  const queryClient = useQueryClient()
  const cached = queryClient.getQueryData<Foundation>(['home', workspaceId ?? 'ws', 'playbook'])
  const [data, setData] = useState<Foundation | null>(cached ?? null)
  const [selected, setSelected] = useState(() => {
    const at = openKey && cached ? cached.documents.findIndex(d => d.document_key === openKey) : -1
    return at >= 0 ? at : 0
  })
  const [edit, setEdit] = useState<string | null>(null)
  const [busy, setBusy] = useState(!cached)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [full, setFull] = useState(false)
  const epoch = useRef(0)
  const reader = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const requests = epoch
    const request = ++requests.current
    void (async () => {
      try {
        const token = await getToken()
        if (!token) throw new Error('Sign in to load Marketing documents.')
        const result = await marketingFoundationApi.get(token)
        if (result.documents.some(d => d.company_id !== workspaceId)) throw new Error('Workspace changed. Reload this page.')
        if (epoch.current === request) {
          setData(result)
          queryClient.setQueryData(['home', workspaceId ?? 'ws', 'playbook'], result)
          // Opened on one document from a link (the dashboard's playbook list).
          const at = openKey ? result.documents.findIndex(d => d.document_key === openKey) : -1
          if (at >= 0) setSelected(at)
        }
      } catch (e) { if (epoch.current === request) setError(message(e)) }
      finally { if (epoch.current === request) setBusy(false) }
    })()
    return () => { requests.current++ }
  }, [getToken, workspaceId, openKey])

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

  const docs = data?.documents ?? []
  const reviewed = docs.filter(d => d.status === 'reviewed').length
  const parts = doc ? sectionsOf(doc.content, doc.title) : []
  const outline = parts.filter(s => s.title)
  const setup = data?.setup

  function jump(id: string) {
    const box = reader.current
    const target = box?.querySelector<HTMLElement>(`[data-section="${id}"]`)
    if (!box || !target) return
    if (full) target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    else box.scrollTo({ top: target.offsetTop - 4, behavior: 'smooth' })
  }

  const playbook = <section className="mb-6 overflow-hidden rounded-2xl border border-[#eceef2] bg-white" aria-label="Your playbook">
    <div className="flex items-start gap-3 p-5 sm:p-6">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700"><BookOpen size={16} /></span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[16px] font-semibold text-[#111318]">Your playbook</h2>
        <p className="mt-1 text-[13px] text-[#676879]">The five documents your Marketing team works from, written from what Alex read on your site. Each lists its sources - correct anything that is wrong.</p>
        {docs.length > 0 && <div className="mt-3 flex items-center gap-2" aria-label={`${reviewed} of ${docs.length} reviewed`}>
          {docs.map(d => <span key={d.document_key} className={`h-1.5 w-5 rounded-full sm:w-8 ${d.status === 'reviewed' ? 'bg-emerald-500' : 'bg-amber-300'}`} />)}
          <span className="whitespace-nowrap text-[12px] text-gray-500">{reviewed} of {docs.length} reviewed</span>
        </div>}
        {docs.length > 0 && data?.can_edit && !setup && <button type="button" disabled={busy || edit !== null} onClick={() => void perform('retry')}
          className="mt-2 text-[12.5px] font-medium text-violet-700 hover:underline disabled:opacity-50">Research and prepare automatically</button>}
      </div>
      <button type="button" disabled={busy || edit !== null} onClick={() => void perform('reload')} title="Reload" aria-label="Reload playbook"
        className="rounded-lg p-2 text-gray-500 hover:bg-gray-50 hover:text-gray-800 disabled:opacity-50">
        <RefreshCw size={16} className={busy ? 'animate-spin' : ''} />
      </button>
    </div>

    {(error || notice || (setup && setup.status !== 'ready')) && <div className="space-y-2 px-5 pb-4 sm:px-6">
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-[13px] text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-2.5 text-[13px] text-emerald-800">{notice}</p>}
      {setup && setup.status !== 'ready' && (setup.status === 'failed'
        ? <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-800">
          <TriangleAlert size={16} className="shrink-0" />
          <span className="min-w-0 flex-1">Setup paused at {setup.stage}: {setup.error || 'Please try again later.'}</span>
          {data?.can_edit && <button type="button" disabled={busy || edit !== null} onClick={() => void perform('retry')}
            className="rounded-lg bg-white px-3 py-1.5 text-[13px] font-medium text-red-700 shadow-sm ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50">Retry setup</button>}
        </div>
        : <div role="status" className="flex items-center gap-3 rounded-xl bg-violet-50 px-4 py-3 text-[13px] text-violet-900">
          <Loader2 size={16} className="shrink-0 animate-spin" />
          <span>Preparing your Marketing workspace: <b className="font-semibold">{setup.stage}</b>. You can leave this page; work continues in the background.</span>
        </div>)}
    </div>}

    {!data && busy && <div className="space-y-2.5 px-5 pb-6 sm:px-6" aria-label="Loading playbook">
      {[72, 96, 84, 60].map(w => <div key={w} className="h-3 animate-pulse rounded bg-gray-100" style={{ width: `${w}%` }} />)}
    </div>}

    {data && docs.length === 0 && <div className="mx-5 mb-6 flex items-start gap-4 rounded-xl border border-dashed border-gray-200 bg-[#fafafb] px-5 py-5 sm:mx-6">
      <FileText size={22} className="mt-0.5 shrink-0 text-gray-300" />
      <div>
        <p className="text-[14px] font-semibold text-[#111318]">No playbook yet</p>
        <p className="mt-1 text-[13px] text-[#676879]">Prepare drafts from your saved profile, audience preferences and recorded research. Existing documents are preserved.</p>
        {data.can_edit ? <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => void perform('prepare')} className="rounded-lg bg-violet-600 px-4 py-2 text-[13px] font-medium text-white hover:bg-violet-700 disabled:opacity-50">Prepare documents</button>
          {!setup && <button type="button" disabled={busy} onClick={() => void perform('retry')} className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-[13px] font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50">Research and prepare automatically</button>}
        </div> : <p className="mt-2 text-[12.5px] text-gray-500">Ask your workspace admin or Marketing head to prepare the documents.</p>}
      </div>
    </div>}

    {doc && <>
      <div className="border-y border-[#eceef2] bg-[#fafafb] px-3 sm:px-4">
        <div role="tablist" aria-label="Marketing documents" className="-mb-px flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {docs.map((d, i) => <button key={d.document_key} type="button" role="tab" aria-selected={selected === i} disabled={busy || edit !== null}
            onClick={() => { setSelected(i); setNotice(''); setFull(false) }}
            className={`flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-3 text-[13px] font-medium disabled:cursor-not-allowed ${selected === i
              ? 'border-violet-600 text-[#111318]' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${d.status === 'reviewed' ? 'bg-emerald-500' : 'bg-amber-400'}`} />{d.title}
          </button>)}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-5 pt-4 sm:px-6">
        <span className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${doc.status === 'draft' ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'}`}>
          {doc.status === 'draft' ? 'Draft · needs your review' : 'Reviewed'}
        </span>
        <span className="text-[12px] text-gray-500">Updated {timeAgo(doc.updated_at)} · version {doc.version}</span>
        {edit === null && <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={() => setFull(v => !v)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] text-gray-600 hover:bg-gray-50">
            {full ? <Minimize2 size={14} /> : <Maximize2 size={14} />} {full ? 'Collapse' : 'Expand'}
          </button>
          <button type="button" onClick={() => printDocument(reader.current, doc.title)} title="Save as PDF or print"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] text-gray-600 hover:bg-gray-50">
            <Download size={14} /> PDF
          </button>
          {data?.can_edit && <button type="button" disabled={busy} onClick={() => setEdit(doc.content)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] text-violet-700 hover:bg-violet-50 disabled:opacity-50">
            <PenLine size={14} /> Edit
          </button>}
        </div>}
      </div>

      {edit === null ? <div className={`grid gap-6 px-5 pb-5 pt-4 sm:px-6 ${outline.length > 2 ? 'lg:grid-cols-[210px_minmax(0,1fr)]' : ''}`}>
        {outline.length > 2 && <nav aria-label="On this page" className="hidden lg:block">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">On this page</p>
          <ul className="space-y-0.5 border-l border-gray-100">
            {outline.map(s => <li key={s.id}>
              <button type="button" onClick={() => jump(s.id)} title={s.title}
                className="-ml-px block w-full truncate border-l-2 border-transparent py-1 pl-3 text-left text-[12.5px] text-gray-500 hover:border-violet-300 hover:text-gray-900">{s.title}</button>
            </li>)}
          </ul>
        </nav>}
        <div className="relative min-w-0">
          <div key={doc.document_key} ref={reader} className={`relative ${full ? '' : 'max-h-[560px] overflow-y-auto pb-8 pr-2'}`}>
            <div className="max-w-3xl">
              {parts.map((s, i) => <div key={s.id} data-section={s.id} className={i > 0 ? 'mt-6 border-t border-gray-100 pt-5' : ''}>
                {s.title && <h3 className="mb-2 text-[16.5px] font-semibold text-[#111318]">{s.title}</h3>}
                {s.body.join('\n').trim() && <MarkdownText content={s.body.join('\n').trim()} className="text-[14px] leading-relaxed" />}
              </div>)}
              {parts.length === 0 && <p className="text-[13px] text-gray-500">No guidance recorded.</p>}
            </div>
          </div>
          {/* Shows the box scrolls; Expand opens the whole document. */}
          {!full && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white to-transparent" />}
        </div>
      </div> : <div className="px-5 pb-5 pt-4 sm:px-6">
        <label htmlFor="marketing-document" className="sr-only">{doc.title}</label>
        <textarea id="marketing-document" value={edit} disabled={busy} maxLength={30000} onChange={e => setEdit(e.target.value)}
          className="min-h-[480px] w-full rounded-xl border border-gray-200 p-4 font-mono text-[13px] leading-relaxed focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100" />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" disabled={busy} onClick={() => void perform('save')} className="rounded-lg bg-violet-600 px-4 py-2 text-[13px] font-medium text-white hover:bg-violet-700 disabled:opacity-50">{busy ? 'Saving…' : 'Save reviewed document'}</button>
          <button type="button" disabled={busy} onClick={() => setEdit(null)} className="text-[13px] text-gray-600 hover:text-gray-900">Cancel</button>
          <span className="ml-auto text-xs text-gray-400">{edit.length.toLocaleString()}/30,000</span>
        </div>
      </div>}

      {doc.sources.length > 0 && <details className="group border-t border-[#eceef2] px-5 py-3 sm:px-6">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-[12.5px] font-medium text-gray-600 hover:text-gray-900 [&::-webkit-details-marker]:hidden">
          <Link2 size={14} /> Sources used to prepare this document ({doc.sources.length})
          <ChevronDown size={14} className="transition-transform group-open:rotate-180" />
        </summary>
        <ul className="mt-2.5 space-y-1.5 pb-1">
          {doc.sources.map((source, i) => <li key={i} className="flex items-start gap-2 text-[12.5px] text-gray-600">
            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-gray-300" />
            <span className="min-w-0 flex-1">{source.label}
              {source.recorded_at && <span className="text-gray-400"> · {new Date(source.recorded_at).toLocaleDateString()}</span>}
            </span>
            {source.url && /^https?:\/\//i.test(source.url) && <a href={source.url} target="_blank" rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 text-violet-700 hover:underline"><ExternalLink size={12} /> Open</a>}
          </li>)}
        </ul>
      </details>}
    </>}
  </section>
  // The optional founder answers sit under the playbook they sharpen.
  return <>{playbook}{data && <FounderVoice workspaceId={workspaceId} />}</>
}
