'use client'

import { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { canAccessMetrics } from '@/lib/auth/permissions'
import { ROUTES } from '@/lib/constants'
import { metricsApi, type UsageResponse, type BudgetStatus, type BudgetRequest } from '@/lib/api/metrics.api'
import { RefreshCw, Zap, DollarSign, Activity, AlertTriangle, CheckCircle2, Settings2, TrendingUp } from 'lucide-react'
import { scrollPage, pageContainer, pagePad } from '@/components/layout/responsive'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { matchSearch } from '@/lib/listSearch'

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(n: number) { return n.toLocaleString() }
function fmtCost(n: number) { return `$${n.toFixed(4)}` }
function fmtPct(n: number | null) { return n != null ? `${n.toFixed(0)}%` : '—' }

function getRoleName(role: string | null) {
  return (role ?? 'system').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function dateRange(days: number) {
  const to = new Date()
  const from = new Date(Date.now() - days * 86_400_000)
  const iso = (d: Date) => d.toISOString().slice(0, 10)
  return { date_from: iso(from), date_to: iso(to) }
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StatCard({ icon, label, value, sub, alert }: {
  icon: React.ReactNode
  label: string
  value: string
  sub?: string
  alert?: boolean
}) {
  return (
    <div className={`rounded-[11px] border p-4 ${alert ? 'border-amber-200 bg-amber-50' : 'border-[#EBEBED] bg-white'}`}>
      <div className="mb-2.5 flex items-center gap-2">
        <span className={alert ? 'text-amber-500' : 'text-[#9CA3AF]'}>{icon}</span>
        <span className="text-[11px] font-semibold uppercase tracking-[0.5px] text-[#9CA3AF]">{label}</span>
      </div>
      <p className="text-[22px] font-bold text-[#0D0D0D] leading-none">{value}</p>
      {sub && <p className="mt-1 text-[11.5px] text-[#9CA3AF]">{sub}</p>}
    </div>
  )
}

function BudgetBar({ pct, label, over }: { pct: number | null; label: string; over: boolean }) {
  const p = Math.min(pct ?? 0, 100)
  const color = over ? 'bg-red-500' : p >= 80 ? 'bg-amber-400' : 'bg-[#0D0D0D]'
  return (
    <div className="mb-3">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[12px] font-medium text-[#374151]">{label}</span>
        <span className={`text-[12px] font-semibold ${over ? 'text-red-500' : p >= 80 ? 'text-amber-600' : 'text-[#0D0D0D]'}`}>
          {fmtPct(pct)}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${p}%` }} />
      </div>
    </div>
  )
}

function BudgetModal({ budget, onSave, onClose }: {
  budget: BudgetStatus
  onSave: (b: BudgetRequest) => void
  onClose: () => void
}) {
  const [tokens, setTokens] = useState(budget.token_limit?.toString() ?? '')
  const [cost, setCost] = useState(budget.cost_limit_usd?.toString() ?? '')
  const [threshold, setThreshold] = useState(String(budget.alert_threshold ?? 80))
  const [saving, setSaving] = useState(false)

  const save = () => {
    setSaving(true)
    onSave({
      monthly_token_limit: tokens ? parseInt(tokens) : null,
      monthly_cost_limit_usd: cost ? parseFloat(cost) : null,
      alert_threshold_pct: parseInt(threshold) || 80,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px]">
      <div className="w-[420px] rounded-[13px] border border-[#EBEBED] bg-white p-6 shadow-xl">
        <h3 className="mb-4 text-[14px] font-semibold text-[#0D0D0D]">Set Token Budget</h3>

        <label className="mb-3 block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-[#6B7280]">Monthly token limit</span>
          <input
            type="number"
            placeholder="e.g. 1000000 (leave blank for unlimited)"
            value={tokens}
            onChange={e => setTokens(e.target.value)}
            className="w-full rounded-[8px] border border-[#E4E4E8] bg-[#FAFAFA] px-3 py-2 text-[13px] text-[#0D0D0D] outline-none focus:border-[#0D0D0D] focus:bg-white"
          />
        </label>

        <label className="mb-3 block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-[#6B7280]">Monthly cost limit (USD)</span>
          <input
            type="number"
            step="0.01"
            placeholder="e.g. 10.00 (leave blank for unlimited)"
            value={cost}
            onChange={e => setCost(e.target.value)}
            className="w-full rounded-[8px] border border-[#E4E4E8] bg-[#FAFAFA] px-3 py-2 text-[13px] text-[#0D0D0D] outline-none focus:border-[#0D0D0D] focus:bg-white"
          />
        </label>

        <label className="mb-5 block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-[#6B7280]">Alert at (% of limit)</span>
          <input
            type="number"
            min={1}
            max={100}
            value={threshold}
            onChange={e => setThreshold(e.target.value)}
            className="w-full rounded-[8px] border border-[#E4E4E8] bg-[#FAFAFA] px-3 py-2 text-[13px] text-[#0D0D0D] outline-none focus:border-[#0D0D0D] focus:bg-white"
          />
        </label>

        <div className="flex gap-2.5">
          <button
            onClick={onClose}
            className="flex-1 rounded-[8px] border border-[#E4E4E8] py-2 text-[13px] font-medium text-[#6B7280] hover:bg-[#F0F0F2]"
          >
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="flex-1 rounded-[8px] bg-[#0D0D0D] py-2 text-[13px] font-semibold text-white hover:bg-[#1a1a1a] disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save Budget'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

const RANGES = [
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
]

export default function MetricsPage() {
  const router = useRouter()
  const { getToken } = useAuthToken()
  const workspaceAccess = useAuthStore(s => s.workspaceAccess)

  useEffect(() => {
    if (!canAccessMetrics(workspaceAccess)) {
      router.replace(ROUTES.DASHBOARD)
    }
  }, [workspaceAccess, router])

  const [range, setRange] = useState(30)
  const [usage, setUsage] = useState<UsageResponse | null>(null)
  const [budget, setBudget] = useState<BudgetStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [showBudgetModal, setShowBudgetModal] = useState(false)
  const [flash, setFlash] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  const load = async () => {
    const token = await getToken()
    if (!token) return
    setLoading(true)
    try {
      const { date_from, date_to } = dateRange(range)
      const [u, b] = await Promise.all([
        metricsApi.getUsage(token, { date_from, date_to }),
        metricsApi.getBudget(token),
      ])
      setUsage(u)
      setBudget(b)
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [range])

  const saveBudget = async (body: BudgetRequest) => {
    const token = await getToken()
    if (!token) return
    try {
      await metricsApi.setBudget(token, body)
      setShowBudgetModal(false)
      setFlash('Budget saved.')
      setTimeout(() => setFlash(''), 3000)
      load()
    } catch {
      setFlash('Failed to save budget.')
      setTimeout(() => setFlash(''), 3000)
    }
  }

  const t = usage?.totals
  const hasAlerts = (budget?.alerts?.length ?? 0) > 0

  const roleOptions = useMemo(() => {
    const roles = [...new Set((usage?.agents ?? []).map(a => a.agent_role).filter(Boolean))] as string[]
    return [
      { value: 'all', label: 'All roles' },
      ...roles.map(r => ({ value: r, label: getRoleName(r) })),
    ]
  }, [usage])

  const filteredAgents = useMemo(() => {
    return (usage?.agents ?? []).filter(a => {
      if (roleFilter !== 'all' && (a.agent_role ?? '') !== roleFilter) return false
      return matchSearch(search, a.agent_name, a.agent_role)
    })
  }, [usage, search, roleFilter])

  return (
    <div className={scrollPage}>
      <div className={`${pageContainer} ${pagePad}`}>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[15px] font-semibold text-[#323338]">Agent Metrics</h1>
          <p className="mt-0.5 text-[13px] text-[#676879]">Token usage, cost, and task outcomes per agent</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Range tabs */}
          <div className="flex rounded-[8px] border border-[#E4E4E8] bg-white p-0.5">
            {RANGES.map(r => (
              <button
                key={r.days}
                onClick={() => setRange(r.days)}
                className={`rounded-[6px] px-3 py-1.5 text-[12px] font-medium transition-all ${
                  range === r.days
                    ? 'bg-[#0D0D0D] text-white'
                    : 'text-[#6B7280] hover:text-[#0D0D0D]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowBudgetModal(true)}
            className="flex items-center gap-1.5 rounded-[8px] border border-[#E4E4E8] bg-white px-3 py-2 text-[12.5px] font-medium text-[#374151] hover:bg-[#F0F0F2]"
          >
            <Settings2 size={13} />
            Budget
          </button>
          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-[8px] border border-[#E4E4E8] bg-white px-3 py-2 text-[12.5px] font-medium text-[#374151] hover:bg-[#F0F0F2] disabled:opacity-40"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Flash */}
      {flash && (
        <div className="mb-4 rounded-[9px] border border-green-200 bg-green-50 px-4 py-2.5 text-[13px] text-green-700">
          {flash}
        </div>
      )}

      {/* Budget alerts */}
      {hasAlerts && budget?.alerts.map((a, i) => (
        <div key={i} className="mb-3 flex items-center gap-2 rounded-[9px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-[12.5px] text-amber-700">
          <AlertTriangle size={14} />
          {a}
        </div>
      ))}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[13px] text-[#9CA3AF]">Loading…</div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              icon={<Zap size={15} />}
              label="LLM Calls"
              value={fmt(t?.llm_calls ?? 0)}
              sub={`Last ${range} days`}
            />
            <StatCard
              icon={<Activity size={15} />}
              label="Tokens Used"
              value={fmt(t?.total_tokens ?? 0)}
              sub="Prompt + completion"
            />
            <StatCard
              icon={<DollarSign size={15} />}
              label="Cost"
              value={fmtCost(t?.cost_usd ?? 0)}
              sub="USD, this period"
            />
            <StatCard
              icon={<TrendingUp size={15} />}
              label="Tasks Done"
              value={fmt(t?.tasks_completed ?? 0)}
              sub={`${t?.tasks_rejected ?? 0} rejected`}
              alert={(t?.tasks_rejected ?? 0) > 0 && (t?.tasks_rejected ?? 0) > (t?.tasks_completed ?? 0) * 0.3}
            />
          </div>

          {/* Budget status */}
          {budget && (budget.token_limit || budget.cost_limit_usd) && (
            <div className="mb-5 rounded-[11px] border border-[#EBEBED] bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[13px] font-semibold text-[#0D0D0D]">Monthly Budget</h2>
                <span className="text-[11.5px] text-[#9CA3AF]">{budget.year}/{String(budget.month).padStart(2, '0')}</span>
              </div>
              {budget.token_limit && (
                <BudgetBar
                  pct={budget.token_pct_used}
                  label={`Tokens — ${fmt(budget.used_tokens)} / ${fmt(budget.token_limit)}`}
                  over={budget.over_budget}
                />
              )}
              {budget.cost_limit_usd && (
                <BudgetBar
                  pct={budget.cost_pct_used}
                  label={`Cost — $${budget.used_cost_usd.toFixed(2)} / $${Number(budget.cost_limit_usd).toFixed(2)}`}
                  over={budget.over_budget}
                />
              )}
            </div>
          )}

          {/* Agent table */}
          <div className="rounded-[11px] border border-[#EBEBED] bg-white">
            <div className="border-b border-[#EBEBED] px-5 py-3.5">
              <h2 className="text-[13px] font-semibold text-[#0D0D0D]">Per-Agent Breakdown</h2>
            </div>
            {(usage?.agents.length ?? 0) > 0 && (
              <div className="border-b border-[#EBEBED] px-5 py-3">
                <PageListToolbar
                  search={search}
                  onSearchChange={setSearch}
                  searchPlaceholder="Search agents…"
                  filterValue={roleFilter}
                  onFilterChange={setRoleFilter}
                  filterOptions={roleOptions}
                  filterAriaLabel="Filter by role"
                />
              </div>
            )}
            {(usage?.agents.length ?? 0) === 0 ? (
              <div className="py-12 text-center text-[13px] text-[#9CA3AF]">
                No token data yet — agents will appear here after their first LLM call.
              </div>
            ) : filteredAgents.length === 0 ? (
              <div className="py-12 text-center text-[13px] text-[#9CA3AF]">
                No agents match your search.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#EBEBED]">
                      {['Agent', 'Role', 'LLM Calls', 'Tokens', 'Cost', 'Done', 'Rejected'].map(h => (
                        <th key={h} className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-[#9CA3AF]">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAgents.map((a, i) => (
                      <tr key={a.agent_id ?? i} className="border-b border-[#F5F5F7] last:border-0 hover:bg-[#FAFAFA]">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0D0D0D] text-[10px] font-bold text-white">
                              {(a.agent_name ?? 'S').slice(0, 2).toUpperCase()}
                            </div>
                            <span className="text-[12.5px] font-medium text-[#0D0D0D]">
                              {a.agent_name ?? 'System'}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-[12px] text-[#6B7280]">{getRoleName(a.agent_role)}</td>
                        <td className="px-5 py-3 text-[12.5px] font-medium text-[#374151]">{fmt(a.llm_calls)}</td>
                        <td className="px-5 py-3">
                          <span className="text-[12.5px] font-medium text-[#374151]">{fmt(a.total_tokens)}</span>
                          <span className="ml-1 text-[11px] text-[#9CA3AF]">tok</span>
                        </td>
                        <td className="px-5 py-3 text-[12.5px] font-medium text-[#374151]">{fmtCost(a.cost_usd)}</td>
                        <td className="px-5 py-3">
                          {a.tasks_completed > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[11.5px] font-medium text-green-700">
                              <CheckCircle2 size={11} /> {a.tasks_completed}
                            </span>
                          ) : (
                            <span className="text-[12px] text-[#9CA3AF]">0</span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          {a.tasks_rejected > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11.5px] font-medium text-red-600">
                              {a.tasks_rejected}
                            </span>
                          ) : (
                            <span className="text-[12px] text-[#9CA3AF]">0</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {showBudgetModal && budget && (
        <BudgetModal
          budget={budget}
          onSave={saveBudget}
          onClose={() => setShowBudgetModal(false)}
        />
      )}
      </div>
    </div>
  )
}
