'use client'

import { useEffect, useState, useRef, useMemo } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import Link from 'next/link'
import { dashboardApi } from '@/lib/api/dashboard.api'
import { briefingsApi, type Briefing } from '@/lib/api/briefings.api'
import { approvalsApi } from '@/lib/api/approvals.api'
import { useAuthStore } from '@/stores/auth.store'
import { canAccessAlex } from '@/lib/auth/permissions'
import { getPageCache, setPageCache, clearPageCache } from '@/lib/pageCache'
import { ROUTES } from '@/lib/constants'
import type { Approval, DashboardData, Department, Task } from '@/types'
import { RefreshCw } from 'lucide-react'
import { MarkdownText } from '@/components/ui/MarkdownText'
import { PromptDialog } from '@/components/ui/PromptDialog'
import { scrollPage, pageContainer, pagePad } from '@/components/layout/responsive'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { matchSearch } from '@/lib/listSearch'

const INTRO_LINES = [
  "Hey — I'm Alex, your Chief of Staff here.",
  "I keep a pulse on your teams, priorities, and what's moving at the company.",
  "Tell me what you're working on — I'll help you figure out the next move.",
]

// ── OrgOS robot icon (matches design) ────────────────────────────────────────
function OrgOsIcon({ size = 20, stroke = '#374151' }: { size?: number; stroke?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <rect x="2" y="6" width="14" height="10" rx="2.5" stroke={stroke} strokeWidth="1.4"/>
      <circle cx="6.5" cy="10" r="1.5" fill={stroke}/>
      <circle cx="11.5" cy="10" r="1.5" fill={stroke}/>
      <path d="M6.5 13h5" stroke={stroke} strokeWidth="1.2" strokeLinecap="round"/>
      <line x1="9" y1="6" x2="9" y2="3.5" stroke={stroke} strokeWidth="1.4" strokeLinecap="round"/>
      <circle cx="9" cy="3" r="1.2" fill={stroke}/>
    </svg>
  )
}

