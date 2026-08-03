import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { listJobs, OWN_WORKSPACE_ID } from './data'

export const metadata: Metadata = {
  title: 'Careers',
  alternates: { canonical: '/careers' },
}

export const revalidate = 300

/**
 * Our own careers page.
 *
 * Zavorik is a workspace like any customer's, so this is not a second implementation -
 * it resolves our workspace to its public slug and hands over to the same
 * /careers/<company> route every tenant uses. One code path, so our page can never
 * quietly drift from the one we ship to them.
 */
export default async function OwnCareersPage() {
  const data = await listJobs(OWN_WORKSPACE_ID)
  if (!data?.company.slug) {
    // No slug means nothing of ours has ever been published - there is no page to show.
    notFound()
  }
  redirect(`/careers/${data.company.slug}`)
}
