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
  Briefcase, RefreshCw, ChevronRight, Presentation, ShieldAlert, LayoutList, Columns3,
} from 'lucide-react'
import { WorkBoard, workLane, laneReason, ago, LANE_LABEL } from '@/components/features/work/WorkBoard'
import { AssigneeAvatar } from '@/components/features/work/AssigneeAvatar'
import { beginRouteLoad, endRouteLoad } from '@/components/layout/RouteLoader'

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
  const view = searchParams.get('view') === 'board' ? 'board' : 'list'
  const listTab = view === 'board' ? 'all' : tab
  const CK = `work:${listTab}:${workspaceId}`
  const cached = getPageCache<WorkspaceSummary[]>(CK)
  const [items, setItems] = useState<WorkspaceSummary[]>(cached ?? [])
  const [loading, setLoading] = useState(!cached)
  const [search, setSearch] = useState('')
  const [deptFilter, setDeptFilter] = useState('all')

  const setView = (next: 'list' | 'board') => {
    const q = new URLSearchParams(searchParams.toString())
    if (next === 'board') q.set('view', 'board')
    else q.delete('view')
    router.replace(`${ROUTES.WORK}?${q.toString()}`, { scroll: false })
  }

  const load = useCallback(async () => {
    const c = getPageCache<WorkspaceSummary[]>(CK)
    if (c) setItems(c)
    else {
      setLoading(true)
      beginRouteLoad()
    }
    try {
      const token = await getToken()
      if (!token) return
      const data = await workApi.list(token, listTab)
      setItems(data)
      setPageCache(CK, data)
    } catch {
      if (!c) setItems([])
    } finally {
      if (!c) endRouteLoad()
      setLoading(false)
    }
  }, [getToken, listTab, CK])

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
            : 'Deliverables stay Active until they are marked done or an approval closes.'
        }
        actions={
          <div className="flex items-center gap-2">
            <div className="flex rounded-full border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-0.5">
              <button
                type="button"
                onClick={() => setView('list')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold ${
                  view === 'list' ? 'bg-[var(--orgos-text)] text-white' : 'text-[var(--orgos-text-secondary)]'
                }`}
              >
                <LayoutList size={13} /> List
              </button>
              <button
                type="button"
                onClick={() => setView('board')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold ${
                  view === 'board' ? 'bg-[var(--orgos-text)] text-white' : 'text-[var(--orgos-text-secondary)]'
                }`}
              >
                <Columns3 size={13} /> Board
              </button>
            </div>
            <button type="button" onClick={() => load()} className={btnSecondary}>
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        }
      />

      <div className={`${view === 'board' ? 'w-full' : pageContainer} ${pagePad}`}>
          {view === 'list' && (
          <PageListToolbar
            className="mb-5"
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
          )}
          {view === 'board' && (
            <PageListToolbar
              className="mb-4"
              search={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search work…"
              filterValue={deptFilter}
              onFilterChange={setDeptFilter}
              filterOptions={deptOptions}
              filterAriaLabel="Filter work"
            />
          )}

        {loading && items.length === 0 ? (
          <div className="py-20" />
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--orgos-border)] bg-[var(--orgos-surface)] py-16 text-center">
            <p className="font-heading text-[24px] text-[var(--orgos-text)]">
              {view === 'board' ? 'No work yet' : tab === 'active' ? 'No active work' : tab === 'done' ? 'Nothing completed yet' : 'No workspaces yet'}
            </p>
            <p className="mx-auto mt-2 max-w-sm text-[14px] leading-relaxed text-[var(--orgos-text-secondary)]">
              {deptLabel && `Nothing in ${deptLabel} right now. `}
              {showAlex ? (
                <>
                  Start in{' '}
                  <Link href={ROUTES.CHAT} className="font-medium text-[var(--orgos-text)] underline decoration-[var(--orgos-border)] underline-offset-2">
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
          <div className="rounded-2xl border border-dashed border-[var(--orgos-border)] bg-[var(--orgos-surface)] py-14 text-center">
            <p className="font-heading text-[22px] text-[var(--orgos-text)]">No matches</p>
            <p className="mt-1 text-[13px] text-[var(--orgos-text-muted)]">Try a different search or filter.</p>
          </div>
        ) : view === 'board' ? (
          <WorkBoard items={filteredItems} />
        ) : (
          <ul className="flex flex-col gap-2.5">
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
        className="group flex items-center gap-3.5 rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] px-4 py-3.5 shadow-soft transition hover:border-[#d6cfc4] hover:shadow-md sm:px-5"
      >
        {item.assigned_to ? (
          <AssigneeAvatar name={item.assigned_to} department={item.department_name} size={38} />
        ) : (
          <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-[var(--orgos-surface-subtle)] text-[var(--orgos-text-secondary)]">
            <Icon size={16} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          {/* One line, the full title on hover: long task titles used to push the status
              chip around and run off the card. */}
          <h2 title={item.title}
              className="truncate text-[15px] font-semibold tracking-[-0.01em] text-[var(--orgos-text)]">
            {item.title}
          </h2>
          <p className="mt-0.5 truncate text-[12px] text-[var(--orgos-text-muted)]">
            {[item.department_name, item.assigned_to].filter(Boolean).join(' · ')}
            {item.slide_count > 0 && ` · ${item.slide_count} slides`}
            {(item.updated_at || item.created_at) && ` · ${ago(item.updated_at || item.created_at)}`}
          </p>
          {item.preview && (
            <p className="mt-1.5 line-clamp-1 text-[13px] text-[var(--orgos-text-secondary)]">{item.preview}</p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {/* What it needs, on the right where the eye lands; the longer "read it, then approve"
              sentence was on every card and is now the chip's tooltip. */}
          <span title={laneReason(item)} className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            workLane(item) === 'waiting' ? 'bg-[#f8eee2] text-[#8a5a28]'
            : workLane(item) === 'done' ? 'bg-[#e8f3ec] text-[#2f6b45]'
            : workLane(item) === 'pending' ? 'bg-[#eef1fb] text-[#4a5fa8]'
            : 'bg-[#f1edff] text-[#5b3d9e]'}`}>
            {LANE_LABEL[workLane(item)]}
          </span>
          {item.needs_approval && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
              <ShieldAlert size={11} /> Approval waiting
            </span>
          )}
        </div>
        <ChevronRight size={16} className="shrink-0 text-[var(--orgos-text-muted)] group-hover:text-[var(--orgos-text)]" />
      </Link>
    </li>
  )
}
