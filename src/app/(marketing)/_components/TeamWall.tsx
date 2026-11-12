import Image from 'next/image'
import type { CSSProperties } from 'react'
import { avatarUrl } from './agentRoster'

// Six of the people you hire, each on their own colour, each doing one example thing.
const WALL: { slug: string; name: string; role: string; now: string; bg: string; ink: string }[] = [
  { slug: 'alex', name: 'Alex', role: 'Chief of Staff', now: 'Planning your launch week', bg: '#141414', ink: '#ffffff' },
  { slug: 'blake', name: 'Blake', role: 'Writer', now: 'Drafting the launch post', bg: '#FF5A36', ink: '#ffffff' },
  { slug: 'quinn', name: 'Quinn', role: 'Social media', now: 'Lining up 5 LinkedIn posts', bg: '#0FA3A3', ink: '#ffffff' },
  { slug: 'reese', name: 'Reese', role: 'SEO', now: 'Fixing your homepage title', bg: '#FFC53D', ink: '#141414' },
  { slug: 'sales-dana', name: 'Dana', role: 'Sales lead', now: 'Picking 20 companies to call', bg: '#2FA84F', ink: '#ffffff' },
  { slug: 'sales-casey', name: 'Casey', role: 'Outreach', now: 'Writing the first emails', bg: '#3B82F6', ink: '#ffffff' },
]

// The hero's picture: the team at work, with the founder's ask on top.
export function TeamWall() {
  return (
    <div className="zx-wall" aria-label="Your AI team at work - an example">
      <div className="zx-wall-ask" aria-hidden="true">
        <p className="zx-wall-you">Launch our new product next week.</p>
        <p className="zx-wall-alex">
          <Image src={avatarUrl('alex')} alt="" width={22} height={22} /> On it - six of us are on it already.
        </p>
      </div>
      <ul className="zx-wall-grid">
        {WALL.map((p, i) => (
          <li key={p.slug} className="zx-wall-tile" style={{ '--bg': p.bg, '--ink': p.ink, '--i': i } as CSSProperties}>
            <span className="zx-wall-name">{p.name}</span>
            <span className="zx-wall-role">{p.role}</span>
            <Image className="zx-wall-face" src={avatarUrl(p.slug)} alt={`${p.name}, ${p.role}`} width={112} height={112} priority={i < 3} />
            <span className="zx-wall-now"><i aria-hidden="true" />{p.now}</span>
          </li>
        ))}
      </ul>
      <p className="zx-wall-note">Example. Every post, email and ad waits for your approval.</p>
    </div>
  )
}
