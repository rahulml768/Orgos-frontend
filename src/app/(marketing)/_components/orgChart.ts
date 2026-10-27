/**
 * Who reports to whom in each live department, for the "how the team is organised" tree.
 *
 * Marketing mirrors the structure the product actually wires (app/services/marketing_graph.py):
 * Taylor directs, four leads own a channel family, and each lead's people sit under them.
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
  name: 'Taylor', role: 'Marketing Director', slug: 'taylor',
  team: [
    { name: 'Sasha', role: 'Social lead', slug: 'sasha', team: [
      { name: 'Lena', role: 'LinkedIn', icon: 'linkedin', slug: 'lena' }, { name: 'Theo', role: 'X', icon: 'x', slug: 'theo' },
      { name: 'Ivy', role: 'Instagram', icon: 'instagram', slug: 'ivy' }, { name: 'Riley', role: 'Reddit (drafts only)', icon: 'reddit', slug: 'riley' },
      { name: 'Quinn', role: 'Facebook, TikTok and cross-channel', icon: 'facebook', slug: 'quinn' },
    ] },
    { name: 'Sienna', role: 'SEO lead', slug: 'sienna', team: [
      { name: 'Tess', role: 'Technical SEO', icon: 'technical', slug: 'tess' }, { name: 'Kit', role: 'Keywords and content SEO', icon: 'keyword', slug: 'kit' },
      { name: 'Gia', role: 'GEO - cited by AI search', icon: 'geo', slug: 'gia' }, { name: 'Reese', role: 'Rankings, links, local', icon: 'seo', slug: 'reese' },
    ] },
    { name: 'Cora', role: 'Content lead', slug: 'cora', team: [
      { name: 'Wren', role: 'Long-form', icon: 'longform', slug: 'wren' }, { name: 'Cody', role: 'Conversion copy', icon: 'copywriter', slug: 'cody' },
      { name: 'Blake', role: 'Content writer', icon: 'writer', slug: 'blake' }, { name: 'Skylar', role: 'Brand voice', icon: 'voice', slug: 'skylar' },
      { name: 'Jordan', role: 'Creative designer', icon: 'designer', slug: 'jordan' },
    ] },
    { name: 'Parker', role: 'Paid and campaigns lead', slug: 'parker', team: [
      { name: 'Kai', role: 'Meta Ads', icon: 'meta', slug: 'kai' }, { name: 'Logan', role: 'Google Ads', icon: 'google', slug: 'logan' },
      { name: 'Sage', role: 'Demand generation', icon: 'demand', slug: 'sage' }, { name: 'Elliot', role: 'Email', icon: 'email', slug: 'elliot' },
    ] },
    { name: 'Noa', role: 'Marketing analyst', slug: 'noa' },
    { name: 'Morgan', role: 'Research analyst', slug: 'morgan' },
    { name: 'Avery', role: 'Account manager', slug: 'avery' },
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
