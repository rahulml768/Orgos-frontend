import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface EmployeeChatSession {
  id: string
  title: string
  created_at: string
  updated_at: string
  employee_id: string
  department_id?: string
  session_kind: 'employee' | 'alex'
  employee_name?: string
  employee_role?: string
  employee_avatar?: string
  department_name?: string
}

export interface EmployeeStatus {
  employee_id: string
  name: string
  role: string
  department?: string
  availability: string
  active_workflows: Array<{
    run_id?: string
    workflow?: string
    status?: string
    steps?: string[]
  }>
  tasks: Array<{
    id?: string
    title?: string
    status?: string
    due_date?: string
  }>
  recent_actions: Array<{
    action_type?: string
    summary?: string
    at?: string
  }>
  recent_memory: Array<{ content?: string; at?: string }>
  generated_at: string
}

export interface EmployeeReport {
  employee_id: string
  name: string
  role: string
  report: string
  status: EmployeeStatus
  generated_at: string
}

export interface TeamStandupMember {
  employee_id: string
  name: string
  role: string
  department?: string
  availability?: string
  report: string
}

export interface TeamStandup {
  department_id?: string | null
  member_count: number
  members: TeamStandupMember[]
  summary: string
  generated_at: string
}

export interface EmployeeOnboarding {
  agent: { id: string; name: string; role: string; field?: string }
  company: { name: string; what: string }
  department: string
  director: string
  job: string
  tools: Array<{ provider: string; connected: boolean }>
  week: {
    mission: string
    items: Array<{ day?: string; what: string; done_when?: string }>
  }
  directions: Array<{ id?: string; text: string; at?: string }>
  readback: { understood: string[]; questions: string[] }
  confirmed_at: string | null
}

export const employeesApi = {
  getOnboarding: async (token: string, employeeId: string, refresh = false): Promise<EmployeeOnboarding> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<EmployeeOnboarding>>(
      `/employees/${employeeId}/onboarding`, { params: refresh ? { refresh: true } : undefined },
    )
    return res.data.data
  },

  confirmOnboarding: async (token: string, employeeId: string): Promise<EmployeeOnboarding> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<EmployeeOnboarding>>(
      `/employees/${employeeId}/onboarding/confirm`,
    )
    return res.data.data
  },

  correctOnboarding: async (token: string, employeeId: string, note: string): Promise<EmployeeOnboarding> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<EmployeeOnboarding>>(
      `/employees/${employeeId}/onboarding/correct`, { note },
    )
    return res.data.data
  },

  createChatSession: async (token: string, employeeId: string): Promise<EmployeeChatSession> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<EmployeeChatSession>>(
      `/employees/${employeeId}/chat/sessions`,
    )
    return res.data.data
  },

  getStatus: async (token: string, employeeId: string): Promise<EmployeeStatus> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<EmployeeStatus>>(`/employees/${employeeId}/status`)
    return res.data.data
  },

  getReport: async (token: string, employeeId: string): Promise<EmployeeReport> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<EmployeeReport>>(`/employees/${employeeId}/report`)
    return res.data.data
  },

  teamStandup: async (token: string, departmentId?: string): Promise<TeamStandup> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<TeamStandup>>('/employees/standup', {
      department_id: departmentId ?? null,
    })
    return res.data.data
  },
}
