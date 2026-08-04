'use client'

import { useEffect } from 'react'
import Link from 'next/link'

/**
 * Soft-nav / RSC failures used to surface as Chrome's blank
 * "This page couldn't load". Show a recoverable careers error instead.
 */
export default function CareersError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('careers route error', error)
  }, [error])

  return (
    <div className="orgos-site" style={{ padding: '4rem 1.5rem', maxWidth: 520, margin: '0 auto' }}>
      <h1>This role page hit a snag</h1>
      <p>
        Reload usually fixes a temporary blip. If you just applied, your application may
        already be in — check your email for a receipt, or try Apply again.
      </p>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1.5rem' }}>
        <button type="button" onClick={reset} className="apply-form__submit">
          Try again
        </button>
        <Link href="/careers" style={{ alignSelf: 'center' }}>
          ← Careers home
        </Link>
      </div>
    </div>
  )
}
