import Image from 'next/image'
import { ALEX, avatarUrl } from './agentRoster'
import { RoleIcon } from '@/components/ui/RoleIcon'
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
      {node.faces ? <RoleIcon role="team" size={size} /> : <Face name={node.name} slug={node.slug} size={size} />}
      <strong>{node.name}</strong>
      <small>{node.role}</small>
    </div>
  )
}

/** Phone layout: the same tree as an indented list, since four levels will not fit across. */
function Branch({ node, depth }: { node: OrgNode; depth: number }) {
  return (
    <li>
      <div className="warm-tree-person">
        {node.icon && depth >= 2
          ? <RoleIcon role={node.icon} size={34} />
          : <Face name={node.name} slug={node.slug} size={depth === 0 ? 44 : 34} />}
        <span>
          <strong>{node.name}</strong>
          <small>{node.role}{node.team?.length ? ` · leads ${node.team.length}` : ''}</small>
        </span>
      </div>
      {node.team && node.team.length > 0 && (
        <ul>{node.team.map(n => <Branch key={n.name + n.role} node={n} depth={depth + 1} />)}</ul>
      )}
    </li>
  )
}

/**
 * Alex on top, the director under Alex, the leads side by side beneath the director, and each
 * lead's people stacked under the lead. Wide screens draw it as a chart; phones get a list.
 */
export function RosterTree({ dept, root }: { dept: string; root: OrgNode }) {
  const all = root.team ?? []
  // Where there are team leads, the people who report straight to the director share one
  // column instead of each taking a full-width slot, which pushed the chart off the page.
  const singles = all.filter(n => !n.team?.length)
  const columns = all.some(n => n.team?.length) && singles.length > 1
    ? [...all.filter(n => n.team?.length),
       { name: 'Direct team', role: `Report straight to ${root.name}`, team: singles, faces: true } as OrgNode]
    : all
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
              {col.team && col.team.length > 0 && (
                <div className="warm-org-members">
                  {col.team.map(m => (
                    <div className="warm-org-row" key={m.name + m.role}>
                      {col.faces || !m.icon
                        ? <Face name={m.name} slug={m.slug} size={30} />
                        : <RoleIcon role={m.icon} size={30} />}
                      <span><strong>{m.name}</strong><small>{m.role}</small></span>
                    </div>
                  ))}
                </div>
              )}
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
          <ul><Branch node={root} depth={0} /></ul>
        </li>
      </ul>
    </section>
  )
}
