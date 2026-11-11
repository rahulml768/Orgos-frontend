'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Plug, Plus } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { useOpenEmployeeChat } from '@/hooks/useOpenEmployeeChat'
import type { DepartmentOverview, DepartmentEmployeeRow } from '@/lib/api/departments.api'
import type { WeekData } from '@/lib/api/dashboard.api'
import { AgentFace, EmptyNote, Panel, Segmented, SkeletonRows, prettyRole, toolName } from './parts'

const RANK: Record<string, number> = { director: 0, manager: 1, specialist: 2 }
const same = (a?: string | null, b?: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase()

// What this person is doing right now, from the week's live work.
function currentWork(emp: DepartmentEmployeeRow, team: string, working: WeekData['working']) {
  return working.find(w => same(w.who, emp.name) && (!w.team || same(w.team, team)))?.title ?? null
}

// One AI employee: face, role, and what they are on - opens a chat with them.
function PersonCard({ emp, work, onOpen }: { emp: DepartmentEmployeeRow; work: string | null; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen}
      className="group flex min-w-0 items-start gap-3 rounded-xl border border-[var(--orgos-border)] bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-[#cfc3f7] hover:shadow-soft">
      <AgentFace slug={emp.avatar} name={emp.name} size={38} live={!!work} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-1.5">
          <span className="truncate text-[13.5px] font-bold text-[var(--orgos-text)]">{emp.name}</span>
          {emp.node_type === 'director' && <span className="rounded bg-[#f1edff] px-1.5 text-[10px] font-bold uppercase tracking-wide text-[#5B3DF5]">Lead</span>}
        </span>
        <span className="block truncate text-[12px] text-[var(--orgos-text-muted)]">{prettyRole(emp.role)}</span>
        <span className={`mt-1.5 block truncate text-[12px] ${work ? 'font-medium text-[#15803D]' : 'text-[var(--orgos-text-muted)]'}`}>
          {work ? `Working on: ${work}` : 'Ready for work'}
        </span>
      </span>
    </button>
  )
}

// Every team as a tab, every person on it with what they are doing now.
export function TeamFloor({ teams, working, loading }: { teams: DepartmentOverview[]; working: WeekData['working']; loading: boolean }) {
  const openChat = useOpenEmployeeChat()
  const [picked, setPicked] = useState<string | null>(null)
  const team = teams.find(t => t.id === picked) ?? teams[0]
  const people = useMemo(() => (team?.employees ?? []).filter(e => e.is_active)
    .sort((a, b) => (RANK[a.node_type ?? ''] ?? 3) - (RANK[b.node_type ?? ''] ?? 3)), [team])
  const busy = team ? people.filter(p => currentWork(p, team.name, working)).length : 0
  const toConnect = (team?.tools ?? []).filter(t => t.required && !t.connected)

  return (
    <Panel title="Your teams" action={
      <Link href={ROUTES.DEPARTMENTS} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-semibold text-[#5B3DF5] hover:bg-[#f1edff]">
        <Plus size={13} aria-hidden="true" /> Add a team
      </Link>
    }>
      {loading ? <SkeletonRows rows={4} /> : !team ? (
        <EmptyNote title="No teams yet." hint={<Link href={ROUTES.DEPARTMENTS} className="font-semibold text-[#5B3DF5] hover:underline">Add your first team</Link>} />
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <Segmented label="Teams" value={team.id} onChange={setPicked}
              options={teams.map(t => ({ value: t.id, label: `${t.name} · ${t.employees.filter(e => e.is_active).length}` }))} />
            <span className="text-[12px] text-[var(--orgos-text-muted)]">
              <b className="font-semibold text-[#15803D]">{busy}</b> working now · {people.length - busy} ready
            </span>
          </div>
          {toConnect.length > 0 && (
            <Link href={ROUTES.INTEGRATIONS} className="mb-3 flex items-center gap-2 rounded-xl bg-[#fff7ed] px-3 py-2 text-[12px] text-[#9A3412] hover:bg-[#ffedd5]">
              <Plug size={13} aria-hidden="true" />
              {team.name} needs {toConnect.map(t => toolName(t.provider)).join(', ')} connected to publish.
            </Link>
          )}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {people.map(p => <PersonCard key={p.id} emp={p} work={currentWork(p, team.name, working)} onOpen={() => void openChat(p.id)} />)}
          </div>
        </>
      )}
    </Panel>
  )
}
