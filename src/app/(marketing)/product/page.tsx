import type { Metadata } from 'next'
import { ProductClient } from '../_components/ProductClient'
import { SITE } from '@/lib/site'
import { INTEGRATIONS } from '../_components/integrationsData'

export const metadata: Metadata = {
  title: 'Product - The AI Organization OS: Alex, departments, memory & approvals',
  description:
    `How Agentra runs your AI organization: Alex as chief of staff, departments led by directors, shared memory, proactive work, human approvals and ${INTEGRATIONS.length} integrations with the tools you already use.`,
  alternates: { canonical: '/product' },
  openGraph: {
    title: 'Agentra - The AI Organization OS',
    description: 'Alex, departments led by directors, shared memory, proactive work and human approvals.',
    url: '/product',
    images: [SITE.ogImage],
  },
}

export default function ProductPage() {
  return <ProductClient />
}
