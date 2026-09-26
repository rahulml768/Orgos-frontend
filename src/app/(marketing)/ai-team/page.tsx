import type { Metadata } from 'next'
import { RosterClient } from '../_components/RosterClient'
import { ROSTER } from '../_components/agentRoster'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  // No headcount in the title: the roster grows, and a hard-coded number here drifted
  // from the page (the title said 14 while the page listed more).
  title: 'Meet the team - named AI specialists for marketing and sales',
  description:
    'Meet your AI team: an SEO specialist, content writer, designer, paid ads managers, an SDR, outreach specialist, account executive and more, led by Alex, your AI chief of staff. Each one owns a job and hands work to the next.',
  alternates: { canonical: '/ai-team' },
  openGraph: {
    title: 'Meet your AI marketing department',
    description: 'Named specialists who hand work to each other - not one chatbot wearing every hat.',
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

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ department?: string }> }) {
  const { department } = await searchParams
  return (
    <div className="orgos-site">
      <script type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <RosterClient key={department ?? 'Marketing'} initialDepartment={department} />
    </div>
  )
}
