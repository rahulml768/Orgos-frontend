import type { Metadata } from 'next'
import { InterviewBooking } from './InterviewBooking'

/**
 * The candidate's side of scheduling. No account, one link.
 *
 * Everything here is written for somebody who does not work at this company and never
 * will unless this goes well: no product chrome, no sign-up, no explanation of what OrgOS
 * is. Three things and nothing else - when we can meet, which one suits them, and how to
 * join once they have picked.
 *
 * Deliberately noindex: the token IS the address, and a booking link for one person has no
 * business in a search index.
 */

export const metadata: Metadata = {
  title: 'Choose your interview time',
  robots: { index: false, follow: false },
}

export default async function InterviewPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  return <InterviewBooking token={token} />
}
