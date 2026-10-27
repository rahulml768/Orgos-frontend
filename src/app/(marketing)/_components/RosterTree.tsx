import Image from 'next/image'
import { ALEX, avatarUrl } from './agentRoster'
import type { OrgNode } from './orgChart'

function Face({ name, slug, size }: { name: string; slug?: string; size: number }) {
  return slug ? (
    <Image className="warm-tree-face" src={avatarUrl(slug)} alt="" width={size * 2} height={size * 2} style={{ width: size, height: size }} />
  ) : (
    <span className="warm-tree-face warm-tree-initial" style={{ width: size, height: size }} aria-hidden="true">{name.slice(0, 1)}</span>
  )
}

function Card({ node, size, strong }: { node: OrgNode; size: number; strong?: boolean }) {
  return (
    <div className={`warm-org-card${strong ? ' is-lead' : ''}`}>
      <Face name={node.name} slug={node.slug} size={size} />
      <strong>{node.name}</strong>
      <small>{node.role}</small>
    </div>
  )
}

/** Phone layout: the same tree as an indented list, stopping at the leads like the chart. */
function Branch({ node, depth }: { node: OrgNode; depth: number }) {
  const team = depth === 0 ? node.team : undefined
  return (
    <li>
      <div className="warm-tree-person">
        <Face name={node.name} slug={node.slug} size={depth === 0 ? 44 : 34} />
        <span>
          <strong>{node.name}</strong>
          <small>{node.role}{depth > 0 && node.team?.length ? ` · ${node.team.length} specialists` : ''}</small>
        </span>
      </div>
      {team && team.length > 0 && (
        <ul>{team.map(n => <Branch key={n.name + n.role} node={n} depth={depth + 1} />)}</ul>
      )}
    </li>
  )
}

/**
 * Alex on top, the director under Alex, and the leads side by side beneath the director.
 * The specialists under each lead are only counted here - listing all of them made the page
 * a wall of names; the full roster comes with installation. Teams without leads show their
 * people instead. Wide screens draw it as a chart; phones get a list.
 */
export function RosterTree({ dept, root }: { dept: string; root: OrgNode }) {
  const all = root.team ?? []
  const leads = all.filter(n => n.team?.length)
  const columns = leads.length ? leads : all
  const shown = { ...root, team: columns }
  return (
    <section className="warm-tree" aria-label={`How the ${dept} team is organised`}>
      <h2>How the {dept} team is organised</h2>
      <p>You brief Alex. Alex hands the work to the director, the director to the right lead, and the lead to the specialist who owns it.</p>

      <div className="warm-org-chart" aria-hidden="true">
        <div className="warm-org-top">
          <Card node={{ name: 'Alex', role: 'Chief of Staff', slug: ALEX.slug }} size={64} strong />
          <span className="warm-org-stem" />
          <Card node={root} size={64} strong />
          <span className="warm-org-stem" />
        </div>
        <div className="warm-org-cols">
          {columns.map(col => (
            <div className="warm-org-col" key={col.name + col.role}>
              <Card node={col} size={52} strong={!!col.team?.length} />
              {!!col.team?.length && <span className="warm-org-count">{col.team.length} specialists</span>}
            </div>
          ))}
        </div>
      </div>

      <ul className="warm-tree-list warm-tree-root">
        <li>
          <div className="warm-tree-person">
            <Face name="Alex" slug={ALEX.slug} size={48} />
            <span><strong>Alex</strong><small>Chief of Staff · the only one you brief</small></span>
          </div>
          <ul><Branch node={shown} depth={0} /></ul>
        </li>
      </ul>
    </section>
  )
}
