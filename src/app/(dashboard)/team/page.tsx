'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Mail, UserPlus, Link2, RefreshCw, X, Check,
  AlertCircle, Loader2, ChevronDown, Search,
} from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { can } from '@/lib/auth/permissions'
import { departmentsApi } from '@/lib/api/departments.api'
import { invitationsApi, type InvitationRow } from '@/lib/api/invitations.api'

function apiErr(e: unknown, fallback: string) {
  const data = (e as { response?: { data?: { message?: string } } })?.response?.data
  return data?.message || fallback
}

function isExpired(row: InvitationRow) {
  if (!row.expires_at) return false
  return new Date(row.expires_at) < new Date()
}

function formatDate(iso?: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

type DisplayStatus = 'pending' | 'accepted' | 'expired' | 'cancelled'

function displayStatus(row: InvitationRow): DisplayStatus {
  const s = (row.status || '').toLowerCase()
  if (s === 'cancelled') return 'cancelled'
  if (s === 'accepted') return 'accepted'
  if (s === 'pending') return isExpired(row) ? 'expired' : 'pending'
  return 'pending'
}

const STATUS_CONFIG: Record<DisplayStatus, { label: string; cls: string }> = {
  accepted:  { label: 'Accepted',  cls: 'bg-[#ECFDF3] text-[#027A48]' },
  pending:   { label: 'Pending',   cls: 'bg-[#FFF9E6] text-[#B45309]' },
  expired:   { label: 'Expired',   cls: 'bg-[#F5F5F7] text-[#9CA3AF]' },
  cancelled: { label: 'Cancelled', cls: 'bg-[#FEF2F2] text-[#DC2626]' },
}

function StatusPill({ status }: { status: DisplayStatus }) {
  const { label, cls } = STATUS_CONFIG[status]
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cls}`}>
      {label}
    </span>
  )
}

const STATUS_FILTERS: Array<{ value: 'all' | DisplayStatus; label: string }> = [
  { value: 'all', label: 'All status' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'expired', label: 'Expired' },
  { value: 'cancelled', label: 'Cancelled' },
]

// ── Invite modal ──────────────────────────────────────────────────────────────

interface DeptOption { id: string; name: string; roles: string[] }

interface InviteModalProps {
  depts: DeptOption[]
  deptsLoading: boolean
  onClose: () => void
  onSuccess: () => void
  token: string
}

const MANAGER_OPTION = '__manager__'

function humanizeRole(role: string): string {
  return role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function InviteModal({ depts, deptsLoading, onClose, onSuccess, token }: InviteModalProps) {
  const [email, setEmail] = useState('')
  const [dept, setDept] = useState('')
  const [role, setRole] = useState(MANAGER_OPTION)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState('')
  const [lastUrl, setLastUrl] = useState('')

  const deptRoles = depts.find(d => d.id === dept)?.roles ?? []

  const handle = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !dept) return
    setSubmitting(true)
    setErr('')
    try {
      const isManager = role === MANAGER_OPTION
      const res = await invitationsApi.create(token, {
        email: email.trim(),
        department_id: dept,
        first_name: firstName,
        last_name: lastName,
        authority_type: isManager ? 'head' : 'member',
        department_role: isManager ? null : role,
      })
      if (res.invite_url) setLastUrl(res.invite_url)
      setDone(res.email_sent
        ? `Invitation sent to ${res.email}.`
        : 'Invite created — email not configured. Copy the link below.')
      onSuccess()
      setEmail(''); setFirstName(''); setLastName(''); setDept(''); setRole(MANAGER_OPTION)
    } catch (ex) {
      setErr(apiErr(ex, 'Could not send invitation.'))
    } finally {
      setSubmitting(false)
    }
  }

  const copyLink = async (url: string) => {
    try { await navigator.clipboard.writeText(url); setDone('Link copied!') }
    catch { setDone(url) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="w-full max-w-[420px] rounded-[16px] border border-[#EBEBED] bg-white p-6 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0D0D0D]">Invite a human</h2>
            <p className="mt-0.5 text-[12px] text-[#9CA3AF]">Pick a department and the role they&apos;ll take on the team.</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#F4F4F5]">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={e => { e.preventDefault(); void handle(e) }} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              className="rounded-[10px] border border-[#E4E4E8] px-3 py-2.5 text-[13px] text-[#0D0D0D] outline-none placeholder:text-[#C4C4CC] focus:border-[#0D0D0D]"
              placeholder="First name"
              value={firstName}
              onChange={e => setFirstName(e.target.value)}
            />
            <input
              className="rounded-[10px] border border-[#E4E4E8] px-3 py-2.5 text-[13px] text-[#0D0D0D] outline-none placeholder:text-[#C4C4CC] focus:border-[#0D0D0D]"
              placeholder="Last name"
              value={lastName}
              onChange={e => setLastName(e.target.value)}
            />
          </div>
          <input
            type="email"
            required
            className="w-full rounded-[10px] border border-[#E4E4E8] px-3 py-2.5 text-[13px] text-[#0D0D0D] outline-none placeholder:text-[#C4C4CC] focus:border-[#0D0D0D]"
            placeholder="Email address"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
          <div className="relative">
            <select
              required
              aria-label="Select department"
              value={dept}
              onChange={e => { setDept(e.target.value); setRole(MANAGER_OPTION) }}
              className="w-full appearance-none rounded-[10px] border border-[#E4E4E8] px-3 py-2.5 text-[13px] text-[#0D0D0D] outline-none focus:border-[#0D0D0D] disabled:text-[#9CA3AF]"
              disabled={deptsLoading}
            >
              <option value="">{deptsLoading ? 'Loading departments…' : 'Select department'}</option>
              {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          </div>

          {dept && (
            <div className="relative">
              <select
                aria-label="Select role"
                value={role}
                onChange={e => setRole(e.target.value)}
                className="w-full appearance-none rounded-[10px] border border-[#E4E4E8] px-3 py-2.5 text-[13px] text-[#0D0D0D] outline-none focus:border-[#0D0D0D]"
              >
                <option value={MANAGER_OPTION}>Department Manager (approver)</option>
                {deptRoles.map(r => (
                  <option key={r} value={r}>{humanizeRole(r)}</option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            </div>
          )}
          <p className="-mt-1 text-[11px] text-[#9CA3AF]">
            {role === MANAGER_OPTION
              ? 'Manager reviews approvals for this department.'
              : `Joins as ${humanizeRole(role)} — works on tasks in this role.`}
          </p>

          {err && (
            <div className="flex items-center gap-2 rounded-[9px] border border-red-100 bg-red-50 px-3 py-2 text-[12px] text-red-600">
              <AlertCircle size={13} /> {err}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !email.trim() || !dept}
            className="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-[#0D0D0D] text-[13px] font-semibold text-white transition hover:bg-[#1a1a1a] disabled:opacity-50"
          >
            {submitting ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
            {submitting ? 'Sending…' : 'Send invitation'}
          </button>
        </form>

        {done && (
          <div className="mt-3 flex items-start gap-2 rounded-[9px] border border-green-100 bg-green-50 px-3 py-2.5 text-[12px] text-green-700">
            <Check size={13} className="mt-0.5 shrink-0" /> {done}
          </div>
        )}

        {lastUrl && (
          <div className="mt-3 flex items-center gap-2 rounded-[9px] border border-[#E4E4E8] bg-[#FAFAFA] px-3 py-2">
            <code className="flex-1 truncate text-[11px] text-[#6B7280]">{lastUrl}</code>
            <button
              type="button"
              onClick={() => void copyLink(lastUrl)}
              className="shrink-0 rounded-lg bg-[#0D0D0D] px-3 py-1.5 text-[11px] font-semibold text-white"
            >
              Copy
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function TeamPage() {
  const { accessToken } = useAuthToken()
  const { workspaceAccess } = useAuthStore()

  const canManage = !workspaceAccess || workspaceAccess.is_full_access || can(workspaceAccess, 'team.invite')

  const [depts, setDepts] = useState<DeptOption[]>([])
  const [deptsLoading, setDeptsLoading] = useState(true)
  const [invites, setInvites] = useState<InvitationRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [flash, setFlash] = useState('')
  const [flashErr, setFlashErr] = useState('')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | DisplayStatus>('all')

  const [cancelling, setCancelling] = useState<string | null>(null)
  const [resending, setResending] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!accessToken || !canManage) { setLoading(false); return }
    setLoading(true); setError('')
    try {
      const [deptList, team] = await Promise.all([
        departmentsApi.list(accessToken),
        invitationsApi.list(accessToken),
      ])
      setDepts(deptList.map(d => ({
        id: d.id,
        name: d.name,
        // The director is the AI head of the department — a human can't take that
        // role (the "Department Manager" option covers the human-in-charge case).
        roles: Array.from(new Set(
          (d.employees ?? [])
            .map(e => e.role)
            .filter(r => r && !r.endsWith('_director')),
        )),
      })))
      setDeptsLoading(false)
      setInvites(team.invitations)
    } catch (e) {
      setError(apiErr(e, 'Could not load invitations.'))
    } finally {
      setLoading(false)
    }
  }, [accessToken, canManage])

  useEffect(() => { void load() }, [load])

  const showFlash = (msg: string) => { setFlash(msg); setTimeout(() => setFlash(''), 4000) }
  const showFlashErr = (msg: string) => { setFlashErr(msg); setTimeout(() => setFlashErr(''), 5000) }

  const copyLink = async (url: string) => {
    try { await navigator.clipboard.writeText(url); showFlash('Link copied.') }
    catch { showFlash(url) }
  }

  const handleCancel = async (id: string) => {
    if (!accessToken) return
    setCancelling(id)
    try {
      await invitationsApi.cancel(accessToken, id)
      setInvites(prev => prev.map(i => i.id === id ? { ...i, status: 'cancelled' } : i))
      showFlash('Invitation cancelled.')
    } catch (e) {
      showFlashErr(apiErr(e, 'Could not cancel.'))
    } finally {
      setCancelling(null)
    }
  }

  const handleResend = async (row: InvitationRow) => {
    if (!accessToken) return
    if (!isExpired(row)) {
      showFlashErr('Email already sent — you can only resend after this invitation expires (7 days).')
      return
    }
    setResending(row.id)
    try {
      const res = await invitationsApi.resend(accessToken, row.id)
      showFlash(res.email_sent ? `Resent to ${row.email}.` : 'Refreshed — copy the link.')
      void load()
    } catch (e) {
      showFlashErr(apiErr(e, 'Could not resend.'))
    } finally {
      setResending(null)
    }
  }

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return invites
      .filter(inv => {
        const ds = displayStatus(inv)
        if (statusFilter !== 'all' && ds !== statusFilter) return false
        if (!q) return true
        return inv.email.toLowerCase().includes(q) || (inv.department_name || '').toLowerCase().includes(q)
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }, [invites, search, statusFilter])

  if (!canManage) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-[#9CA3AF]">
        You don&apos;t have permission to manage invitations.
      </div>
    )
  }

  return (
    <div className="min-h-full bg-[#F8F8FA]">
      {/* Header */}
      <div className="border-b border-[#EBEBED] bg-white px-8 py-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#F4F4F5]">
              <Mail size={16} className="text-[#0D0D0D]" />
            </div>
            <div>
              <h1 className="text-[17px] font-extrabold tracking-[-0.3px] text-[#0D0D0D]">Invitations</h1>
              <p className="text-[12px] text-[#72727E]">Humans reviewing AI work before it reaches you</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 rounded-[10px] bg-[#0D0D0D] px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#1a1a1a]"
          >
            <UserPlus size={14} />
            Invite
          </button>
        </div>

        {/* Filters */}
        <div className="mt-4 flex items-center gap-2.5">
          <div className="relative flex-1 max-w-[320px]">
            <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search email or department…"
              className="w-full rounded-[9px] border border-[#E4E4E8] bg-white py-2 pl-8 pr-3 text-[12.5px] text-[#0D0D0D] outline-none placeholder:text-[#C4C4CC] focus:border-[#0D0D0D]"
            />
          </div>
          <div className="relative">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as 'all' | DisplayStatus)}
              className="appearance-none rounded-[9px] border border-[#E4E4E8] bg-white py-2 pl-3 pr-8 text-[12.5px] font-medium text-[#374151] outline-none focus:border-[#0D0D0D]"
            >
              {STATUS_FILTERS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          </div>
        </div>
      </div>

      <div className="px-8 py-6 space-y-4">
        {flash && (
          <div className="flex items-center gap-2 rounded-[10px] border border-green-100 bg-green-50 px-4 py-3 text-[13px] text-green-700">
            <Check size={14} /> {flash}
          </div>
        )}
        {flashErr && (
          <div className="flex items-center gap-2 rounded-[10px] border border-red-100 bg-red-50 px-4 py-3 text-[13px] text-red-600">
            <AlertCircle size={14} /> {flashErr}
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 rounded-[10px] border border-red-100 bg-red-50 px-4 py-3 text-[13px] text-red-600">
            <AlertCircle size={14} /> {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20 text-[13px] text-[#9CA3AF]">
            <Loader2 size={18} className="mr-2 animate-spin" /> Loading invitations…
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#DDDDE2] bg-white py-16">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F4F4F5]">
              <Mail size={22} className="text-[#C4C4CC]" />
            </div>
            <p className="text-[13.5px] font-semibold text-[#9CA3AF]">
              {invites.length === 0 ? 'No invitations yet' : 'No invitations match your filters'}
            </p>
            {invites.length === 0 && (
              <>
                <p className="mt-1 text-[12px] text-[#C4C4CC]">Click &ldquo;Invite&rdquo; to add the first one.</p>
                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className="mt-5 flex items-center gap-2 rounded-[10px] bg-[#0D0D0D] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#1a1a1a]"
                >
                  <UserPlus size={14} /> Invite
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-[12px] border border-[#EBEBED] bg-white">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F5F5F7]">
                  {['Email', 'Department', 'Role', 'Status', 'Sent', ''].map((h, i) => (
                    <th key={i} className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-[#9CA3AF]">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(inv => {
                  const ds = displayStatus(inv)
                  const canCancel = ds === 'pending' || ds === 'expired'
                  const canResend = ds === 'expired'
                  return (
                    <tr key={inv.id} className="border-b border-[#F5F5F7] last:border-0 hover:bg-[#FAFAFA]">
                      <td className="px-5 py-3.5 text-[13px] font-medium text-[#0D0D0D]">{inv.email}</td>
                      <td className="px-5 py-3.5 text-[12.5px] text-[#6B7280]">{inv.department_name || '—'}</td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-full bg-[#F4F4F5] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#374151]">
                          {inv.department_role
                            ? humanizeRole(inv.department_role)
                            : (inv.authority_type === 'head' ? 'Manager' : inv.role_name || '—')}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusPill status={ds} />
                      </td>
                      <td className="px-5 py-3.5 text-[12.5px] text-[#6B7280]">{formatDate(inv.created_at)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          {inv.invite_url && ds === 'pending' && (
                            <button
                              type="button"
                              title="Copy invite link"
                              onClick={() => void copyLink(inv.invite_url!)}
                              className="flex h-7 w-7 items-center justify-center rounded-[7px] text-[#9CA3AF] hover:bg-[#F0F0F2] hover:text-[#374151]"
                            >
                              <Link2 size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            title={canResend ? 'Resend invitation' : 'Can only resend after the invitation expires'}
                            disabled={!canResend || resending === inv.id}
                            onClick={() => void handleResend(inv)}
                            className={`flex h-7 w-7 items-center justify-center rounded-[7px] transition
                              ${canResend ? 'text-[#9CA3AF] hover:bg-[#F0F0F2] hover:text-[#374151]' : 'cursor-not-allowed text-[#E4E4E8]'}`}
                          >
                            {resending === inv.id
                              ? <Loader2 size={13} className="animate-spin" />
                              : <RefreshCw size={13} />}
                          </button>
                          <button
                            type="button"
                            title="Cancel invitation"
                            disabled={!canCancel || cancelling === inv.id}
                            onClick={() => void handleCancel(inv.id)}
                            className={`flex h-7 w-7 items-center justify-center rounded-[7px] transition
                              ${canCancel ? 'text-[#9CA3AF] hover:bg-red-50 hover:text-red-500' : 'cursor-not-allowed text-[#E4E4E8]'}`}
                          >
                            {cancelling === inv.id
                              ? <Loader2 size={13} className="animate-spin" />
                              : <X size={13} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && accessToken && (
        <InviteModal
          depts={depts}
          deptsLoading={deptsLoading}
          token={accessToken}
          onClose={() => setShowModal(false)}
          onSuccess={() => void load()}
        />
      )}
    </div>
  )
}
