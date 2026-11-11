'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useOpenEmployeeChat } from '@/hooks/useOpenEmployeeChat'
import { departmentsApi } from '@/lib/api/departments.api'
import { teamLead } from '@/lib/team-lead'
import { ROUTES } from '@/lib/constants'

// For someone without Alex: their department, and a way to brief its lead.
export function TeamLeadBar({ deptNames, waiting }: { deptNames: string[]; waiting: number }) {
  const { getToken } = useAuthToken()
  const openChat = useOpenEmployeeChat()
  const [opening, setOpening] = useState(false)
  const [error, setError] = useState('')
  const dept = deptNames[0] ?? 'your department'

  const brief = async () => {
    setOpening(true)
    setError('')
    try {
      const token = await getToken()
      const lead = token ? teamLead((await departmentsApi.list(token))[0]) : null
      if (!lead) { setError('Your department has no team members yet.'); return }
      await openChat(lead.id)
    } catch {
      setError('Could not open the team chat. Try again.')
    } finally {
      setOpening(false)
    }
  }

  return (
    <section className="mb-4 rounded-3xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-5 shadow-soft">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--orgos-text-muted)]">Your department</p>
      <h1 className="mt-1 font-heading text-[26px] tracking-[-0.02em] text-[var(--orgos-text)]">{deptNames.join(' · ') || 'Team workspace'}</h1>
      <p className="mt-2 text-[13.5px] text-[var(--orgos-text-secondary)]">
        {waiting > 0 ? `${waiting} approval${waiting === 1 ? '' : 's'} waiting in ${dept}.` : `Nothing urgent in ${dept} - Work has everything in flight.`}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={opening} onClick={() => void brief()} className="rounded-xl bg-[#5B3DF5] px-4 py-2 text-[12.5px] font-bold text-white hover:bg-[#4527D6] disabled:opacity-60">
          {opening ? 'Opening…' : `Brief your ${deptNames[0] ?? ''} team`.replace('  ', ' ')}
        </button>
        <Link href={`${ROUTES.WORK}?tab=active`} className="rounded-xl border border-[var(--orgos-border)] px-4 py-2 text-[12.5px] font-semibold text-[var(--orgos-text)] hover:bg-[#f5f2ec]">Open work</Link>
      </div>
      {error && <p className="mt-2 text-[12px] text-red-600">{error}</p>}
    </section>
  )
}
