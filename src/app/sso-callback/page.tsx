'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { authApi } from '@/lib/api/auth.api'
import { setAuthSession } from '@/lib/auth/session'
import { authDestination, safeNext } from '@/lib/auth/post-auth'
import { resolveLanding } from '@/lib/auth/landing'
import { useAuthStore } from '@/stores/auth.store'
import { ROUTES } from '@/lib/constants'

/**
 * Where the server sends the browser after Google has vouched for someone. The session token
 * is in the URL fragment, which no server ever receives or logs; it is read here, turned into
 * the same signed-in state a password login makes, and removed from the address bar at once.
 */
export default function SsoCallbackPage() {
  const router = useRouter()
  const { setUserProfile, setActiveWorkspace, setWorkspaceAccess } = useAuthStore()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const token = params.get('token')
    const next = safeNext(params.get('next'))
    window.history.replaceState(null, '', window.location.pathname)
    if (!token) { router.replace(`${ROUTES.LOGIN}?error=google_failed`); return }
    let cancelled = false
    ;(async () => {
      try {
        setAuthSession(token)
        const me = await authApi.me(token)
        if (cancelled) return
        setUserProfile(me.profile)
        const ws = me.active_workspace
        if (ws?.companies) setActiveWorkspace(ws.companies as never)
        if (me.access) setWorkspaceAccess(me.access)
        const destination = authDestination({
          has_workspace: !!ws?.active_company_id,
          active_workspace: ws,
          pending_invite_token: me.pending_invite_token,
        }, next)
        const landing = await resolveLanding(destination, token)
        if (cancelled) return
        router.replace(landing)
      } catch {
        if (!cancelled) setFailed(true)
      }
    })()
    return () => { cancelled = true }
  }, [router, setUserProfile, setActiveWorkspace, setWorkspaceAccess])

  return (
    <main style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', fontFamily: 'inherit', color: '#5F5A6E' }}>
      {failed
        ? <p>We could not finish signing you in. <a href={ROUTES.LOGIN} style={{ color: '#5B3DF5' }}>Back to sign in</a></p>
        : <p>Signing you in…</p>}
    </main>
  )
}
