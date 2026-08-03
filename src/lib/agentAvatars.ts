/**
 * Map a live agent (from the departments API - which only gives us name + role) to one
 * of the portrait images already shipped in /public/agents. The marketing roster is the
 * source of truth for slug↔role↔name, so we build the lookup from it rather than keeping
 * a second copy in sync.
 *
 * Match order: role first (roles are unique across the roster - "Content Writer" →
 * blake), then name (Reese/Noa/Jordan repeat across departments, so name is the weaker
 * key). No match → null, and the caller falls back to initials. A company can rename its
 * agents, so a missing avatar is normal, not a bug.
 */
import { ALEX, ALL_ROSTERS, avatarUrl, type Agent } from '@/app/(marketing)/_components/agentRoster'

const norm = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '')

const byRole = new Map<string, string>()
const byName = new Map<string, string>()
const profileByRole = new Map<string, Agent>()
const profileByName = new Map<string, Agent>()
// Every department, taken from ALL_ROSTERS rather than named one by one. Building this
// from ROSTER alone meant only Marketing had faces: Sales and HR shipped their portraits
// and their roster entries, and still rendered as monograms, because the lookup was the
// one place nobody thought to add them. A department added later joins ALL_ROSTERS to
// appear on the site at all, so it cannot be forgotten here again.
for (const a of [ALEX, ...ALL_ROSTERS.flatMap(r => r.agents)]) {
  const rk = norm(a.role)
  if (rk && !byRole.has(rk)) { byRole.set(rk, a.slug); profileByRole.set(rk, a as Agent) }
  const nk = norm(a.name)
  if (nk && !byName.has(nk)) { byName.set(nk, a.slug); profileByName.set(nk, a as Agent) }
}

/* The roster writes job titles the way a visitor reads them ("Talent Acquisition",
 * "People Ops"); the backend writes them the way a database does
 * (talent_acquisition_specialist, people_ops_specialist). Dropping the trailing category
 * noun lets the two vocabularies meet without either giving up its own wording.
 *
 * Only where it stays unambiguous. "Account Executive" and "Account Manager" both shed
 * their last word to "account", and an agent wearing a colleague's face is worse than one
 * wearing initials - so a key two roles could claim is kept by neither, and those fall
 * back to exact matching exactly as before. */
const CATEGORY_NOUNS = ['specialist', 'manager', 'representative', 'rep', 'lead']
const loose = (s: string) => {
  const k = norm(s)
  const tail = CATEGORY_NOUNS.find(n => k.endsWith(n) && k.length > n.length)
  return tail ? k.slice(0, -tail.length) : k
}

const looseRole = new Map<string, string | null>()   // null = claimed by more than one
const looseProfile = new Map<string, Agent | null>()
for (const a of [ALEX, ...ALL_ROSTERS.flatMap(r => r.agents)]) {
  const lk = loose(a.role)
  if (!lk || lk === norm(a.role)) continue
  if (looseRole.has(lk) && looseRole.get(lk) !== a.slug) {
    looseRole.set(lk, null)
    looseProfile.set(lk, null)
    continue
  }
  looseRole.set(lk, a.slug)
  looseProfile.set(lk, a as Agent)
}
// A roster title with no category noun of its own is still a target for one that has it.
for (const a of [ALEX, ...ALL_ROSTERS.flatMap(r => r.agents)]) {
  const rk = norm(a.role)
  if (!rk || looseRole.has(rk)) continue
  looseRole.set(rk, a.slug)
  looseProfile.set(rk, a as Agent)
}

/** The roster entry (owns + what-they-do bullets) for a live agent, or null. Lets the
 *  in-app cards say what a specialist actually does, using the same copy as the site. */
export function agentProfile(name?: string | null, role?: string | null): Agent | null {
  const rk = norm(role ?? '')
  if (rk && profileByRole.has(rk)) return profileByRole.get(rk)!
  const lk = loose(role ?? '')
  if (lk && looseProfile.get(lk)) return looseProfile.get(lk)!
  const nk = norm(name ?? '')
  if (nk && profileByName.has(nk)) return profileByName.get(nk)!
  return null
}

/** Portrait URL for an agent, or null when no known face matches (→ show initials). */
export function agentAvatar(name?: string | null, role?: string | null): string | null {
  const rk = norm(role ?? '')
  if (rk && byRole.has(rk)) return avatarUrl(byRole.get(rk)!)
  // Role, loosely - before name, because names repeat across departments and a role does
  // not. HR's Quinn matched on name alone would wear Marketing's Quinn's face.
  const lk = loose(role ?? '')
  const loosened = lk ? looseRole.get(lk) : null
  if (loosened) return avatarUrl(loosened)
  const nk = norm(name ?? '')
  if (nk && byName.has(nk)) return avatarUrl(byName.get(nk)!)
  return null
}

/** Alex's portrait - the CEO / chief of staff, always available. */
export const alexAvatar = avatarUrl(ALEX.slug)

/** Portrait URL from a slug the BACKEND assigned (the authoritative source), or null.
 *  Prefer this over the role guess above - the backend knows the real agent, even a
 *  renamed or custom one, where role-matching would miss. */
export function avatarFromSlug(slug?: string | null): string | null {
  return slug ? avatarUrl(slug) : null
}
