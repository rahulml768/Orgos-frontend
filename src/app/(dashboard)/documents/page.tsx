'use client'

/**
 * Documents: everything the AI team has made, laid out like a file manager - a fixed header
 * with the toolbar, folders (which can hold folders), and the files in a grid or a list,
 * grouped by day.
 */

import { useState, useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { getPageCache, setPageCache } from '@/lib/pageCache'
import { documentsApi, type CompanyDocument, type DocumentFolder } from '@/lib/api/documents.api'
import {
  FileText, FileSpreadsheet, FileJson, Download, Loader2, FolderOpen, Folder, ExternalLink, Presentation,
  FolderPlus, MoreHorizontal, Pencil, Trash2, X, Plus, ChevronDown, ChevronRight, Search, LayoutGrid, List, Eye,
} from 'lucide-react'
import { scrollPage } from '@/components/layout/responsive'
import { matchSearch } from '@/lib/listSearch'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
const VIEW_KEY = 'agentra_documents_view'
type View = 'grid' | 'list'

// The chosen view lives in localStorage, read as an external store so the server render and
// first paint agree (grid) and the saved choice applies straight after.
const viewListeners = new Set<() => void>()
function readView(): View {
  try { return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid' } catch { return 'grid' }
}
function subscribeView(cb: () => void) {
  viewListeners.add(cb)
  return () => { viewListeners.delete(cb) }
}
function saveView(next: View) {
  try { localStorage.setItem(VIEW_KEY, next) } catch { /* not remembered */ }
  viewListeners.forEach(cb => cb())
}

function FileIcon({ type, size }: { type: string; size: number }) {
  const t = (type || '').toLowerCase()
  if (t === 'presentation' || t === 'slides') return <Presentation size={size} />
  if (t === 'xlsx' || t === 'csv') return <FileSpreadsheet size={size} />
  if (t === 'json') return <FileJson size={size} />
  return <FileText size={size} />
}

function formatSize(bytes?: number | null) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return ''
  }
}

function apiErr(e: unknown, fallback: string) {
  const data = (e as { response?: { data?: { message?: string } } })?.response?.data
  return data?.message || fallback
}

/** One piece of work, however many files it came as. */
interface Deliverable {
  key: string
  title: string
  folder_id: string | null
  latest: string
  files: CompanyDocument[]
}

/** "Ad copy - Landing page (ad-copy-landing-page.xlsx)" -> "Ad copy - Landing page". */
function titleOf(name: string): string {
  return (name || 'Untitled').replace(/\s*\([^()]*\.[a-z0-9]{2,5}\)\s*$/i, '').trim() || name
}

/**
 * The same deliverable arrives as a spreadsheet and a web page, and is sometimes saved more
 * than once. One entry per piece of work, one button per format, newest copy of each.
 */
function groupDeliverables(docs: CompanyDocument[]): Deliverable[] {
  const byKey = new Map<string, Deliverable>()
  for (const doc of [...docs].sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    const title = titleOf(doc.name)
    const key = `${doc.department_id ?? ''}|${title.toLowerCase()}`
    const group = byKey.get(key) ?? { key, title, folder_id: doc.folder_id ?? null, latest: doc.created_at, files: [] }
    const type = (doc.file_type || 'file').toLowerCase()
    if (!group.files.some(f => (f.file_type || 'file').toLowerCase() === type)) group.files.push(doc)
    byKey.set(key, group)
  }
  return [...byKey.values()]
}

