import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ROUTES } from '@/lib/constants'
import { SITE } from '@/lib/site'
import { HomeClient } from './_components/HomeClient'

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
    description: 'Free forever Starter plan - one AI teammate, one department.',
  },
  // No aggregateRating until real reviews exist. It carried 4.9 from 400 ratings, which
  // no customer ever gave, and structured data is where that is most dangerous: Google
  // renders it as stars in the result, and review markup that cannot be substantiated
  // is a manual-action risk, not just an exaggeration. Invisible on the page, so nobody
  // would have caught it by reading the site.
}

export default async function HomePage() {
  // Logged-in visitors go straight to their dashboard; everyone else sees the site.
  const token = (await cookies()).get('orgos_token')?.value
  if (token) redirect(ROUTES.DASHBOARD)

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }} />
      <HomeClient />
    </>
  )
}
