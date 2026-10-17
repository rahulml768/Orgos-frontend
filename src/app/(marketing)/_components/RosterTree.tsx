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

function Branch({ node, depth }: { node: OrgNode; depth: number }) {
  return (
    <li>
      <div className="warm-tree-person">
        <Face name={node.name} slug={node.slug} size={depth === 0 ? 44 : 34} />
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

/** Alex on top, the department's director under Alex, then leads and their people. */
export function RosterTree({ dept, root }: { dept: string; root: OrgNode }) {
  return (
    <section className="warm-tree" aria-label={`How the ${dept} team is organised`}>
      <h2>How the {dept} team is organised</h2>
      <p>You brief Alex. Alex hands the work to the director, the director to the right lead, and the lead to the specialist who owns it.</p>
      <ul className="warm-tree-root">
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
