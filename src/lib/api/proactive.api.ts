import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface ProactiveRunAck {
  status: string
  message: string
}

export const proactiveApi = {
  // Fire the self-initiated check-in now. The endpoint ACKs immediately and the
  // real work runs in the background - the resulting digest lands in the briefing
  // (and Slack + inbox), so the caller polls briefings.getLatest to see it appear.
  run: async (token: string): Promise<ProactiveRunAck | null> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<ProactiveRunAck>>('/proactive/run', {})
    return res.data.data
  },
}
