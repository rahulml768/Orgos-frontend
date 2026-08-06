import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface Briefing {
  id: string
  content: string
  approvals_count: number
  tasks_count: number
  sent_at: string
  opened_at?: string | null
  /**
   * What this actually is. `daily_briefings` holds four different things now - the morning
   * check-in, a campaign alert, a meeting brief and the nudge after a meeting - and
   * without this the newest one rendered under whatever heading the UI had hardcoded. A
   * 3pm meeting brief wore the morning briefing's name.
   *
   * Optional because rows written before migration 058 have no kind; treat missing as
   * 'daily', which is what they were.
   */
  kind?: string | null
  subject_id?: string | null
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
