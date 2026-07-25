import type { Metadata } from 'next'
import { ResourceStub } from '../_components/ResourceStub'

export const metadata: Metadata = {
  title: 'Changelog - Zavorik AI',
  description:
    'What shipped in Zavorik AI - new specialists, integrations, and changes to how your AI team works.',
  alternates: { canonical: '/changelog' },
  // See /docs - noindex while the page is a placeholder, follow so the links still pass.
  robots: { index: false, follow: true },
}

export default function ChangelogPage() {
  return (
    <ResourceStub
      eyebrow="Changelog"
      title="Shipping notes, coming shortly."
      body="We are moving quickly - new specialists, integrations, and changes to how your team is orchestrated. The public log of what shipped and when goes up here. Want to know what changed this week? Ask us."
    />
  )
}
