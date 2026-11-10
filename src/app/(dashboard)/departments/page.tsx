'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthToken } from '@/hooks/useAuthToken'
import { MessageCircle, Activity, FileText, Users, X, Plus, Bot, Loader2, ChevronDown, CheckCircle2, Search } from 'lucide-react'
import { departmentsApi, type DepartmentOverview, type DepartmentManager, type CreateAgentRequest, type AgentSearchResult } from '@/lib/api/departments.api'
import { onboardingApi } from '@/lib/api/onboarding.api'
import type { DepartmentTemplate } from '@/types'
import { employeesApi, type EmployeeReport, type EmployeeStatus, type TeamStandup } from '@/lib/api/employees.api'
import { forecastsApi, type DepartmentForecast } from '@/lib/api/forecasts.api'
import { useAuthStore } from '@/stores/auth.store'
import { canAccessAlex, isDepartmentScoped } from '@/lib/auth/permissions'
import { useOpenEmployeeChat } from '@/hooks/useOpenEmployeeChat'
import { teamLead, roleLabel } from '@/lib/team-lead'
import { getPageCache, setPageCache } from '@/lib/pageCache'
import { agentAvatar, avatarFromSlug, agentProfile, alexAvatar } from '@/lib/agentAvatars'
import { ROUTES } from '@/lib/constants'
import { MarkdownText } from '@/components/ui/MarkdownText'
import { scrollPage, pageContainer, pagePad } from '@/components/layout/responsive'
import { beginRouteLoad, endRouteLoad } from '@/components/layout/RouteLoader'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { matchSearch } from '@/lib/listSearch'
import MarketingFoundation from '@/components/features/marketing/MarketingFoundation'
import { MarketingInstallPanel, MarketingModulesPanel } from '@/components/features/departments/MarketingModules'
import { OrgTree } from '@/components/features/departments/OrgTree'

type ModalKind = 'status' | 'report' | 'standup' | 'team' | null

const DEPT_COLORS = [
  'bg-[#EC4899]',
  'bg-[#22C55E]',
  'bg-[#3B82F6]',
  'bg-[#F59E0B]',
  'bg-[#8B5CF6]',
  'bg-[#EF4444]',
  'bg-[#06B6D4]',
  'bg-[#84CC16]',
]

const EMP_COLORS = [
  'bg-[#FDF2F8] text-[#9D174D]',
  'bg-[#F0FDF4] text-[#166534]',
  'bg-[#EFF6FF] text-[#1D4ED8]',
  'bg-[#FFFBEB] text-[#92400E]',
  'bg-[#F5F3FF] text-[#5B21B6]',
  'bg-[#FEF2F2] text-[#991B1B]',
  'bg-[#ECFDF5] text-[#065F46]',
  'bg-[#F0F9FF] text-[#0C4A6E]',
]

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

// A real portrait when we can match the agent to one, initials otherwise. Cards used to
// be a wall of two-letter monograms; a face makes the team read as people at a glance.
function AgentAvatar({
  name, role, avatar, size = 28, radius = 7, colorCls,
}: {
  name: string; role?: string; avatar?: string; size?: number; radius?: number; colorCls: string
}) {
  // Backend-assigned slug is authoritative (knows custom/renamed agents); the role guess
  // is a fallback for data that predates the field; initials are the last resort.
  const src = avatarFromSlug(avatar) ?? agentAvatar(name, role)
  const [failed, setFailed] = useState(false)
  const dims = { width: size, height: size, borderRadius: radius }
  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- small fixed avatar, versioned path
      <img
        src={src}
        alt=""
        onError={() => setFailed(true)}
        className="shrink-0 object-cover"
        style={dims}
      />
    )
  }
  return (
    <div
      className={`flex shrink-0 items-center justify-center text-[10px] font-bold ${colorCls}`}
      style={dims}
    >
      {getInitials(name)}
    </div>
  )
}

/** Active members only - the same people the org chart draws, so the numbers agree. */
function activeCount(dept: { employees: { is_active?: boolean }[] }): number {
  return dept.employees.filter(e => e.is_active !== false).length
}

