import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SITE } from '@/lib/site'
import { UseCasesClient } from '../_components/UseCasesClient'
import { USE_CASES, USE_CASES_PAGE_LIVE } from '../_components/useCasesData'

export const metadata: Metadata = {
  title: 'Use cases - the jobs your AI team does',
  description:
    'Concrete jobs Agentra does for you: a morning message with what needs you, a week of LinkedIn and X posts from one message, on-brand graphics, SEO audits, cold email with follow-ups, applicant screening and more.',
  alternates: { canonical: '/use-cases' },
  // Hidden pages stay out of search even if someone links to them.
  robots: USE_CASES_PAGE_LIVE ? undefined : { index: false, follow: false },
  openGraph: {
    title: 'Real work, job by job',
    description: 'Every job your AI team does, who does it and the tools it runs through.',
    url: '/use-cases',
    images: [SITE.ogImage],
  },
}

// Search engines get the jobs as a list, which is what the page is.
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  itemListElement: USE_CASES.map((j, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: j.title,
    description: j.body,
  })),
}

export default function UseCasesPage() {
  if (!USE_CASES_PAGE_LIVE) notFound()
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <UseCasesClient />
    </>
  )
}
