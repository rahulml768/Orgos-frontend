'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { MARKETING_ROUTES } from '@/lib/site'

/**
 * What actually happened to someone's data, in plain words.
 *
 * The code comes from the query string because the backend put it there when Meta asked
 * for the deletion - it is a reference the person can quote, not a lookup key, so nothing
 * is fetched and nothing needs a session.
 *
 * Read from `window.location` at mount rather than `useSearchParams`, which forces this
 * page into a Suspense boundary at build time and has already broken one production
 * build in this repo. A page whose whole purpose is to load reliably should not depend on
 * the hook that stops it prerendering.
 */
export function DataDeletionStatus() {
  const [code, setCode] = useState('')

  useEffect(() => {
    try {
      setCode(new URLSearchParams(window.location.search).get('code') ?? '')
    } catch {
      // No query string is a normal way to arrive here - someone reading the policy
      // rather than following a confirmation link.
    }
  }, [])

  return (
    <main style={{ padding: '140px 24px 120px', maxWidth: 640, margin: '0 auto' }}>
      <div className="section-label">Data deletion</div>
      <h1 style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-1.6px', color: '#fff', margin: '0 0 20px' }}>
        Your request has been processed.
      </h1>

      <p style={{ fontSize: 16, color: 'rgba(255,255,255,.42)', lineHeight: 1.8, margin: '0 0 18px' }}>
        We received a deletion request for your account through Meta and removed the data
        Meta had shared with us — the comments and direct messages we had read from your
        Instagram or Facebook account, along with anything we had noted about them.
      </p>
      <p style={{ fontSize: 16, color: 'rgba(255,255,255,.42)', lineHeight: 1.8, margin: '0 0 32px' }}>
        Nothing further is needed from you, and we no longer hold that data.
      </p>

      {code && (
        <div style={{
          background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.09)',
          borderRadius: 14, padding: '18px 20px', marginBottom: 32,
        }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.7px', textTransform: 'uppercase', color: 'rgba(255,255,255,.35)', margin: '0 0 8px' }}>
            Confirmation code
          </p>
          <p style={{ fontSize: 18, fontWeight: 700, color: '#fff', margin: 0, fontFamily: 'ui-monospace, monospace' }}>
            {code}
          </p>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,.3)', margin: '10px 0 0', lineHeight: 1.6 }}>
            Quote this if you contact us about the request.
          </p>
        </div>
      )}

      <p style={{ fontSize: 14, color: 'rgba(255,255,255,.32)', lineHeight: 1.8, margin: 0 }}>
        Questions about what we hold and why are answered in our{' '}
        <Link href={MARKETING_ROUTES.privacy} style={{ color: 'rgba(255,255,255,.6)', textDecoration: 'underline', textUnderlineOffset: 3 }}>
          privacy policy
        </Link>
        . To reach a person, email{' '}
        <a href="mailto:rahulmittal.768@gmail.com" style={{ color: 'rgba(255,255,255,.6)', textDecoration: 'underline', textUnderlineOffset: 3 }}>
          rahulmittal.768@gmail.com
        </a>
        .
      </p>
    </main>
  )
}
