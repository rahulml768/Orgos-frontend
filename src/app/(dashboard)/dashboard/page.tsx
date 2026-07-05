'use client'

import { useEffect, useState, useRef } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import Link from 'next/link'
import { dashboardApi } from '@/lib/api/dashboard.api'
import { briefingsApi, type Briefing } from '@/lib/api/briefings.api'
import { approvalsApi } from '@/lib/api/approvals.api'
import { useAuthStore } from '@/stores/auth.store'
import { canAccessAlex } from '@/lib/auth/permissions'
import { getPageCache, setPageCache, clearPageCache } from '@/lib/pageCache'
import { ROUTES } from '@/lib/constants'
import type { Approval, DashboardData } from '@/types'
import { RefreshCw } from 'lucide-react'
import { MarkdownText } from '@/components/ui/MarkdownText'
import { PromptDialog } from '@/components/ui/PromptDialog'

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

  const STATS = [
    {
      label: 'Departments', value: data?.stats.active_departments ?? 0,
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="1.5" y="4" width="11" height="9" rx="1.2" stroke="#374151" strokeWidth="1.4"/>
          <path d="M5 13V9h4v4" stroke="#374151" strokeWidth="1.3" strokeLinecap="round"/>
          <path d="M5 4V3a2 2 0 0 1 4 0v1" stroke="#374151" strokeWidth="1.3"/>
        </svg>
      ), bg: 'bg-[#F3F4F6]',
    },
    {
      label: 'AI Employees', value: data?.stats.ai_employees ?? 0,
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="4.5" r="2.5" stroke="#3B82F6" strokeWidth="1.4"/>
          <path d="M1.5 12c0-2.485 2.462-4.5 5.5-4.5s5.5 2.015 5.5 4.5" stroke="#3B82F6" strokeWidth="1.4" strokeLinecap="round"/>
        </svg>
      ), bg: 'bg-[#EFF6FF]',
    },
    {
      label: 'Pending Approvals', value: data?.stats.pending_approvals ?? 0,
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M7 1.5L2 3.5V7C2 10 4.5 12.5 7 13.5C9.5 12.5 12 10 12 7V3.5L7 1.5Z" stroke="#F59E0B" strokeWidth="1.4" strokeLinejoin="round"/>
        </svg>
      ), bg: 'bg-[#FFFBEB]',
    },
    {
      label: 'Tasks In Progress', value: data?.stats.tasks_in_progress ?? 0,
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="1.5" y="1.5" width="11" height="11" rx="2" stroke="#22C55E" strokeWidth="1.4"/>
          <path d="M4.5 7l2 2 3.5-3.5" stroke="#22C55E" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ), bg: 'bg-[#F0FDF4]',
    },
  ]

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-[1100px] px-8 py-7">

        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="mb-1 text-[20px] font-extrabold tracking-[-0.4px] text-[#0D0D0D]">
              {greeting}{firstName ? `, ${firstName}` : ''} 👋
            </h1>
            <p className="text-[13px] text-[#72727E]">
              {activeWorkspace?.name ?? 'Your workspace'} · AI teams are active and running
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {(data?.stats.pending_approvals ?? 0) > 0 ? (
              <Link
                href={`${ROUTES.WORK}?tab=active`}
                className="flex items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5 transition hover:bg-[#FEF3C7]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                <span className="text-[12px] font-semibold text-[#B45309]">
                  {data?.stats.pending_approvals} approval{data!.stats.pending_approvals === 1 ? '' : 's'} waiting
                </span>
              </Link>
            ) : (
              <div className="flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1.5">
                <span className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                <span className="text-[12px] font-semibold text-[#16A34A]">All systems active</span>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-[10px] border border-red-100 bg-red-50 px-4 py-3 text-[13px] text-red-600">
            {error} — <button type="button" onClick={() => window.location.reload()} className="underline">retry</button>
          </div>
        )}

        {/* CEO Assistant — owners/admins only (chat.alex permission) */}
        {showAlex ? (
        <div className="mb-5 rounded-2xl border border-[#E8E8EC] bg-white p-5 shadow-[0_1px_4px_rgba(0,0,0,.04)]">
          <div className="flex items-start gap-3.5">
            {/* Avatar */}
            <div className="relative shrink-0">
              <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#F0F0F3]">
                <OrgOsIcon size={20} />
              </div>
              <span className="absolute -bottom-px -right-px h-3 w-3 rounded-full border-2 border-white bg-[#22C55E]" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-2.5 flex items-center gap-2">
                <span className="text-[13px] font-extrabold text-[#0D0D0D]">Alex</span>
                <span className="rounded-full bg-[#F3F4F6] px-[9px] py-0.5 text-[10.5px] font-semibold text-[#6B7280]">CEO Assistant</span>
              </div>

              <div className="mb-4 flex min-h-[56px] flex-col gap-[5px]">
                {shownLines.map((line, i) => (
                  <p key={i} className="animate-fade-up text-[14px] leading-[1.6] text-[#374151]">{line}</p>
                ))}
                {typingLine && (
                  <p className="text-[14px] leading-[1.6] text-[#374151]">
                    {typingLine}
                    <span className="ml-0.5 inline-block h-3.5 w-0.5 animate-pulse bg-[#9CA3AF] align-middle" />
                  </p>
                )}
              </div>

              {animDone && (
                <div className="flex flex-wrap gap-2">
                  {['What should I focus on today?', 'How are my teams doing?', 'Help me plan next steps'].map(q => (
                    <Link
                      key={q}
                      href={ROUTES.CHAT}
                      className="rounded-full border border-[#E8E8EC] bg-white px-3.5 py-[7px] text-[12px] font-semibold text-[#374151] transition hover:border-[#D0D0D4] hover:bg-[#F8F8FA]"
                    >
                      {q}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              href={ROUTES.CHAT}
              className="flex shrink-0 items-center gap-1.5 rounded-[9px] bg-[#0D0D0D] px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-[#262626]"
            >
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                <path d="M2 11L11 2M11 2H5M11 2v6" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Open chat
            </Link>
          </div>
        </div>
        ) : (
        <div className="mb-5 rounded-2xl border border-[#E8E8EC] bg-white p-5 shadow-[0_1px_4px_rgba(0,0,0,.04)]">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF]">Your department</p>
          <h2 className="mt-1 text-[18px] font-extrabold text-[#0D0D0D]">
            {deptNames.length > 0 ? deptNames.join(' · ') : 'Team workspace'}
          </h2>
          <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-[#72727E]">
            Review deliverables, approve work, and chat with your AI employees — all scoped to your department.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={ROUTES.DEPARTMENTS}
              className="rounded-full border border-[#E8E8EC] bg-white px-3.5 py-[7px] text-[12px] font-semibold text-[#374151] transition hover:bg-[#F8F8FA]"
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
        <div className="mb-5 rounded-2xl border border-[#E8E8EC] bg-white p-5 shadow-[0_1px_4px_rgba(0,0,0,.04)]">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3F4F6]">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M7 1.5l1.3 3.2 3.2.4-2.3 2.3.6 3.2L7 9l-2.8 1.6.6-3.2-2.3-2.3 3.2-.4L7 1.5z" stroke="#374151" strokeWidth="1.2" strokeLinejoin="round"/>
                </svg>
              </div>
              <div>
                <p className="text-[13px] font-extrabold text-[#0D0D0D]">Daily Briefing</p>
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
              className="flex items-center gap-1.5 rounded-[9px] border border-[#E8E8EC] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#374151] transition hover:bg-[#F8F8FA] disabled:opacity-50"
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
        <div className="mb-5 rounded-2xl border border-[#E8E8EC] bg-white p-5 shadow-[0_1px_4px_rgba(0,0,0,.04)]">
          <p className="text-[13px] font-extrabold text-[#0D0D0D]">Department snapshot</p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#374151]">
            {(data?.stats.pending_approvals ?? 0) > 0
              ? `You have ${data!.stats.pending_approvals} approval${data!.stats.pending_approvals === 1 ? '' : 's'} waiting in ${deptNames[0] ?? 'your department'}.`
              : `Nothing urgent in ${deptNames[0] ?? 'your department'} — check Work for active deliverables.`}
          </p>
        </div>
        )}

        {/* Stats */}
        <div className="mb-5 grid grid-cols-4 gap-3">
          {STATS.map(s => (
            <div key={s.label} className="rounded-[12px] border border-[#E8E8EC] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,.04)]">
              <div className={`mb-3.5 flex h-8 w-8 items-center justify-center rounded-lg ${s.bg}`}>
                {s.icon}
              </div>
              {loading ? (
                <div className="mb-0.5 h-7 w-10 animate-pulse rounded-md bg-[#F3F4F6]" />
              ) : (
                <p className="mb-0.5 text-[24px] font-extrabold tracking-[-0.6px] text-[#0D0D0D]">{s.value}</p>
              )}
              <p className="text-[12px] font-medium text-[#72727E]">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Lower grid */}
        <div className="grid grid-cols-[1fr_300px] gap-4">

          {/* Left col */}
          <div className="flex flex-col gap-4">

            {/* Departments */}
            <DashCard title="AI Departments" href={ROUTES.DEPARTMENTS}>
              {loading ? <SkeletonRows rows={3} /> : departments.length === 0 ? (
                <EmptyState message="No departments yet" hint="Complete onboarding to install your AI teams" />
              ) : (
                <div className="flex flex-col gap-0.5">
                  {departments.slice(0, 6).map((dept, i) => {
                    const bgClasses = ['bg-[#EC4899]', 'bg-[#22C55E]', 'bg-[#3B82F6]', 'bg-[#F59E0B]', 'bg-[#8B5CF6]']
                    const initials = dept.name.slice(0, 2).toUpperCase()
                    const bgCls = bgClasses[i % bgClasses.length]
                    return (
                      <div key={dept.id} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2.5 transition hover:bg-[#F8F8FA]">
                        <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] text-[9px] font-bold text-white ${bgCls}`}>
                          {initials}
                        </div>
                        <div className="flex-1">
                          <p className="text-[13px] font-semibold text-[#0D0D0D]">{dept.name}</p>
                          <p className="text-[11px] text-[#9CA3AF]">{dept.employee_count ?? 0} AI employees</p>
                        </div>
                        <div className="flex items-center gap-[5px]">
                          <div className="h-[5px] w-[5px] rounded-full bg-[#22C55E]" />
                          <span className="text-[11px] font-medium text-[#16A34A]">Active</span>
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
              ) : (
                <div className="flex flex-col gap-0.5">
                  {tasks.slice(0, 5).map(task => (
                    <div key={task.id} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2.5 transition hover:bg-[#F8F8FA]">
                      <TaskDot status={task.status} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-[#0D0D0D]">{task.title}</p>
                        <p className="text-[11px] text-[#9CA3AF]">{task.department_name ?? 'Unassigned'}</p>
                      </div>
                      <TaskPill status={task.status} />
                    </div>
                  ))}
                </div>
              )}
            </DashCard>
          </div>

          {/* Right col — Approvals */}
          <DashCard title="Pending Approvals" href={`${ROUTES.WORK}?tab=active`}>
            {loading ? <SkeletonRows rows={3} /> : approvals.length === 0 ? (
              <EmptyState message="All caught up" hint="No approvals waiting" />
            ) : (
              <div className="flex flex-col gap-2.5">
                {approvals.slice(0, 6).map(ap => (
                  <div key={ap.id} className="rounded-[10px] border border-[#FEF3C7] bg-[#FFFBEB] p-[13px]">
                    <div className="mb-2 flex items-start gap-2">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="mt-px shrink-0">
                        <path d="M7 1.5L1.5 12.5h11L7 1.5Z" stroke="#F59E0B" strokeWidth="1.3" strokeLinejoin="round"/>
                        <path d="M7 6v3M7 10.5v.5" stroke="#F59E0B" strokeWidth="1.3" strokeLinecap="round"/>
                      </svg>
                      <p className="text-[12.5px] font-semibold leading-snug text-[#0D0D0D]">{ap.title}</p>
                    </div>
                    <p className="mb-2.5 pl-[22px] text-[11px] text-[#9CA3AF]">
                      {ap.department_name ?? 'General'} · {ap.type}
                    </p>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={!!approvalBusy}
                        onClick={() => setRejectTarget(ap)}
                        className="flex h-[30px] flex-1 items-center justify-center rounded-[7px] border border-[#E8E8EC] text-[11.5px] font-semibold text-[#6B7280] transition hover:bg-[#F8F8FA] disabled:opacity-50"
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

function DashCard({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-[#E8E8EC] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,.04)]">
      <div className="mb-3.5 flex items-center justify-between">
        <h2 className="text-[13.5px] font-extrabold text-[#0D0D0D]">{title}</h2>
        <Link href={href} className="flex items-center gap-[3px] text-[12px] font-semibold text-[#374151] hover:text-[#0D0D0D]">
          View all
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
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
