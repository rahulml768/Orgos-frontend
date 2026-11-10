'use client'

import { useState } from 'react'
import { CheckCircle2, Loader2, Plug } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { startConnect } from '@/lib/integrations/connect'
import type { ConnectSuggestion } from '@/lib/api/chat.api'

export function ConnectToolCard({
  suggestion,
  onConnected,
  onBeforeConnect,
}: {
  suggestion: ConnectSuggestion
  onConnected?: (provider: string) => void
  /** Called just before a flow that may leave the page, so the caller can record what
   *  should happen when the browser comes back. The hosted OAuth page does not return
   *  to this component - it returns to a fresh one. */
  onBeforeConnect?: () => void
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
      if (!companyId) throw new Error('Workspace not found - please refresh')

      onBeforeConnect?.()

      const outcome = await startConnect({
        authToken,
        provider: suggestion.provider,
        companyId,
        onConnected,
      })

      if (outcome.status === 'connected') {
        setDone(true)
      } else if (outcome.status === 'failed') {
        setError(outcome.error)
      }
      // 'redirecting' - the browser is leaving for the hosted sign-in page; there is no
      // "done" state to show because this card will not be here when they come back.
    } catch (e) {
      // The server's own reason, not axios's "Request failed with status code 503". A tool
      // with no connector set up on our side is ours to fix, and says so in plain words.
      const res = (e as { response?: { data?: { code?: string; message?: string } } }).response?.data
      if (res?.code === 'COMPOSIO_TOOLKIT_NOT_CONFIGURED' || res?.code === 'PIPEDREAM_NOT_CONFIGURED') {
        setError(`${providerLabel} can't be connected yet - we're still setting it up on our side. Your team will work without it for now.`)
      } else {
        setError(res?.message || (e as { message?: string }).message || 'Could not connect')
      }
    } finally {
      setConnecting(false)
    }
  }

  if (done) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">
        <CheckCircle2 size={15} /> {providerLabel} connected - resuming…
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