export default function DepartmentsPage() {
  const router = useRouter()
  const { getToken, accessToken } = useAuthToken()
  const openEmployeeChat = useOpenEmployeeChat()
  const workspaceId = useAuthStore(s => s.activeWorkspace?.id) ?? 'ws'
  const workspaceAccess = useAuthStore(s => s.workspaceAccess)
  // An invited teammate works inside their own department: they brief its lead instead of
  // Alex, and the catalog (installing and removing whole departments) is not theirs to use.
  const scoped = isDepartmentScoped(workspaceAccess)
  const alexAllowed = canAccessAlex(workspaceAccess)
  const CK = `departments:${workspaceId}`
  const cached = getPageCache<{ departments: DepartmentOverview[]; templates: DepartmentTemplate[] }>(CK)
  const [departments, setDepartments] = useState<DepartmentOverview[]>(cached?.departments ?? [])
  const [templates, setTemplates] = useState<DepartmentTemplate[]>(cached?.templates ?? [])
  const [forecasts, setForecasts] = useState<Record<string, DepartmentForecast>>({})
  const [loading, setLoading] = useState(!cached)
  const [loadError, setLoadError] = useState('')
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [installingId, setInstallingId] = useState<string | null>(null)
  const [uninstallingId, setUninstallingId] = useState<string | null>(null)
  const [modal, setModal] = useState<ModalKind>(null)
  const [modalTitle, setModalTitle] = useState('')
  const [modalBody, setModalBody] = useState<ReactNode>(null)
  const [search, setSearch] = useState('')
  const [catalogFilter, setCatalogFilter] = useState('all')

  const installedByName = useMemo(
    () => new Map(departments.map(d => [d.name.trim().toLowerCase(), d])),
    [departments]
  )

  const filteredDepartments = useMemo(() => {
    return departments.filter(d => matchSearch(search, d.name))
  }, [departments, search])

  const filteredTemplates = useMemo(() => {
    return templates.filter(tpl => {
      const installed = installedByName.has(tpl.name.trim().toLowerCase())
      if (catalogFilter === 'installed' && !installed) return false
      if (catalogFilter === 'available' && installed) return false
      return matchSearch(search, tpl.name, tpl.description)
    })
  }, [templates, search, catalogFilter, installedByName])

  const load = async () => {
    const token = await getToken()
    if (!token) return
    // Spinner only when we have nothing to show - otherwise refresh silently.
    const cold = !getPageCache(CK)
    if (cold) {
      setLoading(true)
      beginRouteLoad()
    }
    setLoadError('')
    try {
      const [depts, tmpls] = await Promise.all([
        departmentsApi.list(token),
        scoped ? Promise.resolve([]) : onboardingApi.getTemplates(token).catch(() => []),
      ])
      setDepartments(depts)
      setTemplates(tmpls)
      setPageCache(CK, { departments: depts, templates: tmpls })
      // Load forecasts in background - non-blocking
      void Promise.allSettled(
        depts.map(d =>
          forecastsApi.department(token, d.id)
            .then(f => setForecasts(prev => ({ ...prev, [d.id]: f })))
            .catch(() => undefined)
        )
      )
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to load departments')
    } finally {
      if (cold) endRouteLoad()
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [accessToken])

  const openModal = (kind: ModalKind, title: string, body: ReactNode) => {
    setModal(kind); setModalTitle(title); setModalBody(body)
  }
  const closeModal = () => { setModal(null); setModalTitle(''); setModalBody(null) }

  // See exactly who a department hires - names, roles and what each one does - BEFORE
  // installing it. The catalog previously only teased faces + a count.
  const openTeamModal = (tpl: DepartmentTemplate, isInstalled: boolean) => {
    const roster = tpl.department_template_employees ?? []
    openModal(
      'team',
      `${tpl.name} - ${roster.length} specialist${roster.length === 1 ? '' : 's'}`,
      <div>
        <p className="mb-4 text-[13px] leading-relaxed text-[#676879]">{tpl.description}</p>
        <div className="space-y-3">
          {roster.map((e, i) => {
            const owns = agentProfile(e.name, e.role)?.owns
            return (
              <div key={e.id} className="flex items-start gap-3">
                <AgentAvatar name={e.name} role={e.role} avatar={e.avatar} size={38} radius={10} colorCls={EMP_COLORS[i % EMP_COLORS.length]} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-[#0D0D0D]">{e.name}</p>
                  <p className="text-[11.5px] text-[#72727E]">{(e.role || '').replace(/_/g, ' ')}</p>
                  {owns && <p className="mt-0.5 text-[11.5px] leading-snug text-[#9aa0b3]">{owns}</p>}
                </div>
              </div>
            )
          })}
        </div>
        {!isInstalled && (
          <button
            type="button"
            onClick={() => { closeModal(); startInstall(tpl) }}
            className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-[10px] bg-[#0D0D0D] px-3 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#262626]"
          >
            <Plus size={14} /> Install {tpl.name}
          </button>
        )}
      </div>,
    )
  }

  /** Marketing comes in parts: pick them first, then install exactly those. */
  const startInstall = (tpl: DepartmentTemplate) => {
    if (tpl.name === 'Marketing' && tpl.modules?.length) {
      openModal('status', 'Install Marketing',
        <MarketingInstallPanel modules={tpl.modules} onInstall={picked => { closeModal(); void handleInstall(tpl.id, picked) }} />)
      return
    }
    void handleInstall(tpl.id)
  }

  const handleInstall = async (templateId: string, modules?: string[]) => {
    const token = await getToken()
    if (!token) return
    setInstallingId(templateId)
    try {
      const installed = await onboardingApi.installDepartments(token, [templateId], modules)
      await load()
      const setupSession = installed.find(dept => dept.name === 'Marketing')?.setup_session_id
      if (setupSession) router.push(`/chat/${encodeURIComponent(setupSession)}`)
    } catch (e) {
      openModal('status', 'Error', <p className="text-[13px] text-red-600">{e instanceof Error ? e.message : 'Could not install department'}</p>)
    } finally {
      setInstallingId(null)
    }
  }

  const handleUninstall = async (departmentId: string, name: string) => {
    if (!window.confirm(`Uninstall ${name}? This removes its AI employees and history.`)) return
    const token = await getToken()
    if (!token) return
    setUninstallingId(departmentId)
    try {
      await departmentsApi.uninstall(token, departmentId)
      await load()
    } catch (e) {
      openModal('status', 'Error', <p className="text-[13px] text-red-600">{e instanceof Error ? e.message : 'Could not uninstall department'}</p>)
    } finally {
      setUninstallingId(null)
    }
  }

  const handleMessage = async (employeeId: string) => {
    const token = await getToken()
    if (!token) return
    setActionLoading(`msg-${employeeId}`)
    try {
      await openEmployeeChat(employeeId)
    } catch (e) {
      openModal('status', 'Error', <p className="text-[13px] text-red-600">{e instanceof Error ? e.message : 'Could not start chat'}</p>)
    } finally {
      setActionLoading(null)
    }
  }

  const handleStatus = async (employeeId: string, name: string) => {
    const token = await getToken()
    if (!token) return
    setActionLoading(`status-${employeeId}`)
    try {
      const status = await employeesApi.getStatus(token, employeeId)
      openModal('status', `${name} - Status`, <StatusBody status={status} />)
    } catch (e) {
      openModal('status', 'Error', <p className="text-[13px] text-red-600">{e instanceof Error ? e.message : 'Could not load status'}</p>)
    } finally {
      setActionLoading(null)
    }
  }

  const handleReport = async (employeeId: string, name: string) => {
    const token = await getToken()
    if (!token) return
    setActionLoading(`report-${employeeId}`)
    try {
      const report = await employeesApi.getReport(token, employeeId)
      openModal('report', `${name} - Report`, <ReportBody report={report} />)
    } catch (e) {
      openModal('report', 'Error', <p className="text-[13px] text-red-600">{e instanceof Error ? e.message : 'Could not load report'}</p>)
    } finally {
      setActionLoading(null)
    }
  }

  const handleStandup = async (dept: DepartmentOverview) => {
    const token = await getToken()
    if (!token) return
    setActionLoading(`standup-${dept.id}`)
    try {
      const standup = await employeesApi.teamStandup(token, dept.id)
      openModal('standup', `${dept.name} - Team Standup`, <StandupBody standup={standup} />)
    } catch (e) {
      openModal('standup', 'Error', <p className="text-[13px] text-red-600">{e instanceof Error ? e.message : 'Could not run standup'}</p>)
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return <div className={scrollPage} />
  }

  if (loadError) {
    return (
      <div className="flex h-full items-center justify-center bg-white">
        <p className="text-[13px] text-red-500">{loadError}</p>
      </div>
    )
  }

  return (
    <div className={scrollPage}>
      <PageHeader
        title={scoped && departments.length > 0 ? departments.map(d => d.name).join(' · ') : 'AI Departments'}
        subtitle={scoped ? 'Your team - brief them here and the work stays in this department' : 'Your AI team organized by function'}
        border
      />
      <div className={`${pageContainer} ${pagePad}`}>
        {!loading && departments.some(d => d.name.toLowerCase() === 'marketing') && <MarketingFoundation />}

        {/* Someone who cannot brief Alex briefs their department's lead, who hands the work
            to the right specialist - the same job Alex does, inside one department. */}
        {!loading && !alexAllowed && departments.map(dept => {
          const lead = teamLead(dept)
          if (!lead) return null
          return (
            <div key={dept.id} className="relative mb-6 overflow-hidden rounded-2xl border border-[#eceef2] bg-white p-5 shadow-soft sm:p-6">
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
                <AgentAvatar name={lead.name} role={lead.role} avatar={lead.avatar} size={60} radius={16} colorCls={EMP_COLORS[0]} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-[15px] font-bold text-[#111318]">{lead.name}</span>
                    <span className="rounded-full bg-[#F5F3FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#7C3AED]">
                      {roleLabel(lead.role)}
                    </span>
                  </div>
                  <p className="max-w-xl text-[13px] leading-relaxed text-[#676879]">
                    Tell {lead.name} what you need. {lead.name} hands it to the right person on
                    the {dept.name} team and brings back the finished work.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={actionLoading === `msg-${lead.id}`}
                  onClick={() => void handleMessage(lead.id)}
                  className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-[10px] bg-[#0D0D0D] px-4 py-2.5 text-[12.5px] font-bold text-white shadow-soft transition hover:bg-[#262626] disabled:opacity-60 sm:w-auto"
                >
                  {actionLoading === `msg-${lead.id}` ? <Loader2 size={13} className="animate-spin" /> : null}
                  Brief {lead.name}
                </button>
              </div>
            </div>
          )
        })}

        {/* Alex - the CEO sits above the org, because that is how the product works: you
            brief one chief of staff and the departments below are who the work lands on. */}
        {!loading && alexAllowed && departments.length > 0 && (
          <div className="relative mb-6 overflow-hidden rounded-2xl border border-[#eceef2] bg-white p-5 shadow-soft sm:p-6">
            {/* A soft violet wash on the right keeps Alex feeling like the "command" card
                without a heavy dark block. */}
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-2/3"
              style={{ background: 'radial-gradient(120% 120% at 100% 0%, rgba(139,92,246,.10), transparent 60%)' }}
            />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
              <img
                src={alexAvatar}
                alt=""
                className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-2 ring-[#8B5CF6]/25 sm:h-16 sm:w-16"
              />
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <span className="text-[15px] font-bold text-[#111318]">Alex</span>
                  <span className="rounded-full bg-[#F5F3FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#7C3AED]">
                    Chief of Staff
                  </span>
                </div>
                <p className="max-w-xl text-[13px] leading-relaxed text-[#676879]">
                  Brief Alex once and the work lands on the right department below - Alex picks
                  who does it, keeps the context, and brings back finished work.
                </p>
                <p className="mt-2 text-[11.5px] font-medium text-[#9aa0b3]">
                  Routing {departments.length} department{departments.length === 1 ? '' : 's'} ·{' '}
                  {departments.reduce((n, d) => n + activeCount(d), 0)} AI employees in total
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push(ROUTES.CHAT)}
                className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-[10px] bg-[#0D0D0D] px-4 py-2.5 text-[12.5px] font-bold text-white shadow-soft transition hover:bg-[#262626] sm:w-auto"
              >
                Brief Alex
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <path d="M2 6.5h9M7 3l3.5 3.5L7 10" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {!loading && alexAllowed && !scoped && <OrgTree departments={departments} />}

        {!scoped && (departments.length > 0 || templates.length > 0) && (
          <PageListToolbar
            className="mb-6"
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search departments…"
            filterValue={catalogFilter}
            onFilterChange={setCatalogFilter}
            filterOptions={[
              { value: 'all', label: 'All' },
              { value: 'installed', label: 'Installed' },
              { value: 'available', label: 'Available' },
            ]}
            filterAriaLabel="Filter catalog"
          />
        )}

        {departments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#E8E8EC] bg-white py-20 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#F4F4F5]">
              <Users size={20} className="text-[#9CA3AF]" />
            </div>
            <p className="text-[14px] font-semibold text-[#0D0D0D]">No departments yet</p>
            <p className="mt-1 text-[13px] text-[#9CA3AF]">Create your first AI department to get started</p>
          </div>
        ) : filteredDepartments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#E8E8EC] bg-white py-14 text-center">
            <p className="text-[14px] font-semibold text-[#0D0D0D]">No departments match</p>
            <p className="mt-1 text-[13px] text-[#9CA3AF]">Try a different search.</p>
          </div>
        ) : (
          <div className="grid gap-5 grid-cols-1">
            {filteredDepartments.map((dept, dIdx) => {
              const origIdx = departments.findIndex(d => d.id === dept.id)
              return (
              <DeptCard
                key={dept.id}
                dept={dept}
                forecast={forecasts[dept.id] ?? null}
                colorCls={DEPT_COLORS[(origIdx >= 0 ? origIdx : dIdx) % DEPT_COLORS.length]}
                actionLoading={actionLoading}
                onMessage={handleMessage}
                onStatus={handleStatus}
                onReport={handleReport}
                onStandup={() => void handleStandup(dept)}
              />
            )})}
          </div>
        )}

        {/* All departments catalog - install/uninstall */}
        {!scoped && templates.length > 0 && (
          <div className="mt-10">
            <div className="mb-4">
              <h2 className="text-[16px] font-bold text-[#0D0D0D]">All Departments</h2>
              <p className="mt-0.5 text-[13px] text-[#72727E]">Install a department to hire its AI team, or uninstall one you no longer need</p>
            </div>
            {filteredTemplates.length === 0 ? (
              <div className="rounded-[14px] border border-dashed border-[#E8E8EC] bg-white py-10 text-center text-[13px] text-[#9CA3AF]">
                No catalog entries match your search.
              </div>
            ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredTemplates.map((tpl) => {
                const tIdx = templates.findIndex(t => t.id === tpl.id)
                const installedDept = installedByName.get(tpl.name.trim().toLowerCase())
                const isInstalled = !!installedDept
                const roster = tpl.department_template_employees ?? []
                const colorCls = DEPT_COLORS[tIdx % DEPT_COLORS.length]
                return (
                  <div
                    key={tpl.id}
                    className="hover-lift flex flex-col rounded-2xl border border-[#eceef2] bg-white p-4 shadow-soft"
                  >
                    <div className="flex items-start gap-3">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[13px] font-extrabold text-white ${colorCls}`}>
                        {getInitials(tpl.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-[14px] font-bold text-[#111318]">{tpl.name}</p>
                          {isInstalled && (
                            <span className="shrink-0 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#16A34A]">
                              Installed
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[12px] leading-snug text-[#72727E]">{tpl.description}</p>
                      </div>
                    </div>

                    {/* The team you'd hire - click to see every specialist and what they do
                        BEFORE installing (works for installed depts too). */}
                    {roster.length > 0 && (
                      <button
                        type="button"
                        onClick={() => openTeamModal(tpl, isInstalled)}
                        className="group/team mt-4 flex w-full items-center gap-2.5 rounded-xl px-1 py-1 text-left transition hover:bg-[#f5f6f8]"
                      >
                        <div className="flex items-center">
                          {roster.slice(0, 6).map((e, i) => (
                            <span
                              key={e.id}
                              className="-ml-2 inline-flex overflow-hidden rounded-full ring-2 ring-white first:ml-0"
                            >
                              <AgentAvatar name={e.name} role={e.role} avatar={e.avatar} size={28} radius={999} colorCls={EMP_COLORS[i % EMP_COLORS.length]} />
                            </span>
                          ))}
                          {roster.length > 6 && (
                            <span className="-ml-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#F1F2F4] text-[10px] font-bold text-[#72727E] ring-2 ring-white">
                              +{roster.length - 6}
                            </span>
                          )}
                        </div>
                        <span className="flex-1 text-[11.5px] font-medium text-[#9aa0b3]">
                          {roster.length} specialist{roster.length === 1 ? '' : 's'}
                        </span>
                        <span className="flex shrink-0 items-center gap-0.5 text-[11.5px] font-semibold text-[#6366F1]">
                          View team
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="transition-transform group-hover/team:translate-x-0.5">
                            <path d="M2.5 6h7M6.5 3l3 3-3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      </button>
                    )}

                    <div className="mt-4 flex-1" />

                    {isInstalled && tpl.name === 'Marketing' && (
                      <button
                        type="button"
                        onClick={() => openModal('status', 'Marketing modules',
                          <MarketingModulesPanel onChanged={() => void load()} />)}
                        className="mb-2 flex items-center justify-center gap-1.5 rounded-[10px] bg-[#EEF0FF] px-3 py-2 text-[12.5px] font-bold text-[#4F46E5] transition hover:bg-[#E0E4FF]"
                      >
                        <Plus size={13} /> Add modules
                      </button>
                    )}

                    {isInstalled ? (
                      <button
                        type="button"
                        onClick={() => void handleUninstall(installedDept.id, tpl.name)}
                        disabled={uninstallingId === installedDept.id}
                        className="flex items-center justify-center gap-1.5 rounded-[10px] border border-[#e6e9ef] px-3 py-2 text-[12.5px] font-semibold text-[#6B7280] transition hover:border-[#FCA5A5] hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                      >
                        {uninstallingId === installedDept.id
                          ? <Loader2 size={13} className="animate-spin" />
                          : 'Uninstall'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startInstall(tpl)}
                        disabled={installingId === tpl.id}
                        className="flex items-center justify-center gap-1.5 rounded-[10px] bg-[#0D0D0D] px-3 py-2 text-[12.5px] font-bold text-white transition hover:bg-[#262626] disabled:opacity-40"
                      >
                        {installingId === tpl.id
                          ? <Loader2 size={13} className="animate-spin" />
                          : <><Plus size={13} /> Install department</>}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
            )}
          </div>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={closeModal}>
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-[16px] border border-[#E8E8EC] bg-white p-6 shadow-[0_16px_40px_rgba(0,0,0,.12)]"
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <h3 className="text-[16px] font-bold text-[#0D0D0D]">{modalTitle}</h3>
              <button type="button" onClick={closeModal} className="rounded-[7px] p-1.5 text-[#9CA3AF] hover:bg-[#F4F4F5]">
                <X size={16} />
              </button>
            </div>
            {modalBody}
          </div>
        </div>
      )}

    </div>
  )
}

// ─── Department card ──────────────────────────────────────────────────────────

function trendIcon(trend: DepartmentForecast['trend']) {
  if (trend === 'improving') return '↑'
  if (trend === 'declining') return '↓'
  return '→'
}

function healthColor(score: number) {
  if (score >= 7) return 'bg-[#DCFCE7] text-[#16A34A]'
  if (score >= 4) return 'bg-[#FEF9C3] text-[#854D0E]'
  return 'bg-[#FEE2E2] text-[#991B1B]'
}

function DeptCard({
  dept, forecast, colorCls, actionLoading, onMessage, onStatus, onReport, onStandup,
}: {
  dept: DepartmentOverview
  forecast: DepartmentForecast | null
  colorCls: string
  actionLoading: string | null
  onMessage: (id: string) => void
  onStatus: (id: string, name: string) => void
  onReport: (id: string, name: string) => void
  onStandup: () => void
}) {
  const initials = getInitials(dept.name)
  const [expanded, setExpanded] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const visibleEmployees = expanded ? dept.employees : dept.employees.slice(0, 3)
  const extra = Math.max(0, dept.employees.length - 3)
  const managers = dept.managers ?? []
  const canViewAll = extra > 0 || managers.length > 0
  const totalMembers = dept.employees.length + managers.length
  const roleLabel = (m: DepartmentManager) =>
    m.department_role
      ? m.department_role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
      : (m.authority_type === 'head' ? 'Manager' : 'Member')

  return (
    <div className="flex flex-col rounded-[14px] border border-[#E8E8EC] bg-white shadow-[0_1px_3px_rgba(0,0,0,.04)]">
      {/* Card header */}
      <div className="p-4">
        <div className="flex items-center gap-3">
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[12px] font-extrabold text-white ${colorCls}`}>
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-bold text-[#0D0D0D]">{dept.name}</p>
            <p className="text-[11.5px] text-[#72727E]">
              {activeCount(dept)} AI employees
              {(dept.managers ?? []).length > 0 && (
                <span className="text-[#9CA3AF]">
                  {' · Manager: '}
                  <span className="font-medium text-[#374151]">
                    {(dept.managers ?? []).map(m => m.name).join(', ')}
                  </span>
                </span>
              )}
            </p>
          </div>
          {forecast ? (
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${healthColor(forecast.health_score)}`}>
              {trendIcon(forecast.trend)} {forecast.health_score.toFixed(1)}
            </span>
          ) : (
            <span className="shrink-0 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#16A34A]">
              Active
            </span>
          )}
        </div>
        {/* Forecast mini-stats */}
        {forecast && (
          <div className="mt-3 flex gap-3 border-t border-[#F4F4F5] pt-2.5">
            <div className="flex-1 text-center">
              <p className="text-[11px] font-semibold text-[#0D0D0D]">{Math.round(forecast.success_rate * 100)}%</p>
              <p className="text-[10px] text-[#9CA3AF]">success</p>
            </div>
            <div className="flex-1 text-center">
              <p className="text-[11px] font-semibold text-[#0D0D0D]">{forecast.weekly_throughput}</p>
              <p className="text-[10px] text-[#9CA3AF]">tasks/wk</p>
            </div>
            <div className="flex-1 text-center">
              <p className="text-[11px] font-semibold text-[#0D0D0D]">
                {forecast.avg_completion_minutes != null ? `${Math.round(forecast.avg_completion_minutes)}m` : '-'}
              </p>
              <p className="text-[10px] text-[#9CA3AF]">avg time</p>
            </div>
            {forecast.pending_approvals > 0 && (
              <div className="flex-1 text-center">
                <p className="text-[11px] font-semibold text-amber-600">{forecast.pending_approvals}</p>
                <p className="text-[10px] text-[#9CA3AF]">pending</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-[#F4F4F5]" />

      {/* Employee cards - each says what the specialist actually does, and now uses the
          full panel width instead of a cramped single column. */}
      <div className="flex-1 p-4">
        {visibleEmployees.length === 0 ? (
          <p className="text-[12px] text-[#9CA3AF]">No employees yet</p>
        ) : (
          <div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {visibleEmployees.map((emp, eIdx) => {
                const blurb = agentProfile(emp.name, emp.role)?.owns
                return (
                <div key={emp.id} className="group flex h-full flex-col rounded-xl border border-[#eceef2] bg-white p-3 transition hover:border-[#d6d9e0] hover:shadow-soft">
                  <div className="flex items-center gap-2.5">
                    <AgentAvatar name={emp.name} role={emp.role} avatar={emp.avatar} size={34} radius={9} colorCls={EMP_COLORS[eIdx % EMP_COLORS.length]} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-[#0D0D0D]">{emp.name}</p>
                      <p className="truncate text-[11px] text-[#72727E]">{emp.role?.replace(/_/g, ' ')}</p>
                    </div>
                  </div>
                  {blurb && (
                    <p className="mt-2 text-[11.5px] leading-snug text-[#8b8f9e] line-clamp-2">{blurb}</p>
                  )}
                  <div className="mt-auto flex items-center gap-1 pt-2.5">
                    <button
                      type="button"
                      onClick={() => onStatus(emp.id, emp.name)}
                      disabled={actionLoading === `status-${emp.id}`}
                      className="flex items-center gap-1 rounded-[6px] px-1.5 py-1 text-[10.5px] font-medium text-[#9CA3AF] transition hover:bg-[#f5f6f8] hover:text-[#374151] disabled:opacity-40"
                    >
                      <Activity size={12} /> Status
                    </button>
                    <button
                      type="button"
                      onClick={() => onReport(emp.id, emp.name)}
                      disabled={actionLoading === `report-${emp.id}`}
                      className="flex items-center gap-1 rounded-[6px] px-1.5 py-1 text-[10.5px] font-medium text-[#9CA3AF] transition hover:bg-[#f5f6f8] hover:text-[#374151] disabled:opacity-40"
                    >
                      <FileText size={12} /> Report
                    </button>
                    <button
                      type="button"
                      title="Message"
                      onClick={() => onMessage(emp.id)}
                      disabled={actionLoading === `msg-${emp.id}`}
                      className="ml-auto rounded-[6px] p-1 text-[#9CA3AF] transition hover:bg-[#f5f6f8] hover:text-[#0D0D0D] disabled:opacity-40"
                    >
                      <MessageCircle size={13} />
                    </button>
                  </div>
                </div>
              )})}
            </div>
            {canViewAll && (
              <button
                type="button"
                onClick={() => extra > 0 ? setExpanded(e => !e) : setShowAll(true)}
                className="mt-3 w-full rounded-xl border border-[var(--orgos-border)] bg-[var(--orgos-surface-subtle)] py-2 text-[12.5px] font-semibold text-[var(--orgos-text)] transition hover:bg-[var(--orgos-canvas)]"
              >
                {extra > 0
                  ? (expanded ? 'Show less' : `Show ${extra} more`)
                  : `View all ${totalMembers} members`}
              </button>
            )}
          </div>
        )}
      </div>

      {showAll && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]"
          onClick={() => setShowAll(false)}
        >
          <div
            className="max-h-[82vh] w-full max-w-[640px] overflow-y-auto rounded-2xl border border-[#EBEBED] bg-white p-6 shadow-[0_16px_50px_rgba(0,0,0,.16)]"
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-5 flex items-start gap-3">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[13px] font-extrabold text-white ${colorCls}`}>
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[16px] font-bold text-[#111318]">{dept.name}</h2>
                <p className="mt-0.5 text-[12px] text-[#9aa0b3]">
                  {activeCount(dept)} AI specialist{activeCount(dept) === 1 ? '' : 's'}
                  {managers.length > 0 && ` · ${managers.length} ${managers.length === 1 ? 'person' : 'people'}`}
                </p>
              </div>
              <button type="button" aria-label="Close" onClick={() => setShowAll(false)} className="rounded-lg p-1.5 text-[#9CA3AF] transition hover:bg-[#F4F4F5]">
                <X size={16} />
              </button>
            </div>

            {managers.length > 0 && (
              <div className="mb-5">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#9CA3AF]">People</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {managers.map((m, i) => (
                    <div key={m.user_id || `mgr-${i}`} className="flex items-center gap-2.5 rounded-xl border border-[#eceef2] p-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#111827] text-[11px] font-bold text-white">
                        {getInitials(m.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-semibold text-[#0D0D0D]">{m.name}</p>
                        <p className="truncate text-[11px] text-[#72727E]">{roleLabel(m)} · You</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#9CA3AF]">AI specialists</p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {dept.employees.map((emp, eIdx) => {
                const owns = agentProfile(emp.name, emp.role)?.owns
                return (
                  <div key={emp.id} className="flex flex-col rounded-xl border border-[#eceef2] p-3">
                    <div className="flex items-center gap-2.5">
                      <AgentAvatar name={emp.name} role={emp.role} avatar={emp.avatar} size={34} radius={9} colorCls={EMP_COLORS[eIdx % EMP_COLORS.length]} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-semibold text-[#0D0D0D]">{emp.name}</p>
                        <p className="truncate text-[11px] text-[#72727E]">{emp.role?.replace(/_/g, ' ')}</p>
                      </div>
                    </div>
                    {owns && <p className="mt-2 text-[11.5px] leading-snug text-[#9aa0b3] line-clamp-2">{owns}</p>}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <div className="border-t border-[#F4F4F5]" />

      {/* Footer actions */}
      <div className="flex gap-2 p-3">
        <button
          type="button"
          onClick={() => dept.employees[0] && onMessage(dept.employees[0].id)}
          disabled={dept.employees.length === 0 || !!actionLoading}
          className="flex flex-1 items-center justify-center gap-2 rounded-[9px] border border-[#E8E8EC] py-2 text-[12.5px] font-semibold text-[#0D0D0D] transition hover:bg-[#F8F8FA] disabled:opacity-40"
        >
          <MessageCircle size={13} />
          Message team
        </button>
        <button
          type="button"
          aria-label="Team standup"
          onClick={onStandup}
          disabled={dept.employees.length === 0 || actionLoading === `standup-${dept.id}`}
          className="flex items-center justify-center rounded-[9px] border border-[#E8E8EC] px-2.5 py-2 text-[#72727E] transition hover:bg-[#F8F8FA] disabled:opacity-40"
        >
          <Users size={13} />
        </button>
      </div>
    </div>
  )
}

// ─── Modal bodies ─────────────────────────────────────────────────────────────

function StatusBody({ status }: { status: EmployeeStatus }) {
  return (
    <div className="space-y-4 text-[13px] text-[#3F3F46]">
      <p>
        <span className="font-semibold text-[#0D0D0D]">Availability:</span>{' '}
        <span className="capitalize">{status.availability.replace(/_/g, ' ')}</span>
      </p>
      {status.active_workflows.length > 0 ? (
        <div>
          <p className="mb-1.5 font-semibold text-[#0D0D0D]">Active workflows</p>
          <ul className="space-y-1 text-[12px] text-[#72727E]">
            {status.active_workflows.map((w, i) => (
              <li key={w.run_id ?? i} className="rounded-[8px] border border-[#E8E8EC] px-3 py-2">
                {w.workflow ?? 'Workflow'} - {w.status}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-[#9CA3AF]">No active workflows.</p>
      )}
      {(status.tasks ?? []).length > 0 && (
        <div>
          <p className="mb-1.5 font-semibold text-[#0D0D0D]">Tasks</p>
          <ul className="space-y-1 text-[12px] text-[#72727E]">
            {status.tasks.map((t, i) => (
              <li key={t.id ?? i} className="rounded-[8px] border border-[#E8E8EC] px-3 py-2">
                {t.title} - {t.status}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function ReportBody({ report }: { report: EmployeeReport }) {
  return (
    <div className="prose prose-sm max-w-none text-[#3F3F46]">
      <MarkdownText content={report.report} />
    </div>
  )
}

function StandupBody({ standup }: { standup: TeamStandup }) {
  return (
    <div className="space-y-4">
      <div className="prose prose-sm max-w-none text-[#3F3F46]">
        <MarkdownText content={standup.summary} />
      </div>
      {standup.members.length > 0 && (
        <div className="border-t border-[#F4F4F5] pt-4">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.6px] text-[#9CA3AF]">
            Individual reports ({standup.member_count})
          </p>
          <div className="space-y-2.5">
            {standup.members.map(m => (
              <div key={m.employee_id} className="rounded-[10px] border border-[#E8E8EC] p-3">
                <p className="text-[13px] font-semibold text-[#0D0D0D]">
                  {m.name} <span className="font-normal text-[#72727E]">· {m.role}</span>
                </p>
                <p className="mt-1 line-clamp-4 text-[12px] text-[#72727E]">{m.report}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Create Agent Modal (temporarily unused - kept for later re-enable) ───────

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function CreateAgentModal({
  departments,
  onClose,
  onCreated,
  getToken,
}: {
  departments: DepartmentOverview[]
  onClose: () => void
  onCreated: () => void
  getToken: () => Promise<string | null>
}) {
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [description, setDescription] = useState('')
  const [deptMode, setDeptMode] = useState<'existing' | 'new'>('existing')
  const [selectedDeptId, setSelectedDeptId] = useState(departments[0]?.id ?? '')
  const [newDeptName, setNewDeptName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [similar, setSimilar] = useState<AgentSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [activatingId, setActivatingId] = useState<string | null>(null)

  // Debounced similarity search triggered by role or name input
  useEffect(() => {
    const query = role.trim() || name.trim()
    if (query.length < 3) {
      setSimilar([])
      return
    }
    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const token = await getToken()
        if (!token) return
        const results = await departmentsApi.searchAgents(token, query)
        setSimilar(results)
      } catch { /* ignore search errors */ } finally {
        setSearching(false)
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [role, name, getToken])

  const handleActivate = async (agentId: string) => {
    if (activatingId) return
    setActivatingId(agentId)
    try {
      const token = await getToken()
      if (!token) throw new Error('Not authenticated')
      await departmentsApi.activateAgent(token, agentId)
      onCreated()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to activate agent')
      setActivatingId(null)
    }
  }

  const canSubmit = name.trim() && role.trim() && description.trim() &&
    (deptMode === 'existing' ? !!selectedDeptId : !!newDeptName.trim())

  const handleSubmit = async () => {
    if (!canSubmit) return
    setError('')
    setSubmitting(true)
    try {
      const token = await getToken()
      if (!token) throw new Error('Not authenticated')
      const payload: CreateAgentRequest = {
        name: name.trim(),
        role: role.trim(),
        description: description.trim(),
        ...(deptMode === 'existing'
          ? { department_id: selectedDeptId }
          : { department_name: newDeptName.trim() }),
      }
      await departmentsApi.createAgent(token, payload)
      onCreated()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create agent')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-[18px] border border-[#E8E8EC] bg-white p-6 shadow-[0_16px_48px_rgba(0,0,0,.14)]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#F0F0F3]">
              <Bot size={15} className="text-[#0D0D0D]" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[#0D0D0D]">New Agent</h2>
              <p className="text-[11.5px] text-[#9CA3AF]">AI will auto-generate their persona</p>
            </div>
          </div>
          <button type="button" title="Close" onClick={onClose} className="rounded-[7px] p-1.5 text-[#9CA3AF] hover:bg-[#F4F4F5]">
            <X size={15} />
          </button>
        </div>

        <div className="space-y-3.5">
          {/* Name */}
          <div>
            <label className="mb-1 block text-[11.5px] font-semibold text-[#374151]">
              Agent name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Jordan, Riley, Sam"
              className="w-full rounded-[10px] border border-[#E4E4E8] px-3 py-2.5 text-[13px] text-[#0D0D0D] outline-none placeholder:text-[#C4C4CC] focus:border-[#0D0D0D] focus:shadow-[0_0_0_3px_rgba(13,13,13,.06)]"
            />
          </div>

          {/* Role */}
          <div>
            <label className="mb-1 block text-[11.5px] font-semibold text-[#374151]">
              Role / Job title <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={role}
              onChange={e => setRole(e.target.value)}
              placeholder="e.g. Sales Manager, HR Specialist, Legal Advisor"
              className="w-full rounded-[10px] border border-[#E4E4E8] px-3 py-2.5 text-[13px] text-[#0D0D0D] outline-none placeholder:text-[#C4C4CC] focus:border-[#0D0D0D] focus:shadow-[0_0_0_3px_rgba(13,13,13,.06)]"
            />
          </div>

          {/* Similar agents panel */}
          {(searching || similar.length > 0) && (
            <div className="rounded-[12px] border border-[#E8E8EC] bg-[#FAFAFA] p-3">
              <div className="mb-2 flex items-center gap-1.5">
                <Search size={11} className="text-[#9CA3AF]" />
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
                  Already in your system
                </span>
                {searching && <Loader2 size={11} className="ml-auto animate-spin text-[#C4C4C8]" />}
              </div>

              {!searching && similar.length === 0 && (
                <p className="text-[12px] text-[#9CA3AF]">No similar agents found.</p>
              )}

              <div className="space-y-2">
                {similar.map(a => (
                  <div
                    key={a.id}
                    className="flex items-center gap-3 rounded-[9px] border border-[#E8E8EC] bg-white px-3 py-2.5"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F0F0F3] text-[10px] font-bold text-[#3F3F46]">
                      {getInitials(a.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-[#0D0D0D]">{a.name}</p>
                      <p className="truncate text-[11px] text-[#9CA3AF]">{a.role} · {a.department.name}</p>
                    </div>
                    {a.is_active ? (
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[10.5px] font-semibold text-green-700">
                        <CheckCircle2 size={10} />
                        Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleActivate(a.id)}
                        disabled={!!activatingId}
                        className="shrink-0 rounded-[7px] border border-[#0D0D0D] bg-[#0D0D0D] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#3F3F46] disabled:opacity-50"
                      >
                        {activatingId === a.id ? (
                          <Loader2 size={11} className="animate-spin" />
                        ) : (
                          `Add to ${a.department.name}`
                        )}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {similar.length > 0 && (
                <p className="mt-2 text-[11px] text-[#C4C4C8]">
                  Or fill in the form below to create a new agent anyway.
                </p>
              )}
            </div>
          )}

          {/* Department */}
          <div>
            <label className="mb-1 block text-[11.5px] font-semibold text-[#374151]">
              Department <span className="text-red-400">*</span>
            </label>
            <div className="mb-2 flex gap-2">
              <button
                type="button"
                onClick={() => setDeptMode('existing')}
                className={`flex-1 rounded-[8px] border py-2 text-[12px] font-medium transition ${deptMode === 'existing' ? 'border-[#0D0D0D] bg-[#0D0D0D] text-white' : 'border-[#E4E4E8] text-[#6B7280] hover:bg-[#F8F8FA]'}`}
              >
                Existing
              </button>
              <button
                type="button"
                onClick={() => setDeptMode('new')}
                className={`flex-1 rounded-[8px] border py-2 text-[12px] font-medium transition ${deptMode === 'new' ? 'border-[#0D0D0D] bg-[#0D0D0D] text-white' : 'border-[#E4E4E8] text-[#6B7280] hover:bg-[#F8F8FA]'}`}
              >
                Create new
              </button>
            </div>
            {deptMode === 'existing' ? (
              departments.length === 0 ? (
                <p className="rounded-[10px] border border-dashed border-[#E4E4E8] px-3 py-2.5 text-[12px] text-[#9CA3AF]">
                  No departments yet - switch to &quot;Create new&quot;
                </p>
              ) : (
                <div className="relative">
                  <select
                    title="Select department"
                    value={selectedDeptId}
                    onChange={e => setSelectedDeptId(e.target.value)}
                    className="w-full appearance-none rounded-[10px] border border-[#E4E4E8] px-3 py-2.5 text-[13px] text-[#0D0D0D] outline-none focus:border-[#0D0D0D]"
                  >
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                </div>
              )
            ) : (
              <input
                type="text"
                value={newDeptName}
                onChange={e => setNewDeptName(e.target.value)}
                placeholder="e.g. Sales, Legal, Operations"
                className="w-full rounded-[10px] border border-[#E4E4E8] px-3 py-2.5 text-[13px] text-[#0D0D0D] outline-none placeholder:text-[#C4C4CC] focus:border-[#0D0D0D] focus:shadow-[0_0_0_3px_rgba(13,13,13,.06)]"
              />
            )}
          </div>

          {/* Description */}
          <div>
            <label className="mb-1 block text-[11.5px] font-semibold text-[#374151]">
              What do they do? <span className="text-red-400">*</span>
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Describe their responsibilities, expertise, and what tasks they'll handle…"
              rows={3}
              className="w-full resize-none rounded-[10px] border border-[#E4E4E8] px-3 py-2.5 text-[13px] text-[#0D0D0D] outline-none placeholder:text-[#C4C4CC] focus:border-[#0D0D0D] focus:shadow-[0_0_0_3px_rgba(13,13,13,.06)]"
            />
            <p className="mt-1 text-[11px] text-[#9CA3AF]">
              AI will generate a full persona from this description.
            </p>
          </div>

          {error && (
            <p className="rounded-[8px] bg-red-50 px-3 py-2 text-[12px] text-red-600">{error}</p>
          )}

          {/* Submit */}
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={!canSubmit || submitting}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#0D0D0D] py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#262626] disabled:opacity-40"
          >
            {submitting ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                Creating agent…
              </>
            ) : (
              <>
                <Bot size={13} />
                Create New Agent
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
