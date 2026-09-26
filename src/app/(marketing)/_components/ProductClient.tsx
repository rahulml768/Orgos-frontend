import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { TeamPreview } from './HomeClient'

export function ProductClient() {
  return (
    <main id="main-content" className="warm-page warm-container">
      <div className="warm-product-intro">
        <div className="warm-page-heading">
          <span className="warm-eyebrow">A CALMER WAY TO WORK</span>
          <h1>
            Your ideas.
            <br />
            Your direction.
            <br />
            <em>A team to help.</em>
          </h1>
          <p>
            Bring your work, tools, and people into one shared workspace. Alex
            coordinates the specialists, so you can focus on what’s next.
          </p>
          <Link href={ROUTES.SIGNUP} className="warm-button">
            Build your team <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <TeamPreview />
      </div>
      <div className="warm-steps">
        {[
          {
            title: 'Context that stays with you.',
            body: 'Share your brand, goals, and preferences so the team can build on previous work.',
          },
          {
            title: 'Specialists working together.',
            body: 'From research to a first draft, Alex coordinates the people each task needs.',
          },
          {
            title: 'Your judgment, built in.',
            body: 'Review the work and guide the next step. Your people and AI specialists share the same workspace.',
          },
        ].map((item, i) => (
          <article className="warm-step" key={item.title}>
            <span>0{i + 1}</span>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
          </article>
        ))}
      </div>
    </main>
  )
}
