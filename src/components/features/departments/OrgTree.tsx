'use client'

/**
 * Who reports to whom, drawn as a chart: Alex on top, the department's director under Alex,
 * the leads side by side beneath the director, and each lead's own people stacked under them.
 *
 * The departments page lists people as flat cards, which hides the one thing that makes the
 * team work - the order work travels in. Built from the same `parent_id` the backend routes
 * with, so the picture and the routing cannot disagree. One department at a time keeps the
 * chart as wide as one team, not the whole company.
 */

import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'

import type { DepartmentEmployeeRow, DepartmentOverview } from '@/lib/api/departments.api'
import { agentAvatar, alexAvatar, avatarFromSlug } from '@/lib/agentAvatars'
import { roleLabel } from '@/lib/team-lead'
import { RoleIcon } from '@/components/ui/RoleIcon'

type Person = DepartmentEmployeeRow

const LINE = 'bg-[#CFC7E3]'

function Face({ src, name, size }: { src?: string | null; name: string; size: number }) {
  const [failed, setFailed] = useState(false)
  const dims = { width: size, height: size, borderRadius: Math.round(size / 3) }
  if (src && !failed) {
    // eslint-disable-next-line @next/next/no-img-element -- small fixed avatar, versioned path
    return <img src={src} alt="" onError={() => setFailed(true)} className="shrink-0 object-cover" style={dims} />
  }
  return (
    <span className="flex shrink-0 items-center justify-center bg-[#EDE9FE] text-[12px] font-bold text-[#6D28D9]" style={dims}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  )
}

function Card({ name, role, src, size, lead, testId }: {
  name: string; role: string; src?: string | null; size: number; lead?: boolean; testId?: string
}) {
  return (
    <div
      data-testid={testId}
      className={`flex w-full flex-col items-center gap-0.5 rounded-[14px] border px-2 py-2.5 text-center ${
        lead ? 'border-[#D9D0F5] bg-[#F1EDFF]' : 'border-[#E7E2EF] bg-[#FAF8FF]'}`}
    >
      <Face src={src} name={name} size={size} />
      <p className="mt-1 max-w-full truncate text-[13px] font-bold text-[#0D0D0D]">{name}</p>
      <p className="line-clamp-2 text-[11px] leading-tight text-[#72727E]">{role}</p>
    </div>
  )
}

const faceOf = (p: Person) => avatarFromSlug(p.avatar) ?? agentAvatar(p.name, p.role)

/** The people directly under `parentId`, those who lead others first. */
function reportsOf(parentId: string, byParent: Map<string, Person[]>): Person[] {
  return [...(byParent.get(parentId) ?? [])]
    .sort((a, b) => (byParent.get(b.id)?.length ?? 0) - (byParent.get(a.id)?.length ?? 0))
}

