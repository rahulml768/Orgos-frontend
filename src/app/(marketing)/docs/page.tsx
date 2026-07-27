import type { Metadata } from 'next'
import { ResourceStub } from '../_components/ResourceStub'

export const metadata: Metadata = {
  title: 'Documentation - Zavorik AI',
  description:
    'Guides for setting up departments, connecting your tools, and defining what your AI team can do on its own.',
  alternates: { canonical: '/docs' },
  // Thin by definition until the guides land. Indexing a near-empty page invites a
  // low-quality impression of the whole domain and buries nothing useful - so it
  // stays out of search (and out of the sitemap) until there is content worth finding.
  robots: { index: false, follow: true },
}

export default function DocsPage() {
  return (
    <ResourceStub
      eyebrow="Documentation"
      title="The docs are being written."
      body="Setup guides, integration walkthroughs, and how approvals and permissions actually work are on the way. Until they land, the fastest route to an answer is a real conversation - we will walk you through your exact setup."
    />
  )
}
