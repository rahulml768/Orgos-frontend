'use client'

import { useState, useEffect, useMemo } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { getPageCache, setPageCache } from '@/lib/pageCache'
import { documentsApi, type CompanyDocument } from '@/lib/api/documents.api'
import {
  FileText, FileSpreadsheet, FileJson, Download, Loader2, FolderOpen, ExternalLink, Presentation,
} from 'lucide-react'
import { scrollPage } from '@/components/layout/responsive'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { matchSearch } from '@/lib/listSearch'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

function iconFor(fileType: string) {
  const t = (fileType || '').toLowerCase()
  if (t === 'presentation' || t === 'slides') return Presentation
  if (t === 'xlsx' || t === 'csv') return FileSpreadsheet
  if (t === 'json') return FileJson
  return FileText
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

function DocumentRow({ doc }: { doc: CompanyDocument }) {
  const { getToken } = useAuthToken()
  const [busy, setBusy] = useState(false)
  const Icon = iconFor(doc.file_type)
  const isExternal = doc.file_url.startsWith('http')

  const handleOpen = async () => {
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
      const path = `${API_BASE}${rel}`
      const res = await fetch(path, { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error('download failed')
      const blob = await res.blob()
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = doc.file_url.split('/').pop() || doc.name
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(objectUrl)
    } catch {
      /* swallow - row stays clickable to retry */
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-4 py-3 transition hover:border-gray-200 hover:shadow-sm">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-50">
        <Icon size={16} className="text-gray-500" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-gray-900">{doc.name}</p>
        <p className="mt-0.5 text-xs text-gray-400">
          {doc.file_type?.toUpperCase()}
          {doc.file_size ? ` · ${formatSize(doc.file_size)}` : ''}
          {' · '}{formatDate(doc.created_at)}
          {doc.category && doc.category !== 'generated' ? ` · ${doc.category}` : ''}
        </p>
        {doc.summary && (
          <p className="mt-0.5 truncate text-xs text-gray-500">{doc.summary}</p>
        )}
      </div>
      <button
        type="button"
        onClick={handleOpen}
        disabled={busy}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
      >
        {busy ? <Loader2 size={13} className="animate-spin" /> : isExternal ? <ExternalLink size={13} /> : <Download size={13} />}
        {isExternal ? 'Open' : 'Download'}
      </button>
    </div>
  )
}

export default function DocumentsPage() {
  const { getToken, accessToken } = useAuthToken()
  const workspaceId = useAuthStore(s => s.activeWorkspace?.id) ?? 'ws'
  const CK = `documents:${workspaceId}`
  const cached = getPageCache<CompanyDocument[]>(CK)
  const [docs, setDocs] = useState<CompanyDocument[]>(cached ?? [])
  const [loading, setLoading] = useState(!cached)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')

  const typeOptions = useMemo(() => {
    const types = [...new Set(docs.map(d => (d.file_type || 'other').toLowerCase()))].sort()
    return [
      { value: 'all', label: 'All types' },
      ...types.map(t => ({ value: t, label: t.toUpperCase() })),
    ]
  }, [docs])

  const filteredDocs = useMemo(() => {
    return docs.filter(doc => {
      if (typeFilter !== 'all' && (doc.file_type || 'other').toLowerCase() !== typeFilter) return false
      return matchSearch(search, doc.name, doc.summary, doc.category, doc.file_type)
    })
  }, [docs, search, typeFilter])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!getPageCache(CK)) setLoading(true)
      try {
        const token = await getToken()
        if (!token) return
        const data = await documentsApi.list(token)
        if (!cancelled) {
          setDocs(data)
          setPageCache(CK, data)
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

  return (
    <div className={scrollPage}>
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-900">
          <FileText size={18} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Documents</h1>
          <p className="text-sm text-gray-500">
            Deliverables from your AI team - blogs, tables, and Google Slides decks.
          </p>
        </div>
      </div>

      {docs.length > 0 && (
        <PageListToolbar
          className="mb-5"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search documents…"
          filterValue={typeFilter}
          onFilterChange={setTypeFilter}
          filterOptions={typeOptions}
          filterAriaLabel="Filter by type"
        />
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-16 text-sm text-gray-400">
          <Loader2 size={16} className="animate-spin" />
          Loading documents…
        </div>
      ) : docs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 py-20 text-center">
          <FolderOpen size={28} className="text-gray-300" />
          <p className="mt-3 text-sm font-medium text-gray-600">No documents yet</p>
          <p className="mt-1 max-w-sm text-xs text-gray-400">
            Ask Alex to write a blog, create a presentation, or build a table - files
            and slide links are saved here automatically.
          </p>
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 py-14 text-center">
          <FolderOpen size={24} className="text-gray-300" />
          <p className="mt-3 text-sm font-medium text-gray-600">No matches</p>
          <p className="mt-1 text-xs text-gray-400">Try a different search or filter.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredDocs.map(d => (
            <DocumentRow key={d.id} doc={d} />
          ))}
        </div>
      )}
    </div>
    </div>
  )
}
