'use client'

import { useState, useCallback } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import axios from 'axios'
import { createFrontendClient } from '@pipedream/sdk/browser'
import { integrationsApi } from '@/lib/api/integrations.api'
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

      const pd = createFrontendClient({
        externalUserId: companyId,
        tokenCallback: async () => {
          const { token, connect_link_url } = await integrationsApi.getConnectToken(authToken, app)
          return {
            token,
            expiresAt: new Date(Date.now() + 3_600_000),
            connectLinkUrl: connect_link_url,
          }
        },
      })

      await pd.connectAccount({
        app,
        onSuccess: ({ id: accountId }) => {
          void (async () => {
            try {
              await integrationsApi.saveConnection(authToken, {
                provider: app,
                account_id: accountId,
              })
              const next = new Set(connectedProviders)
              next.add(provider)
              setConnectedProviders(next)
            } catch {
              setErrors(prev => ({
                ...prev,
                [provider]: 'Connected but failed to save - try again.',
              }))
            }
          })()
        },
        onError: (err) => {
          setErrors(prev => ({ ...prev, [provider]: err.message ?? 'Connection failed' }))
        },
      })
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
