import type { Metadata } from 'next'
import { ProductClient } from '../_components/ProductClient'

export const metadata: Metadata = {
  title: 'Product — Persistent AI Employees, Integrations & Orchestration',
  description:
    'OrgOS is a complete AI workforce — persistent AI employees with permanent memory, 13+ native OAuth integrations, human-in-the-loop approvals, and multi-agent orchestration across every department.',
  alternates: { canonical: '/product' },
  openGraph: {
    title: 'OrgOS Product — The AI OS for your company',
    description: 'Persistent AI employees, native integrations, human-in-the-loop approvals, and multi-agent orchestration.',
    url: '/product',
  },
}

export default function ProductPage() {
  return <ProductClient />
}
