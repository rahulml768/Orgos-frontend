'use client'

import { useEffect } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { authApi } from '@/lib/api/auth.api'
import { useAuthStore } from '@/stores/auth.store'

/** Loads profile + workspace from backend when a JWT is present. */
export const useAuthSync = () => {
  const { getToken, isSignedIn } = useAuthToken()
  const { setUserProfile, setActiveWorkspace, setWorkspaceAccess } = useAuthStore()

  useEffect(() => {
    if (!isSignedIn) return

    const applyMe = (data: Awaited<ReturnType<typeof authApi.me>>) => {
      setUserProfile(data.profile)
      setWorkspaceAccess(data.access ?? null)
      const ws = data.active_workspace
      if (ws?.companies) {
        setActiveWorkspace(ws.companies as never)
      } else if (ws?.active_company_id) {
        setActiveWorkspace({
          id: ws.active_company_id,
          name: 'Workspace',
          onboarding_completed: true,
        } as never)
      }
    }

    const run = async () => {
      const token = await getToken()
      if (!token) return
      try {
        applyMe(await authApi.me(token))
      } catch {
        // User may need onboarding
      }
    }

    run()
  }, [isSignedIn, getToken, setUserProfile, setActiveWorkspace, setWorkspaceAccess])
}
