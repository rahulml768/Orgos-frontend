import type { Metadata } from 'next'
import { ResourceStub } from '../_components/ResourceStub'

export const metadata: Metadata = {
  title: 'Help Center - Zavorik AI',
  description:
    'Get help with Zavorik AI - setup, billing, permissions, and getting your AI team doing useful work.',
  alternates: { canonical: '/help' },
  // See /docs - noindex while the page is a placeholder, follow so the links still pass.
  robots: { index: false, follow: true },
}

export default function HelpPage() {
  return (
    <ResourceStub
      eyebrow="Help Center"
      title="Need a hand? Just ask."
      body="The searchable help centre is still being built. In the meantime you are not stuck: talk to us directly and we will sort out setup, billing, permissions, or anything your team is running into - usually the same day."
    />
  )
}