/** Finder-style bucket for a date: Today, Yesterday, Previous 7 / 30 Days, then the month. */
function dayGroup(iso: string): string {
  const day = new Date(iso)
  const now = new Date()
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diff = Math.round((start(now) - start(day)) / 86_400_000)
  if (diff <= 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  if (diff <= 7) return 'Previous 7 Days'
  if (diff <= 30) return 'Previous 30 Days'
  const month = day.toLocaleDateString([], { month: 'long' })
  return day.getFullYear() === now.getFullYear() ? month : `${month} ${day.getFullYear()}`
}

type Sort = 'new' | 'old' | 'name'
const SORTS: { value: Sort; label: string }[] = [
  { value: 'new', label: 'Newest first' },
  { value: 'old', label: 'Oldest first' },
  { value: 'name', label: 'Name A-Z' },
]

const TYPE_LABEL: Record<string, string> = { html: 'Web page', xlsx: 'Spreadsheet', csv: 'Spreadsheet', pdf: 'PDF', md: 'Document', json: 'Data', presentation: 'Slides', slides: 'Slides' }

/** A small dropdown that looks like the toolbar's other buttons. */
function Menu({ label, children, bold }: { label: string; children: (close: () => void) => React.ReactNode; bold?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        className={`inline-flex h-[34px] items-center gap-1 rounded-lg px-2.5 text-[13px] text-[#0F172A] transition hover:bg-black/5 ${bold ? 'font-bold' : 'font-medium'}`}>
        {label} <ChevronDown size={15} className="text-[#64748B]" />
      </button>
      {open && (
        <div role="menu" className="absolute left-0 top-[calc(100%+4px)] z-30 min-w-[180px] rounded-[10px] border border-[#E5E7EB] bg-white p-1 shadow-[0_8px_28px_rgba(15,23,42,0.14)]">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}

function MenuItem({ children, selected, onPick }: { children: React.ReactNode; selected?: boolean; onPick: () => void }) {
  return (
    <button type="button" role="menuitem" onMouseDown={e => { e.preventDefault(); onPick() }}
      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F1F5F9] ${
        selected ? 'bg-[#F1F5F9] font-semibold' : 'font-medium'}`}>
      {children}
    </button>
  )
}

function FormatButton({ doc }: { doc: CompanyDocument }) {
  const { getToken } = useAuthToken()
  const [busy, setBusy] = useState(false)
  const isExternal = doc.file_url.startsWith('http')
  const type = (doc.file_type || 'file').toUpperCase()

  const open = async () => {
    if (busy) return
    if (isExternal) {
      window.open(doc.file_url, '_blank', 'noopener,noreferrer')
      return
    }
    setBusy(true)
    try {
      const token = await getToken()
      if (!token) return
      const rel = doc.file_url.replace(/^\/api\/v1/, '')
      const res = await fetch(`${API_BASE}${rel}`, { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error('download failed')
      const objectUrl = URL.createObjectURL(await res.blob())
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = doc.file_url.split('/').pop() || doc.name
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(objectUrl)
    } catch {
      /* the button stays clickable to retry */
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={() => void open()}
      disabled={busy}
      title={`${isExternal ? 'Open' : 'Download'} ${type}${doc.file_size ? ` (${formatSize(doc.file_size)})` : ''}`}
      className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#334155] transition hover:border-[#6366F1] hover:text-[#4F46E5] disabled:opacity-60"
    >
      {busy ? <Loader2 size={11} className="animate-spin" /> : isExternal ? <ExternalLink size={11} /> : <Download size={11} />}
      {type}
    </button>
  )
}

/** How a file can be shown in the browser, if at all. */
type ViewKind = 'html' | 'text' | 'pdf' | 'image' | 'csv' | 'link' | null

function viewKind(doc: CompanyDocument): ViewKind {
  if (doc.file_url.startsWith('http')) return 'link'
  const t = (doc.file_type || doc.file_url.split('.').pop() || '').toLowerCase()
  if (t === 'html' || t === 'htm') return 'html'
  if (t === 'md' || t === 'txt' || t === 'json') return 'text'
  if (t === 'pdf') return 'pdf'
  if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(t)) return 'image'
  if (t === 'csv') return 'csv'
  return null
}

/** The file to open for a piece of work: the one a browser shows best. */
function viewable(item: Deliverable): CompanyDocument | null {
  const order: ViewKind[] = ['html', 'pdf', 'link', 'text', 'image', 'csv']
  for (const kind of order) {
    const hit = item.files.find(f => viewKind(f) === kind)
    if (hit) return hit
  }
  return null
}

async function fetchBlob(doc: CompanyDocument, token: string): Promise<Blob> {
  const rel = doc.file_url.replace(/^\/api\/v1/, '')
  const res = await fetch(`${API_BASE}${rel}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('This file could not be opened.')
  return res.blob()
}

// One fetch per file per visit: the thumbnails and the viewer share it.
const textCache = new Map<string, Promise<string>>()
function fileText(doc: CompanyDocument, token: string): Promise<string> {
  let hit = textCache.get(doc.id)
  if (!hit) {
    hit = fetchBlob(doc, token).then(b => b.text())
    hit.catch(() => textCache.delete(doc.id))
    textCache.set(doc.id, hit)
  }
  return hit
}

/** A small CSV reader: quoted fields, commas and newlines inside quotes. */
function parseCsv(text: string, maxRows = 200): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cell = '', quoted = false
  for (let i = 0; i < text.length && rows.length < maxRows; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}

/** A web page made by the team, shown with nothing able to run: no scripts, no forms.
 *  `printable` lets this page print it - the page's own "Download PDF" button calls print() from a
 *  script, which never runs here, so it was a button that did nothing. Same-origin lets the
 *  parent call print() and hide that dead button; scripts inside stay off either way. */
function SafeHtml({ html, className, title, frameRef }: {
  html: string; className?: string; title: string; frameRef?: React.RefObject<HTMLIFrameElement | null>
}) {
  if (!frameRef) return <iframe title={title} srcDoc={html} sandbox="" className={className} referrerPolicy="no-referrer" />
  const hideDeadButton = () => {
    try {
      frameRef.current?.contentDocument?.querySelectorAll<HTMLElement>('.dlbtn').forEach(b => { b.style.display = 'none' })
    } catch { /* nothing to hide */ }
  }
  return <iframe ref={frameRef} title={title} srcDoc={html} sandbox="allow-same-origin allow-modals" onLoad={hideDeadButton}
    className={className} referrerPolicy="no-referrer" />
}

/** The card's picture: the work itself, scaled down, when there is a page to show. */
function Thumb({ item }: { item: Deliverable }) {
  const { accessToken } = useAuthToken()
  const box = useRef<HTMLDivElement>(null)
  const [html, setHtml] = useState<string | null>(null)
  const page = item.files.find(f => viewKind(f) === 'html')

  useEffect(() => {
    if (!page || !accessToken || !box.current) return
    let alive = true
    const seen = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return
      seen.disconnect()
      void fileText(page, accessToken).then(text => { if (alive) setHtml(text) }).catch(() => undefined)
    }, { rootMargin: '200px' })
    seen.observe(box.current)
    return () => { alive = false; seen.disconnect() }
  }, [page, accessToken])

  return (
    <div ref={box} className="relative h-[140px] overflow-hidden bg-[#F1F5F9]">
      {html ? (
        <div className="pointer-events-none absolute left-0 top-0 h-[700px] w-[1200px] origin-top-left scale-[0.25] bg-white" aria-hidden="true">
          <SafeHtml html={html} title={item.title} className="h-full w-full border-0" />
        </div>
      ) : (
        <div className="flex h-full items-center justify-center text-[#6366F1]">
          <FileIcon type={item.files[0]?.file_type} size={34} />
        </div>
      )}
    </div>
  )
}

/** The file open in the page, readable without downloading it. */
function Viewer({ item, onClose }: { item: Deliverable; onClose: () => void }) {
  const { accessToken } = useAuthToken()
  const doc = viewable(item)
  const kind = doc ? viewKind(doc) : null
  const [text, setText] = useState<string | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState('')
  const frame = useRef<HTMLIFrameElement | null>(null)

  useEffect(() => {
    if (!doc || !accessToken || kind === 'link') return
    let alive = true
    let made = ''
    void (async () => {
      try {
        if (kind === 'html' || kind === 'text' || kind === 'csv') {
          const t = await fileText(doc, accessToken)
          if (alive) setText(t)
        } else {
          made = URL.createObjectURL(await fetchBlob(doc, accessToken))
          if (alive) setUrl(made)
        }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : 'This file could not be opened.')
      }
    })()
    return () => { alive = false; if (made) URL.revokeObjectURL(made) }
  }, [doc, kind, accessToken])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const rows = kind === 'csv' && text != null ? parseCsv(text) : []
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-6" onClick={onClose}>
      <div className="flex h-full max-h-[92vh] w-full max-w-[1200px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E9EDF3] px-4 py-3">
          <h2 className="min-w-0 flex-1 truncate text-[15px] font-bold text-[#0F172A]">{item.title}</h2>
          {kind === 'html' && text != null && (
            <button type="button" onClick={() => frame.current?.contentWindow?.print()} title="Save as PDF or print"
              className="inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] px-2.5 py-1 text-[11.5px] font-semibold text-white hover:bg-[#4338CA]">
              <Download size={11} /> PDF
            </button>
          )}
          {item.files.map(f => <FormatButton key={f.id} doc={f} />)}
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9]"><X size={18} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-[#F8FAFC]">
          {!doc ? (
            <p className="p-8 text-center text-[13.5px] text-[#64748B]">
              This file opens in its own app - a spreadsheet in Excel or Google Sheets. Download it above.
            </p>
          ) : kind === 'link' ? (
            <div className="p-8 text-center">
              <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-[13px] font-semibold text-white">
                <ExternalLink size={14} /> Open in a new tab
              </a>
            </div>
          ) : error ? (
            <p className="p-8 text-center text-[13.5px] text-red-600" role="alert">{error}</p>
          ) : kind === 'html' && text != null ? (
            <SafeHtml html={text} title={item.title} frameRef={frame} className="h-full min-h-[70vh] w-full border-0 bg-white" />
          ) : kind === 'text' && text != null ? (
            <pre className="whitespace-pre-wrap break-words p-6 text-[13px] leading-relaxed text-[#1F2937]">{text}</pre>
          ) : kind === 'csv' && text != null ? (
            <table className="m-4 border-collapse bg-white text-[12.5px]">
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className={i === 0 ? 'bg-[#EEF2FF] font-semibold' : ''}>
                    {r.map((c, j) => <td key={j} className="border border-[#E5E7EB] px-2.5 py-1.5 align-top">{c}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : kind === 'pdf' && url ? (
            <iframe title={item.title} src={url} className="h-full min-h-[70vh] w-full border-0" />
          ) : kind === 'image' && url ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local object URL
            <img src={url} alt={item.title} className="mx-auto max-h-[80vh] p-4" />
          ) : (
            <div className="flex items-center justify-center gap-2 p-10 text-sm text-[#94A3B8]"><Loader2 size={16} className="animate-spin" /> Opening…</div>
          )}
        </div>
      </div>
    </div>
  )
}

/** "Brand / Logos": a folder named by where it sits, for the move menu. */
function pathLabel(folder: DocumentFolder, byId: Map<string, DocumentFolder>): string {
  const names: string[] = []
  for (let f: DocumentFolder | undefined = folder, i = 0; f && i < 8; f = f.parent_id ? byId.get(f.parent_id) : undefined, i++) names.unshift(f.name)
  return names.join(' / ')
}

type MoveOption = { id: string; label: string }
type Mover = (item: Deliverable, folderId: string | null) => void

function MoveSelect({ item, options, onMove }: { item: Deliverable; options: MoveOption[]; onMove: Mover }) {
  if (options.length === 0) return null
  return (
    <select
      aria-label={`Move ${item.title} to a folder`}
      value={item.folder_id ?? ''}
      onChange={e => onMove(item, e.target.value || null)}
      className="max-w-[130px] rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-[11.5px] font-semibold text-[#64748B] outline-none hover:border-[#E2E8F0] focus:border-[#6366F1]"
    >
      <option value="">All files</option>
      {options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
    </select>
  )
}

function FileCard({ item, options, onMove, onOpen }: { item: Deliverable; options: MoveOption[]; onMove: Mover; onOpen: (i: Deliverable) => void }) {
  const summary = item.files.find(f => f.summary)?.summary
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white transition hover:border-[#CBD5E1] hover:shadow-sm">
      <button type="button" onClick={() => onOpen(item)} className="block w-full text-left" aria-label={`Open ${item.title}`}>
        <Thumb item={item} />
      </button>
      <div className="flex flex-1 flex-col p-3.5">
        <button type="button" onClick={() => onOpen(item)} className="text-left">
          <h3 className="line-clamp-2 text-[13.5px] font-bold leading-snug text-[#0F172A] hover:text-[#4F46E5]">{item.title}</h3>
        </button>
        <p className="mt-0.5 text-[11.5px] text-[#64748B]">{formatDate(item.latest)}</p>
        {summary && <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-[#64748B]">{summary}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
          <button type="button" onClick={() => onOpen(item)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] px-2.5 py-1 text-[11.5px] font-semibold text-white transition hover:bg-[#4338CA]">
            <Eye size={11} /> Open
          </button>
          {item.files.map(f => <FormatButton key={f.id} doc={f} />)}
          <span className="ml-auto"><MoveSelect item={item} options={options} onMove={onMove} /></span>
        </div>
      </div>
    </article>
  )
}

function FileRow({ item, options, onMove, onOpen }: { item: Deliverable; options: MoveOption[]; onMove: Mover; onOpen: (i: Deliverable) => void }) {
  const types = [...new Set(item.files.map(f => TYPE_LABEL[(f.file_type || '').toLowerCase()] ?? (f.file_type || 'File')))]
  const size = item.files.reduce((n, f) => n + (f.file_size ?? 0), 0)
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#F1F5F9] px-5 py-3 last:border-b-0 hover:bg-[#FAFAFC]">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#6366F1]">
        <FileIcon type={item.files[0]?.file_type} size={17} />
      </span>
      <div className="min-w-0 flex-1 basis-[220px]">
        <button type="button" onClick={() => onOpen(item)} className="block max-w-full truncate text-left text-[13.5px] font-semibold text-[#0F172A] hover:text-[#4F46E5]">{item.title}</button>
        <p className="truncate text-[11.5px] text-[#64748B]">{types.join(' · ')}{size ? ` · ${formatSize(size)}` : ''}</p>
      </div>
      <span className="hidden w-[110px] shrink-0 text-[12.5px] text-[#64748B] sm:block">{formatDate(item.latest)}</span>
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={() => onOpen(item)}
          className="inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] px-2.5 py-1 text-[11.5px] font-semibold text-white transition hover:bg-[#4338CA]">
          <Eye size={11} /> Open
        </button>
        {item.files.map(f => <FormatButton key={f.id} doc={f} />)}
        <MoveSelect item={item} options={options} onMove={onMove} />
      </div>
    </div>
  )
}

/** One small dialog for naming a folder, new or existing. */
function FolderDialog({ title, initial, onSave, onClose }: {
  title: string
  initial: string
  onSave: (name: string) => Promise<void>
  onClose: () => void
}) {
  const [name, setName] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || busy) return
    setBusy(true)
    setErr('')
    try { await onSave(name.trim()) } catch (ex) { setErr(apiErr(ex, 'Could not save the folder.')); setBusy(false) }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4 backdrop-blur-[2px]" onClick={onClose}>
      <form onSubmit={e => void submit(e)} onClick={e => e.stopPropagation()}
        className="w-full max-w-[380px] rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-[#0D0D0D]">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1 text-[#9CA3AF] hover:bg-[#F4F4F5]"><X size={16} /></button>
        </div>
        <input
          autoFocus
          maxLength={60}
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Folder name"
          className="w-full rounded-[10px] border border-[#D0D5DD] px-3 py-2.5 text-[13px] outline-none focus:border-[#6366F1]"
        />
        {err && <p className="mt-2 text-[12px] text-red-600" role="alert">{err}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-[10px] px-3.5 py-2 text-[13px] font-semibold text-[#52525B] hover:bg-[#F4F4F5]">Cancel</button>
          <button type="submit" disabled={busy || !name.trim()}
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#4F46E5] px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-50">
            {busy && <Loader2 size={13} className="animate-spin" />} Save
          </button>
        </div>
      </form>
    </div>
  )
}

function FolderCard({ folder, subfolders, onOpen, onRename, onDelete }: {
  folder: DocumentFolder
  subfolders: number
  onOpen: () => void
  onRename: () => void
  onDelete: () => void
}) {
  const [menu, setMenu] = useState(false)
  const parts = [`${folder.count} ${folder.count === 1 ? 'file' : 'files'}`, subfolders ? `${subfolders} ${subfolders === 1 ? 'folder' : 'folders'}` : ''].filter(Boolean)
  return (
    <div className="relative">
      <button type="button" onClick={onOpen}
        className="flex w-full items-center gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3.5 pr-10 text-left transition hover:border-[#CBD5E1] hover:shadow-sm">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#B45309]"><Folder size={17} /></span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-bold text-[#0F172A]">{folder.name}</span>
          <span className="block text-[11.5px] text-[#64748B]">{parts.join(' · ')}</span>
        </span>
      </button>
      <button type="button" aria-label={`Folder options for ${folder.name}`} aria-expanded={menu}
        onClick={() => setMenu(m => !m)} onBlur={() => setTimeout(() => setMenu(false), 120)}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A]">
        <MoreHorizontal size={16} />
      </button>
      {menu && (
        <div className="absolute right-2 top-[calc(50%+18px)] z-10 w-40 rounded-xl border border-[#E5E7EB] bg-white p-1 shadow-lg">
          <button type="button" onMouseDown={onRename} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[#334155] hover:bg-[#F1F5F9]"><Pencil size={13} /> Rename</button>
          <button type="button" onMouseDown={onDelete} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-red-600 hover:bg-red-50"><Trash2 size={13} /> Delete folder</button>
        </div>
      )}
    </div>
  )
}

export default function DocumentsPage() {
  const { getToken, accessToken } = useAuthToken()
  const workspaceId = useAuthStore(s => s.activeWorkspace?.id) ?? 'ws'
  const CK = `documents:${workspaceId}`
  const cached = getPageCache<CompanyDocument[]>(CK)
  const [docs, setDocs] = useState<CompanyDocument[]>(cached ?? [])
  const [folders, setFolders] = useState<DocumentFolder[]>([])
  const [loading, setLoading] = useState(!cached)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [sort, setSort] = useState<Sort>('new')
  const view = useSyncExternalStore(subscribeView, readView, () => 'grid' as View)
  const [openId, setOpenId] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ mode: 'new' } | { mode: 'rename'; folder: DocumentFolder } | null>(null)
  const [notice, setNotice] = useState('')
  const [viewing, setViewing] = useState<Deliverable | null>(null)

  // /documents?doc=<id> opens that file straight in the viewer - the Activity feed links
  // here, and landing on the list made people hunt for the file they had just clicked.
  // Looked up across every folder and filter, opened once, then dropped from the URL so
  // closing the viewer does not reopen it.
  const docOpened = useRef(false)
  useEffect(() => {
    if (docOpened.current || docs.length === 0) return
    const wanted = new URLSearchParams(window.location.search).get('doc')
    if (!wanted) return
    docOpened.current = true
    const item = groupDeliverables(docs).find(d => d.files.some(f => f.id === wanted))
    // eslint-disable-next-line react-hooks/set-state-in-effect -- opens a deep link once, after the list loads
    if (item) setViewing(item)
    else setNotice('That document is no longer here - it may have been deleted.')
    const url = new URL(window.location.href)
    url.searchParams.delete('doc')
    window.history.replaceState(null, '', url.pathname + url.search)
  }, [docs])

  const changeView = saveView

  const byId = useMemo(() => new Map(folders.map(f => [f.id, f])), [folders])
  const path = useMemo(() => {
    const out: DocumentFolder[] = []
    for (let f = openId ? byId.get(openId) : undefined, i = 0; f && i < 10; f = f.parent_id ? byId.get(f.parent_id) : undefined, i++) out.unshift(f)
    return out
  }, [openId, byId])
  const moveOptions = useMemo(
    () => folders.map(f => ({ id: f.id, label: pathLabel(f, byId) })).sort((a, b) => a.label.localeCompare(b.label)),
    [folders, byId],
  )

  const typeOptions = useMemo(() => {
    const types = [...new Set(docs.map(d => (d.file_type || 'other').toLowerCase()))].sort()
    return [{ value: 'all', label: 'All files' }, ...types.map(t => ({ value: t, label: TYPE_LABEL[t] ?? t.toUpperCase() }))]
  }, [docs])

  const items = useMemo(() => {
    const matching = docs.filter(doc => {
      if (typeFilter !== 'all' && (doc.file_type || 'other').toLowerCase() !== typeFilter) return false
      return matchSearch(search, doc.name, doc.summary, doc.category, doc.file_type)
    })
    const list = groupDeliverables(matching)
    if (sort === 'name') return list.sort((a, b) => a.title.localeCompare(b.title))
    return list.sort((a, b) => (sort === 'new' ? b.latest.localeCompare(a.latest) : a.latest.localeCompare(b.latest)))
  }, [docs, search, typeFilter, sort])

  // Search looks in every folder; otherwise you see the folder you are in.
  const searching = search.trim().length > 0
  const here = searching ? items : items.filter(i => (openId ? i.folder_id === openId : !i.folder_id))
  const childFolders = searching ? [] : folders.filter(f => (f.parent_id ?? null) === openId)
  const sections = (() => {
    if (sort === 'name') return [{ name: null as string | null, rows: here }]
    const out: { name: string | null; rows: Deliverable[] }[] = []
    for (const row of here) {
      const name = dayGroup(row.latest)
      const last = out[out.length - 1]
      if (last?.name === name) last.rows.push(row)
      else out.push({ name, rows: [row] })
    }
    return out
  })()

  const load = async () => {
    const token = await getToken()
    if (!token) return
    const [data, folderRows] = await Promise.all([
      documentsApi.list(token),
      documentsApi.folders(token).catch(() => [] as DocumentFolder[]),
    ])
    setDocs(data)
    setPageCache(CK, data)
    setFolders(folderRows)
  }

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!getPageCache(CK)) setLoading(true)
      try {
        const token = await getToken()
        if (!token) return
        const [data, folderRows] = await Promise.all([
          documentsApi.list(token),
          documentsApi.folders(token).catch(() => [] as DocumentFolder[]),
        ])
        if (!cancelled) {
          setDocs(data)
          setPageCache(CK, data)
          setFolders(folderRows)
        }
      } catch {
        if (!cancelled && !getPageCache(CK)) setDocs([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken])

  const saveFolder = async (name: string) => {
    const token = await getToken()
    if (!token || !dialog) return
    if (dialog.mode === 'new') await documentsApi.createFolder(token, name, openId)
    else await documentsApi.renameFolder(token, dialog.folder.id, name)
    setDialog(null)
    await load()
  }

  const removeFolder = async (folder: DocumentFolder) => {
    if (!window.confirm(`Delete the folder "${folder.name}"? Everything inside it is kept and moves up one level.`)) return
    try {
      const token = await getToken()
      if (!token) return
      await documentsApi.deleteFolder(token, folder.id)
      if (openId === folder.id) setOpenId(folder.parent_id ?? null)
      await load()
    } catch (e) { setNotice(apiErr(e, 'Could not delete the folder.')) }
  }

  const moveItem: Mover = async (item, folderId) => {
    setNotice('')
    try {
      const token = await getToken()
      if (!token) return
      await Promise.all(item.files.map(f => documentsApi.move(token, f.id, folderId)))
      await load()
    } catch (e) { setNotice(apiErr(e, 'Could not move that file.')) }
  }

  const nothingAtAll = !loading && docs.length === 0 && folders.length === 0
  const empty = !loading && !nothingAtAll && here.length === 0 && childFolders.length === 0

  return (
    <div className={scrollPage}>
      {/* HEADER + TOOLBAR: stays at the top while the files scroll. */}
      <div className="sticky top-0 z-20 border-b border-[#E9EDF3] bg-[var(--orgos-canvas)] px-4 pb-3 pt-5 sm:px-6 lg:px-8">
        <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em] text-[#0F172A] sm:text-[30px]">Documents</h1>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Menu label="New" bold>
            {close => (
              <MenuItem onPick={() => { close(); setDialog({ mode: 'new' }) }}><FolderPlus size={15} /> Make a new folder</MenuItem>
            )}
          </Menu>
          <Menu label={typeOptions.find(t => t.value === typeFilter)?.label ?? 'All files'} bold>
            {close => typeOptions.map(t => (
              <MenuItem key={t.value} selected={typeFilter === t.value} onPick={() => { setTypeFilter(t.value); close() }}>{t.label}</MenuItem>
            ))}
          </Menu>
          <Menu label={SORTS.find(s => s.value === sort)?.label ?? 'Sort'}>
            {close => SORTS.map(s => (
              <MenuItem key={s.value} selected={sort === s.value} onPick={() => { setSort(s.value); close() }}>{s.label}</MenuItem>
            ))}
          </Menu>
          <label className="flex h-[34px] min-w-[140px] max-w-[260px] flex-1 items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-2.5 focus-within:border-[#6366F1] focus-within:shadow-[0_0_0_3px_#6366F11F]">
            <Search size={15} className="shrink-0 text-[#94A3B8]" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Filter…" aria-label="Filter documents"
              className="w-full bg-transparent text-[13px] outline-none placeholder:text-[#94A3B8]" />
          </label>
          <div className="flex h-[34px] overflow-hidden rounded-lg border border-[#D0D5DD] bg-white" role="group" aria-label="View">
            {([['grid', LayoutGrid, 'Grid'], ['list', List, 'List']] as const).map(([mode, Icon, label], i) => (
              <button key={mode} type="button" title={`${label} view`} aria-pressed={view === mode} onClick={() => changeView(mode)}
                className={`flex w-9 items-center justify-center ${i > 0 ? 'border-l border-[#D0D5DD]' : ''} ${
                  view === mode ? 'bg-[#E2E8F0] text-[#0F172A]' : 'text-[#64748B] hover:bg-[#F8FAFC]'}`}>
                <Icon size={17} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="px-4 py-5 sm:px-6 lg:px-8">
        {/* BREADCRUMB */}
        {(path.length > 0 || searching) && (
          <nav className="mb-4 flex flex-wrap items-center gap-0.5 text-[13px]" aria-label="Folder path">
            <button type="button" onClick={() => { setOpenId(null); setSearch('') }} className="rounded px-1 font-semibold text-[#4F46E5] hover:bg-[#EEF2FF]">All files</button>
            {path.map((f, i) => (
              <span key={f.id} className="inline-flex items-center gap-0.5">
                <ChevronRight size={15} className="text-[#CBD5E1]" />
                {i === path.length - 1 && !searching
                  ? <span className="px-1 font-bold text-[#0F172A]">{f.name}</span>
                  : <button type="button" onClick={() => { setOpenId(f.id); setSearch('') }} className="rounded px-1 font-semibold text-[#4F46E5] hover:bg-[#EEF2FF]">{f.name}</button>}
              </span>
            ))}
            {searching && <span className="ml-2 text-[#64748B]">Searching every folder</span>}
          </nav>
        )}
        {notice && <p className="mb-4 text-[12.5px] font-semibold text-red-600" role="alert">{notice}</p>}

        {/* The playbook lives on its own page (Playbook in the sidebar); shown here too it was
            the same five documents twice, pushing the company's actual files below the fold. */}

        {loading ? (
          <div className="flex items-center gap-2 py-16 text-sm text-gray-400"><Loader2 size={16} className="animate-spin" /> Loading documents…</div>
        ) : nothingAtAll ? (
          <div className="mx-auto mt-6 flex max-w-[480px] items-start gap-4 rounded-[10px] border-2 border-dashed border-[#F5D76E] bg-[#FFFDF5] px-6 py-6">
            <FolderOpen size={30} className="mt-0.5 shrink-0 text-[#CBD5E1]" />
            <div>
              <p className="text-[15px] font-bold text-[#475569]">Nothing here yet</p>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#64748B]">
                Ask Alex to write a blog, create a presentation or build a table - the files are saved here automatically. Organise them in folders.
              </p>
              <button type="button" onClick={() => setDialog({ mode: 'new' })}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#0F172A] hover:bg-[#F8FAFC]">
                <Plus size={14} /> New folder
              </button>
            </div>
          </div>
        ) : (
          <>
            {childFolders.length > 0 && (
              <section className="mb-6" aria-label="Folders">
                <h2 className="mb-2.5 px-0.5 text-[12px] font-bold tracking-[0.6px] text-[#94A3B8]">FOLDERS</h2>
                <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>
                  {childFolders.map(f => (
                    <FolderCard key={f.id} folder={f} subfolders={folders.filter(c => c.parent_id === f.id).length}
                      onOpen={() => setOpenId(f.id)} onRename={() => setDialog({ mode: 'rename', folder: f })} onDelete={() => void removeFolder(f)} />
                  ))}
                </div>
              </section>
            )}

            {empty ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D0D5DD] py-14 text-center">
                <FolderOpen size={24} className="text-[#CBD5E1]" />
                <p className="mt-3 text-sm font-semibold text-[#475569]">{searching ? 'No files match' : openId ? 'This folder is empty' : 'No files outside folders'}</p>
                <p className="mt-1 text-xs text-[#94A3B8]">{searching ? 'Try another name, or clear the filter.' : 'Use "All files" on a file to move it into a folder.'}</p>
              </div>
            ) : view === 'grid' ? (
              sections.map(section => (
                <section key={section.name ?? 'all'} className="mb-7" aria-label={section.name ?? 'Files'}>
                  {section.name && (
                    <div className="mb-2.5 flex items-center gap-2.5 px-0.5">
                      <h3 className="whitespace-nowrap text-[13px] font-bold text-[#334155]">{section.name}</h3>
                      <span className="text-[12px] text-[#94A3B8]">{section.rows.length}</span>
                      <span className="h-px flex-1 bg-[#E9EDF3]" />
                    </div>
                  )}
                  <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>
                    {section.rows.map(item => <FileCard key={item.key} item={item} options={moveOptions} onMove={moveItem} onOpen={setViewing} />)}
                  </div>
                </section>
              ))
            ) : (
              <div className="mb-6 overflow-hidden rounded-[20px] border border-[#E5E7EB] bg-white">
                <div className="flex items-center gap-2 border-b border-[#F1F5F9] bg-[#FAFAFA] px-5 py-2.5">
                  <span className="flex-1 text-[12px] font-bold tracking-[0.6px] text-[#94A3B8]">FILES</span>
                  <span className="text-[12.5px] text-[#94A3B8]">{here.length} {here.length === 1 ? 'file' : 'files'}</span>
                </div>
                {sections.map(section => (
                  <div key={section.name ?? 'all'}>
                    {section.name && (
                      <div className="flex items-center gap-2 border-b border-[#F1F5F9] bg-[#F8FAFC] px-5 py-1.5">
                        <span className="text-[12.5px] font-bold text-[#334155]">{section.name}</span>
                        <span className="text-[12px] text-[#94A3B8]">{section.rows.length}</span>
                      </div>
                    )}
                    {section.rows.map(item => <FileRow key={item.key} item={item} options={moveOptions} onMove={moveItem} onOpen={setViewing} />)}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {viewing && <Viewer item={viewing} onClose={() => setViewing(null)} />}

      {dialog && (
        <FolderDialog
          title={dialog.mode === 'new' ? (openId ? `New folder in ${byId.get(openId)?.name ?? 'this folder'}` : 'New folder') : 'Rename folder'}
          initial={dialog.mode === 'rename' ? dialog.folder.name : ''}
          onSave={saveFolder}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  )
}
