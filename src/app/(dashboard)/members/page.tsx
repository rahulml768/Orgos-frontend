'use client'

/**
 * Team: everyone who works in the workspace - the people, and the AI employees of every
 * department - in one table. The header and the column titles stay put while the rows scroll.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2, Search, UserPlus, UsersRound } from 'lucide-react'

import { useAuthToken } from '@/hooks/useAuthToken'
import { teamApi, type TeamMember } from '@/lib/api/team.api'
import { departmentsApi } from '@/lib/api/departments.api'
import { InviteModal, deptOptions, type DeptOption } from '@/components/features/team/InviteModal'
import { agentAvatar, avatarFromSlug } from '@/lib/agentAvatars'
import { UserAvatar } from '@/components/ui/UserAvatar'

const ROLE_STYLE: Record<string, string> = {
  Owner: 'bg-[#FEF3C7] text-[#92400E]',
  Admin: 'bg-[#ECFDF3] text-[#027A48]',
  PM: 'bg-[#EEF2FF] text-[#4338CA]',
  Executive: 'bg-[#F4F4F5] text-[#3F3F46]',
  'AI Agent': 'bg-[#F1EDFF] text-[#5B3DF5]',
}

/** One row of the table: a person or an AI employee. */
interface Row {
  id: string
  name: string
  email: string | null
  roleLabel: string
  /** The AI employee's job, e.g. "Content Writer". */
  job?: string
  face?: string | null
  departments: { id: string | null; name: string; title: string }[]
  joined: string | null
  active: boolean
  isYou: boolean
  ai: boolean
}

function initialsOf(name: string): string {
  const parts = name.replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || 'U'
}

