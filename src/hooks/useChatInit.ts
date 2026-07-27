'use client'

import { useEffect } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useChatStore } from '@/stores/chat.store'
import { useAuthStore } from '@/stores/auth.store'

/** Loads chat sessions for the sidebar - runs in the dashboard layout so sessions
 *  are available on every page, not just /chat. */
export function useChatInit() {
  const { getToken, isSignedIn } = useAuthToken()
  const initSessions = useChatStore(s => s.initSessions)
  const setCompanyScope = useChatStore(s => s.setCompanyScope)
  const initialized = useChatStore(s => s.initialized)
  const activeWorkspaceId = useAuthStore(s => s.activeWorkspace?.id)

  useEffect(() => {
    if (!isSignedIn || !activeWorkspaceId) return

    setCompanyScope(activeWorkspaceId)
    if (initialized) return

    let cancelled = false
    const run = async () => {
      const token = await getToken()
      if (cancelled || !token) return
      await initSessions(token)
    }
    run().catch(() => {})
    return () => { cancelled = true }
  }, [isSignedIn, activeWorkspaceId, initialized, getToken, initSessions, setCompanyScope])
}