export default function DashboardPage() {
  const { getToken, isSignedIn } = useAuthToken()
  const { userProfile, activeWorkspace, workspaceAccess } = useAuthStore()
  const showAlex = canAccessAlex(workspaceAccess)
  const deptNames = (workspaceAccess?.departments ?? []).map(d => d.name).filter(Boolean)
  const workspaceId = activeWorkspace?.id ?? 'ws'
  const CK_DATA = `dashboard:data:${workspaceId}`
  const CK_BRIEF = `dashboard:briefing:${workspaceId}`
  const cachedData = getPageCache<DashboardData>(CK_DATA)
  const cachedBrief = getPageCache<Briefing>(CK_BRIEF)
  const [data, setData] = useState<DashboardData | null>(cachedData ?? null)
  const [loading, setLoading] = useState(!cachedData)
  const [error, setError] = useState('')
  const [briefing, setBriefing] = useState<Briefing | null>(cachedBrief ?? null)
  const [briefingLoading, setBriefingLoading] = useState(!cachedBrief)
  const [briefingError, setBriefingError] = useState('')
  const [approvalBusy, setApprovalBusy] = useState<string | null>(null)
  const [rejectTarget, setRejectTarget] = useState<Approval | null>(null)
  const [search, setSearch] = useState('')
  const [sectionFilter, setSectionFilter] = useState('all')

  // CEO intro animation
  const [shownLines, setShownLines] = useState<string[]>([])
  const [typingLine, setTypingLine] = useState('')
  const [animDone, setAnimDone] = useState(false)
  const animRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const seen = localStorage.getItem('orgos_ceo_intro_seen')
    if (seen) { setAnimDone(true); setShownLines(INTRO_LINES); return }
    let cancelled = false, li = 0, ci = 0
    const tick = () => {
      if (cancelled) return
      const line = INTRO_LINES[li]
      if (ci <= line.length) {
        setTypingLine(line.slice(0, ci++))
        animRef.current = setTimeout(tick, 26)
      } else {
        setShownLines(prev => [...prev, line])
        setTypingLine('')
        li++; ci = 0
        if (li < INTRO_LINES.length) animRef.current = setTimeout(tick, 380)
        else { setAnimDone(true); localStorage.setItem('orgos_ceo_intro_seen', '1') }
      }
    }
    animRef.current = setTimeout(tick, 500)
    return () => { cancelled = true; if (animRef.current) clearTimeout(animRef.current) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!isSignedIn) { setLoading(false); return }
    const load = async () => {
      if (!getPageCache(CK_DATA)) setLoading(true)
      setError('')
      try {
        const token = await getToken()
        if (!token) return
        const result = await dashboardApi.get(token)
        setData(result)
        setPageCache(CK_DATA, result)
      } catch (e) {
        setError((e as { message?: string }).message || 'Could not load dashboard data.')
      } finally { setLoading(false) }
    }
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getToken, isSignedIn])

  const loadBriefing = async (autoGenerate = false) => {
    if (!getPageCache(CK_BRIEF)) setBriefingLoading(true)
    setBriefingError('')
    try {
      const token = await getToken()
      if (!token) return
      let b = await briefingsApi.getLatest(token)
      if (!b && autoGenerate) {
        b = await briefingsApi.generate(token)
      }
      setBriefing(b)
      if (b) setPageCache(CK_BRIEF, b)
      if (!b && autoGenerate) {
        setBriefingError('No briefing yet — tap Generate to create one from live data.')
      }
    } catch {
      setBriefingError('Could not load briefing. Try Generate.')
    } finally {
      setBriefingLoading(false)
    }
  }

  useEffect(() => {
    if (!isSignedIn) return
    // Cached briefing → just refresh the latest quietly; don't auto-generate an
    // expensive new one on every visit.
    void loadBriefing(!getPageCache(CK_BRIEF))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn, getToken])

  const refreshBriefing = async () => {
    setBriefingLoading(true)
    setBriefingError('')
    try {
      const token = await getToken()
      if (!token) return
      const b = await briefingsApi.generate(token)
      if (b) setBriefing(b)
      else setBriefingError('Briefing could not be generated right now.')
    } catch {
      setBriefingError('Briefing could not be generated right now.')
    } finally {
      setBriefingLoading(false)
    }
  }

  const reviewApproval = async (
    approvalId: string,
    status: 'approved' | 'rejected',
    feedback?: string,
  ) => {
    setApprovalBusy(approvalId + status)
    try {
      const token = await getToken()
      if (!token) return
      await approvalsApi.review(token, approvalId, status, feedback)
      setData(prev => {
        if (!prev) return prev
        return {
          ...prev,
          pending_approvals: prev.pending_approvals.filter(a => a.id !== approvalId),
          stats: {
            ...prev.stats,
            pending_approvals: Math.max(0, prev.stats.pending_approvals - 1),
          },
        }
      })
      // Approving changes approval/task state the Work + Dashboard pages cache —
      // drop those so navigating there re-fetches instead of showing the stale
      // "needs approval" state.
      clearPageCache('work:')
      clearPageCache('dashboard:')
    } finally {
      setApprovalBusy(null)
      setRejectTarget(null)
    }
  }

  const greeting = (() => {
    const h = new Date().getHours()
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  })()

  const firstName = userProfile?.first_name ?? ''
  const departments = data?.departments ?? []
  const approvals   = data?.pending_approvals ?? []
  const tasks       = data?.recent_tasks ?? []

  const filteredDepartments = useMemo(() => {
    if (sectionFilter !== 'all' && sectionFilter !== 'departments') return []
    return departments.filter(d => matchSearch(search, d.name))
  }, [departments, search, sectionFilter])

  const filteredTasks = useMemo(() => {
    if (sectionFilter !== 'all' && sectionFilter !== 'tasks') return []
    return tasks.filter(t => matchSearch(search, t.title, t.department_name, t.status))
  }, [tasks, search, sectionFilter])

  const filteredApprovals = useMemo(() => {
    if (sectionFilter !== 'all' && sectionFilter !== 'approvals') return []
    return approvals.filter(a => matchSearch(search, a.title, a.department_name, a.type))
  }, [approvals, search, sectionFilter])

  const showDashboardToolbar = !loading && (departments.length > 0 || tasks.length > 0 || approvals.length > 0)

  // Secondary charts — each only appears when its data is actually meaningful.
  const tasksWithDue = tasks.filter(t => t.due_date)
  const showOnTrack = !loading && tasksWithDue.length > 0
  const showCapacity = !loading && departments.length >= 2
  const showChartRow = showOnTrack || showCapacity

  const STATS = [
    {
      label: 'Departments', short: 'Depts', value: data?.stats.active_departments ?? 0,
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="1.5" y="4" width="11" height="9" rx="1.2" stroke="#374151" strokeWidth="1.4"/>
          <path d="M5 13V9h4v4" stroke="#374151" strokeWidth="1.3" strokeLinecap="round"/>
          <path d="M5 4V3a2 2 0 0 1 4 0v1" stroke="#374151" strokeWidth="1.3"/>
        </svg>
      ), bg: 'bg-[#F3F4F6]',
    },
    {
      label: 'AI Employees', short: 'AI team', value: data?.stats.ai_employees ?? 0,
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="4.5" r="2.5" stroke="#3B82F6" strokeWidth="1.4"/>
          <path d="M1.5 12c0-2.485 2.462-4.5 5.5-4.5s5.5 2.015 5.5 4.5" stroke="#3B82F6" strokeWidth="1.4" strokeLinecap="round"/>
        </svg>
      ), bg: 'bg-[#EFF6FF]',
    },
    {
      label: 'Pending Approvals', short: 'Approvals', value: data?.stats.pending_approvals ?? 0,
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M7 1.5L2 3.5V7C2 10 4.5 12.5 7 13.5C9.5 12.5 12 10 12 7V3.5L7 1.5Z" stroke="#F59E0B" strokeWidth="1.4" strokeLinejoin="round"/>
        </svg>
      ), bg: 'bg-[#FFFBEB]',
    },
    {
      label: 'Tasks In Progress', short: 'In progress', value: data?.stats.tasks_in_progress ?? 0,
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="1.5" y="1.5" width="11" height="11" rx="2" stroke="#22C55E" strokeWidth="1.4"/>
          <path d="M4.5 7l2 2 3.5-3.5" stroke="#22C55E" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ), bg: 'bg-[#F0FDF4]',
    },
  ]

  return (
    <div className={scrollPage}>
      <div className={`${pageContainer} ${pagePad}`}>

        {/* Header */}
        <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="mb-1 break-words text-[22px] font-bold leading-[1.1] tracking-[-0.03em] text-[#111318] sm:text-[26px]">
              {greeting}{firstName ? `, ${firstName}` : ''} <span className="animate-wave">👋</span>
            </h1>
            <p className="text-[13px] leading-snug text-[#676879]">
              {activeWorkspace?.name ?? 'Your workspace'} · AI teams are active and running
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 self-start sm:self-auto">
            {(data?.stats.pending_approvals ?? 0) > 0 ? (
              <Link
                href={`${ROUTES.WORK}?tab=active`}
                className="flex max-w-full items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2 shadow-soft transition hover:bg-[#FEF3C7]"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F59E0B]" />
                <span className="text-[11px] font-semibold text-[#B45309] sm:text-[12px]">
                  {data?.stats.pending_approvals} waiting
                </span>
              </Link>
            ) : (
              <div className="flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2 shadow-soft">
                <span className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                <span className="text-[12px] font-semibold text-[#16A34A]">All systems active</span>
              </div>
            )}
          </div>
        </div>

        {showDashboardToolbar && (
          <PageListToolbar
            className="mb-5"
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search departments, work, approvals…"
            filterValue={sectionFilter}
            onFilterChange={setSectionFilter}
            filterOptions={[
              { value: 'all', label: 'All sections' },
              { value: 'departments', label: 'Departments' },
              { value: 'tasks', label: 'Recent work' },
              { value: 'approvals', label: 'Approvals' },
            ]}
            filterAriaLabel="Filter dashboard section"
          />
        )}

        {error && (
          <div className="mb-5 rounded-[10px] border border-red-100 bg-red-50 px-4 py-3 text-[13px] text-red-600">
            {error} — <button type="button" onClick={() => window.location.reload()} className="underline">retry</button>
          </div>
        )}

        {/* CEO Assistant — owners/admins only (chat.alex permission) */}
        {showAlex ? (
        <div className="hero-dark shadow-soft-lg relative mb-4 overflow-hidden rounded-2xl border border-white/[0.07] p-5 sm:p-6">
          <div className="auth-dot-grid pointer-events-none absolute inset-0 opacity-70" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-4">
            {/* Avatar */}
            <div className="relative shrink-0">
              <div className="flex h-11 w-11 items-center justify-center rounded-[13px] border border-white/10 bg-white/[0.06]">
                <OrgOsIcon size={20} stroke="#E5E7EB" />
              </div>
              <span className="absolute -bottom-px -right-px h-3 w-3 rounded-full border-2 border-[#0d0d0f] bg-[#22C55E]" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-2.5 flex items-center gap-2">
                <span className="text-[13.5px] font-semibold text-white">Alex</span>
                <span className="rounded-full border border-white/10 bg-white/[0.06] px-[9px] py-0.5 text-[10.5px] font-semibold text-white/55">CEO Assistant</span>
              </div>

              <div className="mb-4 flex min-h-[56px] flex-col gap-[5px]">
                {shownLines.map((line, i) => (
                  <p key={i} className="animate-fade-up text-[13px] leading-[1.6] text-white/75">{line}</p>
                ))}
                {typingLine && (
                  <p className="text-[13px] leading-[1.6] text-white/75">
                    {typingLine}
                    <span className="ml-0.5 inline-block h-3.5 w-0.5 animate-pulse bg-white/50 align-middle" />
                  </p>
                )}
              </div>

              {animDone && (
                <div className="flex flex-wrap gap-2">
                  {['What should I focus on today?', 'How are my teams doing?', 'Help me plan next steps'].map(q => (
                    <Link
                      key={q}
                      href={ROUTES.CHAT}
                      className="max-w-full rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-white/70 transition hover:border-white/25 hover:bg-white/10 hover:text-white sm:px-3.5 sm:py-[7px] sm:text-[12px]"
                    >
                      {q}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              href={ROUTES.CHAT}
              className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-[10px] bg-white px-4 py-2.5 text-[12px] font-bold text-[#0D0D0D] shadow-soft transition hover:bg-white/90 sm:w-auto"
            >
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                <path d="M2 11L11 2M11 2H5M11 2v6" stroke="#0D0D0D" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Open chat
            </Link>
          </div>
        </div>
        ) : (
        <div className="mb-4 rounded-2xl border border-[#eceef2] bg-white p-5 shadow-soft sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF]">Your department</p>
          <h2 className="mt-1 text-[16px] font-bold tracking-[-0.02em] text-[#111318]">
            {deptNames.length > 0 ? deptNames.join(' · ') : 'Team workspace'}
          </h2>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-[#676879]">
            Review deliverables, approve work, and chat with your AI employees — all scoped to your department.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={ROUTES.DEPARTMENTS}
              className="rounded-full border border-[#e6e9ef] bg-white px-3.5 py-[7px] text-[12px] font-semibold text-[#374151] transition hover:bg-[#f5f6f8]"
            >
              View AI team
            </Link>
            <Link
              href={`${ROUTES.WORK}?tab=active`}
              className="rounded-[9px] bg-[#0D0D0D] px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-[#262626]"
            >
              Open work
            </Link>
          </div>
        </div>
        )}

        {/* Daily Briefing — Alex for full access; dept snapshot for managers */}
        {showAlex ? (
        <div className="mb-4 rounded-2xl border border-[#eceef2] bg-white p-5 shadow-soft sm:p-6">
          <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A]">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M7 1.5l1.3 3.2 3.2.4-2.3 2.3.6 3.2L7 9l-2.8 1.6.6-3.2-2.3-2.3 3.2-.4L7 1.5z" stroke="#B45309" strokeWidth="1.2" strokeLinejoin="round"/>
                </svg>
              </div>
              <div>
                <p className="text-[13px] font-semibold text-[#323338]">Daily Briefing</p>
                <p className="text-[11px] text-[#9CA3AF]">
                  {briefing?.sent_at
                    ? `Updated ${new Date(briefing.sent_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`
                    : 'Live summary from Alex — tasks, approvals, follow-ups'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void refreshBriefing()}
              disabled={briefingLoading}
              className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-[9px] border border-[#e6e9ef] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#374151] transition hover:bg-[#f5f6f8] disabled:opacity-50 sm:w-auto"
            >
              <RefreshCw size={12} className={briefingLoading ? 'animate-spin' : ''} />
              {briefing ? 'Refresh' : 'Generate'}
            </button>
          </div>
          {briefingLoading ? (
            <div className="space-y-2 py-2">
              <div className="h-3 w-full animate-pulse rounded bg-[#F3F4F6]" />
              <div className="h-3 w-5/6 animate-pulse rounded bg-[#F3F4F6]" />
              <div className="h-3 w-4/6 animate-pulse rounded bg-[#F3F4F6]" />
            </div>
          ) : briefing ? (
            <div className="text-[13.5px] leading-relaxed text-[#374151]">
              <MarkdownText content={briefing.content} />
              {(briefing.approvals_count > 0 || briefing.tasks_count > 0) && (
                <p className="mt-3 text-[11px] text-[#9CA3AF]">
                  Based on {briefing.tasks_count} open task{briefing.tasks_count === 1 ? '' : 's'}
                  {briefing.approvals_count > 0
                    ? ` · ${briefing.approvals_count} pending approval${briefing.approvals_count === 1 ? '' : 's'}`
                    : ''}
                </p>
              )}
            </div>
          ) : (
            <p className="text-[13px] text-[#9CA3AF]">
              {briefingError || 'Click Generate and Alex will summarize what needs your attention today.'}
            </p>
          )}
        </div>
        ) : (
        <div className="mb-4 rounded-2xl border border-[#eceef2] bg-white p-5 shadow-soft sm:p-6">
          <p className="text-[13px] font-semibold text-[#323338]">Department snapshot</p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#374151]">
            {(data?.stats.pending_approvals ?? 0) > 0
              ? `You have ${data!.stats.pending_approvals} approval${data!.stats.pending_approvals === 1 ? '' : 's'} waiting in ${deptNames[0] ?? 'your department'}.`
              : `Nothing urgent in ${deptNames[0] ?? 'your department'} — check Work for active deliverables.`}
          </p>
        </div>
        )}

        {/* Stats — 2 cols on phone, 4 on desktop */}
        <div className="mb-5 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          {STATS.map(s => (
            <div key={s.label} className="hover-lift min-w-0 rounded-xl border border-[#eceef2] bg-white p-3.5 shadow-soft sm:p-4">
              <div className={`mb-3 flex h-8 w-8 items-center justify-center rounded-[10px] sm:h-9 sm:w-9 ${s.bg}`}>
                {s.icon}
              </div>
              {loading ? (
                <div className="mb-1 h-7 w-12 animate-pulse rounded-md bg-[#F3F4F6] sm:h-8" />
              ) : (
                <p className="mb-0.5 text-[22px] font-bold leading-none tracking-[-0.03em] text-[#111318] sm:text-[26px]">{s.value}</p>
              )}
              <p className="text-[11px] font-medium leading-tight text-[#676879] sm:text-[12px]">
                <span className="sm:hidden">{s.short}</span>
                <span className="hidden sm:inline">{s.label}</span>
              </p>
            </div>
          ))}
        </div>

        {/* Work overview — visual status composition of recent work */}
        {loading ? (
          <div className="mb-5 rounded-xl border border-[#eceef2] bg-white p-4 shadow-soft sm:p-5">
            <div className="mb-4 h-3.5 w-28 animate-pulse rounded bg-[#F3F4F6]" />
            <div className="h-3.5 w-full animate-pulse rounded-full bg-[#F3F4F6]" />
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-3 w-full animate-pulse rounded bg-[#F3F4F6]" />
              ))}
            </div>
          </div>
        ) : tasks.length > 0 ? (
          <WorkOverview tasks={tasks} />
        ) : null}

        {/* Secondary charts — capacity + on-track, side by side when both present */}
        {showChartRow && (
          <div className={`mb-5 grid gap-4 ${showOnTrack && showCapacity ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
            {showOnTrack && <OnTrackMeter tasks={tasks} />}
            {showCapacity && <TeamCapacity departments={departments} />}
          </div>
        )}

        {/* Lower grid — single column until wide desktop */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">

          {/* Left col */}
          <div className="flex flex-col gap-4">

            {/* Departments */}
            <DashCard title="AI Departments" href={ROUTES.DEPARTMENTS}>
              {loading ? <SkeletonRows rows={3} /> : departments.length === 0 ? (
                <EmptyState message="No departments yet" hint="Complete onboarding to install your AI teams" />
              ) : filteredDepartments.length === 0 ? (
                <EmptyState message="No matches" hint="Try a different search or filter" />
              ) : (
                <div className="flex flex-col gap-0.5">
                  {filteredDepartments.slice(0, 6).map((dept, i) => {
                    const bgClasses = ['bg-[#EC4899]', 'bg-[#22C55E]', 'bg-[#3B82F6]', 'bg-[#F59E0B]', 'bg-[#8B5CF6]']
                    const initials = dept.name.slice(0, 2).toUpperCase()
                    const bgCls = bgClasses[i % bgClasses.length]
                    return (
                      <div key={dept.id} className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-2.5 transition hover:bg-[#f5f6f8] sm:gap-2.5 sm:px-2.5">
                        <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] text-[9px] font-bold text-white ${bgCls}`}>
                          {initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-[#323338]">{dept.name}</p>
                          <p className="text-[11px] text-[#9CA3AF]">{dept.employee_count ?? 0} AI employees</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-[5px]">
                          <div className="h-[5px] w-[5px] rounded-full bg-[#22C55E]" />
                          <span className="hidden text-[11px] font-medium text-[#16A34A] sm:inline">Active</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </DashCard>

            {/* Recent Tasks */}
            <DashCard title="Recent Work" href={`${ROUTES.WORK}?tab=all`}>
              {loading ? <SkeletonRows rows={4} /> : tasks.length === 0 ? (
                <EmptyState message="No tasks yet" hint="AI departments will create tasks automatically" />
              ) : filteredTasks.length === 0 ? (
                <EmptyState message="No matches" hint="Try a different search or filter" />
              ) : (
                <div className="flex flex-col gap-0.5">
                  {filteredTasks.slice(0, 5).map(task => (
                    <div key={task.id} className="flex min-w-0 flex-col gap-2 rounded-lg px-2 py-2.5 transition hover:bg-[#f5f6f8] sm:flex-row sm:items-center sm:gap-2.5 sm:px-2.5">
                      <div className="flex min-w-0 flex-1 items-start gap-2 sm:items-center">
                        <TaskDot status={task.status} />
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-[13px] font-medium text-[#323338] sm:truncate sm:line-clamp-none">{task.title}</p>
                          <p className="truncate text-[11px] text-[#9CA3AF]">{task.department_name ?? 'Unassigned'}</p>
                        </div>
                      </div>
                      <TaskPill status={task.status} />
                    </div>
                  ))}
                </div>
              )}
            </DashCard>
          </div>

          {/* Right col — Approvals (first on narrow screens) */}
          <div className="order-first xl:order-none">
          <DashCard title="Pending Approvals" href={`${ROUTES.WORK}?tab=active`}>
            {loading ? <SkeletonRows rows={3} /> : approvals.length === 0 ? (
              <EmptyState message="All caught up" hint="No approvals waiting" />
            ) : filteredApprovals.length === 0 ? (
              <EmptyState message="No matches" hint="Try a different search or filter" />
            ) : (
              <div className="flex flex-col gap-2.5">
                {filteredApprovals.slice(0, 6).map(ap => (
                  <div key={ap.id} className="rounded-xl border border-[#FDE68A]/70 bg-gradient-to-br from-[#FFFBEB] to-[#FEF6E0] p-3 shadow-soft sm:p-[13px]">
                    <div className="mb-2 flex items-start gap-2">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="mt-px shrink-0">
                        <path d="M7 1.5L1.5 12.5h11L7 1.5Z" stroke="#F59E0B" strokeWidth="1.3" strokeLinejoin="round"/>
                        <path d="M7 6v3M7 10.5v.5" stroke="#F59E0B" strokeWidth="1.3" strokeLinecap="round"/>
                      </svg>
                      <p className="min-w-0 text-[12.5px] font-semibold leading-snug text-[#323338]">{ap.title}</p>
                    </div>
                    <p className="mb-2.5 pl-[22px] text-[11px] text-[#9CA3AF]">
                      {ap.department_name ?? 'General'} · {ap.type}
                    </p>
                    <div className="flex flex-col gap-1.5 sm:flex-row">
                      <button
                        type="button"
                        disabled={!!approvalBusy}
                        onClick={() => setRejectTarget(ap)}
                        className="flex h-[30px] flex-1 items-center justify-center rounded-[7px] border border-[#e6e9ef] text-[11.5px] font-semibold text-[#6B7280] transition hover:bg-[#f5f6f8] disabled:opacity-50"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={!!approvalBusy}
                        onClick={() => void reviewApproval(ap.id, 'approved')}
                        className="flex h-[30px] flex-1 items-center justify-center rounded-[7px] bg-[#0D0D0D] text-[11.5px] font-bold text-white transition hover:bg-[#262626] disabled:opacity-50"
                      >
                        {approvalBusy === ap.id + 'approved' ? '…' : 'Approve'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashCard>
          </div>
        </div>
      </div>

      <PromptDialog
        open={!!rejectTarget}
        title="Reject approval"
        description={
          rejectTarget
            ? `Optional feedback for "${rejectTarget.title}".`
            : undefined
        }
        placeholder="What should the team change?"
        confirmLabel="Reject"
        multiline
        loading={!!rejectTarget && approvalBusy === rejectTarget.id + 'rejected'}
        onConfirm={feedback => {
          if (rejectTarget) void reviewApproval(rejectTarget.id, 'rejected', feedback || undefined)
        }}
        onCancel={() => setRejectTarget(null)}
      />
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

// Work overview — horizontal stacked status bar (part-to-whole). Status colours
// mirror TaskPill/TaskDot; every segment carries a label + count in the legend so
// identity is never colour-alone.
const WORK_STATUS = [
  { key: 'done',        label: 'Done',        color: '#22C55E' },
  { key: 'in_progress', label: 'In Progress', color: '#3B82F6' },
  { key: 'pending',     label: 'Pending',     color: '#9CA3AF' },
  { key: 'cancelled',   label: 'Cancelled',   color: '#EF4444' },
] as const

function WorkOverview({ tasks }: { tasks: Task[] }) {
  const total = tasks.length
  const counts = WORK_STATUS
    .map(s => ({ ...s, value: tasks.filter(t => t.status === s.key).length }))
    .filter(s => s.value > 0)
  const pct = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0)
  const doneCount = tasks.filter(t => t.status === 'done').length

  return (
    <div className="mb-5 rounded-xl border border-[#eceef2] bg-white p-4 shadow-soft sm:p-5">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[13.5px] font-bold tracking-[-0.01em] text-[#111318] sm:text-[14px]">Work overview</h2>
          <p className="mt-0.5 truncate text-[12px] text-[#676879]">
            {total} recent task{total === 1 ? '' : 's'} · {pct(doneCount)}% done
          </p>
        </div>
        <p className="shrink-0 text-[26px] font-bold leading-none tracking-[-0.03em] text-[#111318] sm:text-[30px]">{total}</p>
      </div>

      {/* Stacked bar — 3px surface gaps between fills, rounded ends, per-segment hover tooltip */}
      <div className="flex h-3.5 w-full gap-[3px]">
        {counts.map(s => (
          <div
            key={s.key}
            className="group relative h-full min-w-[6px] rounded-full transition-[flex-grow] duration-500"
            style={{ flexGrow: s.value, backgroundColor: s.color }}
          >
            <div className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#111318] px-2.5 py-1.5 text-[11px] font-semibold text-white opacity-0 shadow-soft-lg transition-opacity group-hover:opacity-100">
              {s.label} · {s.value} ({pct(s.value)}%)
            </div>
          </div>
        ))}
      </div>

      {/* Legend — label + count so identity is never colour-alone */}
      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
        {counts.map(s => (
          <div key={s.key} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
            <span className="min-w-0 flex-1 truncate text-[12px] text-[#676879]">{s.label}</span>
            <span className="shrink-0 text-[12px] font-bold text-[#111318]">{s.value}</span>
            <span className="w-9 shrink-0 text-right text-[11px] text-[#9CA3AF]">{pct(s.value)}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// Team capacity — AI employees per department. Magnitude comparison: thin bars,
// single blue hue stepped darker for the larger teams, value labelled at the end.
const CAP_RAMP = ['#1D4ED8', '#2563EB', '#3B82F6', '#60A5FA', '#93C5FD']

function TeamCapacity({ departments }: { departments: Department[] }) {
  const rows = departments
    .map(d => ({ name: d.name, value: d.employee_count ?? 0 }))
    .sort((a, b) => b.value - a.value)
  const max = Math.max(1, ...rows.map(r => r.value))
  const total = rows.reduce((s, r) => s + r.value, 0)

  return (
    <div className="rounded-xl border border-[#eceef2] bg-white p-4 shadow-soft sm:p-5">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[13.5px] font-bold tracking-[-0.01em] text-[#111318] sm:text-[14px]">Team capacity</h2>
          <p className="mt-0.5 text-[12px] text-[#676879]">AI employees per department</p>
        </div>
        <p className="shrink-0 text-[26px] font-bold leading-none tracking-[-0.03em] text-[#111318] sm:text-[30px]">{total}</p>
      </div>
      <div className="flex flex-col gap-3">
        {rows.map((r, i) => (
          <div key={r.name} className="grid grid-cols-[76px_1fr_26px] items-center gap-3 sm:grid-cols-[100px_1fr_28px]">
            <span className="truncate text-[12.5px] font-semibold text-[#323338]" title={r.name}>{r.name}</span>
            <div className="h-2.5 w-full rounded-full bg-[#eef0f3]">
              <div
                className="h-full rounded-full transition-[width] duration-500"
                style={{ width: `${Math.max(4, (r.value / max) * 100)}%`, backgroundColor: CAP_RAMP[Math.min(i, CAP_RAMP.length - 1)] }}
              />
            </div>
            <span className="text-right text-[12.5px] font-bold tabular-nums text-[#111318]">{r.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// On-track meter — share of tasks with a due date that aren't overdue. A single
// ratio reads best as a meter, not a chart.
function OnTrackMeter({ tasks }: { tasks: Task[] }) {
  const withDue = tasks.filter(t => t.due_date)
  const overdue = withDue.filter(t => t.is_overdue).length
  const onTrack = withDue.length - overdue
  const pct = withDue.length > 0 ? Math.round((onTrack / withDue.length) * 100) : 0

  return (
    <div className="rounded-xl border border-[#eceef2] bg-white p-4 shadow-soft sm:p-5">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[13.5px] font-bold tracking-[-0.01em] text-[#111318] sm:text-[14px]">On track</h2>
          <p className="mt-0.5 text-[12px] text-[#676879]">Tasks meeting their due date</p>
        </div>
        <p className="shrink-0 text-[26px] font-bold leading-none tracking-[-0.03em] text-[#111318] sm:text-[30px]">{pct}%</p>
      </div>
      <div className="mb-2.5 mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-[#eef0f3]">
        <div className="h-full rounded-full bg-[#22C55E] transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-[12px] text-[#676879]">
        <span className="font-bold text-[#16A34A]">{onTrack}</span> on track
        {overdue > 0 && <> · <span className="font-bold text-[#DC2626]">{overdue}</span> overdue</>}
      </p>
    </div>
  )
}

function DashCard({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-[#eceef2] bg-white p-4 shadow-soft sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2 sm:mb-3.5">
        <h2 className="truncate text-[13.5px] font-bold tracking-[-0.01em] text-[#111318] sm:text-[14px]">{title}</h2>
        <Link href={href} className="group flex shrink-0 items-center gap-[3px] rounded-full px-2 py-1 text-[11px] font-semibold text-[#676879] transition hover:bg-[#f5f6f8] hover:text-[#111318] sm:text-[12px]">
          View all
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="transition-transform group-hover:translate-x-0.5">
            <path d="M2.5 6h7M6.5 3l3 3-3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </Link>
      </div>
      {children}
    </div>
  )
}

function EmptyState({ message, hint }: { message: string; hint: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <p className="text-[13px] font-medium text-[#9CA3AF]">{message}</p>
      <p className="mt-0.5 text-[11px] text-[#C4C4CC]">{hint}</p>
    </div>
  )
}

function SkeletonRows({ rows }: { rows: number }) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="h-7 w-7 animate-pulse rounded-lg bg-[#F3F4F6]" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-3/4 animate-pulse rounded bg-[#F3F4F6]" />
            <div className="h-2.5 w-1/2 animate-pulse rounded bg-[#F3F4F6]" />
          </div>
        </div>
      ))}
    </div>
  )
}

function TaskDot({ status }: { status: string }) {
  const done = status === 'done'
  const inProg = status === 'in_progress'
  const color = done ? '#22C55E' : inProg ? '#3B82F6' : '#D1D5DB'
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="shrink-0">
      <circle cx="7.5" cy="7.5" r="6" stroke={color} strokeWidth="1.4"/>
      {done && <path d="M4.5 7.5l2 2 4-4" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>}
      {inProg && <path d="M5 7.5l1.5 1.5 3.5-3.5" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>}
    </svg>
  )
}

function TaskPill({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    done:        { label: 'Done',        cls: 'bg-[#F0FDF4] text-[#16A34A]' },
    in_progress: { label: 'In Progress', cls: 'bg-[#EFF6FF] text-[#2563EB]' },
    pending:     { label: 'Pending',     cls: 'bg-[#F3F4F6] text-[#6B7280]' },
    cancelled:   { label: 'Cancelled',   cls: 'bg-red-50 text-red-400'       },
  }
  const s = map[status] ?? { label: status, cls: 'bg-[#F3F4F6] text-[#9CA3AF]' }
  return (
    <span className={`whitespace-nowrap rounded-full px-2 py-[3px] text-[10.5px] font-semibold ${s.cls}`}>
      {s.label}
    </span>
  )
}
