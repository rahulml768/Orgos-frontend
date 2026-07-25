import type { Metadata } from 'next'
import { DemoForm } from '../_components/DemoForm'
import { PageGlow } from '../_components/PageGlow'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Request a demo - see your AI departments running',
  description:
    'See Zavorik AI run a real marketing, sales or support department: agents that plan, produce and hand work to your team. Tell us what you want to automate and we will show you that, not a slide deck.',
  alternates: { canonical: '/demo' },
  openGraph: {
    title: 'Request an Zavorik AI demo',
    description: 'See AI departments doing your actual work - planning, producing, handing off.',
    url: '/demo',
    images: [SITE.ogImage],
  },
}

export default function DemoPage() {
  return (
    <div className="orgos-site">
      <PageGlow />
      <section className="demo-page">
        <div className="demo-page__intro">
          <h1>See it run on your work</h1>
          <p>
            Tell us what your team spends its week on. We&rsquo;ll show you the same job
            running inside Zavorik AI - the plan, the work produced, and where a person still
            signs off.
          </p>
          <ul className="demo-page__points">
            <li>A real department, not a slide deck</li>
            <li>Your use case, not a canned example</li>
            <li>30 minutes, and you keep whatever gets produced</li>
          </ul>
        </div>
        <DemoForm />
      </section>
    </div>
  )
}
