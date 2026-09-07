'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ROUTES } from '@/lib/constants'

/** Bookmarks to /knowledge land on Alex, where this now lives. */
export default function KnowledgePage() {
  const router = useRouter()
  useEffect(() => {
    router.replace(`${ROUTES.ALEX}?tab=knows`)
  }, [router])
  return null
}
