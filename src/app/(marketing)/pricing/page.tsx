import type { Metadata } from 'next'
import { PricingClient } from '../_components/PricingClient'
import { FAQS } from '../_components/pricingData'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Pricing - Free to start, scale as you grow',
  description:
    'Simple Zavorik AI pricing. Start free forever with the Starter plan (no credit card). Growth at $79/department per month. Enterprise with custom terms, SSO, and SLAs. Cancel any time.',
  alternates: { canonical: '/pricing' },
  openGraph: {
    title: 'Zavorik AI Pricing - Simple, usage-based, free to start',
    description: 'Free forever Starter, $79/mo Growth, and custom Enterprise. Cancel any time.',
    url: '/pricing',
    images: [SITE.ogImage],
  },
}

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map(f => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
}

export default function PricingPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <PricingClient />
    </>
  )
}
