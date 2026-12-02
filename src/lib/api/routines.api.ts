import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

// pending = waiting for its one start approval; after that it runs until paused or cancelled.
export type RoutineStatus = 'pending' | 'active' | 'paused' | 'failed' | 'cancelled'
export type RoutineCadence = 'daily' | 'weekly' | 'monthly'

// The newest run in brief, so the list can say how the last one went without a second request.
export interface RoutineLastRun {
  status: 'running' | 'done' | 'blocked' | 'failed'
  summary: string
  started_at: string
  went_out: number
  failed: number
  held: number
}

export interface Routine {
  id: string
  title: string
  brief: string
  team: string | null
  status: RoutineStatus
  /** The schedule in one plain line, e.g. "Every Monday at 09:00 (Asia/Kolkata)". */
  schedule: string
  cadence: RoutineCadence
  weekday: number | null
  month_day: number | null
  run_at: string
  timezone: string
  next_run_at: string | null
  last_run_at: string | null
  last_error: string | null
  last_run?: RoutineLastRun | null
}

// One item a run raised: went out under the standing approval, or held for the founder.
export interface RoutineRunItem {
  id: string
  title: string | null
  type: string | null
  outcome?: string
  message?: string
}

export interface RoutineRun {
  id: string
  scheduled_for: string
  status: 'running' | 'done' | 'blocked' | 'failed'
  summary: string | null
  needs_founder: string | null
  approvals: RoutineRunItem[]
  went_out: RoutineRunItem[]
  started_at: string
  finished_at: string | null
}

export interface CreateRoutinePayload {
  title: string
  brief: string
  cadence: RoutineCadence
  run_at: string
  timezone?: string
  weekday?: string
  month_day?: number
  team?: string
}

export const routinesApi = {
  list: async (token: string): Promise<Routine[]> => {
    const res = await createApiClient(token).get<ApiResponse<Routine[]>>('/routines/')
    return res.data.data ?? []
  },

  create: async (token: string, payload: CreateRoutinePayload): Promise<Routine> => {
    const res = await createApiClient(token).post<ApiResponse<Routine>>('/routines/', payload)
    return res.data.data
  },

  // start is the one approval; pause and resume keep the same schedule.
  act: async (token: string, id: string, action: 'start' | 'pause' | 'resume'): Promise<Routine> => {
    const res = await createApiClient(token).patch<ApiResponse<Routine>>(`/routines/${id}`, { action })
    return res.data.data
  },

  cancel: async (token: string, id: string): Promise<Routine> => {
    const res = await createApiClient(token).delete<ApiResponse<Routine>>(`/routines/${id}`)
    return res.data.data
  },

  runs: async (token: string, id: string, limit = 10): Promise<RoutineRun[]> => {
    const res = await createApiClient(token).get<ApiResponse<RoutineRun[]>>(`/routines/${id}/runs`, { params: { limit } })
    return res.data.data ?? []
  },
}
