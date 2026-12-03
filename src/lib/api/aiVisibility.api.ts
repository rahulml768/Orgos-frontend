import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

// One engine's numbers in a weekly scan; visible_rate counts answers that name us or cite our site.
export interface EngineStats {
  answered: number
  failed?: number
  web_search?: boolean
  mention_rate?: number
  visible_rate: number | null
  avg_position?: number | null
  our_site_cited?: number
}

export interface VisibilityGap {
  question: string
  competitors_named: string[]
}

export interface VisibilityStatus {
  tracking: { questions: string[]; competitors: string[]; enabled: boolean; since: string | null } | null
  engines: { connected: string[]; not_connected: string[] }
  history: { week_start: string; score: number | null; engines: Record<string, number | null> }[]
  latest: {
    week_start: string
    score: number | null
    engines: Record<string, EngineStats>
    share_of_voice: Record<string, number>
    gaps: VisibilityGap[]
    top_cited_sites: [string, number][]
    /** Each tracked brand's own rate, ours included. */
    brand_rates?: Record<string, number>
    insights?: {
      named_brands?: { name: string; rate: number }[]
      competitors?: { name: string; rate: number }[]
      cited_sites?: string[]
    }
    /** What to do to be named, site access first. */
    fixes?: string[]
  } | null
  change: {
    comparable: boolean
    reason?: string
    score_change?: number | null
    engines?: Record<string, number>
    won?: { question: string; engine: string }[]
    lost?: { question: string; engine: string }[]
  } | null
  scan: { status: 'running' | 'failed'; error: string | null; week_start: string; started_at?: string } | null
}

export const aiVisibilityApi = {
  status: async (token: string): Promise<VisibilityStatus> => {
    const res = await createApiClient(token).get<ApiResponse<VisibilityStatus>>('/ai-visibility/')
    return res.data.data
  },

  // Writes the fixed questions once and runs the baseline scan in the background.
  start: async (token: string): Promise<VisibilityStatus> => {
    const res = await createApiClient(token).post<ApiResponse<VisibilityStatus>>('/ai-visibility/start', {})
    return res.data.data
  },

  update: async (token: string, body: { questions?: string[]; competitors?: string[]; enabled?: boolean }): Promise<VisibilityStatus> => {
    const res = await createApiClient(token).patch<ApiResponse<VisibilityStatus>>('/ai-visibility/', body)
    return res.data.data
  },
}
