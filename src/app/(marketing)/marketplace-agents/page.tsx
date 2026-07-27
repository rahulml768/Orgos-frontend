import type { Metadata } from 'next'
import { MarketplaceClient } from '../_components/MarketplaceClient'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Marketplace - Hire verified AI agents in one click',
  description:
    '50+ verified third-party AI agents for Marketing, Sales, Support and Finance. Every listing is tested before going live. Hire a specialist in one click, or build your own and earn.',
  alternates: { canonical: '/marketplace-agents' },
  openGraph: {
    title: 'Zavorik AI Marketplace - Hire any AI specialist in one click',
    description: '50+ verified AI agents. Tested before going live. Build your own and earn.',
    url: '/marketplace-agents',
    images: [SITE.ogImage],
  },
}

export default function MarketplacePage() {
  return <MarketplaceClient />
}
