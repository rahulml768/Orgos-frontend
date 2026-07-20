/**
 * Map a live agent (from the departments API — which only gives us name + role) to one
 * of the portrait images already shipped in /public/agents. The marketing roster is the
 * source of truth for slug↔role↔name, so we build the lookup from it rather than keeping
 * a second copy in sync.
 *
 * Match order: role first (roles are unique across the roster — "Content Writer" →
 * blake), then name (Reese/Noa/Jordan repeat across departments, so name is the weaker
 * key). No match → null, and the caller falls back to initials. A company can rename its
 * agents, so a missing avatar is normal, not a bug.
 */
import { ALEX, ROSTER, avatarUrl, type Agent } from '@/app/(marketing)/_components/agentRoster'

const norm = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '')

const byRole = new Map<string, string>()
const byName = new Map<string, string>()
const profileByRole = new Map<string, Agent>()
const profileByName = new Map<string, Agent>()
for (const a of [ALEX, ...ROSTER]) {
  const rk = norm(a.role)
  if (rk && !byRole.has(rk)) { byRole.set(rk, a.slug); profileByRole.set(rk, a as Agent) }
  const nk = norm(a.name)
  if (nk && !byName.has(nk)) { byName.set(nk, a.slug); profileByName.set(nk, a as Agent) }
}

/** The roster entry (owns + what-they-do bullets) for a live agent, or null. Lets the
 *  in-app cards say what a specialist actually does, using the same copy as the site. */
export function agentProfile(name?: string | null, role?: string | null): Agent | null {
  const rk = norm(role ?? '')
  if (rk && profileByRole.has(rk)) return profileByRole.get(rk)!
  const nk = norm(name ?? '')
  if (nk && profileByName.has(nk)) return profileByName.get(nk)!
  return null
}

/** Portrait URL for an agent, or null when no known face matches (→ show initials). */
export function agentAvatar(name?: string | null, role?: string | null): string | null {
  const rk = norm(role ?? '')
  if (rk && byRole.has(rk)) return avatarUrl(byRole.get(rk)!)
  const nk = norm(name ?? '')
  if (nk && byName.has(nk)) return avatarUrl(byName.get(nk)!)
  return null
}

/** Alex's portrait — the CEO / chief of staff, always available. */
export const alexAvatar = avatarUrl(ALEX.slug)

/** Portrait URL from a slug the BACKEND assigned (the authoritative source), or null.
 *  Prefer this over the role guess above — the backend knows the real agent, even a
 *  renamed or custom one, where role-matching would miss. */
export function avatarFromSlug(slug?: string | null): string | null {
  return slug ? avatarUrl(slug) : null
}
