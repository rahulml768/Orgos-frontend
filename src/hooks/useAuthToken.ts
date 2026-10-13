'use client'

import { useCallback, useSyncExternalStore } from 'react'
import { useAuthStore } from '@/stores/auth.store'

const subscribeHydration = (notify: () => void) => useAuthStore.persist.onFinishHydration(notify)
const hydratedSnapshot = () => useAuthStore.persist.hasHydrated()
const serverSnapshot = () => false

/** Replaces Clerk's useAuth() for JWT-based auth. */
export function useAuthToken() {
  const accessToken = useAuthStore(s => s.accessToken)
  const isSignedIn = !!accessToken
  const isLoaded = useSyncExternalStore(subscribeHydration, hydratedSnapshot, serverSnapshot)

  const getToken = useCallback(async () => accessToken, [accessToken])

  return { getToken, isSignedIn, isLoaded, accessToken }
}
