'use client'

import { useEffect, useState, useRef, useMemo } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import Link from 'next/link'
import { dashboardApi } from '@/lib/api/dashboard.api'
import { briefingsApi, type Briefing } from '@/lib/api/briefings.api'
import { proactiveApi } from '@/lib/api/proactive.api'
import { alexApi, type AlexPersonWaiting } from '@/lib/api/alex.api'
import { approvalsApi } from '@/lib/api/approvals.api'
import { metricsApi, type BudgetStatus } from '@/lib/api/metrics.api'
import { forecastsApi, type DepartmentForecast } from '@/lib/api/forecasts.api'
import { useAuthStore } from '@/stores/auth.store'
import { canAccessAlex } from '@/lib/auth/permissions'
import { departmentsApi } from '@/lib/api/departments.api'
import { useOpenEmployeeChat } from '@/hooks/useOpenEmployeeChat'
import { teamLead } from '@/lib/team-lead'
import { getPageCache, setPageCache, clearPageCache } from '@/lib/pageCache'
import { ROUTES } from '@/lib/constants'
import { alexAvatar } from '@/lib/agentAvatars'
import type { Approval, DashboardData, Department, Task } from '@/types'
import { RefreshCw } from 'lucide-react'
import { MarkdownText } from '@/components/ui/MarkdownText'
import { PromptDialog } from '@/components/ui/PromptDialog'
import { scrollPage } from '@/components/layout/responsive'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { matchSearch } from '@/lib/listSearch'
import { DashboardCharts } from '@/components/features/dashboard/DashboardCharts'
import {
  SocialCampaignApprovalCard,
  isSocialCampaignApproval,
  type CampaignPostEdit,
} from '@/components/features/approvals/SocialCampaignApprovalCard'
import {
  AdsCampaignApprovalCard,
  isAdsCampaignApproval,
  adsEditsToPayload,
  type AdsCampaignEdit,
} from '@/components/features/approvals/AdsCampaignApprovalCard'
import {
  InboundReplyApprovalCard,
  isInboundReplyApproval,
  type InboundReplyEdit,
} from '@/components/features/approvals/InboundReplyApprovalCard'
import { KindBadge } from '@/components/features/alex/KindBadge'
import { kindStyle } from '@/components/features/alex/kinds'
import { DigestView } from '@/components/features/alex/DigestView'
import { parseDigest, actionCount } from '@/components/features/alex/digest'

