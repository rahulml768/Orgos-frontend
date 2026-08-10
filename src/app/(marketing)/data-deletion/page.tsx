import type { Metadata } from 'next'
import { SITE } from '@/lib/site'
import { DataDeletionStatus } from '../_components/DataDeletionStatus'

/**
 * Where Meta sends someone who asked for their data to be deleted.
 *
 * The backend callback answers Meta with a status URL and a confirmation code, and Meta
 * shows that link to the person. So this page has one job: be there, and tell them what
 * happened. Without it the link in Meta's own confirmation screen 404s - which, to a
 * reviewer checking whether we honour deletion requests, reads as a company that does not.
 *
 * Deliberately public and login-free. Whoever opens this has just disconnected us; asking
 * them to sign in to read that their data is gone would be absurd.
 */
export const metadata: Metadata = {
  title: 'Data deletion request',
  description: 'The status of a request to delete data Zavorik AI received from Meta.',
  alternates: { canonical: '/data-deletion' },
  // Nothing here is for search. It is a per-request status page reached from a link.
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Data deletion request',
    description: 'The status of a data deletion request.',
    url: '/data-deletion',
    images: [SITE.ogImage],
  },
}

export default function DataDeletionPage() {
  return <DataDeletionStatus />
}
