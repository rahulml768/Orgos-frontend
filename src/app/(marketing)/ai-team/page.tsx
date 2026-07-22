import type { Metadata } from 'next'
import { RosterClient } from '../_components/RosterClient'
import { ROSTER } from '../_components/agentRoster'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Meet the team - 14 AI marketing specialists',
  description:
    'The people in your AI marketing department: an SEO specialist, content writer, designer, demand gen, analyst, paid ads managers and more. Each one owns a job and hands work to the next.',
  alternates: { canonical: '/ai-team' },
  openGraph: {
    title: 'Meet your AI marketing department',
    description: 'Fourteen specialists who hand work to each other - not one chatbot wearing fourteen hats.',
    url: '/ai-team',
    images: [SITE.ogImage],
  },
}

// Search engines get the roster as structured people, which is what it is.
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  itemListElement: ROSTER.map((a, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: { '@type': 'Person', name: a.name, jobTitle: a.role, description: a.owns },
  })),
}

export default function TeamPage() {
  return (
    <div className="orgos-site">
      <script type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <RosterClient />
    </div>
  )
}
