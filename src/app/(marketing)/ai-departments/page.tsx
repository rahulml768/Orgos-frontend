import type { Metadata } from 'next'
import { DepartmentsClient } from '../_components/DepartmentsClient'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  // Marketing and Sales are live (see ALL_ROSTERS); the title and description are what a
  // searcher reads, so they promise what the page offers.
  title: 'AI Departments - AI marketing and sales teams, fully staffed',
  description:
    'Pre-staffed AI departments you can start today: Marketing and Sales, each with named AI specialists, the right integrations and your sign-off on anything that matters. HR & People is next.',
  alternates: { canonical: '/ai-departments' },
  openGraph: {
    title: 'Zavorik Departments - AI marketing and sales teams',
    description: 'Marketing and Sales departments, each pre-staffed with AI specialists.',
    url: '/ai-departments',
    images: [SITE.ogImage],
  },
}

export default function DepartmentsPage() {
  return <DepartmentsClient />
}
