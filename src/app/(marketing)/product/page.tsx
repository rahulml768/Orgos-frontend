import type { Metadata } from 'next'
import { ProductClient } from '../_components/ProductClient'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Product - Persistent AI Employees, Integrations & Orchestration',
  description:
    'Zavorik AI is a complete AI workforce - persistent AI employees with permanent memory, 13+ native OAuth integrations, human-in-the-loop approvals, and multi-agent orchestration across every department.',
  alternates: { canonical: '/product' },
  openGraph: {
    title: 'Zavorik AI Product - The AI OS for your company',
    description: 'Persistent AI employees, native integrations, human-in-the-loop approvals, and multi-agent orchestration.',
    url: '/product',
    images: [SITE.ogImage],
  },
}

export default function ProductPage() {
  return <ProductClient />
}
