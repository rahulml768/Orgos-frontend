'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthToken } from '@/hooks/useAuthToken'
import { MessageCircle, Activity, FileText, Users, X, Plus, Bot, Loader2, ChevronDown, CheckCircle2, Search } from 'lucide-react'
import { departmentsApi, type DepartmentOverview, type CreateAgentRequest, type AgentSearchResult } from '@/lib/api/departments.api'
import { employeesApi, type EmployeeReport, type EmployeeStatus, type TeamStandup } from '@/lib/api/employees.api'
import { forecastsApi, type DepartmentForecast } from '@/lib/api/forecasts.api'
import { useChatStore } from '@/stores/chat.store'
import { MarkdownText } from '@/components/ui/MarkdownText'

type ModalKind = 'status' | 'report' | 'standup' | null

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

export default function DepartmentsPage() {
  const router = useRouter()
  const { getToken, accessToken } = useAuthToken()
  const ensureSession = useChatStore(s => s.ensureSession)
  const [departments, setDepartments] = useState<DepartmentOverview[]>([])
  const [forecasts, setForecasts] = useState<Record<string, DepartmentForecast>>({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [showCreateAgent, setShowCreateAgent] = useState(false)
  const [modal, setModal] = useState<ModalKind>(null)
  const [modalTitle, setModalTitle] = useState('')
  const [modalBody, setModalBody] = useState<ReactNode>(null)

  const load = async () => {
    const token = await getToken()
    if (!token) return
    setLoading(true)
    setLoadError('')
    try {
      const depts = await departmentsApi.list(token)
      setDepartments(depts)
      // Load forecasts in background — non-blocking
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
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [accessToken])

  const openModal = (kind: ModalKind, title: string, body: ReactNode) => {
    setModal(kind); setModalTitle(title); setModalBody(body)
  }
  const closeModal = () => { setModal(null); setModalTitle(''); setModalBody(null) }

  const handleMessage = async (employeeId: string) => {
    const token = await getToken()
    if (!token) return
    setActionLoading(`msg-${employeeId}`)
    try {
      const session = await employeesApi.createChatSession(token, employeeId)
      ensureSession({
        id: session.id, title: session.title, created_at: session.created_at,
        updated_at: session.updated_at, employee_id: session.employee_id,
        employee_name: session.employee_name, employee_role: session.employee_role,
        department_name: session.department_name, session_kind: 'employee',
      })
      router.push(`/chat/${session.id}`)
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
      openModal('status', `${name} — Status`, <StatusBody status={status} />)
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
      openModal('report', `${name} — Report`, <ReportBody report={report} />)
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
      openModal('standup', `${dept.name} — Team Standup`, <StandupBody standup={standup} />)
    } catch (e) {
      openModal('standup', 'Error', <p className="text-[13px] text-red-600">{e instanceof Error ? e.message : 'Could not run standup'}</p>)
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-[#F8F8FA]">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#E8E8EC] border-t-[#0D0D0D]" />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="flex h-full items-center justify-center bg-[#F8F8FA]">
        <p className="text-[13px] text-red-500">{loadError}</p>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto bg-[#F8F8FA]">
      <div className="mx-auto max-w-[1100px] px-8 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-[22px] font-extrabold tracking-[-0.4px] text-[#0D0D0D]">AI Departments</h1>
            <p className="mt-1 text-[13px] text-[#72727E]">Your AI team organized by function</p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateAgent(true)}
            className="flex items-center gap-2 rounded-[10px] bg-[#0D0D0D] px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#262626]"
          >
            <Bot size={14} />
            New Agent
          </button>
        </div>

        {departments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#E8E8EC] bg-white py-20 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#F4F4F5]">
              <Users size={20} className="text-[#9CA3AF]" />
            </div>
            <p className="text-[14px] font-semibold text-[#0D0D0D]">No departments yet</p>
            <p className="mt-1 text-[13px] text-[#9CA3AF]">Create your first AI department to get started</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {departments.map((dept, dIdx) => (
              <DeptCard
                key={dept.id}
                dept={dept}
                forecast={forecasts[dept.id] ?? null}
                colorCls={DEPT_COLORS[dIdx % DEPT_COLORS.length]}
                actionLoading={actionLoading}
                onMessage={handleMessage}
                onStatus={handleStatus}
                onReport={handleReport}
                onStandup={() => void handleStandup(dept)}
              />
            ))}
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

      {showCreateAgent && (
        <CreateAgentModal
          departments={departments}
          onClose={() => setShowCreateAgent(false)}
          onCreated={() => { setShowCreateAgent(false); void load() }}
          getToken={getToken}
        />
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
  const visibleEmployees = dept.employees.slice(0, 5)
  const extra = dept.employees.length - 5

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
            <p className="text-[11.5px] text-[#72727E]">{dept.employees.length} AI employees</p>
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
                {forecast.avg_completion_minutes != null ? `${Math.round(forecast.avg_completion_minutes)}m` : '—'}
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

      {/* Employee list */}
      <div className="flex-1 p-4">
        {visibleEmployees.length === 0 ? (
          <p className="text-[12px] text-[#9CA3AF]">No employees yet</p>
        ) : (
          <div className="space-y-2">
            {visibleEmployees.map((emp, eIdx) => (
              <div key={emp.id} className="group flex items-center gap-2.5">
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] text-[10px] font-bold ${EMP_COLORS[eIdx % EMP_COLORS.length]}`}>
                  {getInitials(emp.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-[#0D0D0D]">{emp.name}</p>
                  <p className="truncate text-[11px] text-[#72727E]">{emp.role?.replace(/_/g, ' ')}</p>
                </div>
                <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    type="button"
                    title="Status"
                    onClick={() => onStatus(emp.id, emp.name)}
                    disabled={actionLoading === `status-${emp.id}`}
                    className="rounded-[6px] p-1 text-[#9CA3AF] hover:bg-[#F4F4F5] hover:text-[#0D0D0D] disabled:opacity-40"
                  >
                    <Activity size={12} />
                  </button>
                  <button
                    type="button"
                    title="Report"
                    onClick={() => onReport(emp.id, emp.name)}
                    disabled={actionLoading === `report-${emp.id}`}
                    className="rounded-[6px] p-1 text-[#9CA3AF] hover:bg-[#F4F4F5] hover:text-[#0D0D0D] disabled:opacity-40"
                  >
                    <FileText size={12} />
                  </button>
                  <button
                    type="button"
                    title="Message"
                    onClick={() => onMessage(emp.id)}
                    disabled={actionLoading === `msg-${emp.id}`}
                    className="rounded-[6px] p-1 text-[#9CA3AF] hover:bg-[#F4F4F5] hover:text-[#0D0D0D] disabled:opacity-40"
                  >
                    <MessageCircle size={12} />
                  </button>
                </div>
              </div>
            ))}
            {extra > 0 && (
              <p className="pl-9 text-[11px] text-[#9CA3AF]">+{extra} more</p>
            )}
          </div>
        )}
      </div>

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
                {w.workflow ?? 'Workflow'} — {w.status}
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
                {t.title} — {t.status}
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

// ─── Create Agent Modal ───────────────────────────────────────────────────────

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
                  No departments yet — switch to &quot;Create new&quot;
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
