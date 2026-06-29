import { createApiClient } from './client'

export interface TaskForecast {
  task_text: string
  capability_tag: string
  likely_role: string | null
  agent_name: string | null
  agent_score: number | null
  estimated_minutes: number
  confidence: 'low' | 'medium' | 'high'
  risk_flags: string[]
  risk: 'low' | 'medium' | 'high'
}

export interface StepForecast {
  step_id: string
  role: string
  task_preview: string
  estimated_minutes: number
  risk: 'low' | 'medium' | 'high'
  risk_reason: string
  agent_name: string | null
  agent_score: number | null
}

export interface WorkflowForecast {
  template_slug: string
  steps: StepForecast[]
  estimated_total_minutes: number
  historical_avg_minutes: number | null
  historical_runs: number
  revision_probability: number
  bottleneck_role: string | null
  confidence: 'low' | 'medium' | 'high'
}

export interface DepartmentForecast {
  department_id: string
  health_score: number
  weekly_throughput: number
  avg_completion_minutes: number | null
  success_rate: number
  bottleneck_role: string | null
  weak_capabilities: Array<{
    role: string
    agent_name: string
    capability_tag: string
    score: number
    sample_count: number
  }>
  pending_approvals: number
  trend: 'improving' | 'stable' | 'declining'
  recent_runs: number
}

export const forecastsApi = {
  task: async (token: string, department_id: string, task: string): Promise<TaskForecast> => {
    const client = createApiClient(token)
    const res = await client.get<{ data: TaskForecast }>('/forecasts/task', {
      params: { department_id, task },
    })
    return res.data.data
  },

  workflow: async (token: string, department_id: string, template_slug: string): Promise<WorkflowForecast> => {
    const client = createApiClient(token)
    const res = await client.get<{ data: WorkflowForecast }>('/forecasts/workflow', {
      params: { department_id, template_slug },
    })
    return res.data.data
  },

  department: async (token: string, department_id: string): Promise<DepartmentForecast> => {
    const client = createApiClient(token)
    const res = await client.get<{ data: DepartmentForecast }>('/forecasts/department', {
      params: { department_id },
    })
    return res.data.data
  },
}
