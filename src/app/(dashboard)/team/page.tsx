'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Mail, UserPlus, Link2, RefreshCw, X, Check,
  AlertCircle, Loader2,
} from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { can } from '@/lib/auth/permissions'
import { departmentsApi } from '@/lib/api/departments.api'
import { invitationsApi, type InvitationRow } from '@/lib/api/invitations.api'
import { scrollPage } from '@/components/layout/responsive'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { InviteModal, deptOptions, humanizeRole, roleLabel, type DeptOption } from '@/components/features/team/InviteModal'

function apiErr(e: unknown, fallback: string) {
  const data = (e as { response?: { data?: { message?: string } } })?.response?.data
  return data?.message || fallback
}

function isExpired(row: InvitationRow) {
  if (!row.expires_at) return false
  return new Date(row.expires_at) < new Date()
}

function formatDate(iso?: string) {
  if (!iso) return '-'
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
      setDepts(deptOptions(deptList))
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
      showFlashErr('Email already sent - you can only resend after this invitation expires (7 days).')
      return
    }
    setResending(row.id)
    try {
      const res = await invitationsApi.resend(accessToken, row.id)
      showFlash(res.email_sent ? `Resent to ${row.email}.` : 'Refreshed - copy the link.')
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
    <div className={scrollPage}>
      {/* Header */}
      <div className="border-b border-[#EBEBED] bg-white px-4 py-4 sm:px-6 lg:px-8 lg:py-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#F4F4F5]">
              <Mail size={16} className="text-[#0D0D0D]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[17px] font-extrabold tracking-[-0.3px] text-[#0D0D0D]">Invitations</h1>
              <p className="text-[12px] text-[#72727E]">Humans reviewing AI work before it reaches you</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#0D0D0D] px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#1a1a1a] sm:w-auto"
          >
            <UserPlus size={14} />
            Invite
          </button>
        </div>

        {/* Filters */}
        <PageListToolbar
          className="mt-4"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search email or department…"
          filterValue={statusFilter}
          onFilterChange={v => setStatusFilter(v as 'all' | DisplayStatus)}
          filterOptions={STATUS_FILTERS}
          filterAriaLabel="Filter by status"
        />
      </div>

      <div className="space-y-4 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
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
                      <td className="px-5 py-3.5 text-[12.5px] text-[#6B7280]">{inv.department_name || '-'}</td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-semibold text-[#027A48]">
                          {roleLabel(inv.role_name, inv.authority_type)}
                        </span>
                        {inv.department_role && (
                          <span className="ml-1.5 text-[11.5px] text-[#72727E]">{humanizeRole(inv.department_role)}</span>
                        )}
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
