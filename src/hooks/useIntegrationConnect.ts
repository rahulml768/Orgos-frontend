'use client'

import { useState, useCallback } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import axios from 'axios'
import { integrationsApi } from '@/lib/api/integrations.api'
import { startConnect } from '@/lib/integrations/connect'
import { resolveCompanyId } from '@/lib/integrations/resolve-company'
import { normalizeProvider } from '@/lib/integrations/providers'

export function useIntegrationConnect(
  connectedProviders: Set<string>,
  setConnectedProviders: (s: Set<string>) => void,
) {
  const { getToken } = useAuthToken()
  const [connecting, setConnecting] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const connect = useCallback(async (provider: string, pipedreamApp?: string) => {
    const app = pipedreamApp ?? provider
    if (connecting) return
    setConnecting(provider)
    setErrors(prev => ({ ...prev, [provider]: '' }))

    try {
      const authToken = await getToken()
      if (!authToken) throw new Error('Not authenticated')

      const companyId = await resolveCompanyId(authToken)

      const outcome = await startConnect({ authToken, provider, app, companyId })

      if (outcome.status === 'connected') {
        const next = new Set(connectedProviders)
        next.add(provider)
        setConnectedProviders(next)
      } else if (outcome.status === 'failed') {
        setErrors(prev => ({ ...prev, [provider]: outcome.error }))
      }
      // 'redirecting' - the browser is already on its way to the hosted sign-in page, so
      // there is nothing to update here and no spinner worth clearing.
    } catch (e) {
      let msg = 'Could not connect'
      if (axios.isAxiosError(e)) {
        msg = (e.response?.data as { message?: string })?.message ?? e.message
      } else if (e instanceof Error) {
        msg = e.message
      }
      setErrors(prev => ({ ...prev, [provider]: msg }))
    } finally {
      setConnecting(null)
    }
  }, [connectedProviders, connecting, getToken, setConnectedProviders])

  const disconnect = useCallback(async (provider: string, pipedreamApp?: string) => {
    const authToken = await getToken()
    if (!authToken) return

    const backendProvider = normalizeProvider(pipedreamApp ?? provider)
    try {
      await integrationsApi.disconnect(authToken, backendProvider)
    } catch {
      setErrors(prev => ({
        ...prev,
        [provider]: 'Failed to disconnect - try again.',
      }))
      return
    }

    const next = new Set(connectedProviders)
    next.delete(provider)
    setConnectedProviders(next)
    setErrors(prev => ({ ...prev, [provider]: '' }))
  }, [connectedProviders, getToken, setConnectedProviders])

  return { connecting, errors, connect, disconnect }
}
