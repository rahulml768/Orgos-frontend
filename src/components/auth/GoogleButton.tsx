'use client'

import { useEffect, useState } from 'react'
import { authApi } from '@/lib/api/auth.api'

/** What to tell someone whose Google attempt came back to the login page with ?error=... */
export function googleErrorMessage(code: string | null): string {
  switch (code) {
    case 'google_cancelled': return 'Google sign-in was cancelled. You can try again or use your email.'
    case 'google_failed': return 'Google sign-in did not go through. Please try again, or use your email.'
    case 'google_off': return 'Google sign-in is not available right now. Please use your email.'
    default: return ''
  }
}

/**
 * "Continue with Google", shown only when the server says it is set up - a button that leads
 * to an error page is worse than no button. It is a plain link: the server sends the browser to
 * Google and brings it back to /sso-callback with a session.
 */
export function GoogleButton({ label, next }: { label: string; next?: string | null }) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    let alive = true
    authApi.providers().then(p => { if (alive) setOn(!!p.google) }).catch(() => undefined)
    return () => { alive = false }
  }, [])
  if (!on) return null
  return (
    <>
      <a className="zv-google" href={authApi.googleStartUrl(next)} data-testid="google-signin">
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.5 17.7 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
          <path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3.1-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
        </svg>
        {label}
      </a>
      <div className="zv-or" role="separator"><span>or use your email</span></div>
    </>
  )
}
