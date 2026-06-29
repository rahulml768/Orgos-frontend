'use client'

import { CheckCircle2 } from 'lucide-react'
import type { ConnectSuggestion } from '@/lib/api/chat.api'
import { ConnectToolCard } from './ConnectToolCard'

function providerLabel(provider: string) {
  return provider.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export function ConnectSuggestionsList({
  suggestions,
  connectedProviders,
  onConnected,
}: {
  suggestions: ConnectSuggestion[]
  connectedProviders: Set<string>
  onConnected?: (provider: string) => void
}) {
  if (!suggestions.length) return null

  const pending = suggestions.filter(s => !connectedProviders.has(s.provider))
  const done = suggestions.filter(s => connectedProviders.has(s.provider))

  return (
    <div className="mt-2 space-y-2">
      {pending.map((suggestion, i) => (
        <ConnectToolCard
          key={`${suggestion.provider}-${i}`}
          suggestion={suggestion}
          onConnected={onConnected}
        />
      ))}
      {done.map((suggestion, i) => (
        <div
          key={`connected-${suggestion.provider}-${i}`}
          className="flex items-center gap-2 rounded-[10px] border border-[#E8E8EC] bg-white px-4 py-2.5 text-[13px] text-[#72727E]"
        >
          <CheckCircle2 size={15} className="text-green-600" />
          {providerLabel(suggestion.provider)} is connected
        </div>
      ))}
    </div>
  )
}
