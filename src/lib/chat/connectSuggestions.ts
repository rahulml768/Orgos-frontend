import type { ConnectSuggestion } from '@/lib/api/chat.api'

export function suggestionsFromMessage(
  suggestions?: ConnectSuggestion[] | null,
  single?: ConnectSuggestion | null,
): ConnectSuggestion[] {
  if (suggestions?.length) return suggestions
  if (single) return [single]
  return []
}

export function collectConnectFromAction(
  list: ConnectSuggestion[],
  action: Record<string, unknown>,
): void {
  const t = action.type as string
  if (t === 'connect_tool_suggestion') {
    const provider = action.provider as string
    if (!provider || list.some(s => s.provider === provider)) return
    list.push({
      type: 'connect_tool_suggestion',
      provider,
      reason: (action.reason as string) || 'Needed for this task',
    })
    return
  }
  if (t === 'integrations_needed') {
    for (const provider of (action.missing as string[]) ?? []) {
      if (!provider || list.some(s => s.provider === provider)) continue
      list.push({
        type: 'connect_tool_suggestion',
        provider,
        reason: 'Needed for this task',
      })
    }
  }
}
