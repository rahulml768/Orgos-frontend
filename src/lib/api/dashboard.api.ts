import { createApiClient } from './client'
import type { ApiResponse, DashboardData } from '@/types'

export type WeekTarget = { metric: 'tasks_done' | 'approved' | 'leads_new'; target: number; label: string; current: number; pct: number }
export type WeekData = {
  week: string
  week_start: string
  goal: { headline: string; targets: WeekTarget[]; set_by: string } | null
  waiting: number
  done: { kind: 'task' | 'approved'; title: string; who: string; team: string | null; at: string | null }[]
  /** null means not counted for you (leads outside your departments, traffic not connected) - never 0. */
  results: { tasks_done: number; approved: number; leads_new: number | null; traffic: number | null
    /** Set when Analytics is connected but could not be read - why, in a few words. */
    traffic_note?: string }
  /** Who ran a tool in the last few minutes - actually running, not a status column. `title` is the
   *  brief they were handed (empty when the run had none); `doing` is what the latest tool does. */
  working: { title: string; who: string; team: string | null; since: string | null; doing: string }[]
  /** What each person handed back since Monday: how many pieces and the latest one. */
  worked: { who: string; team: string | null; count: number; last: string; at: string | null }[]
}

/** Website analytics (backend: app/services/analytics/site_analytics_service.py). Every number
 *  comes from a connected Google source; a source that is not connected or has no data says
 *  so in `error` and its numbers are absent, never zero-filled. */
export type NamedValue = { name: string; value: number }
export type Ga4Totals = { visitors: number; sessions: number; pageviews: number; key_events: number; revenue?: number }
export type SiteAnalytics = {
  days: number
  generated_at: string
  website: string | null
  ga4: {
    connected: boolean
    error?: string
    property?: string
    totals?: Ga4Totals
    previous?: Ga4Totals
    daily?: { date: string; visitors: number; sessions: number }[]
    channels?: NamedValue[]
    sources?: NamedValue[]
    landing_pages?: { page: string; value: number }[]
    devices?: NamedValue[]
    countries?: NamedValue[]
    realtime?: { active_now: number | null; per_minute: number[] }
  }
  gsc: {
    connected: boolean
    error?: string
    site?: string
    window?: { start: string; end: string }
    totals?: { clicks: number; impressions: number; ctr: number; position: number | null }
    previous?: { clicks: number; impressions: number; ctr: number; position: number | null }
    daily?: { date: string; clicks: number; impressions: number }[]
    queries?: { query: string; clicks: number; impressions: number; position: number }[]
    pages?: { page: string; clicks: number; impressions: number; position: number }[]
    countries?: { country: string; clicks: number; impressions: number; position: number }[]
  }
}

export const dashboardApi = {
  analytics: async (token: string, days: number, fresh = false): Promise<SiteAnalytics> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<SiteAnalytics>>('/dashboard/analytics', {
      params: { days, ...(fresh ? { fresh: true } : {}) },
    })
    return res.data.data
  },
  get: async (token: string): Promise<DashboardData> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<DashboardData>>('/dashboard/')
    return res.data.data
  },
  week: async (token: string): Promise<WeekData> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<WeekData>>('/dashboard/week')
    return res.data.data
  },
}
