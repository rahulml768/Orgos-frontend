import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface DepartmentTool {
  provider: string
  required: boolean
  connected: boolean
}

export interface DepartmentEmployeeRow {
  id: string
  name: string
  role: string
  field?: string
  system_prompt?: string
  is_active: boolean
  /** Portrait slug assigned by the backend (app/data/agent_avatars.py). */
  avatar?: string
  /** 'director' | 'manager' | 'specialist' - where they sit in the department. */
  node_type?: string
  parent_id?: string | null
}

export interface CreateAgentRequest {
  name: string
  role: string
  description: string
  department_id?: string
  department_name?: string
}

export interface AgentSearchResult {
  id: string
  name: string
  role: string
  is_active: boolean
  department: {
    id: string
    name: string
  }
}

export interface DepartmentManager {
  user_id?: string
  name: string
  email?: string
  authority_type?: string
  department_role?: string | null
}

export interface DepartmentOverview {
  id: string
  name: string
  status: string
  installed_at: string
  employees: DepartmentEmployeeRow[]
  tools: DepartmentTool[]
  managers?: DepartmentManager[]
}

export const departmentsApi = {
  list: async (token: string): Promise<DepartmentOverview[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<DepartmentOverview[]>>('/departments/')
    return res.data.data
  },

  addTool: async (token: string, departmentId: string, provider: string): Promise<void> => {
    const client = createApiClient(token)
    await client.post(`/departments/${departmentId}/tools`, { provider })
  },

  removeTool: async (token: string, departmentId: string, provider: string): Promise<void> => {
    const client = createApiClient(token)
    await client.delete(`/departments/${departmentId}/tools/${encodeURIComponent(provider)}`)
  },

  uninstall: async (token: string, departmentId: string): Promise<void> => {
    const client = createApiClient(token)
    await client.delete(`/departments/${departmentId}`)
  },

  createAgent: async (token: string, payload: CreateAgentRequest): Promise<DepartmentEmployeeRow> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<DepartmentEmployeeRow>>('/departments/agents', payload)
    return res.data.data
  },

  searchAgents: async (token: string, query: string): Promise<AgentSearchResult[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<AgentSearchResult[]>>(
      `/departments/agents/search?q=${encodeURIComponent(query)}`,
    )
    return res.data.data ?? []
  },

  activateAgent: async (token: string, agentId: string): Promise<DepartmentEmployeeRow> => {
    const client = createApiClient(token)
    const res = await client.patch<ApiResponse<DepartmentEmployeeRow>>(
      `/departments/agents/${agentId}/activate`,
    )
    return res.data.data
  },

  promoteSession: async (token: string, sessionId: string): Promise<void> => {
    const client = createApiClient(token)
    await client.post(`/departments/sessions/${sessionId}/promote`)
  },

  discardSession: async (token: string, sessionId: string): Promise<void> => {
    const client = createApiClient(token)
    await client.post(`/departments/sessions/${sessionId}/discard`)
  },
}
