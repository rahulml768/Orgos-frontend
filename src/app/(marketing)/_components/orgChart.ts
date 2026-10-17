/**
 * Who reports to whom in each live department, for the "how the team is organised" tree.
 *
 * Marketing mirrors the structure the product actually wires (app/services/marketing_graph.py):
 * Taylor directs, four leads own a channel family, and each lead's people sit under them.
 * `slug` is a portrait in /public/agents; people without one yet show their initial rather
 * than borrowing someone else's face.
 */
export type OrgNode = { name: string; role: string; slug?: string; team?: OrgNode[] }

const MARKETING: OrgNode = {
  name: 'Taylor', role: 'Marketing Director', slug: 'taylor',
  team: [
    { name: 'Sasha', role: 'Social lead', slug: 'sasha', team: [
      { name: 'Lena', role: 'LinkedIn', slug: 'lena' }, { name: 'Theo', role: 'X', slug: 'theo' },
      { name: 'Ivy', role: 'Instagram', slug: 'ivy' }, { name: 'Riley', role: 'Reddit (drafts only)', slug: 'riley' },
      { name: 'Quinn', role: 'Facebook, TikTok and cross-channel', slug: 'quinn' },
    ] },
    { name: 'Sienna', role: 'SEO lead', slug: 'sienna', team: [
      { name: 'Tess', role: 'Technical SEO', slug: 'tess' }, { name: 'Kit', role: 'Keywords and content SEO', slug: 'kit' },
      { name: 'Gia', role: 'GEO - cited by AI search', slug: 'gia' }, { name: 'Reese', role: 'Rankings, links, local', slug: 'reese' },
    ] },
    { name: 'Cora', role: 'Content lead', slug: 'cora', team: [
      { name: 'Wren', role: 'Long-form', slug: 'wren' }, { name: 'Cody', role: 'Conversion copy', slug: 'cody' },
      { name: 'Blake', role: 'Content writer', slug: 'blake' }, { name: 'Skylar', role: 'Brand voice', slug: 'skylar' },
      { name: 'Jordan', role: 'Creative designer', slug: 'jordan' },
    ] },
    { name: 'Parker', role: 'Paid and campaigns lead', slug: 'parker', team: [
      { name: 'Kai', role: 'Meta Ads', slug: 'kai' }, { name: 'Logan', role: 'Google Ads', slug: 'logan' },
      { name: 'Sage', role: 'Demand generation', slug: 'sage' }, { name: 'Elliot', role: 'Email', slug: 'elliot' },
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

export function orgFor(dept: string, agents: { slug: string; name: string; role: string; lead?: boolean }[]): OrgNode | null {
  if (dept === 'Marketing') return MARKETING
  if (dept === 'Sales' || dept === 'HR & People') return flat(dept, agents)
  return null
}
