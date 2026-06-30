'use client'

import { useState } from 'react'
import { CheckCircle2, Loader2, Plug } from 'lucide-react'
import { createFrontendClient } from '@pipedream/sdk/browser'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { integrationsApi } from '@/lib/api/integrations.api'
import type { ConnectSuggestion } from '@/lib/api/chat.api'

export function ConnectToolCard({
  suggestion,
  onConnected,
}: {
  suggestion: ConnectSuggestion
  onConnected?: (provider: string) => void
}) {
  const { getToken } = useAuthToken()
  const { activeWorkspace } = useAuthStore()
  const [connecting, setConnecting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const providerLabel = (suggestion.provider || 'tool')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())

  const handleConnect = async () => {
    if (connecting) return
    setConnecting(true)
    setError('')
    try {
      const authToken = await getToken()
      if (!authToken) throw new Error('Not authenticated')
      const companyId = activeWorkspace?.id
      if (!companyId) throw new Error('Workspace not found — please refresh')

      const pd = createFrontendClient({
        externalUserId: companyId,
        tokenCallback: async () => {
          const { token, connect_link_url } = await integrationsApi.getConnectToken(
            authToken,
            suggestion.provider,
          )
          return {
            token,
            expiresAt: new Date(Date.now() + 3_600_000),
            connectLinkUrl: connect_link_url,
          }
        },
      })

      await pd.connectAccount({
        app: suggestion.provider,
        onSuccess: ({ id: accountId }) => {
          void (async () => {
            try {
              await integrationsApi.saveConnection(authToken, {
                provider: suggestion.provider,
                account_id: accountId,
              })
              setDone(true)
              onConnected?.(suggestion.provider)
            } catch {
              setError('Connected but failed to save — please try again.')
            }
          })()
        },
        onError: err => setError(err.message ?? 'Connection failed'),
      })
    } catch (e) {
      setError((e as { message?: string }).message ?? 'Could not connect')
    } finally {
      setConnecting(false)
    }
  }

  if (done) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">
        <CheckCircle2 size={15} /> {providerLabel} connected — resuming…
      </div>
    )
  }

  return (
    <div className="w-full max-w-sm rounded-xl border border-amber-200 bg-amber-50/80 p-4 shadow-sm">
      <div className="mb-2 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100">
          <Plug size={13} className="text-amber-800" />
        </div>
        <p className="text-[13px] font-semibold text-neutral-900">
          {suggestion.provider === 'google_slides'
            ? 'Connect Google Slides to build your deck'
            : `${providerLabel} not connected`}
        </p>
      </div>
      <p className="mb-3 text-[12px] text-neutral-600">{suggestion.reason}</p>
      {error && <p className="mb-2 text-[12px] text-red-500">{error}</p>}
      <button
        type="button"
        onClick={handleConnect}
        disabled={connecting}
        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
      >
        {connecting ? <Loader2 size={12} className="animate-spin" /> : <Plug size={12} />}
        {connecting ? 'Connecting…' : `Connect ${providerLabel}`}
      </button>
    </div>
  )
}
