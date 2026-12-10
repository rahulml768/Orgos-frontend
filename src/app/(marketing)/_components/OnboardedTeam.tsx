import Image from 'next/image'
import { BookOpenCheck, MessageCircleQuestion, RotateCcw } from 'lucide-react'
import { avatarUrl } from './agentRoster'

/**
 * Agents are onboarded like new hires, and ask when they are stuck.
 *
 * Every line is something the product does: the team reads the site and writes the five
 * documents before any work, each agent says back what it understood and the founder confirms
 * or corrects it (a correction becomes a standing direction the agent reads on every run), and
 * a specialist missing a fact asks its lead, who either answers or says only the founder knows
 * - never a guess. The founder's answer restarts the stopped work. The panel is an example and
 * says so.
 */

type Step = {
  who: string
  role: string
  slug?: string
  says: string
  tag: string
  tone: 'ask' | 'check' | 'you' | 'done'
}

const STEPS: Step[] = [
  { who: 'Quinn', role: 'Social media manager', slug: 'quinn', tag: 'Asks',
    says: 'The post announces a new partner. Which partner, and when do we go live?', tone: 'ask' },
  { who: 'Taylor', role: 'Marketing director', slug: 'taylor', tag: 'Checks',
    says: 'It is not in our notes or the brief. Only the founder knows - nobody guesses it.', tone: 'check' },
  { who: 'You', role: 'Founder', tag: 'Answers',
    says: 'Brightwave Labs. We go live on 15 January.', tone: 'you' },
  { who: 'Quinn', role: 'Social media manager', slug: 'quinn', tag: 'Done',
    says: 'Picked it back up with your answer. The post is ready for your approval.', tone: 'done' },
]

export function OnboardedTeam() {
  return (
    <section className="zx-split zx-onboarded warm-container">
      <div>
        <span className="warm-eyebrow">ONBOARDED, NOT INSTALLED</span>
        <h2>Every agent learns your company. <em>And asks when it&apos;s stuck.</em></h2>
        <p>
          Before anyone writes a word, the team reads your site and writes the five documents
          everything is built from. Then each agent tells you, in its own words, what it
          understood - and you confirm it or correct it in a sentence. It keeps that for good.
        </p>
        <ul className="zx-points">
          <li><BookOpenCheck size={18} aria-hidden="true" /> Says back what it understood, before its first task</li>
          <li><MessageCircleQuestion size={18} aria-hidden="true" /> Missing a fact? It asks its lead first, and you only if nobody knows</li>
          <li><RotateCcw size={18} aria-hidden="true" /> Answer when you see it - the work picks up where it stopped</li>
        </ul>
      </div>

      <div className="zx-onb-card" aria-label="Example: a specialist missing a fact asks its lead, then the founder, and finishes the work">
        <div className="zx-onb-head">
          <strong>When Quinn is missing a fact</strong>
          <span className="warm-tag">Example</span>
        </div>
        <ol className="zx-onb-path">
          {STEPS.map((s, i) => (
            <li key={i} className={`zx-onb-step is-${s.tone}`} style={{ ['--i' as string]: i }}>
              <span className="zx-onb-node" aria-hidden="true">
                {s.slug
                  ? <Image src={avatarUrl(s.slug)} alt="" width={34} height={34} />
                  : <span className="zx-onb-you">You</span>}
              </span>
              <div className="zx-onb-body">
                <div className="zx-onb-who">
                  <strong>{s.who}</strong>
                  <span>{s.role}</span>
                  <b className="zx-onb-tag">{s.tag}</b>
                </div>
                <p>{s.says}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="zx-onb-foot">
          <span className="zx-onb-mem">Saved</span>
          Your answer goes into the company&apos;s memory, and the next job starts from it.
        </div>
      </div>
    </section>
  )
}
