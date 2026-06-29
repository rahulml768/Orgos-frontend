import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface Briefing {
  id: string
  content: string
  approvals_count: number
  tasks_count: number
  sent_at: string
  opened_at?: string | null
}

export const briefingsApi = {
  getLatest: async (token: string): Promise<Briefing | null> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<Briefing | null>>('/briefings/latest')
    return res.data.data
  },

  generate: async (token: string): Promise<Briefing | null> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<Briefing | null>>('/briefings/generate', {})
    return res.data.data
  },
}
