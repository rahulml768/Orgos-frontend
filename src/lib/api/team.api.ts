import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface TeamMember {
  id: string
  name: string
  email: string | null
  role: string
  /** Admin, PM or Executive - how the team says it. */
  role_label: string
  departments: { id: string | null; name: string; title: string }[]
  status: 'active' | 'invited'
  joined_at: string | null
  is_you: boolean
}

export interface ActivityEvent {
  id: string
  at: string
  actor: string
  actor_type: 'human' | 'agent' | 'system'
  verb: string
  subject: string
  kind: 'task' | 'approval' | 'team' | 'action'
  department: string | null
  detail: string | null
  /** For a status change: what it became. */
  to?: string
  /** The maker's job, e.g. "content lead". */
  role?: string | null
  /** Where clicking the entry goes, when the thing has a page. */
  link?: string | null
}

export interface ActivityPage {
  events: ActivityEvent[]
  next_before: string | null
}

export const teamApi = {
  members: async (token: string): Promise<TeamMember[]> => {
    const res = await createApiClient(token).get<ApiResponse<TeamMember[]>>('/team/members')
    return res.data.data
  },

  activity: async (
    token: string,
    params: { before?: string; kind?: string; department_id?: string; limit?: number } = {},
  ): Promise<ActivityPage> => {
    const res = await createApiClient(token).get<ApiResponse<ActivityPage>>('/activity', { params, timeout: 20000 })
    return res.data.data
  },
}
