'use client'

import { Suspense, useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { useAuthToken } from '@/hooks/useAuthToken'
import { workApi, type WorkspaceSummary } from '@/lib/api/work.api'
import { ROUTES } from '@/lib/constants'
import { useAuthStore } from '@/stores/auth.store'
import { canAccessAlex } from '@/lib/auth/permissions'
import { getPageCache, setPageCache } from '@/lib/pageCache'
import { scrollPage, pageContainer, pagePad, btnSecondary } from '@/components/layout/responsive'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { matchSearch } from '@/lib/listSearch'
import {
  Briefcase, Loader2, RefreshCw, ChevronRight, Presentation, ShieldAlert,
} from 'lucide-react'

const TABS = [
  { id: 'active', label: 'Active' },
  { id: 'done', label: 'Done' },
  { id: 'all', label: 'All' },
] as const

type TabId = (typeof TABS)[number]['id']

// useSearchParams() must sit inside a Suspense boundary during static export.
export default function WorkPage() {
  return (
    <Suspense fallback={null}>
      <WorkPageInner />
    </Suspense>
  )
}

function WorkPageInner() {
  const { getToken, accessToken } = useAuthToken()
  const workspaceAccess = useAuthStore(s => s.workspaceAccess)
  const workspaceId = useAuthStore(s => s.activeWorkspace?.id) ?? 'ws'
  const showAlex = canAccessAlex(workspaceAccess)
  const deptLabel = (workspaceAccess?.departments ?? []).map(d => d.name).filter(Boolean).join(' · ')
  const searchParams = useSearchParams()
  const router = useRouter()
  const tab = (searchParams.get('tab') as TabId) || 'active'
  const CK = `work:${tab}:${workspaceId}`
  const cached = getPageCache<WorkspaceSummary[]>(CK)
  const [items, setItems] = useState<WorkspaceSummary[]>(cached ?? [])
  const [loading, setLoading] = useState(!cached)
  const [search, setSearch] = useState('')
  const [deptFilter, setDeptFilter] = useState('all')

  const load = useCallback(async () => {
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

  const deptOptions = useMemo(() => {
    const names = [...new Set(items.map(i => i.department_name).filter(Boolean))] as string[]
    return [
      { value: 'all', label: 'All departments' },
      { value: '__approval__', label: 'Needs approval' },
      ...names.map(n => ({ value: n, label: n })),
    ]
  }, [items])

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (deptFilter === '__approval__' && !item.needs_approval) return false
      if (deptFilter !== 'all' && deptFilter !== '__approval__' && item.department_name !== deptFilter) return false
      return matchSearch(search, item.title, item.preview, item.department_name, item.assigned_to)
    })
  }, [items, search, deptFilter])

  return (
    <div className={scrollPage}>
      <PageHeader
        icon={<Briefcase size={15} />}
        title="Work"
        subtitle={
          deptLabel
            ? `${deptLabel} — deliverables & approvals`
            : 'Deliverables, approvals, and linked chat'
        }
        actions={
          <button type="button" onClick={() => load()} className={btnSecondary}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        }
      />

      <div className={`${pageContainer} ${pagePad}`}>
          <PageListToolbar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search work…"
            statusFilter={{
              value: tab,
              onChange: v => router.push(`${ROUTES.WORK}?tab=${v}`),
              ariaLabel: 'Status',
              options: TABS.map(t => ({
                value: t.id,
                label: t.id === 'active' && needsApprovalCount > 0 ? `Active (${needsApprovalCount})` : t.label,
              })),
            }}
            filterValue={deptFilter}
            onFilterChange={setDeptFilter}
            filterOptions={deptOptions}
            filterAriaLabel="Filter work"
          />

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-[#9CA3AF]" size={22} />
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[#E8E8EC] bg-white py-14 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-[11px] bg-[#F4F4F5]">
              <Briefcase size={18} className="text-[#9CA3AF]" />
            </div>
            <p className="text-[13px] font-semibold text-[#0D0D0D]">
              {tab === 'active' ? 'No active work' : tab === 'done' ? 'Nothing completed yet' : 'No workspaces yet'}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-[#9CA3AF]">
              {deptLabel && `Nothing in ${deptLabel} right now. `}
              {showAlex ? (
                <>
                  Start in{' '}
                  <Link href={ROUTES.CHAT} className="font-medium text-[#0D0D0D] underline">
                    Chat with Alex
                  </Link>
                  {' '}— a workspace opens when the team delivers.
                </>
              ) : (
                'Workspaces appear here when your team delivers.'
              )}
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[#E8E8EC] bg-white py-14 text-center">
            <p className="text-[13px] font-semibold text-[#0D0D0D]">No matches</p>
            <p className="mt-1 text-[12px] text-[#9CA3AF]">Try a different search or filter.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#e6e9ef] overflow-hidden rounded-lg border border-[#e6e9ef] bg-white">
            {filteredItems.map(item => (
              <WorkspaceRow key={item.id} item={item} />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function WorkspaceRow({ item }: { item: WorkspaceSummary }) {
  const Icon = item.slide_count > 0 ? Presentation : Briefcase

  return (
    <li>
      <Link
        href={`${ROUTES.WORK}/${item.id}`}
        className="group flex items-center gap-3 px-4 py-3 transition hover:bg-[#f5f6f8] sm:px-5"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#e6e9ef] bg-white text-[#676879]">
          <Icon size={14} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-[13px] font-medium text-[#323338]">
              {item.title}
            </h2>
            {item.needs_approval && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                <ShieldAlert size={9} /> Approval
              </span>
            )}
            {item.workspace_status === 'done' && (
              <span className="rounded-full bg-[#F4F4F5] px-2 py-0.5 text-[10px] font-semibold text-[#72727E]">
                Done
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-[11.5px] text-[#9CA3AF]">
            {[item.department_name, item.assigned_to].filter(Boolean).join(' · ')}
            {item.slide_count > 0 && ` · ${item.slide_count} slides`}
          </p>
          {item.preview && (
            <p className="mt-1 line-clamp-1 text-[12px] text-[#6B7280]">{item.preview}</p>
          )}
        </div>
        <ChevronRight size={15} className="shrink-0 text-[#C4C4CC] group-hover:text-[#9CA3AF]" />
      </Link>
    </li>
  )
}
