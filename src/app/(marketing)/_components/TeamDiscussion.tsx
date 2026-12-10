import Image from 'next/image'
import { ArrowRight, FileText } from 'lucide-react'
import { avatarUrl } from './agentRoster'

/**
 * Teams that talk before they act.
 *
 * What the product does when work crosses teams (coordinate_departments): Alex brings one or
 * two people from each team into a discussion, grounded in what the company has on record, they
 * put their positions and their asks of each other in rounds, and Alex writes the plan they agreed
 * - one plan for the founder, nothing run yet. The panel is an example and says so.
 */

type Line = {
  slug: string
  who: string
  team: string
  says: string
  source?: string
  asks?: boolean
}

const LINES: Line[] = [
  { slug: 'taylor', who: 'Taylor', team: 'Marketing',
    says: 'Our buyers are founders running small growth teams. The launch post leads with that - LinkedIn, Tuesday 9:00.',
    source: 'From your marketing strategy' },
  { slug: 'sales-dana', who: 'Dana', team: 'Sales', asks: true,
    says: 'Then every reply to that post is a lead for us the same day. Can the post point to the demo page, so they arrive asking for one?' },
  { slug: 'taylor', who: 'Taylor', team: 'Marketing',
    says: 'Yes - the demo page is the only link in it.', source: 'From your site' },
]

export function TeamDiscussion() {
  return (
    <section className="zx-split zx-split-rev zx-talk warm-container">
      <div>
        <span className="warm-eyebrow">TEAMS THAT TALK</span>
        <h2>Your teams agree a plan <em>before anyone starts.</em></h2>
        <p>
          When work crosses teams, Alex brings the people who will do it into one discussion.
          They work it out from what your company has told them - your site, your documents,
          your decisions - ask each other what they need, and you get one plan, not three
          versions of it.
        </p>
      </div>

      <div className="zx-talk-card" aria-label="Example: Marketing and Sales agree a launch plan in one discussion, and Alex sends the founder one plan">
        <div className="zx-talk-head">
          <Image src={avatarUrl('alex')} alt="" width={30} height={30} />
          <div>
            <strong>Launch next Tuesday</strong>
            <span>Alex brought Marketing and Sales into one discussion</span>
          </div>
          <span className="warm-tag">Example</span>
        </div>

        <div className="zx-talk-thread">
          {LINES.map((l, i) => (
            <div key={i} className={`zx-talk-line${l.asks ? ' is-ask' : ''}`} style={{ ['--i' as string]: i }}>
              <Image src={avatarUrl(l.slug)} alt="" width={32} height={32} />
              <div>
                <div className="zx-talk-who">
                  <strong>{l.who}</strong>
                  <span className={`zx-talk-team is-${l.team.toLowerCase()}`}>{l.team}</span>
                  {l.asks && <span className="zx-talk-asks">Asks Marketing</span>}
                </div>
                <p>{l.says}</p>
                {l.source && (
                  <span className="zx-talk-source"><FileText size={12} aria-hidden="true" /> {l.source}</span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="zx-talk-plan" style={{ ['--i' as string]: LINES.length }}>
          <div className="zx-talk-plan-head">
            <Image src={avatarUrl('alex')} alt="" width={24} height={24} />
            <strong>The plan they agreed</strong>
            <span>to you, as one plan</span>
          </div>
          <ol>
            <li>Launch post on LinkedIn, Tuesday 9:00 <ArrowRight size={12} aria-hidden="true" /> Marketing</li>
            <li>Every reply followed up the same day <ArrowRight size={12} aria-hidden="true" /> Sales</li>
            <li>Nothing starts until you say go</li>
          </ol>
        </div>
      </div>
    </section>
  )
}
