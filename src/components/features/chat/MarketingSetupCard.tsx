'use client'

import { useEffect, useState } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { marketingFoundationApi, type MarketingFoundation } from '@/lib/api/marketing-foundation.api'
import { ConnectSuggestionsList } from './ConnectSuggestionsList'
import type { ConnectSuggestion } from '@/lib/api/chat.api'

export function MarketingSetupCard({ connectedProviders, onConnected }: {
  connectedProviders: Set<string>; onConnected?: (provider: string) => void
}) {
  const workspaceId = useAuthStore(s => s.activeWorkspace?.id)
  return <Progress key={workspaceId} workspaceId={workspaceId} connectedProviders={connectedProviders} onConnected={onConnected} />
}

function Progress({ workspaceId, connectedProviders, onConnected }: {
  workspaceId?: string; connectedProviders: Set<string>; onConnected?: (provider: string) => void
}) {
  const { getToken } = useAuthToken()
  const [data, setData] = useState<MarketingFoundation | null>(null)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setTimeout>
    async function load() {
      try {
        const token = await getToken()
        if (!token || !active) return
        const result = await marketingFoundationApi.get(token)
        if (!active) return
        if (result.documents.some(d => d.company_id !== workspaceId)) throw new Error('Workspace changed')
        setData(result); setError('')
        if (result.setup?.status !== 'ready' && (result.setup?.status === 'running' || (result.setup?.attempts ?? 0) < 3)) timer = setTimeout(() => void load(), 8000)
      } catch {
        if (active) { setError('Progress could not be refreshed. Your background work may still be running.'); timer = setTimeout(() => void load(), 15000) }
      }
    }
    void load()
    return () => { active = false; clearTimeout(timer) }
  }, [getToken, workspaceId, refresh])
  const states = new Set(connectedProviders)
  data?.connections?.filter(c => c.connected === true).forEach(c => states.add(c.provider))
  const suggestions: ConnectSuggestion[] = (data?.connections ?? []).filter(c => c.connected !== null).map(c => ({
    type: 'connect_tool_suggestion', provider: c.provider,
    reason: c.provider === 'google_search_console'
      ? 'Optional: use your actual search queries, clicks and rankings to prioritise SEO work.'
      : 'Optional: use actual traffic and page performance to inform the Marketing strategy.',
  }))
  const stage = data?.setup?.stage
  // Once the documents are saved the card steps back: the growth plan underneath is what the
  // founder came for, so the checklist becomes one line and the optional connections fold away.
  const ready = data?.setup?.status === 'ready'
  const DOCUMENTS: [string, string][] = [
    ['product_information', 'Product information'], ['competitor_analysis', 'Competitor analysis'],
    ['marketing_strategy', 'Marketing strategy'], ['brand_voice', 'Brand voice'], ['content_strategy', 'Content plan'],
  ]
  const connections = <ConnectSuggestionsList suggestions={suggestions} connectedProviders={states}
    onConnected={provider => { onConnected?.(provider); setRefresh(n => n + 1) }} />
  return <section className="mt-3 rounded-xl border border-gray-200 bg-white p-4" aria-label="Marketing setup progress">
    <h3 className="text-sm font-semibold text-gray-900">{ready ? 'Your Marketing workspace is ready' : 'Preparing your Marketing workspace'}</h3>
    <p role="status" className="mt-2 text-sm text-gray-600">{error || (data?.setup?.status === 'ready'
      ? 'Your documents are saved and ready to review.' : data?.setup?.status === 'failed'
        ? `Paused at ${stage}: ${data.setup.error || 'Setup will retry.'}`
        : stage === 'planning' ? 'Product research is gathered. I’m preparing your four-week plan.'
          : stage === 'documents' ? 'The plan is available. I’m writing and saving your five shared documents.'
            : 'I’m researching your product, competitors and brand guidance.')}</p>
    {ready ? (
      <p className="my-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-700" data-testid="setup-documents-done">
        {DOCUMENTS.map(([key, label]) => <span key={key}><span aria-hidden>✓</span> {label}</span>)}
      </p>
    ) : (
      <ul className="my-3 space-y-2 text-sm text-gray-700">{DOCUMENTS.map(([key, label]) => {
        const saved = data?.documents.some(d => d.document_key === key)
        return <li key={key}><span aria-hidden>{saved ? '✓' : stage === 'documents' ? '◉' : '○'}</span> {label} — {saved ? 'Saved · review available' : stage === 'documents' ? 'Preparing' : 'Pending'}</li>
      })}</ul>
    )}
    {ready ? (
      suggestions.length > 0 && (
        <details className="mb-1">
          <summary className="cursor-pointer text-sm text-gray-600">Optional: connect Search Console and Analytics for real traffic data</summary>
          {connections}
        </details>
      )
    ) : (
      <>
        <p className="text-xs text-gray-500">Connections are optional. Without readable reports, the draft uses website and public research and labels missing traffic/ranking data.</p>
        {connections}
      </>
    )}
    <div className="mt-3 flex gap-4 text-sm text-violet-700">
      <a href="/departments">Review Marketing documents</a>
      <button onClick={() => setRefresh(n => n + 1)}>Refresh progress</button>
    </div>
  </section>
}
