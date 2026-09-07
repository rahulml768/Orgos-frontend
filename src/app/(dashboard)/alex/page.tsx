import { Suspense } from 'react'
import { AlexInboxClient } from '@/components/features/alex/AlexInboxClient'

export const metadata = {
  title: 'Alex · Zavorik AI',
  description: 'What your Chief of Staff raised on his own, and what he’s waiting on.',
}

/**
 * Server Component shell. Everything below it is a Client Component because the data is
 * fetched with the browser-held auth token, the same way every other dashboard page works
 * - keeping the page itself server-rendered means the metadata above ships without
 * dragging the token logic onto the server.
 */
export default function AlexPage() {
  return (
    <Suspense fallback={null}>
      <AlexInboxClient />
    </Suspense>
  )
}