/** Someone's own people as compact rows hanging off them. Goes deeper if the team ever does. */
function Stack({ person, byParent }: { person: Person; byParent: Map<string, Person[]> }) {
  const kids = reportsOf(person.id, byParent)
  if (kids.length === 0) return null
  return (
    <div className="relative mt-3 flex w-full flex-col gap-1.5 pl-[22px]">
      <span className={`absolute bottom-[22px] left-[10px] top-[-12px] w-[1.5px] ${LINE}`} />
      {kids.map(k => (
        <div key={k.id}>
          <div
            data-testid={`org-${k.id}`}
            className="relative flex items-center gap-2 rounded-xl border border-[#EFEAF8] bg-[#FAF8FF] px-2 py-1.5
              before:absolute before:left-[-12px] before:top-1/2 before:h-[1.5px] before:w-3 before:bg-[#CFC7E3]"
          >
            {/* Cartoon portraits stop at the leads; below them the channel or craft is the mark. */}
            <RoleIcon role={k.role} size={28} />
            <span className="min-w-0">
              <span className="block truncate text-[12.5px] font-bold leading-tight text-[#0D0D0D]">{k.name}</span>
              <span className="block truncate text-[10.5px] leading-tight text-[#72727E]">{roleLabel(k.role)}</span>
            </span>
          </div>
          <Stack person={k} byParent={byParent} />
        </div>
      ))}
    </div>
  )
}

function Chart({ dept }: { dept: DepartmentOverview }) {
  const { roots, byParent } = useMemo(() => {
    const people = (dept.employees ?? []).filter(e => e.is_active)
    const ids = new Set(people.map(p => p.id))
    const byParent = new Map<string, Person[]>()
    const roots: Person[] = []
    for (const p of people) {
      // Someone whose boss is not on the list (or who has none) sits at the top of the team.
      if (p.parent_id && ids.has(p.parent_id)) byParent.set(p.parent_id, [...(byParent.get(p.parent_id) ?? []), p])
      else roots.push(p)
    }
    roots.sort((a, b) => Number(b.node_type === 'director') - Number(a.node_type === 'director'))
    return { roots, byParent }
  }, [dept.employees])

  if (roots.length === 0) return <p className="py-6 text-center text-[12.5px] text-[#9CA3AF]">No one on this team yet.</p>
  const [top, ...rest] = roots
  // Anyone without a boss in the list reports to the director in the picture.
  const columns = [...reportsOf(top.id, byParent), ...rest]

  return (
    <div className="overflow-x-auto pb-2">
      <div className="mx-auto flex w-max min-w-full flex-col items-center">
        <div className="w-[170px]">
          <Card name="Alex" role="Chief of Staff" src={alexAvatar} size={52} lead testId="org-alex" />
        </div>
        <span className={`h-[18px] w-[1.5px] ${LINE}`} />
        <div className="w-[170px]">
          <Card name={top.name} role={roleLabel(top.role)} src={faceOf(top)} size={52} lead testId={`org-${top.id}`} />
        </div>
        {columns.length > 0 && <span className={`h-[18px] w-[1.5px] ${LINE}`} />}
        <div className="flex">
          {columns.map(col => (
            <div
              key={col.id}
              className="relative flex w-[200px] flex-col items-stretch px-2 pt-[18px]
                before:absolute before:left-0 before:right-0 before:top-0 before:h-[1.5px] before:bg-[#CFC7E3]
                first:before:left-1/2 last:before:right-1/2 only:before:hidden
                after:absolute after:left-1/2 after:top-0 after:h-[18px] after:w-[1.5px] after:bg-[#CFC7E3]"
            >
              <Card name={col.name} role={roleLabel(col.role)} src={faceOf(col)} size={44} lead={(byParent.get(col.id)?.length ?? 0) > 0} testId={`org-${col.id}`} />
              <Stack person={col} byParent={byParent} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function OrgTree({ departments }: { departments: DepartmentOverview[] }) {
  const [open, setOpen] = useState(true)
  const [picked, setPicked] = useState<string | null>(null)
  if (departments.length === 0) return null
  const current = departments.find(d => d.id === picked) ?? departments[0]
  return (
    <section className="mb-6 rounded-2xl border border-[#eceef2] bg-white p-5 shadow-soft" data-testid="org-tree" aria-label="Org chart">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="flex w-full items-center justify-between text-left">
        <span>
          <span className="block text-[14px] font-bold text-[#111318]">How your team is organised</span>
          <span className="block text-[12px] text-[#9aa0b3]">Alex hands work to each director, directors to their leads, leads to their people.</span>
        </span>
        <ChevronDown size={16} className={`shrink-0 text-[#9CA3AF] transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-4">
          {departments.length > 1 && (
            <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Department">
              {departments.map(d => (
                <button
                  key={d.id} type="button" role="tab" aria-selected={d.id === current.id}
                  onClick={() => setPicked(d.id)}
                  className={`rounded-full px-3 py-1 text-[12px] font-semibold transition ${
                    d.id === current.id ? 'bg-[#0D0D0D] text-white' : 'bg-[#F4F4F5] text-[#52525B] hover:bg-[#E9E9EC]'}`}
                >
                  {d.name}
                </button>
              ))}
            </div>
          )}
          <Chart key={current.id} dept={current} />
        </div>
      )}
    </section>
  )
}
