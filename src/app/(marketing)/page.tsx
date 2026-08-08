import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ROUTES } from '@/lib/constants'
import { SITE } from '@/lib/site'
import { HomeClient } from './_components/HomeClient'
import { FAQS } from './_components/faqData'

export const metadata: Metadata = {
  title: SITE.title,
  description: SITE.description,
  alternates: { canonical: '/' },
  openGraph: {
    title: SITE.title,
    description: SITE.description,
    url: SITE.url,
    images: [SITE.ogImage],
  },
}

const softwareJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: SITE.name,
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  description: SITE.description,
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    // Plans are not decided. This said "free forever Starter plan", which described a
    // tier that does not exist - and in structured data that is worse than on the page,
    // because it is the version Google quotes and nobody proof-reads.
    description: 'Free while in early access - no card required.',
  },
  // No aggregateRating until real reviews exist. It carried 4.9 from 400 ratings, which
  // no customer ever gave, and structured data is where that is most dangerous: Google
  // renders it as stars in the result, and review markup that cannot be substantiated
  // is a manual-action risk, not just an exaggeration. Invisible on the page, so nobody
  // would have caught it by reading the site.
}

// Moved here from the pricing page, which is gone. FAQ markup has to sit on the page
// whose questions it describes, or the rich result points at a URL that does not answer
// them.
const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map(f => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
}

export default async function HomePage() {
  // Logged-in visitors go straight to their dashboard; everyone else sees the site.
  const token = (await cookies()).get('orgos_token')?.value
  if (token) redirect(ROUTES.DASHBOARD)

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <HomeClient />
    </>
  )
}
