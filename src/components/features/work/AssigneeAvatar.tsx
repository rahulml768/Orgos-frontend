'use client'

import { ALL_ROSTERS, avatarUrl } from '@/app/(marketing)/_components/agentRoster'

/** The seat a name belongs to, preferring the department the work is in (first names repeat across teams). */
function seatFor(name: string, department?: string) {
  const wanted = name.trim().toLowerCase()
  if (!wanted) return null
  const teams = [...ALL_ROSTERS].sort((a, b) =>
    Number(b.dept === department) - Number(a.dept === department))
  for (const team of teams) {
    const hit = team.agents.find(a => a.name.toLowerCase() === wanted)
    if (hit) return hit
  }
  return null
}

/** Who has the work: their portrait when they are one of the team, initials when they are not. */
export function AssigneeAvatar({ name, department, size = 28 }: { name?: string; department?: string; size?: number }) {
  if (!name) return null
  const seat = seatFor(name, department)
  const style = { width: size, height: size }
  if (seat) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- small fixed portrait from the roster
      <img src={avatarUrl(seat.slug)} alt="" title={name} style={style}
        className="shrink-0 rounded-full border border-white bg-[#F1EDFF] object-cover shadow-sm" />
    )
  }
  const initials = name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
  return (
    <span title={name} style={style}
      className="grid shrink-0 place-items-center rounded-full bg-[#EFEAF8] text-[10px] font-bold text-[#4527D6]">
      {initials}
    </span>
  )
}
