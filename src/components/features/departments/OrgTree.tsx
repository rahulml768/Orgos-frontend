'use client'

/**
 * Who reports to whom: Alex on top, each department's director under Alex, then that
 * department's leads, and each lead's own people under the lead.
 *
 * The departments page lists people as flat cards, which hides the one thing that makes the
 * team work - the order work travels in. Built from the same `parent_id` the backend routes
 * with, so the picture and the routing cannot disagree. Indented rather than drawn as a wide
 * chart: a four-level tree has to stay readable on a phone.
 */

import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'

import type { DepartmentEmployeeRow, DepartmentOverview } from '@/lib/api/departments.api'
import { agentAvatar, alexAvatar, avatarFromSlug } from '@/lib/agentAvatars'
import { roleLabel } from '@/lib/team-lead'

type Person = DepartmentEmployeeRow

function Face({ src, name, size }: { src?: string | null; name: string; size: number }) {
  const [failed, setFailed] = useState(false)
  const dims = { width: size, height: size, borderRadius: Math.round(size / 3) }
  if (src && !failed) {
    // eslint-disable-next-line @next/next/no-img-element -- small fixed avatar, versioned path
    return <img src={src} alt="" onError={() => setFailed(true)} className="shrink-0 object-cover" style={dims} />
  }
  return (
    <span className="flex shrink-0 items-center justify-center bg-[#EDE9FE] text-[11px] font-bold text-[#6D28D9]" style={dims}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  )
}

/** The people directly under `parentId`, those who lead others first. */
function reportsOf(parentId: string, byParent: Map<string, Person[]>): Person[] {
  const own = byParent.get(parentId) ?? []
  return [...own].sort((a, b) => (byParent.get(b.id)?.length ?? 0) - (byParent.get(a.id)?.length ?? 0))
}

function Node({ person, byParent, depth }: { person: Person; byParent: Map<string, Person[]>; depth: number }) {
  const kids = reportsOf(person.id, byParent)
  const [open, setOpen] = useState(true)
  const leads = kids.length > 0
  return (
    <li className="relative" data-testid={`org-${person.id}`}>
      <div className="flex items-center gap-2.5 py-1.5">
        <Face src={avatarFromSlug(person.avatar) ?? agentAvatar(person.name, person.role)} name={person.name} size={depth === 0 ? 38 : 32} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-[#0D0D0D]">{person.name}</p>
          <p className="truncate text-[11.5px] text-[#72727E]">
            {roleLabel(person.role)}
            {leads && ` · leads ${kids.length}`}
          </p>
        </div>
        {leads && (
          <button
            type="button"
            aria-label={open ? `Hide ${person.name}'s team` : `Show ${person.name}'s team`}
            aria-expanded={open}
            onClick={() => setOpen(o => !o)}
            className="rounded-md p-1 text-[#9CA3AF] hover:bg-[#F4F4F5]"
          >
            <ChevronDown size={14} className={`transition ${open ? '' : '-rotate-90'}`} />
          </button>
        )}
      </div>
      {leads && open && (
        <ul className="ml-[15px] border-l-[1.5px] border-[#E7E2EF] pl-4">
          {kids.map(kid => <Node key={kid.id} person={kid} byParent={byParent} depth={depth + 1} />)}
        </ul>
      )}
    </li>
  )
}

function Department({ dept }: { dept: DepartmentOverview }) {
  const { roots, byParent } = useMemo(() => {
    const people = (dept.employees ?? []).filter(e => e.is_active)
    const ids = new Set(people.map(p => p.id))
    const byParent = new Map<string, Person[]>()
    const roots: Person[] = []
    for (const p of people) {
      // Someone whose boss is not on the list (or who has none) sits at the top of the team.
      if (p.parent_id && ids.has(p.parent_id)) {
        byParent.set(p.parent_id, [...(byParent.get(p.parent_id) ?? []), p])
      } else {
        roots.push(p)
      }
    }
    roots.sort((a, b) => Number(b.node_type === 'director') - Number(a.node_type === 'director'))
    return { roots, byParent }
  }, [dept.employees])

  if (roots.length === 0) return null
  return (
    <li className="relative">
      <p className="pt-2 text-[10px] font-bold uppercase tracking-wide text-[#9CA3AF]">{dept.name}</p>
      <ul className="ml-[15px] border-l-[1.5px] border-[#E7E2EF] pl-4">
        {roots.map(p => <Node key={p.id} person={p} byParent={byParent} depth={1} />)}
      </ul>
    </li>
  )
}

export function OrgTree({ departments }: { departments: DepartmentOverview[] }) {
  const [open, setOpen] = useState(true)
  if (departments.length === 0) return null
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
        <div className="mt-3">
          <div className="flex items-center gap-2.5 py-1.5">
            <Face src={alexAvatar} name="Alex" size={42} />
            <div>
              <p className="text-[13.5px] font-bold text-[#0D0D0D]">Alex</p>
              <p className="text-[11.5px] text-[#72727E]">Chief of Staff · you brief Alex</p>
            </div>
          </div>
          <ul className="ml-[18px] border-l-[1.5px] border-[#E7E2EF] pl-4">
            {departments.map(d => <Department key={d.id} dept={d} />)}
          </ul>
        </div>
      )}
    </section>
  )
}
