/**
 * Who reports to whom in each live department, for the "how the team is organised" tree.
 *
 * Marketing mirrors the structure the product actually wires (app/services/marketing_graph.py):
 * Taylor directs and hands work to eleven people directly - no team leads, and one person
 * per job (modules.RETIRED, modules.ABSORBED).
 * `slug` is a portrait in /public/agents; people without one yet show their initial rather
 * than borrowing someone else's face.
 */
export type OrgNode = {
  name: string; role: string; slug?: string; team?: OrgNode[]
  /** What stands in for a portrait below the leads: a channel logo or a role icon (see RoleIcon). */
  icon?: string
  /** Show portraits for this node's people - for those who report straight to the director. */
  faces?: boolean
}

const MARKETING: OrgNode = {
  name: 'Taylor', role: 'Marketing Director', slug: 'taylor', faces: true,
  team: [
    { name: 'Sterling', role: 'Brand and voice', slug: 'sterling' },
    { name: 'Morgan', role: 'Research', slug: 'morgan' },
    { name: 'Noa', role: 'Analytics', slug: 'noa' },
    { name: 'Blake', role: 'Writer', icon: 'writer', slug: 'blake' },
    { name: 'Jordan', role: 'Images and decks', icon: 'designer', slug: 'jordan' },
    { name: 'Reese', role: 'SEO', icon: 'seo', slug: 'reese' },
    { name: 'Gia', role: 'GEO - cited by AI search', icon: 'geo', slug: 'gia' },
    { name: 'Quinn', role: 'Social - LinkedIn and X', icon: 'linkedin', slug: 'quinn' },
    { name: 'Riley', role: 'Reddit (drafts only)', icon: 'reddit', slug: 'riley' },
    { name: 'Parker', role: 'Ads and landing pages', icon: 'google', slug: 'parker' },
    { name: 'Elliot', role: 'Email and customers', icon: 'email', slug: 'elliot' },
  ],
}

/** A department with no channel teams: its director and everyone under them. */
function flat(dept: 'Sales' | 'HR & People', agents: { slug: string; name: string; role: string; lead?: boolean }[]): OrgNode {
  const lead = agents.find(a => a.lead) ?? agents[0]
  return {
    name: lead.name, role: lead.role, slug: lead.slug,
    team: agents.filter(a => a !== lead).map(a => ({ name: a.name, role: a.role, slug: a.slug })),
  }
}

/**
 * How many specialists a department has: everyone under its director, at every level.
 * The one count the site shows - the departments, product and team pages each counted
 * a different list before, so Marketing read as 15 on one page and 25 on another.
 */
export function teamSize(r: { dept: string; agents: { slug: string; name: string; role: string; lead?: boolean }[] }): number {
  const under = (n: OrgNode): number => (n.team ?? []).reduce((sum, m) => sum + 1 + under(m), 0)
  const root = orgFor(r.dept, r.agents)
  return root ? under(root) : r.agents.length
}

export function orgFor(dept: string, agents: { slug: string; name: string; role: string; lead?: boolean }[]): OrgNode | null {
  if (dept === 'Marketing') return MARKETING
  if (dept === 'Sales' || dept === 'HR & People') return flat(dept, agents)
  return null
}
