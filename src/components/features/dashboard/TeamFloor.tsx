'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Check, Plug, Plus } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { useOpenEmployeeChat } from '@/hooks/useOpenEmployeeChat'
import type { DepartmentOverview, DepartmentEmployeeRow } from '@/lib/api/departments.api'
import type { WeekData } from '@/lib/api/dashboard.api'
import { AgentFace, EmptyNote, Panel, Segmented, SkeletonRows, prettyRole, toolName } from './parts'

const RANK: Record<string, number> = { director: 0, manager: 1, specialist: 2 }
const same = (a?: string | null, b?: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase()
// "[Marketing] Create a keyword map" reads as "Create a keyword map" inside the Marketing tab.
const plain = (title: string) => title.replace(/^\s*\[[^\]]+\]\s*/, '').trim()
const mine = (emp: DepartmentEmployeeRow, team: string) =>
  (r: { who: string; team: string | null }) => same(r.who, emp.name) && (!r.team || same(r.team, team))

type Live = WeekData['working'][number]
type Worked = WeekData['worked'][number]

// What the card says under the role: running now beats what was handed back, which beats idle.
function Status({ live, worked }: { live?: Live; worked?: Worked }) {
  if (live) {
    const what = live.title ? plain(live.title) : ''
    return (
      <span title={what || live.doing} className="mt-1.5 block truncate text-[12px] font-medium text-[#15803D]">
        {what ? `Working on: ${what}` : `Working now · ${live.doing}`}
      </span>
    )
  }
  if (worked) {
    return (
      <span title={plain(worked.last)} className="mt-1.5 flex min-w-0 items-center gap-1 text-[12px] text-[var(--orgos-text-secondary)]">
        <Check size={12} className="shrink-0 text-[#15803D]" aria-hidden="true" />
        <span className="truncate">Worked on: {plain(worked.last)}</span>
      </span>
    )
  }
  return <span className="mt-1.5 block text-[12px] text-[var(--orgos-text-muted)]">Ready for work</span>
}

// One AI employee: face, role, what they are on or last handed back - opens a chat with them.
function PersonCard({ emp, live, worked, onOpen }: { emp: DepartmentEmployeeRow; live?: Live; worked?: Worked; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen}
      className={`group flex min-w-0 items-start gap-3 rounded-xl border bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-[#cfc3f7] hover:shadow-soft ${live ? 'border-[#bfe5cc]' : 'border-[var(--orgos-border)]'}`}>
      <AgentFace slug={emp.avatar} name={emp.name} size={38} live={!!live} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[13.5px] font-bold text-[var(--orgos-text)]">{emp.name}</span>
          {emp.node_type === 'director' && <span className="rounded bg-[#f1edff] px-1.5 text-[10px] font-bold uppercase tracking-wide text-[#5B3DF5]">Lead</span>}
          {worked && worked.count > 0 && (
            <span title={`${worked.count} piece${worked.count === 1 ? '' : 's'} of work handed back this week`}
              className="ml-auto shrink-0 rounded-full bg-[#ecf7f0] px-2 py-0.5 text-[10.5px] font-bold tabular-nums text-[#15803D]">
              {worked.count} done
            </span>
          )}
        </span>
        <span className="block truncate text-[12px] text-[var(--orgos-text-muted)]">{prettyRole(emp.role)}</span>
        <Status live={live} worked={worked} />
      </span>
    </button>
  )
}

// Every team as a tab, every person on it with what they are doing now or handed back this week.
export function TeamFloor({ teams, working, worked, loading }: {
  teams: DepartmentOverview[]
  working: WeekData['working']
  worked: WeekData['worked']
  loading: boolean
}) {
  const openChat = useOpenEmployeeChat()
  const [picked, setPicked] = useState<string | null>(null)
  const team = teams.find(t => t.id === picked) ?? teams[0]
  const people = useMemo(() => (team?.employees ?? []).filter(e => e.is_active)
    .sort((a, b) => (RANK[a.node_type ?? ''] ?? 3) - (RANK[b.node_type ?? ''] ?? 3)), [team])
  const rows = useMemo(() => people.map(p => ({
    emp: p,
    live: team ? working.find(mine(p, team.name)) : undefined,
    worked: team ? worked.find(mine(p, team.name)) : undefined,
  })), [people, team, working, worked])
  const busy = rows.filter(r => r.live).length
  const doneCount = rows.reduce((n, r) => n + (r.worked?.count ?? 0), 0)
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
              {busy > 0
                ? <><b className="font-semibold text-[#15803D]">{busy}</b> working now · </>
                : null}
              <b className="font-semibold text-[var(--orgos-text-secondary)]">{doneCount}</b> done this week · {people.length - busy} ready
            </span>
          </div>
          {toConnect.length > 0 && (
            <Link href={ROUTES.INTEGRATIONS} className="mb-3 flex items-center gap-2 rounded-xl bg-[#fff7ed] px-3 py-2 text-[12px] text-[#9A3412] hover:bg-[#ffedd5]">
              <Plug size={13} aria-hidden="true" />
              {team.name} needs {toConnect.map(t => toolName(t.provider)).join(', ')} connected to publish.
            </Link>
          )}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map(r => <PersonCard key={r.emp.id} emp={r.emp} live={r.live} worked={r.worked} onOpen={() => void openChat(r.emp.id)} />)}
          </div>
        </>
      )}
    </Panel>
  )
}
