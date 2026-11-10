'use client'

import { useState, useEffect, useMemo } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { getPageCache, setPageCache } from '@/lib/pageCache'
import { documentsApi, type CompanyDocument, type DocumentFolder } from '@/lib/api/documents.api'
import {
  FileText, FileSpreadsheet, FileJson, Download, Loader2, FolderOpen, Folder, ExternalLink, Presentation, ChevronLeft,
  FolderPlus, MoreHorizontal, Pencil, Trash2, X,
} from 'lucide-react'
import { scrollPage } from '@/components/layout/responsive'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { matchSearch } from '@/lib/listSearch'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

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
 * than once. One card per piece of work, one button per format, newest copy of each.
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

function apiErr(e: unknown, fallback: string) {
  const data = (e as { response?: { data?: { message?: string } } })?.response?.data
  return data?.message || fallback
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
      className="inline-flex items-center gap-1 rounded-lg border border-[#E7E2EF] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#3F3F46] transition hover:border-[#5B3DF5] hover:text-[#5B3DF5] disabled:opacity-60"
    >
      {busy ? <Loader2 size={11} className="animate-spin" /> : isExternal ? <ExternalLink size={11} /> : <Download size={11} />}
      {type}
    </button>
  )
}

function DeliverableCard({ item, folders, onMove }: {
  item: Deliverable
  folders: DocumentFolder[]
  onMove: (item: Deliverable, folderId: string | null) => void
}) {
  const summary = item.files.find(f => f.summary)?.summary
  return (
    <article className="flex flex-col rounded-2xl border border-[#E7E2EF] bg-white p-4 transition hover:border-[#D4CCEE] hover:shadow-sm">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1EDFF] text-[#5B3DF5]">
          <FileIcon type={item.files[0]?.file_type} size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-[13.5px] font-bold leading-snug text-[#1D1A2B]">{item.title}</h3>
          <p className="mt-0.5 truncate text-[11.5px] text-[#72727E]">
            {formatDate(item.latest)}
          </p>
        </div>
      </div>
      {summary && <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-[#5F5A6E]">{summary}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5 pt-1">
        {item.files.map(f => <FormatButton key={f.id} doc={f} />)}
        {folders.length > 0 && (
          <select
            aria-label={`Move ${item.title} to a folder`}
            value={item.folder_id ?? ''}
            onChange={e => onMove(item, e.target.value || null)}
            className="ml-auto max-w-[120px] rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-[11.5px] font-semibold text-[#72727E] outline-none hover:border-[#E7E2EF] focus:border-[#5B3DF5]"
          >
            <option value="">No folder</option>
            {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        )}
      </div>
    </article>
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
        className="w-full max-w-[380px] rounded-2xl border border-[#E7E2EF] bg-white p-5 shadow-xl">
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
          className="w-full rounded-[10px] border border-[#E4E4E8] px-3 py-2.5 text-[13px] outline-none focus:border-[#0D0D0D]"
        />
        {err && <p className="mt-2 text-[12px] text-red-600" role="alert">{err}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-[10px] px-3.5 py-2 text-[13px] font-semibold text-[#52525B] hover:bg-[#F4F4F5]">Cancel</button>
          <button type="submit" disabled={busy || !name.trim()}
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#0D0D0D] px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-50">
            {busy && <Loader2 size={13} className="animate-spin" />} Save
          </button>
        </div>
      </form>
    </div>
  )
}

function FolderCard({ folder, onOpen, onRename, onDelete }: {
  folder: DocumentFolder
  onOpen: () => void
  onRename: () => void
  onDelete: () => void
}) {
  const [menu, setMenu] = useState(false)
  return (
    <div className="relative">
      <button type="button" onClick={onOpen}
        className="flex w-full items-center gap-3 rounded-2xl border border-[#E7E2EF] bg-white p-3.5 pr-10 text-left transition hover:border-[#D4CCEE] hover:shadow-sm">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]"><Folder size={17} /></span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-bold text-[#1D1A2B]">{folder.name}</span>
          <span className="block text-[11.5px] text-[#72727E]">{folder.count} {folder.count === 1 ? 'file' : 'files'}</span>
        </span>
      </button>
      <button type="button" aria-label={`Folder options for ${folder.name}`} aria-expanded={menu}
        onClick={() => setMenu(m => !m)} onBlur={() => setTimeout(() => setMenu(false), 120)}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#F4F4F5] hover:text-[#0D0D0D]">
        <MoreHorizontal size={16} />
      </button>
      {menu && (
        <div className="absolute right-2 top-[calc(50%+18px)] z-10 w-36 rounded-xl border border-[#E7E2EF] bg-white p-1 shadow-lg">
          <button type="button" onMouseDown={onRename} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[#3F3F46] hover:bg-[#F4F4F5]"><Pencil size={13} /> Rename</button>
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
  const [openId, setOpenId] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ mode: 'new' } | { mode: 'rename'; folder: DocumentFolder } | null>(null)
  const [notice, setNotice] = useState('')

  const typeOptions = useMemo(() => {
    const types = [...new Set(docs.map(d => (d.file_type || 'other').toLowerCase()))].sort()
    return [
      { value: 'all', label: 'All types' },
      ...types.map(t => ({ value: t, label: t.toUpperCase() })),
    ]
  }, [docs])

  const items = useMemo(() => {
    const matching = docs.filter(doc => {
      if (typeFilter !== 'all' && (doc.file_type || 'other').toLowerCase() !== typeFilter) return false
      return matchSearch(search, doc.name, doc.summary, doc.category, doc.file_type)
    })
    return groupDeliverables(matching).sort((a, b) => b.latest.localeCompare(a.latest))
  }, [docs, search, typeFilter])

  // At the top level: files that are in no folder. Inside a folder: that folder's files.
  const here = items.filter(i => (openId ? i.folder_id === openId : !i.folder_id))
  const sections = (() => {
    const out: { name: string; rows: Deliverable[] }[] = []
    for (const row of here) {
      const name = dayGroup(row.latest)
      const last = out[out.length - 1]
      if (last?.name === name) last.rows.push(row)
      else out.push({ name, rows: [row] })
    }
    return out
  })()
  const openFolder = folders.find(f => f.id === openId) ?? null
  // Search looks inside every folder, so it also lists what a folder holds.
  const searching = search.trim().length > 0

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
    if (dialog.mode === 'new') await documentsApi.createFolder(token, name)
    else await documentsApi.renameFolder(token, dialog.folder.id, name)
    setDialog(null)
    await load()
  }

  const removeFolder = async (folder: DocumentFolder) => {
    if (!window.confirm(`Delete the folder "${folder.name}"? Its files are kept and move back to Documents.`)) return
    try {
      const token = await getToken()
      if (!token) return
      await documentsApi.deleteFolder(token, folder.id)
      if (openId === folder.id) setOpenId(null)
      await load()
    } catch (e) { setNotice(apiErr(e, 'Could not delete the folder.')) }
  }

  const moveItem = async (item: Deliverable, folderId: string | null) => {
    setNotice('')
    try {
      const token = await getToken()
      if (!token) return
      await Promise.all(item.files.map(f => documentsApi.move(token, f.id, folderId)))
      await load()
    } catch (e) { setNotice(apiErr(e, 'Could not move that file.')) }
  }

  return (
    <div className={scrollPage}>
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Documents</h1>
          <p className="mt-1 text-sm text-gray-500">
            Everything your AI team has made - copy, tables, reports and Google Slides decks.
          </p>
        </div>
        <button type="button" onClick={() => setDialog({ mode: 'new' })}
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#0D0D0D] px-3.5 py-2 text-[13px] font-semibold text-white transition hover:bg-[#262626]">
          <FolderPlus size={15} /> New folder
        </button>
      </div>

      {docs.length > 0 && (
        <PageListToolbar
          className="mb-6"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search documents…"
          filterValue={typeFilter}
          onFilterChange={setTypeFilter}
          filterOptions={typeOptions}
          filterAriaLabel="Filter by type"
        />
      )}
      {notice && <p className="mb-4 text-[12.5px] font-semibold text-red-600" role="alert">{notice}</p>}

      {loading ? (
        <div className="flex items-center gap-2 py-16 text-sm text-gray-400">
          <Loader2 size={16} className="animate-spin" />
          Loading documents…
        </div>
      ) : docs.length === 0 && folders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 py-20 text-center">
          <FolderOpen size={28} className="text-gray-300" />
          <p className="mt-3 text-sm font-medium text-gray-600">No documents yet</p>
          <p className="mt-1 max-w-sm text-xs text-gray-400">
            Ask Alex to write a blog, create a presentation, or build a table - files
            and slide links are saved here automatically.
          </p>
        </div>
      ) : (
        <>
          {openFolder ? (
            <div className="mb-5 flex items-center gap-2">
              <button type="button" onClick={() => setOpenId(null)}
                className="inline-flex items-center gap-0.5 rounded-lg px-1.5 py-1 text-[12.5px] font-semibold text-[#5B3DF5] hover:bg-[#F1EDFF]">
                <ChevronLeft size={14} /> Documents
              </button>
              <span className="text-[13px] font-bold text-[#1D1A2B]">/ {openFolder.name}</span>
            </div>
          ) : folders.length > 0 && !searching && (
            <section className="mb-8" aria-label="Folders">
              <h2 className="mb-3 text-[13px] font-bold text-[#334155]">Folders</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {folders.map(f => (
                  <FolderCard key={f.id} folder={f} onOpen={() => setOpenId(f.id)}
                    onRename={() => setDialog({ mode: 'rename', folder: f })} onDelete={() => void removeFolder(f)} />
                ))}
              </div>
            </section>
          )}

          {searching ? (
            items.length === 0 ? (
              <p className="py-10 text-center text-sm text-gray-400">No matches. Try a different search or filter.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map(item => <DeliverableCard key={item.key} item={item} folders={folders} onMove={(i, f) => void moveItem(i, f)} />)}
              </div>
            )
          ) : sections.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 py-14 text-center">
              <FolderOpen size={24} className="text-gray-300" />
              <p className="mt-3 text-sm font-medium text-gray-600">{openFolder ? 'This folder is empty' : 'No files here'}</p>
              <p className="mt-1 text-xs text-gray-400">
                {openFolder ? 'Pick this folder on a file to move it in.' : 'Files you have not put in a folder show up here.'}
              </p>
            </div>
          ) : (
            <>
              {!openFolder && <h2 className="mb-4 text-[13px] font-bold text-[#334155]">Files</h2>}
              {sections.map(section => (
                <section key={section.name} className="mb-8" aria-label={section.name}>
                  <div className="mb-3 flex items-center gap-2.5 px-0.5">
                    <h3 className="whitespace-nowrap text-[12.5px] font-bold text-[#334155]">{section.name}</h3>
                    <span className="text-[12px] text-[#94A3B8]">{section.rows.length}</span>
                    <span className="h-px flex-1 bg-[#E9EDF3]" />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {section.rows.map(item => (
                      <DeliverableCard key={item.key} item={item} folders={folders} onMove={(i, f) => void moveItem(i, f)} />
                    ))}
                  </div>
                </section>
              ))}
            </>
          )}
        </>
      )}

      {dialog && (
        <FolderDialog
          title={dialog.mode === 'new' ? 'New folder' : 'Rename folder'}
          initial={dialog.mode === 'rename' ? dialog.folder.name : ''}
          onSave={saveFolder}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
    </div>
  )
}
