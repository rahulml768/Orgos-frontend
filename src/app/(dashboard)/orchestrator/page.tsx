'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { departmentsApi, type DepartmentOverview } from '@/lib/api/departments.api'
import { workflowsApi, type WorkflowRun, type AuditEntry } from '@/lib/api/workflows.api'
import { Loader2, RefreshCw, Play, CheckCircle2, Clock, AlertCircle, Zap } from 'lucide-react'
import { scrollPage } from '@/components/layout/responsive'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { matchSearch } from '@/lib/listSearch'

const DEPT_COLORS = [
  'bg-[#EC4899]', 'bg-[#22C55E]', 'bg-[#3B82F6]',
  'bg-[#F59E0B]', 'bg-[#8B5CF6]', 'bg-[#14B8A6]',
]

function deptColor(i: number) { return DEPT_COLORS[i % DEPT_COLORS.length] }

function initials(name: string) {
  return name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

function relTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  if (diff < 60_000) return 'just now'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`
  return `${Math.floor(diff / 86_400_000)}d ago`
}

function RunStatusIcon({ status }: { status: string }) {
  if (status === 'completed') return <CheckCircle2 size={13} className="text-[#22C55E]" />
  if (status === 'running' || status === 'in_progress') return <Loader2 size={13} className="animate-spin text-[#3B82F6]" />
  if (status === 'failed' || status === 'error') return <AlertCircle size={13} className="text-[#EF4444]" />
  return <Clock size={13} className="text-[#9CA3AF]" />
}

function RunStatusBadge({ status }: { status: string }) {
  const cfg: Record<string, string> = {
    completed: 'bg-[#DCFCE7] text-[#16A34A]',
    running: 'bg-[#EFF6FF] text-[#2563EB]',
    in_progress: 'bg-[#EFF6FF] text-[#2563EB]',
    failed: 'bg-[#FEF2F2] text-[#DC2626]',
    error: 'bg-[#FEF2F2] text-[#DC2626]',
    paused: 'bg-[#FFFBEB] text-[#D97706]',
    waiting_approval: 'bg-[#FFFBEB] text-[#D97706]',
  }
  const cls = cfg[status] ?? 'bg-[#F4F4F5] text-[#9CA3AF]'
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  )
}

export default function OrchestratorPage() {
  const { getToken, accessToken } = useAuthToken()
  const [departments, setDepartments] = useState<DepartmentOverview[]>([])
  const [runs, setRuns] = useState<WorkflowRun[]>([])
  const [audit, setAudit] = useState<AuditEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    else setRefreshing(true)
    try {
      const token = await getToken()
      if (!token) return
      const [depts, auditData] = await Promise.all([
        departmentsApi.list(token),
        workflowsApi.listAudit(token, { limit: 30 }),
      ])
      setDepartments(depts)
      setAudit(auditData)

      // Try to list resumable runs; not all backends expose this
      try {
        const runData = await workflowsApi.listResumableRuns(token)
        setRuns(runData)
      } catch {
        setRuns([])
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [getToken])

  useEffect(() => {
    if (accessToken) void load()
  }, [accessToken, load])

  const totalEmployees = departments.reduce((s, d) => s + d.employees.length, 0)
  const activeDepts = departments.filter(d => d.status === 'active').length

  const filteredRuns = useMemo(() => {
    return runs.filter(run => {
      if (statusFilter !== 'all' && run.status !== statusFilter) return false
      return matchSearch(search, run.template_name, run.status, run.id)
    })
  }, [runs, search, statusFilter])

  const filteredAudit = useMemo(() => {
    return audit.filter(entry =>
      matchSearch(search, entry.summary, entry.actor_name, entry.action_type)
    )
  }, [audit, search])

  const filteredDepartments = useMemo(() => {
    return departments.filter(dept =>
      matchSearch(search, dept.name, ...dept.employees.map(e => e.name), ...dept.employees.map(e => e.role))
    )
  }, [departments, search])

  return (
    <div className={scrollPage}>
      <div className="mx-auto w-full max-w-[1100px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">

        {/* Header */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="mb-1 text-[20px] font-extrabold tracking-[-0.4px] text-[#0D0D0D]">Orchestrator</h1>
            <p className="text-[13px] text-[#72727E]">Monitor your AI teams and active workflows in real time</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1.5">
              <span className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
              <span className="text-[12px] font-semibold text-[#16A34A]">{activeDepts} dept{activeDepts !== 1 ? 's' : ''} active</span>
            </div>
            <button
              type="button"
              onClick={() => void load(true)}
              disabled={refreshing}
              className="flex h-8 w-8 items-center justify-center rounded-[9px] border border-[#E8E8EC] bg-white text-[#72727E] transition hover:bg-[#F4F4F5] disabled:opacity-50"
            >
              <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {!loading && (runs.length > 0 || audit.length > 0 || departments.length > 0) && (
          <PageListToolbar
            className="mb-5"
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search runs, activity, team…"
            filterValue={statusFilter}
            onFilterChange={setStatusFilter}
            filterOptions={[
              { value: 'all', label: 'All runs' },
              { value: 'running', label: 'Running' },
              { value: 'in_progress', label: 'In progress' },
              { value: 'completed', label: 'Completed' },
              { value: 'failed', label: 'Failed' },
              { value: 'error', label: 'Error' },
            ]}
            filterAriaLabel="Filter runs by status"
          />
        )}

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 size={22} className="animate-spin text-[#9CA3AF]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_280px]">

            {/* Left col */}
            <div className="flex min-w-0 flex-col gap-5">

              {/* Stats row */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { label: 'AI Departments', value: departments.length, sub: `${activeDepts} active`, dot: '#22C55E' },
                  { label: 'AI Employees', value: totalEmployees, sub: 'across all depts', dot: '#3B82F6' },
                  { label: 'Active Workflows', value: runs.filter(r => r.status === 'running' || r.status === 'in_progress').length, sub: `${runs.length} total`, dot: '#8B5CF6' },
                ].map(s => (
                  <div key={s.label} className="rounded-[12px] border border-[#E8E8EC] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,.04)]">
                    <div className="mb-3 flex h-7 w-7 items-center justify-center rounded-lg bg-[#F4F4F5]">
                      <span className="h-2 w-2 rounded-full" style={{ background: s.dot }} />
                    </div>
                    <p className="mb-0.5 text-[24px] font-extrabold tracking-[-0.6px] text-[#0D0D0D]">{s.value}</p>
                    <p className="text-[11px] font-medium text-[#0D0D0D]">{s.label}</p>
                    <p className="text-[10.5px] text-[#9CA3AF]">{s.sub}</p>
                  </div>
                ))}
              </div>

              {/* Workflow runs */}
              <div className="rounded-[14px] border border-[#E8E8EC] bg-white shadow-[0_1px_3px_rgba(0,0,0,.04)]">
                <div className="flex items-center justify-between border-b border-[#F4F4F5] px-5 py-4">
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#F4F4F5]">
                      <Zap size={13} className="text-[#374151]" />
                    </div>
                    <h2 className="text-[13.5px] font-extrabold text-[#0D0D0D]">Workflow Runs</h2>
                  </div>
                  {runs.length > 0 && (
                    <span className="rounded-full bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-semibold text-[#72727E]">
                      {filteredRuns.length}
                    </span>
                  )}
                </div>

                {runs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F4F4F5]">
                      <Play size={16} className="text-[#9CA3AF]" />
                    </div>
                    <p className="text-[13px] font-medium text-[#9CA3AF]">No workflow runs yet</p>
                    <p className="mt-0.5 text-[11px] text-[#C4C4CC]">Start a workflow from the Workflows page</p>
                  </div>
                ) : filteredRuns.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-[13px] text-[#9CA3AF]">No runs match your search</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#F4F4F5]">
                    {filteredRuns.map(run => (
                      <div key={run.id} className="flex items-center gap-4 px-5 py-3.5">
                        <RunStatusIcon status={run.status} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-[#0D0D0D]">
                            {run.template_name ?? `Run ${run.id.slice(0, 8)}`}
                          </p>
                          {run.progress && (
                            <div className="mt-1 flex items-center gap-2">
                              <div className="h-1 w-24 overflow-hidden rounded-full bg-[#F4F4F5]">
                                <div
                                  className="h-full rounded-full bg-[#0D0D0D] transition-all"
                                  style={{
                                    width: `${run.progress.total_steps
                                      ? Math.round(((run.progress.completed_steps ?? 0) / run.progress.total_steps) * 100)
                                      : 0}%`,
                                  }}
                                />
                              </div>
                              <span className="text-[11px] text-[#9CA3AF]">
                                {run.progress.completed_steps ?? 0}/{run.progress.total_steps ?? '?'} steps
                              </span>
                            </div>
                          )}
                        </div>
                        <RunStatusBadge status={run.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Audit trail */}
              <div className="rounded-[14px] border border-[#E8E8EC] bg-white shadow-[0_1px_3px_rgba(0,0,0,.04)]">
                <div className="flex items-center justify-between border-b border-[#F4F4F5] px-5 py-4">
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#F4F4F5]">
                      <CheckCircle2 size={13} className="text-[#374151]" />
                    </div>
                    <h2 className="text-[13.5px] font-extrabold text-[#0D0D0D]">Activity Log</h2>
                  </div>
                </div>

                {audit.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-[13px] text-[#9CA3AF]">No activity yet</p>
                    <p className="mt-0.5 text-[11px] text-[#C4C4CC]">Actions taken by your AI team will appear here</p>
                  </div>
                ) : filteredAudit.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-[13px] text-[#9CA3AF]">No activity matches your search</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#F4F4F5]">
                    {filteredAudit.map(entry => (
                      <div key={entry.id} className="flex items-start gap-3.5 px-5 py-3">
                        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] bg-[#F4F4F5]">
                          <span className="text-[9px] font-bold text-[#72727E]">
                            {(entry.actor_name ?? entry.action_type ?? '?')[0].toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[12.5px] font-medium leading-snug text-[#0D0D0D]">
                            {entry.summary}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2">
                            {entry.actor_name && (
                              <span className="text-[11px] text-[#72727E]">{entry.actor_name}</span>
                            )}
                            <span className="text-[11px] text-[#C4C4CC]">{relTime(entry.created_at)}</span>
                          </div>
                        </div>
                        <span className="mt-px shrink-0 rounded-[5px] border border-[#E8E8EC] px-1.5 py-0.5 text-[10px] font-medium text-[#9CA3AF]">
                          {entry.action_type}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right col — AI team */}
            <div className="flex flex-col gap-5">
              <div className="rounded-[14px] border border-[#E8E8EC] bg-white shadow-[0_1px_3px_rgba(0,0,0,.04)]">
                <div className="border-b border-[#F4F4F5] px-4 py-4">
                  <h2 className="text-[13.5px] font-extrabold text-[#0D0D0D]">AI Team</h2>
                  <p className="mt-0.5 text-[11.5px] text-[#72727E]">{totalEmployees} employees across {departments.length} dept{departments.length !== 1 ? 's' : ''}</p>
                </div>

                {departments.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="text-[12px] text-[#9CA3AF]">No departments installed</p>
                  </div>
                ) : filteredDepartments.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="text-[12px] text-[#9CA3AF]">No team matches your search</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#F4F4F5]">
                    {filteredDepartments.map((dept, di) => {
                      const origIdx = departments.findIndex(d => d.id === dept.id)
                      const colorIdx = origIdx >= 0 ? origIdx : di
                      return (
                      <div key={dept.id} className="px-4 py-3.5">
                        <div className="mb-2.5 flex items-center gap-2">
                          <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] text-[9px] font-bold text-white ${deptColor(colorIdx)}`}>
                            {initials(dept.name)}
                          </div>
                          <p className="text-[12.5px] font-bold text-[#0D0D0D]">{dept.name}</p>
                          <div className="ml-auto flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                            <span className="text-[10px] font-semibold text-[#16A34A]">Active</span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {dept.employees.map(emp => (
                            <div key={emp.id} className="flex items-center gap-2 rounded-[7px] px-2 py-1.5 hover:bg-[#F8F8FA]">
                              <div className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] text-[8px] font-bold text-white ${deptColor(colorIdx)}`}>
                                {initials(emp.name)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[11.5px] font-medium text-[#0D0D0D]">{emp.name}</p>
                              </div>
                              <span className="shrink-0 text-[10px] text-[#9CA3AF]">{emp.role.split(' ')[0]}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )})}
                  </div>
                )}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  )
}
