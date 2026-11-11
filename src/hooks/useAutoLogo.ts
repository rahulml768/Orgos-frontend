'use client'

import { useEffect } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { companyApi } from '@/lib/api/company.api'

/**
 * A workspace with a website and no logo gets its logo from that website, once. The attempt
 * is remembered per company, so a site with nothing usable is not asked again on every page
 * load - the sidebar keeps Agentra's mark and a pointer to Settings.
 */
export function useAutoLogo() {
  const { accessToken } = useAuthToken()
  const workspace = useAuthStore(s => s.activeWorkspace)
  const setWorkspace = useAuthStore(s => s.setActiveWorkspace)
  const canChange = useAuthStore(s => !!s.workspaceAccess?.is_full_access)
  const id = workspace?.id
  const hasLogo = !!workspace?.logo_url
  const website = workspace?.website

  useEffect(() => {
    if (!accessToken || !id || !website || hasLogo || !canChange) return
    const key = `agentra_logo_tried:${id}`
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1') } catch { return }
    void companyApi.logoFromWebsite(accessToken).then(out => {
      const current = useAuthStore.getState().activeWorkspace
      if (out.found && out.logo_url && current?.id === id) setWorkspace({ ...current, logo_url: out.logo_url })
    }).catch(() => undefined)
  }, [accessToken, id, website, hasLogo, canChange, setWorkspace])
}
