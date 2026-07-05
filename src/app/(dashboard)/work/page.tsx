'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthToken } from '@/hooks/useAuthToken'
import { workApi, type WorkspaceSummary } from '@/lib/api/work.api'
import { ROUTES } from '@/lib/constants'
import { useAuthStore } from '@/stores/auth.store'
import { canAccessAlex } from '@/lib/auth/permissions'
import { getPageCache, setPageCache } from '@/lib/pageCache'
import {
  Briefcase, Loader2, RefreshCw, ChevronRight, Presentation, ShieldAlert,
} from 'lucide-react'

const TABS = [
  { id: 'active', label: 'Active' },
  { id: 'done', label: 'Done' },
  { id: 'all', label: 'All' },
] as const

type TabId = (typeof TABS)[number]['id']

export default function WorkPage() {
  const { getToken, accessToken } = useAuthToken()
  const workspaceAccess = useAuthStore(s => s.workspaceAccess)
  const workspaceId = useAuthStore(s => s.activeWorkspace?.id) ?? 'ws'
  const showAlex = canAccessAlex(workspaceAccess)
  const deptLabel = (workspaceAccess?.departments ?? []).map(d => d.name).filter(Boolean).join(' · ')
  const searchParams = useSearchParams()
  const tab = (searchParams.get('tab') as TabId) || 'active'
  const CK = `work:${tab}:${workspaceId}`
  const cached = getPageCache<WorkspaceSummary[]>(CK)
  const [items, setItems] = useState<WorkspaceSummary[]>(cached ?? [])
  const [loading, setLoading] = useState(!cached)

  const load = useCallback(async () => {
    // Show this tab's cached items instantly; spinner only when nothing cached.
    const c = getPageCache<WorkspaceSummary[]>(CK)
    if (c) setItems(c)
    else setLoading(true)
    try {
      const token = await getToken()
      if (!token) return
      const data = await workApi.list(token, tab)
      setItems(data)
      setPageCache(CK, data)
    } catch {
      if (!c) setItems([])
    } finally {
      setLoading(false)
    }
  }, [getToken, tab, CK])

  useEffect(() => { load() }, [load, accessToken])

  const needsApprovalCount = items.filter(i => i.needs_approval).length

  return (
    <div className="min-h-full bg-gray-50">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Work</h1>
            <p className="mt-0.5 text-sm text-gray-500">
              {deptLabel
                ? `${deptLabel} — deliverables and approvals for your department`
                : 'Active workspaces — deliverables, approvals, and linked chat in one place'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => load()}
            className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {TABS.map(t => (
            <Link
              key={t.id}
              href={`${ROUTES.WORK}?tab=${t.id}`}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                tab === t.id
                  ? 'bg-gray-900 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {t.label}
              {t.id === 'active' && needsApprovalCount > 0 && (
                <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-amber-950">
                  {needsApprovalCount}
                </span>
              )}
            </Link>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-6 py-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-gray-400" size={24} />
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-8 py-16 text-center">
            <Briefcase className="mx-auto text-gray-300" size={32} />
            <p className="mt-3 text-sm font-medium text-gray-700">
              {tab === 'active' ? 'No active work right now' : 'Nothing here yet'}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {tab === 'active' ? 'No active work right now' : 'Nothing here yet'}
              {deptLabel && ` in ${deptLabel}`}.
              {showAlex && (
                <>
                  {' '}Start in{' '}
                  <Link href={ROUTES.CHAT} className="text-[#E8915A] underline">Chat with Alex</Link>
                  {' '}— a workspace opens when the team delivers.
                </>
              )}
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map(item => (
              <WorkspaceCard key={item.id} item={item} />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function WorkspaceCard({ item }: { item: WorkspaceSummary }) {
  return (
    <li>
      <Link
        href={`${ROUTES.WORK}/${item.id}`}
        className="group flex items-start gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition hover:border-[#E8915A]/40 hover:shadow-md"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1A1F36] text-[#E8915A]">
          {item.slide_count > 0 ? <Presentation size={18} /> : <Briefcase size={18} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-[15px] font-semibold text-gray-900 group-hover:text-[#1A1F36]">
              {item.title}
            </h2>
            {item.needs_approval && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                <ShieldAlert size={10} /> Needs approval
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-gray-500">
            {[item.department_name, item.assigned_to].filter(Boolean).join(' · ')}
            {item.slide_count > 0 && ` · ${item.slide_count} slides`}
          </p>
          {item.preview && (
            <p className="mt-2 line-clamp-2 text-sm text-gray-600">{item.preview}</p>
          )}
        </div>
        <ChevronRight size={18} className="mt-2 shrink-0 text-gray-300 group-hover:text-gray-500" />
      </Link>
    </li>
  )
}
