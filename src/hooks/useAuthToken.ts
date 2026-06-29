'use client'

import { useCallback } from 'react'
import { useAuthStore } from '@/stores/auth.store'

/** Replaces Clerk's useAuth() for JWT-based auth. */
export function useAuthToken() {
  const accessToken = useAuthStore(s => s.accessToken)
  const isSignedIn = !!accessToken
  const isLoaded = true

  const getToken = useCallback(async () => accessToken, [accessToken])

  return { getToken, isSignedIn, isLoaded, accessToken }
}
