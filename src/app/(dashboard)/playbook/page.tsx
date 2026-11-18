'use client'

/** The playbook on a page of its own: the five documents the team wrote, read and edited here.
 *  Linked from the dashboard and the setup card, which used to open the file list instead. */

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import MarketingFoundation from '@/components/features/marketing/MarketingFoundation'
import { scrollPage } from '@/components/layout/responsive'

function Playbook() {
  const doc = useSearchParams().get('doc') ?? undefined
  return <MarketingFoundation openKey={doc} />
}

export default function PlaybookPage() {
  return (
    <div className={scrollPage}>
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        <Suspense fallback={null}><Playbook /></Suspense>
      </div>
    </div>
  )
}
