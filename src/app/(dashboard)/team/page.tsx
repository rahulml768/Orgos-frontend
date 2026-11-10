'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Mail, UserPlus, Link2, RefreshCw, X, Check,
  AlertCircle, Loader2, ChevronDown,
} from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { can } from '@/lib/auth/permissions'
import { departmentsApi } from '@/lib/api/departments.api'
import { invitationsApi, type InvitationRow } from '@/lib/api/invitations.api'
import { scrollPage } from '@/components/layout/responsive'
import { PageListToolbar } from '@/components/layout/PageListToolbar'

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

// ── Invite modal ──────────────────────────────────────────────────────────────

interface DeptOption { id: string; name: string; roles: string[] }

interface InviteModalProps {
  depts: DeptOption[]
  deptsLoading: boolean
  onClose: () => void
  onSuccess: () => void
  token: string
}

function humanizeRole(role: string): string {
  return role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

/** Standing in the workspace, said the way the team says it. */
const ROLE_CHOICES = [
  { value: 'admin', label: 'Admin', hint: 'Full access, including approvals' },
  { value: 'manager', label: 'PM', hint: 'Runs a department and approves its work' },
  { value: 'member', label: 'Executive', hint: 'Does the work; does not approve' },
] as const
type RoleChoice = (typeof ROLE_CHOICES)[number]['value']

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function roleLabel(roleName?: string, authority?: string): string {
  if (roleName === 'owner') return 'Owner'
  if (roleName === 'admin') return 'Admin'
  if (roleName === 'manager') return 'PM'
  if (roleName === 'member') return 'Executive'
  return authority === 'head' ? 'PM' : 'Executive'
}

function InviteModal({ depts, deptsLoading, onClose, onSuccess, token }: InviteModalProps) {
  const [emails, setEmails] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const [role, setRole] = useState<RoleChoice>('member')
  const [dept, setDept] = useState('')
  const [deptRole, setDeptRole] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState('')
  const [links, setLinks] = useState<string[]>([])

  const deptRoles = depts.find(d => d.id === dept)?.roles ?? []

  const addDraft = (): string[] => {
    const parts = draft.split(/[\s,;]+/).map(s => s.trim().toLowerCase()).filter(Boolean)
    if (parts.length === 0) return emails
    const bad = parts.find(p => !EMAIL_RE.test(p))
    if (bad) { setErr(`"${bad}" is not an email address.`); return emails }
    setErr('')
    const next = [...new Set([...emails, ...parts])]
    setEmails(next)
    setDraft('')
    return next
  }

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    const list = addDraft()
    if (list.length === 0 || !dept) return
    setSubmitting(true)
    setErr('')
    setDone('')
    const failed: string[] = []
    const urls: string[] = []
    let sent = 0
    for (const email of list) {
      try {
        const res = await invitationsApi.create(token, {
          email,
          department_id: dept,
          role_name: role,
          authority_type: role === 'member' ? 'member' : 'head',
          department_role: role === 'member' && deptRole ? deptRole : null,
        })
        if (res.invite_url && !res.email_sent) urls.push(res.invite_url)
        sent += 1
      } catch (ex) {
        failed.push(`${email}: ${apiErr(ex, 'could not be invited')}`)
      }
    }
    if (sent > 0) onSuccess()
    setLinks(urls)
    setEmails(list.filter(m => failed.some(f => f.startsWith(`${m}:`))))
    setDone(sent > 0 ? `${sent} ${sent === 1 ? 'invitation' : 'invitations'} sent.` : '')
    setErr(failed.join('\n'))
    setSubmitting(false)
  }

  const copy = async (url: string) => {
    try { await navigator.clipboard.writeText(url); setDone('Link copied!') } catch { setDone(url) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4 backdrop-blur-[2px]" onClick={onClose}>
      <div className="w-full max-w-[460px] overflow-hidden rounded-[18px] border border-[#EBEBED] bg-white shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between bg-[#FBF8FF] px-6 pb-4 pt-5">
          <div>
            <h2 className="text-[17px] font-bold text-[#0D0D0D]">Send Invitation</h2>
            <p className="mt-0.5 text-[12.5px] text-[#72727E]">Invite one or more teammates to join your workspace.</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-white"><X size={16} /></button>
        </div>

        <form onSubmit={e => void send(e)} className="space-y-4 px-6 pb-6 pt-4">
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[#3F3F46]" htmlFor="invite-emails">Email addresses</label>
            <div className="flex flex-wrap gap-1.5 rounded-[12px] border border-[#E4E4E8] bg-[#FAFAFF] px-2.5 py-2 focus-within:border-[#5B3DF5]">
              {emails.map(m => (
                <span key={m} className="inline-flex items-center gap-1 rounded-full bg-[#F1EDFF] px-2.5 py-0.5 text-[12px] font-medium text-[#5B3DF5]">
                  {m}
                  <button type="button" aria-label={`Remove ${m}`} onClick={() => setEmails(emails.filter(x => x !== m))}><X size={11} /></button>
                </span>
              ))}
              <input
                id="invite-emails"
                value={draft}
                onChange={e => setDraft(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addDraft() } }}
                onBlur={() => { if (draft.trim()) addDraft() }}
                placeholder={emails.length === 0 ? 'contact@company.com' : ''}
                className="min-w-[160px] flex-1 bg-transparent px-1 py-1 text-[13px] outline-none placeholder:text-[#C4C4CC]"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#9CA3AF]">Press Enter after each email to add multiple.</p>
          </div>

          <div>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Role">
              {ROLE_CHOICES.map(r => (
                <button
                  key={r.value}
                  type="button"
                  role="radio"
                  aria-checked={role === r.value}
                  title={r.hint}
                  onClick={() => setRole(r.value)}
                  className={`rounded-[10px] border px-4 py-1.5 text-[13px] font-semibold transition ${
                    role === r.value ? 'border-[#5B3DF5] bg-[#F1EDFF] text-[#5B3DF5]' : 'border-[#E4E4E8] text-[#52525B] hover:border-[#CBBFF0]'}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11.5px] text-[#9CA3AF]">{ROLE_CHOICES.find(r => r.value === role)?.hint}</p>
          </div>

          <div className="relative">
            <select
              aria-label="Department"
              value={dept}
              onChange={e => { setDept(e.target.value); setDeptRole('') }}
              disabled={deptsLoading}
              className="w-full appearance-none rounded-[12px] border border-[#E4E4E8] px-3.5 py-3 text-[13px] outline-none focus:border-[#5B3DF5] disabled:text-[#9CA3AF]"
            >
              <option value="">{deptsLoading ? 'Loading departments…' : 'Departments'}</option>
              {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          </div>

          {role === 'member' && deptRoles.length > 0 && (
            <div className="relative">
              <select
                aria-label="Job in the department"
                value={deptRole}
                onChange={e => setDeptRole(e.target.value)}
                className="w-full appearance-none rounded-[12px] border border-[#E4E4E8] px-3.5 py-3 text-[13px] outline-none focus:border-[#5B3DF5]"
              >
                <option value="">Job in the department (optional)</option>
                {deptRoles.map(r => <option key={r} value={r}>{humanizeRole(r)}</option>)}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            </div>
          )}

          <p className="rounded-[10px] bg-[#FFF9E6] px-3.5 py-2.5 text-[12px] text-[#B45309]">
            {dept
              ? `They will see only ${depts.find(d => d.id === dept)?.name ?? 'this department'}. Invited as: ${ROLE_CHOICES.find(r => r.value === role)?.label}.`
              : 'Pick the department they will work in - it is the only one they will see.'}
          </p>

          {err && (
            <div className="flex items-start gap-2 whitespace-pre-line rounded-[9px] border border-red-100 bg-red-50 px-3 py-2 text-[12px] text-red-600" role="alert">
              <AlertCircle size={13} className="mt-0.5 shrink-0" /> {err}
            </div>
          )}
          {done && (
            <div className="flex items-start gap-2 rounded-[9px] border border-green-100 bg-green-50 px-3 py-2.5 text-[12px] text-green-700">
              <Check size={13} className="mt-0.5 shrink-0" /> {done}
            </div>
          )}
          {links.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11.5px] text-[#72727E]">Email is not set up. Share these links yourself:</p>
              {links.map(u => (
                <div key={u} className="flex items-center gap-2 rounded-[9px] border border-[#E4E4E8] bg-[#FAFAFA] px-3 py-2">
                  <code className="flex-1 truncate text-[11px] text-[#6B7280]">{u}</code>
                  <button type="button" onClick={() => void copy(u)} className="shrink-0 rounded-lg bg-[#0D0D0D] px-3 py-1.5 text-[11px] font-semibold text-white">Copy</button>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 rounded-[12px] border border-[#E4E4E8] py-3 text-[13px] font-semibold text-[#52525B] hover:bg-[#F4F4F5]">Cancel</button>
            <button type="submit" disabled={submitting || (emails.length === 0 && !draft.trim()) || !dept}
              className="flex flex-[1.4] items-center justify-center gap-2 rounded-[12px] bg-[#5B3DF5] py-3 text-[13px] font-semibold text-white transition hover:bg-[#4B30D8] disabled:opacity-50">
              {submitting ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
              {submitting ? 'Sending…' : 'Send Invitation'}
            </button>
          </div>
        </form>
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
        // The director is the AI head of the department - a human can't take that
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