function joinedOn(iso: string | null) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function humanize(role: string) {
  return role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function fromPerson(m: TeamMember): Row {
  return {
    id: m.id, name: m.name, email: m.email, roleLabel: m.role_label, departments: m.departments,
    joined: m.joined_at, active: m.status === 'active', isYou: m.is_you, ai: false,
  }
}

export default function MembersPage() {
  const { getToken, accessToken } = useAuthToken()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('all')
  const [dept, setDept] = useState('all')
  const [invite, setInvite] = useState(false)
  const [options, setOptions] = useState<DeptOption[]>([])

  const load = useCallback(async () => {
    try {
      const token = await getToken()
      if (!token) return
      const [people, departments] = await Promise.all([
        teamApi.members(token),
        departmentsApi.list(token).catch(() => []),
      ])
      const agents: Row[] = departments.flatMap(d =>
        (d.employees ?? []).filter(e => e.is_active).map(e => ({
          id: `agent-${e.id}`,
          name: e.name,
          email: null,
          roleLabel: 'AI Agent',
          job: humanize(e.role),
          face: avatarFromSlug(e.avatar) ?? agentAvatar(e.name, e.role),
          departments: [{ id: d.id, name: d.name, title: humanize(e.role) }],
          joined: null,
          active: true,
          isYou: false,
          ai: true,
        })))
      setRows([...people.map(fromPerson), ...agents])
      setOptions(deptOptions(departments))
      setError('')
    } catch {
      setError('Could not load your team. You may not have access to it.')
    }
  }, [getToken])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a fetch on mount and on sign-in
    void load()
  }, [load, accessToken])

  const departmentNames = useMemo(
    () => [...new Set((rows ?? []).flatMap(m => m.departments.map(d => d.name)))].sort(),
    [rows],
  )
  const roles = useMemo(() => [...new Set((rows ?? []).map(m => m.roleLabel))], [rows])

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (rows ?? []).filter(m =>
      (role === 'all' || m.roleLabel === role) &&
      (dept === 'all' || m.departments.some(d => d.name === dept)) &&
      (!q || `${m.name} ${m.email ?? ''} ${m.job ?? ''}`.toLowerCase().includes(q)))
  }, [rows, search, role, dept])

  const select = 'rounded-xl border border-[#E7E2EF] bg-white px-3 py-2 text-[12.5px] font-medium text-[#3F3F46] outline-none focus:border-[#5B3DF5]'

  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden bg-[var(--orgos-canvas)]">
      {/* Fixed: title, search, filters. */}
      <div className="shrink-0 border-b border-[#E9EDF3] px-4 pb-4 pt-5 sm:px-6 lg:px-8">
        <div className="flex w-full flex-wrap items-center gap-3">
          <h1 className="mr-2 text-2xl font-semibold text-gray-900">Team</h1>
          <label className="flex min-w-[220px] items-center gap-2 rounded-xl border border-[#E7E2EF] bg-white px-3 py-2">
            <Search size={14} className="text-[#9CA3AF]" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search team members…"
              aria-label="Search team members"
              className="w-full bg-transparent text-[13px] outline-none placeholder:text-[#C4C4CC]"
            />
          </label>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <select aria-label="Filter by role" value={role} onChange={e => setRole(e.target.value)} className={select}>
              <option value="all">All Roles</option>
              {roles.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
            <select aria-label="Filter by department" value={dept} onChange={e => setDept(e.target.value)} className={select}>
              <option value="all">All Departments</option>
              {departmentNames.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <button type="button" onClick={() => setInvite(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B3DF5] px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[#4B30D8]">
              Invite Team Members <UserPlus size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Only the rows scroll; the column titles stay at the top of this box. */}
      <div className="scrollbar-none min-h-0 flex-1 overflow-auto px-4 pb-5 sm:px-6 lg:px-8">
        <div className="w-full pt-5">
          {error ? (
            <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] text-red-600" role="alert">{error}</p>
          ) : rows === null ? (
            <div className="flex items-center gap-2 py-16 text-sm text-gray-400"><Loader2 size={16} className="animate-spin" /> Loading team…</div>
          ) : shown.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#DDDDE2] bg-white py-16 text-center">
              <UsersRound size={26} className="text-[#C4C4CC]" />
              <p className="mt-3 text-[13.5px] font-semibold text-[#72727E]">{rows.length === 0 ? 'No team members yet' : 'No one matches your filters'}</p>
            </div>
          ) : (
            <div className="overflow-clip rounded-2xl border border-[#E7E2EF] bg-white">
              <table className="w-full min-w-[760px] border-separate border-spacing-0">
                <thead>
                  <tr>
                    {['Full Name', 'Email', 'Role', 'Departments', 'Joined', 'Status'].map(h => (
                      <th key={h} className="sticky top-0 z-10 bg-[#EEF3FF] px-5 py-3.5 text-left text-[12.5px] font-bold text-[#1D1A2B]">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.map(m => (
                    <tr key={m.id} className="hover:bg-[#FAF8FF]">
                      <td className="border-t border-[#F1EEF7] px-5 py-3.5">
                        <span className="flex items-center gap-3">
                          {m.face
                            // eslint-disable-next-line @next/next/no-img-element -- small fixed avatar
                            ? <img src={m.face} alt="" className="h-[30px] w-[30px] shrink-0 rounded-full object-cover" />
                            : <UserAvatar initials={initialsOf(m.name)} size={30} />}
                          <span className="text-[13px] font-semibold text-[#1D1A2B]">
                            {m.name}{m.isYou && <span className="ml-1.5 text-[11px] font-medium text-[#9CA3AF]">(you)</span>}
                          </span>
                        </span>
                      </td>
                      <td className="border-t border-[#F1EEF7] px-5 py-3.5 text-[13px] text-[#52525B]">{m.email || '-'}</td>
                      <td className="border-t border-[#F1EEF7] px-5 py-3.5">
                        <span className={`rounded-md px-2.5 py-1 text-[11.5px] font-bold ${ROLE_STYLE[m.roleLabel] ?? ROLE_STYLE.Executive}`}>{m.roleLabel}</span>
                        {m.job && <span className="ml-2 text-[12px] text-[#72727E]">{m.job}</span>}
                      </td>
                      <td className="border-t border-[#F1EEF7] px-5 py-3.5">
                        {m.departments.length === 0 ? (
                          <span className="text-[12.5px] text-[#9CA3AF]">{m.roleLabel === 'Executive' || m.roleLabel === 'PM' ? '-' : 'All departments'}</span>
                        ) : (
                          <span className="flex flex-wrap gap-1.5">
                            {m.departments.map(d => (
                              <span key={`${d.id}`} className="rounded-md bg-[#EEF2FF] px-2.5 py-1 text-[11.5px] font-semibold text-[#4338CA]" title={d.title}>
                                {d.name}{!m.ai && d.title ? ` · ${d.title}` : ''}
                              </span>
                            ))}
                          </span>
                        )}
                      </td>
                      <td className="border-t border-[#F1EEF7] px-5 py-3.5 text-[13px] text-[#52525B]">{m.ai ? '-' : joinedOn(m.joined)}</td>
                      <td className="border-t border-[#F1EEF7] px-5 py-3.5">
                        <span className={`rounded-md px-2.5 py-1 text-[11.5px] font-bold ${m.active ? 'bg-[#ECFDF3] text-[#027A48]' : 'bg-[#FFF9E6] text-[#B45309]'}`}>
                          {m.active ? 'Active' : 'Invited'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {invite && accessToken && (
        <InviteModal
          depts={options}
          deptsLoading={false}
          token={accessToken}
          onClose={() => setInvite(false)}
          onSuccess={() => void load()}
        />
      )}
    </div>
  )
}
