import { createApiClient } from './client'
import type { ApiResponse, Approval, Task, TaskOutput } from '@/types'

export interface WorkspaceSummary {
  id: string
  title: string
  department_name?: string
  assigned_to?: string
  status?: string
  workspace_status?: 'active' | 'done' | 'archived'
  source?: string
  chat_session_id?: string | null
  needs_approval: boolean
  pending_approval_count: number
  slide_count: number
  preview?: string
  has_deliverable?: boolean
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface WorkspaceDetail extends Task {
  workspace_title?: string
  needs_approval?: boolean
  pending_approvals?: Approval[]
  approvals?: Approval[]
  slide_count?: number
  preview?: string
  is_active?: boolean
  chat_session_id?: string | null
  output?: TaskOutput | null
}

export const workApi = {
  list: async (token: string, tab: 'active' | 'done' | 'all' = 'active'): Promise<WorkspaceSummary[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<WorkspaceSummary[]>>('/workspaces/', { params: { tab } })
    return res.data.data
  },

  get: async (token: string, id: string): Promise<WorkspaceDetail> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<WorkspaceDetail>>(`/workspaces/${id}`)
    return res.data.data
  },

  complete: async (token: string, id: string): Promise<WorkspaceDetail> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<WorkspaceDetail>>(`/workspaces/${id}/complete`, {})
    return res.data.data
  },
}