// First readable line of the briefing, stripped of markdown - for the collapsed
// Alex strip preview so the full digest can live in the popup instead.
function briefingPreview(md: string): string {
  const line = (md || '')
    .split('\n')
    .map(l => l.replace(/^[#>\-*\s]+/, '').replace(/[*_`#]/g, '').trim())
    .find(l => l.length > 0) || ''
  return line.length > 120 ? line.slice(0, 120).trimEnd() + '…' : line
}

export default function DashboardPage() {
  const { getToken, isSignedIn } = useAuthToken()
  const { userProfile, activeWorkspace, workspaceAccess } = useAuthStore()
  const showAlex = canAccessAlex(workspaceAccess)
  const deptNames = (workspaceAccess?.departments ?? []).map(d => d.name).filter(Boolean)
  const openEmployeeChat = useOpenEmployeeChat()
  const [openingLead, setOpeningLead] = useState(false)
  const [leadError, setLeadError] = useState('')
  // Without Alex, the way to give the team work is to brief the department's lead.
  const briefTeamLead = async () => {
    setOpeningLead(true)
    setLeadError('')
    try {
      const token = await getToken()
      if (!token) return
      const lead = teamLead((await departmentsApi.list(token))[0])
      if (!lead) { setLeadError('Your department has no team members yet.'); return }
      await openEmployeeChat(lead.id)
    } catch {
      setLeadError('Could not open the team chat. Try again.')
    } finally {
      setOpeningLead(false)
    }
  }
  const workspaceId = activeWorkspace?.id ?? 'ws'
  const CK_DATA = `dashboard:data:${workspaceId}`
  const CK_BRIEF = `dashboard:briefing:${workspaceId}`
  const CK_BUDGET = `dashboard:budget:${workspaceId}`
  const CK_FC = `dashboard:forecasts:${workspaceId}`
  const cachedData = getPageCache<DashboardData>(CK_DATA)
  const cachedBrief = getPageCache<Briefing>(CK_BRIEF)
  const [data, setData] = useState<DashboardData | null>(cachedData ?? null)
  const [loading, setLoading] = useState(!cachedData)
  const [error, setError] = useState('')
  const [briefing, setBriefing] = useState<Briefing | null>(cachedBrief ?? null)
  const [briefingLoading, setBriefingLoading] = useState(!cachedBrief)
  const [briefingError, setBriefingError] = useState('')
  // Enhancements - best-effort, never block the page if they fail.
  const [budget, setBudget] = useState<BudgetStatus | null>(getPageCache<BudgetStatus>(CK_BUDGET) ?? null)
  const [forecasts, setForecasts] = useState<Record<string, DepartmentForecast>>(getPageCache<Record<string, DepartmentForecast>>(CK_FC) ?? {})
  const [approvalBusy, setApprovalBusy] = useState<string | null>(null)
  const [rejectTarget, setRejectTarget] = useState<Approval | null>(null)
  const [search, setSearch] = useState('')
  const [sectionFilter, setSectionFilter] = useState('all')
  const [showMoreWork, setShowMoreWork] = useState(false)
  const [showMoreApprovals, setShowMoreApprovals] = useState(false)

  // Proactive check-in - Alex runs this on his own each morning; the button lets the
  // founder trigger one now. The endpoint ACKs immediately and the digest lands in the
  // briefing asynchronously, so we poll getLatest until a newer one appears.
  const [proactiveRunning, setProactiveRunning] = useState(false)
  const [proactiveNote, setProactiveNote] = useState('')
  // The full check-in / daily briefing now lives in a popup, opened from the
  // compact Alex strip - so the digest never dominates the dashboard.
  const [briefingOpen, setBriefingOpen] = useState(false)
  /**
   * WHO IS WAITING, on the first screen after login.
   *
   * The strip led with the first line of the latest check-in, which is whatever Alex
   * happened to write that morning - true, and the same shape every day. A person who
   * has been waiting five days is not that: it names someone, it has a number that
   * grows, and it is the one thing here the founder can end in a minute.
   *
   * The digest is still one tap away and still holds everything else. This only takes
   * the headline, and only when there IS someone waiting.
   */
  const [waiting, setWaiting] = useState<AlexPersonWaiting[]>([])
  // The oldest one only. A list belongs on Alex's page; the strip is one line, and three
  // names in it would be a list rendered badly.
  const longestWait = waiting[0] ?? null

  // Memoised because it re-parses the whole digest, and this renders on every dashboard
  // tick - the strip is above a page that polls.
  const needsYou = useMemo(
    () => (briefing ? actionCount(parseDigest(briefing.content)) : 0),
    [briefing],
  )
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (pollRef.current) clearTimeout(pollRef.current) }, [])

  /**
   * Keep an edited draft without sending it.
   *
   * The approval stays pending and the list is left alone - the row has not been decided,
   * so removing it or marking it done would say something untrue about a customer's email.
   */
  const saveInboundReply = async (ap: Approval, edit: InboundReplyEdit) => {
    const token = await getToken()
    if (!token) return
    await approvalsApi.revise(token, ap.id, { body: edit.body })
  }

  const runProactiveCheck = async () => {
    if (proactiveRunning) return
    setProactiveRunning(true)
    setProactiveNote('On it - scanning tasks, goals, and what’s landing soon…')
    const startedId = briefing?.id ?? null
    try {
      const token = await getToken()
      if (!token) { setProactiveRunning(false); return }
      await proactiveApi.run(token)
      // Poll for the fresh digest - it replaces the briefing when the pass finishes.
      let tries = 0
      const poll = async () => {
        tries += 1
        try {
          const b = await briefingsApi.getLatest(token)
          if (b && b.id !== startedId) {
            setBriefing(b)
            setPageCache(CK_BRIEF, b)
            setProactiveRunning(false)
            setProactiveNote('')
            return
          }
        } catch { /* keep polling */ }
        if (tries >= 9) {
          setProactiveRunning(false)
          setProactiveNote('Still working - Alex’s update will land in your inbox shortly.')
          return
        }
        pollRef.current = setTimeout(() => void poll(), 5000)
      }
      pollRef.current = setTimeout(() => void poll(), 5000)
    } catch {
      setProactiveRunning(false)
      setProactiveNote('Couldn’t start a check just now - try again in a moment.')
    }
  }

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
        setBriefingError('No briefing yet - tap Generate to create one from live data.')
      }
    } catch {
      setBriefingError('Could not load briefing. Try Generate.')
    } finally {
      setBriefingLoading(false)
    }
  }

  useEffect(() => {
    // The briefing is Alex's company-wide check-in. Someone who cannot talk to Alex is not
    // shown it, so it is not fetched - and certainly not generated - on their behalf.
    if (!isSignedIn || !showAlex) return
    // Cached briefing → just refresh the latest quietly; don't auto-generate an
    // expensive new one on every visit.
    void loadBriefing(!getPageCache(CK_BRIEF))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn, getToken])

  // Separate from the briefing on purpose: this is cheap, it is the headline, and it must
  // not wait on a check-in that may still be generating.
  useEffect(() => {
    if (!isSignedIn || !showAlex) return
    let cancelled = false
    void (async () => {
      try {
        const token = await getToken()
        if (!token) return
        const inbox = await alexApi.getInbox(token)
        if (!cancelled) setWaiting(inbox.people_waiting ?? [])
      } catch {
        // Silent: a dashboard that shouts because one strip could not load is worse than
        // one that quietly shows the check-in it already has.
      }
    })()
    return () => { cancelled = true }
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
    editedInputs?: Record<string, unknown>,
  ) => {
    setApprovalBusy(approvalId + status)
    try {
      const token = await getToken()
      if (!token) return
      await approvalsApi.review(token, approvalId, status, feedback, editedInputs)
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
      // Approving changes approval/task state the Work + Dashboard pages cache -
      // drop those so navigating there re-fetches instead of showing the stale
      // "needs approval" state.
      clearPageCache('work:')
      clearPageCache('dashboard:')
    } finally {
      setApprovalBusy(null)
      setRejectTarget(null)
    }
  }

  const approveCampaign = (ap: Approval, posts: CampaignPostEdit[]) => {
    void reviewApproval(ap.id, 'approved', undefined, { posts })
  }

  const approveAdsCampaign = (ap: Approval, edit: AdsCampaignEdit) => {
    void reviewApproval(ap.id, 'approved', undefined, adsEditsToPayload(edit))
  }

  // The founder's rewrite IS the review, so the edited text - not the stored draft - is
  // what the send has to use. The backend copies these onto the payload before the
  // executor reads it; without them the edit is recorded and Alex's original goes out, on
  // an email that cannot be recalled.
  const approveInboundReply = (ap: Approval, edit: InboundReplyEdit) => {
    void reviewApproval(ap.id, 'approved', undefined, {
      subject: edit.subject, body: edit.body,
    })
  }

  const greeting = (() => {
    const h = new Date().getHours()
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  })()

  const firstName = userProfile?.first_name ?? ''
  const departments = data?.departments ?? []
  const approvals   = data?.pending_approvals ?? []
  const tasks       = data?.recent_tasks ?? []

  // Monthly spend - from the budget endpoint. Best-effort: on failure the KPI
  // simply doesn't appear.
  useEffect(() => {
    if (!isSignedIn) return
    let cancelled = false
    ;(async () => {
      try {
        const token = await getToken()
        if (!token) return
        const b = await metricsApi.getBudget(token)
        if (!cancelled) { setBudget(b); setPageCache(CK_BUDGET, b) }
      } catch { /* spend KPI stays hidden */ }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn, getToken])

  // Per-department forecasts feed the performance bars + insights. Each call is
  // guarded so one slow/failed department never blocks the rest.
  const deptIds = departments.map(d => d.id).join(',')
  useEffect(() => {
    if (!isSignedIn || departments.length === 0) return
    let cancelled = false
    ;(async () => {
      const token = await getToken()
      if (!token) return
      const entries = await Promise.all(
        departments.map(async d => {
          try { return [d.id, await forecastsApi.department(token, d.id)] as const }
          catch { return null }
        }),
      )
      if (cancelled) return
      const map: Record<string, DepartmentForecast> = {}
      for (const e of entries) if (e) map[e[0]] = e[1]
      setForecasts(map)
      setPageCache(CK_FC, map)
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn, getToken, deptIds])

  const filteredTasks = useMemo(() => {
    if (sectionFilter !== 'all' && sectionFilter !== 'tasks') return []
    return tasks.filter(t => matchSearch(search, t.title, t.department_name, t.status))
  }, [tasks, search, sectionFilter])

  const filteredApprovals = useMemo(() => {
    if (sectionFilter !== 'all' && sectionFilter !== 'approvals') return []
    return approvals.filter(a => matchSearch(search, a.title, a.department_name, a.type))
  }, [approvals, search, sectionFilter])

  const showDashboardToolbar = !loading && (tasks.length > 0 || approvals.length > 0)

  // Each section only appears when its data is actually meaningful - never faked.
  const tasksWithDue = tasks.filter(t => t.due_date)
  const showOnTrack = !loading && tasksWithDue.length > 0
  const insights = useMemo(() => buildInsights(departments, forecasts), [departments, forecasts])
  const spend = budget ? usd(budget.used_cost_usd) : null

  // Monochrome KPI tiles - colour stays reserved for status, never decoration.
  const ICON = '#334155'
  const STATS: { label: string; short: string; value: number | string; icon: React.ReactNode }[] = [
    {
      label: 'Departments', short: 'Depts', value: data?.stats.active_departments ?? 0,
      icon: (
        <svg width="15" height="15" viewBox="0 0 14 14" fill="none">
          <rect x="1.5" y="4" width="11" height="9" rx="1.2" stroke={ICON} strokeWidth="1.4"/>
          <path d="M5 13V9h4v4" stroke={ICON} strokeWidth="1.3" strokeLinecap="round"/>
          <path d="M5 4V3a2 2 0 0 1 4 0v1" stroke={ICON} strokeWidth="1.3"/>
        </svg>
      ),
    },
    {
      label: 'AI Employees', short: 'AI team', value: data?.stats.ai_employees ?? 0,
      icon: (
        <svg width="15" height="15" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="4.5" r="2.5" stroke={ICON} strokeWidth="1.4"/>
          <path d="M1.5 12c0-2.485 2.462-4.5 5.5-4.5s5.5 2.015 5.5 4.5" stroke={ICON} strokeWidth="1.4" strokeLinecap="round"/>
        </svg>
      ),
    },
    {
      label: 'Active Tasks', short: 'Tasks', value: data?.stats.tasks_in_progress ?? 0,
      icon: (
        <svg width="15" height="15" viewBox="0 0 14 14" fill="none">
          <rect x="1.5" y="1.5" width="11" height="11" rx="2" stroke={ICON} strokeWidth="1.4"/>
          <path d="M4.5 7l2 2 3.5-3.5" stroke={ICON} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
    },
    {
      label: 'Pending Approvals', short: 'Approvals', value: data?.stats.pending_approvals ?? 0,
      icon: (
        <svg width="15" height="15" viewBox="0 0 14 14" fill="none">
          <path d="M7 1.5L2 3.5V7C2 10 4.5 12.5 7 13.5C9.5 12.5 12 10 12 7V3.5L7 1.5Z" stroke={ICON} strokeWidth="1.4" strokeLinejoin="round"/>
        </svg>
      ),
    },
  ]
  if (spend) STATS.push({
    label: 'Monthly Spend', short: 'Spend', value: spend,
    icon: (
      <svg width="15" height="15" viewBox="0 0 14 14" fill="none">
        <path d="M7 1.5v11M9.5 3.8C9.5 2.8 8.4 2 7 2S4.5 2.8 4.5 3.8 5.6 5.6 7 5.9 9.5 6.9 9.5 8s-1.1 1.8-2.5 1.8S4.5 9 4.5 8" stroke={ICON} strokeWidth="1.3" strokeLinecap="round"/>
      </svg>
    ),
  })

  return (
    <div className={scrollPage}>
      <div className="mx-auto w-full px-4 pb-4 pt-3 sm:px-6 sm:pb-5 lg:px-8">

        {/* Soft colorful header */}
        <div className="mb-3 overflow-hidden rounded-2xl border border-[#ddd4f0] bg-gradient-to-br from-[#f6f3fc] via-[#faf6f0] to-[#eef5f1] px-4 py-4 shadow-soft sm:px-5 sm:py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-[11.5px] font-medium text-[var(--orgos-text-muted)]">
                {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </p>
              <h1 className="mt-0.5 break-words font-heading text-[26px] font-normal leading-[1.15] tracking-[-0.03em] text-[var(--orgos-text)] sm:text-[30px]">
                {greeting}{firstName ? `, ${firstName}` : ''} <span className="animate-wave">👋</span>
              </h1>
              <p className="mt-1 text-[13px] leading-snug text-[var(--orgos-text-secondary)]">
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
        </div>

        {showDashboardToolbar && (
          <PageListToolbar
            className="mb-3"
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search departments, work, approvals…"
            filterValue={sectionFilter}
            onFilterChange={setSectionFilter}
            filterOptions={[
              { value: 'all', label: 'All sections' },
              { value: 'tasks', label: 'Recent work' },
              { value: 'approvals', label: 'Approvals' },
            ]}
            filterAriaLabel="Filter dashboard section"
          />
        )}

        {error && (
          <div className="mb-3 rounded-[10px] border border-red-100 bg-red-50 px-4 py-3 text-[13px] text-red-600">
            {error} - <button type="button" onClick={() => window.location.reload()} className="underline">retry</button>
          </div>
        )}

        {/* Alex - proactive-first. He works in the background and surfaces what needs the
            founder without being asked; chat is the secondary path, not the headline. */}
        {showAlex ? (
        <div className="mb-3 flex flex-col gap-3 rounded-2xl border border-[#ddd4f0] bg-[#f6f3fc] p-3 shadow-soft sm:flex-row sm:items-center sm:gap-4 sm:p-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="relative shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element -- small fixed avatar */}
              <img src={alexAvatar} alt="" className="h-10 w-10 rounded-[12px] object-cover ring-2 ring-[#8B5CF6]/30" />
              <span className="absolute -bottom-px -right-px h-3 w-3 rounded-full border-2 border-white bg-[#22C55E]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[14px] font-semibold text-[var(--orgos-text)]">Alex</span>
                {/* What the preview line below actually is. Without it the strip reads as
                    the morning check-in whatever Alex last wrote. */}
                {proactiveRunning ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F3FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#7C3AED]">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#8B5CF6] opacity-75" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
                    </span>
                    Working in the background
                  </span>
                ) : briefing?.kind ? (
                  <KindBadge kind={briefing.kind} />
                ) : null}
                {/* Whether this needs the founder at all, before they open it. The strip
                    showed the first line of the digest, so a morning that needed nothing
                    and one holding two decisions looked identical - and if every check-in
                    looks equally urgent, none of them do. */}
                {/* Shown when EITHER source has something, not only when a briefing does.
                    Gated on `briefing` alone, a workspace with four people waiting and no
                    check-in yet showed no badge at all - the quietest possible signal for
                    the loudest thing on the page. */}
                {!proactiveRunning && (needsYou > 0 || waiting.length > 0) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] px-2 py-0.5 text-[10.5px] font-bold text-white shadow-[0_1px_4px_rgba(124,58,237,0.35)]">
                    {needsYou + waiting.length} need
                    {needsYou + waiting.length === 1 ? 's' : ''} you
                  </span>
                )}
              </div>
              {/* The preview opens the full text in place - reading the latest thing
                  shouldn't cost a navigation, while the Inbox button goes to all of it. */}
              <button
                type="button"
                onClick={() => briefing && setBriefingOpen(true)}
                disabled={!briefing}
                className="mt-0.5 block w-full truncate text-left text-[12px] leading-snug text-[#676879] transition hover:text-[#374151] disabled:cursor-default disabled:hover:text-[#676879]"
              >
                {proactiveRunning
                  ? (proactiveNote || 'Checking the company…')
                  : longestWait
                    // Named, and with the number that grows. "Adam has been waiting 3 days"
                    // is a sentence someone acts on; a check-in's opening line is one they
                    // scroll past, however well written.
                    ? `${longestWait.who || longestWait.address} has been waiting `
                      + `${longestWait.days_waiting} day${longestWait.days_waiting === 1 ? '' : 's'}`
                      + `${longestWait.subject ? ` - "${longestWait.subject}"` : ''}`
                    : briefing
                      ? briefingPreview(briefing.content)
                      : 'Your Chief of Staff checks the company on his own and flags what needs you.'}
              </button>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void runProactiveCheck()}
              disabled={proactiveRunning}
              title="Run a check now"
              className="flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-[#e6e9ef] bg-white px-3 text-[12px] font-semibold text-[#374151] transition hover:bg-[#f5f6f8] disabled:opacity-60"
            >
              <RefreshCw size={13} className={proactiveRunning ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">{proactiveRunning ? 'Checking…' : "Alex's update"}</span>
            </button>
            {/* The strip shows the latest ONE. Everything Alex has said, plus anything he
                is still waiting on an answer for, lives on his own page. */}
            <Link
              href={ROUTES.ALEX}
              title="Open Alex's inbox"
              className="flex h-9 items-center justify-center gap-1.5 rounded-[10px] bg-[#0D0D0D] px-3 text-[12px] font-bold text-white transition hover:bg-[#262626]"
            >
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <path d="M8.5 1.5h4v4M12.5 1.5l-5 5M5.5 12.5h-4v-4M1.5 12.5l5-5" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="hidden sm:inline">Inbox</span>
            </Link>
            <Link
              href={ROUTES.CHAT}
              title="Open chat"
              className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#e6e9ef] text-[#374151] transition hover:bg-[#f5f6f8]"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <path d="M2.5 3.5h11a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H6l-3 2.5V10.5H2.5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
              </svg>
            </Link>
          </div>
        </div>
        ) : (
        <div className="mb-3 rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-4 shadow-soft sm:p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF]">Your department</p>
          <h2 className="mt-1 text-[16px] font-bold tracking-[-0.02em] text-[#111318]">
            {deptNames.length > 0 ? deptNames.join(' · ') : 'Team workspace'}
          </h2>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-[#676879]">
            Review deliverables, approve work, and chat with your AI employees - all scoped to your department.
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

        {/* Managers get a lightweight department snapshot; Alex users open the full
            check-in from the strip above (popup), so the digest never bloats the page. */}
        {!showAlex && (
        <div className="mb-3 rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-4 shadow-soft sm:p-5">
          <p className="text-[13px] font-semibold text-[#323338]">Department snapshot</p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#374151]">
            {(data?.stats.pending_approvals ?? 0) > 0
              ? `You have ${data!.stats.pending_approvals} approval${data!.stats.pending_approvals === 1 ? '' : 's'} waiting in ${deptNames[0] ?? 'your department'}.`
              : `Nothing urgent in ${deptNames[0] ?? 'your department'} - check Work for active deliverables.`}
          </p>
          <button
            type="button"
            disabled={openingLead}
            onClick={() => void briefTeamLead()}
            className="mt-3 rounded-[9px] bg-[#0D0D0D] px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-[#262626] disabled:opacity-60"
          >
            {openingLead ? 'Opening…' : `Brief your ${deptNames[0] ?? ''} team`.replace('  ', ' ')}
          </button>
          {leadError && <p className="mt-2 text-[12px] text-red-600">{leadError}</p>}
        </div>
        )}

        {/* KPI row - compact tiles */}
        <div className={`mb-3 grid grid-cols-2 gap-2 sm:gap-2.5 ${STATS.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
          {STATS.map((s, i) => {
            const wash = [
              'bg-[#f3f7f4]',
              'bg-[#f6f3fc]',
              'bg-[#f3f6fd]',
              'bg-[#fbf6ee]',
              'bg-[#faf6f0]',
            ][i % 5]
            return (
            <div key={s.label} className={`hover-lift min-w-0 rounded-xl border border-black/[0.04] p-3 shadow-soft ${wash}`}>
              <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/70 sm:h-8 sm:w-8">
                {s.icon}
              </div>
              {loading ? (
                <div className="mb-1 h-6 w-12 animate-pulse rounded-md bg-white/60" />
              ) : (
                <p className="mb-0.5 font-heading text-[22px] font-normal leading-none tracking-[-0.03em] text-[var(--orgos-text)] tabular-nums sm:text-[24px]">{s.value}</p>
              )}
              <p className="text-[10.5px] font-medium leading-tight text-[var(--orgos-text-secondary)] sm:text-[11.5px]">
                <span className="sm:hidden">{s.short}</span>
                <span className="hidden sm:inline">{s.label}</span>
              </p>
            </div>
            )
          })}
        </div>

        {/* Work overview + on-track */}
        {loading ? (
          <div className="mb-3 rounded-xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-4 shadow-soft">
            <div className="mb-3 h-3.5 w-28 animate-pulse rounded bg-[#F3F4F6]" />
            <div className="h-3.5 w-full animate-pulse rounded-full bg-[#F3F4F6]" />
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-3 w-full animate-pulse rounded bg-[#F3F4F6]" />
              ))}
            </div>
          </div>
        ) : tasks.length > 0 ? (
          <>
            <DashboardCharts tasks={tasks} />
            {showOnTrack && (
              <div className="mb-3 grid grid-cols-1 lg:grid-cols-2">
                <OnTrackMeter tasks={tasks} />
              </div>
            )}
          </>
        ) : null}

        {/* AI insights - derived from live department forecasts */}
        {!loading && insights.length > 0 && <AiInsights insights={insights} />}

        {/* Detail - recent work + approvals */}
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">

          {/* Recent Work */}
          <DashCard title="Recent Work" href={`${ROUTES.WORK}?tab=all`}>
            {loading ? <SkeletonRows rows={6} /> : tasks.length === 0 ? (
              <EmptyState message="No tasks yet" hint="AI departments will create tasks automatically" />
            ) : filteredTasks.length === 0 ? (
              <EmptyState message="No matches" hint="Try a different search or filter" />
            ) : (
              <div className="flex flex-col gap-0.5">
                {(showMoreWork ? filteredTasks : filteredTasks.slice(0, 3)).map(task => (
                  <div key={task.id} className="flex min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-2.5 transition hover:bg-[#f5f6f8]">
                    <TaskDot status={task.status} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-[#323338]">{task.title}</p>
                      <p className="truncate text-[11px] text-[#9CA3AF]">{task.department_name ?? 'Unassigned'}</p>
                    </div>
                    <TaskPill status={task.status} />
                  </div>
                ))}
                {filteredTasks.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowMoreWork(v => !v)}
                    className="mt-1 w-full rounded-lg py-2 text-[12.5px] font-semibold text-[var(--orgos-text-secondary)] transition hover:bg-[#f5f6f8] hover:text-[var(--orgos-text)]"
                  >
                    {showMoreWork ? 'Show less' : `Show ${filteredTasks.length - 3} more`}
                  </button>
                )}
              </div>
            )}
          </DashCard>

          {/* Approvals (first on narrow screens) */}
          <div className="order-first xl:order-none">
          <DashCard title="Pending Approvals" href={`${ROUTES.WORK}?tab=active`}>
            {loading ? <SkeletonRows rows={3} /> : approvals.length === 0 ? (
              <EmptyState message="All caught up" hint="No approvals waiting" />
            ) : filteredApprovals.length === 0 ? (
              <EmptyState message="No matches" hint="Try a different search or filter" />
            ) : (
              <div className="flex flex-col gap-2.5">
                {(showMoreApprovals ? filteredApprovals : filteredApprovals.slice(0, 3)).map(ap => (
                  isSocialCampaignApproval(ap) ? (
                    <SocialCampaignApprovalCard
                      key={ap.id}
                      approval={ap}
                      compact
                      busy={approvalBusy === ap.id + 'approved' || approvalBusy === ap.id + 'rejected'}
                      onReject={() => setRejectTarget(ap)}
                      onApproveAll={posts => approveCampaign(ap, posts)}
                    />
                  ) : isInboundReplyApproval(ap) ? (
                    <InboundReplyApprovalCard
                      key={ap.id}
                      approval={ap}
                      compact
                      busy={approvalBusy === ap.id + 'approved' || approvalBusy === ap.id + 'rejected'}
                      onReject={() => setRejectTarget(ap)}
                      onApprove={edit => approveInboundReply(ap, edit)}
                      onSave={edit => saveInboundReply(ap, edit)}
                    />
                  ) : isAdsCampaignApproval(ap) ? (
                    <AdsCampaignApprovalCard
                      key={ap.id}
                      approval={ap}
                      compact
                      busy={approvalBusy === ap.id + 'approved' || approvalBusy === ap.id + 'rejected'}
                      onReject={() => setRejectTarget(ap)}
                      onApprove={edit => approveAdsCampaign(ap, edit)}
                    />
                  ) : (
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
                  )
                ))}
                {filteredApprovals.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowMoreApprovals(v => !v)}
                    className="w-full rounded-lg py-2 text-[12.5px] font-semibold text-[var(--orgos-text-secondary)] transition hover:bg-[#f5f6f8] hover:text-[var(--orgos-text)]"
                  >
                    {showMoreApprovals ? 'Show less' : `Show ${filteredApprovals.length - 3} more`}
                  </button>
                )}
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

      {/* Alex check-in popup - the full daily digest, opened from the compact strip.
          Backdrop button + dialog are SIBLINGS (never nested) so the HTML stays valid;
          the wrapper is pointer-events-none so clicks beside the dialog fall through to
          the backdrop and close it. */}
      {showAlex && briefingOpen && (
        <>
          <button
            type="button"
            aria-label="Close check-in"
            className="fixed inset-0 z-50 bg-black/40"
            onClick={() => setBriefingOpen(false)}
          />
          <div className="pointer-events-none fixed inset-0 z-50 flex items-start justify-center p-4 pt-[8vh] sm:pt-[12vh]">
          <div
            role="dialog"
            aria-modal="true"
            className="pointer-events-auto flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e7e3f3] bg-white text-left shadow-soft-lg"
          >
            <div className="flex items-center gap-3 border-b border-[#eceef2] px-5 py-3.5">
              {/* eslint-disable-next-line @next/next/no-img-element -- small fixed avatar */}
              <img src={alexAvatar} alt="" className="h-9 w-9 shrink-0 rounded-[11px] object-cover ring-2 ring-[#8B5CF6]/30" />
              <div className="min-w-0 flex-1">
                {/* Named by what it IS, not by a hardcoded heading. This popup showed the
                    newest row in daily_briefings under "Alex's check-in" - so a meeting
                    brief written at 3pm claimed to be the morning briefing. */}
                <div className="flex items-center gap-2">
                  <p className="text-[14px] font-bold tracking-[-0.01em] text-[#111318]">
                    {kindStyle(briefing?.kind || 'daily').label}
                  </p>
                  {briefing?.kind && (
                    <KindBadge kind={briefing.kind} />
                  )}
                </div>
                <p className="truncate text-[11px] text-[#9CA3AF]">
                  {briefing?.sent_at
                    ? `Updated ${new Date(briefing.sent_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`
                    : kindStyle(briefing?.kind || 'daily').blurb}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void refreshBriefing()}
                disabled={briefingLoading}
                className="flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[9px] border border-[#e6e9ef] bg-white px-3 text-[12px] font-semibold text-[#374151] transition hover:bg-[#f5f6f8] disabled:opacity-50"
              >
                <RefreshCw size={12} className={briefingLoading ? 'animate-spin' : ''} />
                {briefing ? 'Refresh' : 'Generate'}
              </button>
              <button
                type="button"
                onClick={() => setBriefingOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-[#9CA3AF] transition hover:bg-[#f5f6f8] hover:text-[#111318]"
              >
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                  <path d="M3.5 3.5l8 8M11.5 3.5l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              {briefingLoading ? (
                <div className="space-y-2 py-2">
                  <div className="h-3 w-full animate-pulse rounded bg-[#F3F4F6]" />
                  <div className="h-3 w-5/6 animate-pulse rounded bg-[#F3F4F6]" />
                  <div className="h-3 w-4/6 animate-pulse rounded bg-[#F3F4F6]" />
                </div>
              ) : briefing ? (
                <div className="text-[13.5px] leading-relaxed text-[#374151]">
                  <DigestView content={briefing.content} />
                  {(briefing.approvals_count > 0 || briefing.tasks_count > 0) && (
                    <p className="mt-4 border-t border-[#f1f2f4] pt-3 text-[11px] text-[#9CA3AF]">
                      Based on {briefing.tasks_count} open task{briefing.tasks_count === 1 ? '' : 's'}
                      {briefing.approvals_count > 0
                        ? ` · ${briefing.approvals_count} pending approval${briefing.approvals_count === 1 ? '' : 's'}`
                        : ''}
                    </p>
                  )}
                </div>
              ) : (
                <p className="py-2 text-[13px] text-[#676879]">
                  {briefingError || "Nothing yet today. Tap Alex’s update on the strip and he’ll handle what he can, then tell you what still needs you."}
                </p>
              )}
            </div>
          </div>
          </div>
        </>
      )}
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

// On-track meter - share of tasks with a due date that aren't overdue. A single
// ratio reads best as a meter, not a chart.
function OnTrackMeter({ tasks }: { tasks: Task[] }) {
  const withDue = tasks.filter(t => t.due_date)
  const overdue = withDue.filter(t => t.is_overdue).length
  const onTrack = withDue.length - overdue
  const pct = withDue.length > 0 ? Math.round((onTrack / withDue.length) * 100) : 0

  return (
    <div className="rounded-xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-4 shadow-soft sm:p-5">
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

// Format a USD amount for a KPI tile.
function usd(n: number): string {
  if (!Number.isFinite(n)) return '$0'
  return `$${Math.round(n).toLocaleString('en-US')}`
}

// AI insights - plain-language read of the forecast signals. Every line maps to a
// real field (trend / bottleneck / success rate); nothing is invented.
type Insight = { tone: 'good' | 'warn' | 'info'; title: string; sub: string }

function buildInsights(departments: Department[], forecasts: Record<string, DepartmentForecast>): Insight[] {
  const out: Insight[] = []
  for (const d of departments) {
    const fc = forecasts[d.id]
    if (!fc) continue
    const sr = Math.round(fc.success_rate <= 1 ? fc.success_rate * 100 : fc.success_rate)
    if (fc.trend === 'declining') out.push({ tone: 'warn', title: `${d.name} is trending down`, sub: `${sr}% success rate - worth a look` })
    else if (fc.trend === 'improving') out.push({ tone: 'good', title: `${d.name} is improving`, sub: `${sr}% success rate and climbing` })
    if (fc.bottleneck_role) out.push({ tone: 'warn', title: `${d.name}: ${fc.bottleneck_role} is the bottleneck`, sub: 'Slowing throughput this week' })
    if (sr >= 85 && fc.trend !== 'declining') out.push({ tone: 'good', title: `${d.name} is performing well`, sub: `${sr}% success rate` })
  }
  const seen = new Set<string>()
  const deduped: Insight[] = []
  for (const i of out) if (!seen.has(i.title)) { seen.add(i.title); deduped.push(i) }
  return deduped.slice(0, 6)
}

function InsightIcon({ tone }: { tone: Insight['tone'] }) {
  const m = {
    good: { bg: 'bg-[#F0FDF4]', fg: '#16A34A' },
    warn: { bg: 'bg-[#FFFBEB]', fg: '#D97706' },
    info: { bg: 'bg-[#f1f2f4]', fg: '#475569' },
  }[tone]
  return (
    <span className={`mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${m.bg}`}>
      <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
        {tone === 'good' && <path d="M2.5 6.4l2.2 2.2 4.8-5" stroke={m.fg} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>}
        {tone === 'warn' && <><path d="M6 1.8l4.8 8.4H1.2L6 1.8Z" stroke={m.fg} strokeWidth="1.3" strokeLinejoin="round"/><path d="M6 5v2.4M6 9v.3" stroke={m.fg} strokeWidth="1.3" strokeLinecap="round"/></>}
        {tone === 'info' && <path d="M6 2.2v7.6M2.2 6h7.6" stroke={m.fg} strokeWidth="1.3" strokeLinecap="round"/>}
      </svg>
    </span>
  )
}

function AiInsights({ insights }: { insights: Insight[] }) {
  return (
    <div className="mb-3 rounded-xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-4 shadow-soft sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f1f2f4]">
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
            <path d="M7 1.5l1.3 3.2 3.2.4-2.3 2.3.6 3.2L7 9l-2.8 1.6.6-3.2-2.3-2.3 3.2-.4L7 1.5z" stroke="#334155" strokeWidth="1.2" strokeLinejoin="round"/>
          </svg>
        </div>
        <h2 className="text-[13.5px] font-bold tracking-[-0.01em] text-[#111318] sm:text-[14px]">AI insights</h2>
        <span className="ml-0.5 rounded-full bg-[#f1f2f4] px-2 py-0.5 text-[10.5px] font-semibold text-[#676879]">Live</span>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {insights.map((ins, i) => (
          <div key={i} className="flex items-start gap-2.5 rounded-xl border border-[#eceef2] bg-[#fafbfc] p-3">
            <InsightIcon tone={ins.tone} />
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold leading-snug text-[#111318]">{ins.title}</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-[#676879]">{ins.sub}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function DashCard({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-4 shadow-soft sm:p-5">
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
