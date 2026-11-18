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
  working: { title: string; who: string; team: string | null; since: string | null }[]
}

export const dashboardApi = {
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
