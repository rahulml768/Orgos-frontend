import type { Metadata } from 'next'
import { DepartmentsClient } from '../_components/DepartmentsClient'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'AI Departments - Marketing, Sales, Support, HR & Finance',
  description:
    'Pre-configured AI departments, fully staffed from minute one. Marketing, Sales, Customer Support, HR & People, and Finance - each with the right AI specialists, integrations, and goals.',
  alternates: { canonical: '/ai-departments' },
  openGraph: {
    title: 'Zavorik AI AI Departments - Your whole company, fully staffed',
    description: 'Marketing, Sales, Support, HR and Finance departments, each pre-staffed with AI specialists.',
    url: '/ai-departments',
    images: [SITE.ogImage],
  },
}

export default function DepartmentsPage() {
  return <DepartmentsClient />
}
