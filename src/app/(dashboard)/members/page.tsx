'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Loader2, Search, UserPlus, UsersRound } from 'lucide-react'

import { useAuthToken } from '@/hooks/useAuthToken'
import { teamApi, type TeamMember } from '@/lib/api/team.api'
import { ROUTES } from '@/lib/constants'
import { scrollPage } from '@/components/layout/responsive'
import { UserAvatar } from '@/components/ui/UserAvatar'

const ROLE_STYLE: Record<string, string> = {
  Owner: 'bg-[#FEF3C7] text-[#92400E]',
  Admin: 'bg-[#ECFDF3] text-[#027A48]',
  PM: 'bg-[#EEF2FF] text-[#4338CA]',
  Executive: 'bg-[#F4F4F5] text-[#3F3F46]',
}

function initialsOf(name: string): string {
  const parts = name.replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || 'U'
}

function joined(iso: string | null) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function MembersPage() {
  const { getToken, accessToken } = useAuthToken()
  const [members, setMembers] = useState<TeamMember[] | null>(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('all')
  const [dept, setDept] = useState('all')

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const token = await getToken()
        if (!token) return
        const rows = await teamApi.members(token)
        if (!cancelled) { setMembers(rows); setError('') }
      } catch {
        if (!cancelled) setError('Could not load your team. You may not have access to it.')
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken])

  const departments = useMemo(
    () => [...new Set((members ?? []).flatMap(m => m.departments.map(d => d.name)))].sort(),
    [members],
  )
  const roles = useMemo(() => [...new Set((members ?? []).map(m => m.role_label))], [members])

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (members ?? []).filter(m =>
      (role === 'all' || m.role_label === role) &&
      (dept === 'all' || m.departments.some(d => d.name === dept)) &&
      (!q || `${m.name} ${m.email ?? ''}`.toLowerCase().includes(q)))
  }, [members, search, role, dept])

  const select = 'rounded-xl border border-[#E7E2EF] bg-white px-3 py-2 text-[12.5px] font-medium text-[#3F3F46] outline-none focus:border-[#5B3DF5]'

  return (
    <div className={scrollPage}>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-5 flex flex-wrap items-center gap-3">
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
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <Link href={ROUTES.TEAM}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B3DF5] px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[#4B30D8]">
              Invite Team Members <UserPlus size={14} />
            </Link>
          </div>
        </div>

        {error ? (
          <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] text-red-600" role="alert">{error}</p>
        ) : members === null ? (
          <div className="flex items-center gap-2 py-16 text-sm text-gray-400"><Loader2 size={16} className="animate-spin" /> Loading team…</div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#DDDDE2] bg-white py-16 text-center">
            <UsersRound size={26} className="text-[#C4C4CC]" />
            <p className="mt-3 text-[13.5px] font-semibold text-[#72727E]">{members.length === 0 ? 'No team members yet' : 'No one matches your filters'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#E7E2EF] bg-white">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr className="bg-[#EEF3FF]">
                  {['Full Name', 'Email', 'Role', 'Departments', 'Joined', 'Status'].map(h => (
                    <th key={h} className="px-5 py-3.5 text-left text-[12.5px] font-bold text-[#1D1A2B]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(m => (
                  <tr key={m.id} className="border-t border-[#F1EEF7] hover:bg-[#FAF8FF]">
                    <td className="px-5 py-3.5">
                      <span className="flex items-center gap-3">
                        <UserAvatar initials={initialsOf(m.name)} size={30} />
                        <span className="text-[13px] font-semibold text-[#1D1A2B]">
                          {m.name}{m.is_you && <span className="ml-1.5 text-[11px] font-medium text-[#9CA3AF]">(you)</span>}
                        </span>
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-[#52525B]">{m.email || '-'}</td>
                    <td className="px-5 py-3.5">
                      <span className={`rounded-md px-2.5 py-1 text-[11.5px] font-bold ${ROLE_STYLE[m.role_label] ?? ROLE_STYLE.Executive}`}>{m.role_label}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      {m.departments.length === 0 ? (
                        <span className="text-[12.5px] text-[#9CA3AF]">{m.role_label === 'Executive' || m.role_label === 'PM' ? '-' : 'All departments'}</span>
                      ) : (
                        <span className="flex flex-wrap gap-1.5">
                          {m.departments.map(d => (
                            <span key={`${d.id}`} className="rounded-md bg-[#EEF2FF] px-2.5 py-1 text-[11.5px] font-semibold text-[#4338CA]" title={d.title}>
                              {d.name}{d.title ? ` · ${d.title}` : ''}
                            </span>
                          ))}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-[#52525B]">{joined(m.joined_at)}</td>
                    <td className="px-5 py-3.5">
                      <span className={`rounded-md px-2.5 py-1 text-[11.5px] font-bold ${m.status === 'active' ? 'bg-[#ECFDF3] text-[#027A48]' : 'bg-[#FFF9E6] text-[#B45309]'}`}>
                        {m.status === 'active' ? 'Active' : 'Invited'}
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
  )
}
