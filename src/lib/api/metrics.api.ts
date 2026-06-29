import { createApiClient } from './client'

export interface AgentUsageRow {
  agent_id: string | null
  agent_name: string | null
  agent_role: string | null
  department_id: string | null
  llm_calls: number
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  cost_usd: number
  tasks_started: number
  tasks_completed: number
  tasks_rejected: number
}

export interface UsageResponse {
  date_from: string
  date_to: string
  agents: AgentUsageRow[]
  totals: {
    llm_calls: number
    total_tokens: number
    cost_usd: number
    tasks_completed: number
    tasks_rejected: number
  }
}

export interface BudgetStatus {
  year: number
  month: number
  used_tokens: number
  used_cost_usd: number
  token_limit: number | null
  cost_limit_usd: number | null
  token_pct_used: number | null
  cost_pct_used: number | null
  alert_threshold: number
  alerts: string[]
  over_budget: boolean
  llm_calls: number
  tasks_completed: number
  tasks_rejected: number
}

export interface BudgetRequest {
  monthly_token_limit: number | null
  monthly_cost_limit_usd: number | null
  alert_threshold_pct: number
}

export const metricsApi = {
  getUsage: async (
    token: string,
    params: { date_from?: string; date_to?: string; agent_id?: string; department_id?: string },
  ): Promise<UsageResponse> => {
    const client = createApiClient(token)
    const res = await client.get<{ data: UsageResponse }>('/metrics/agents', { params })
    return res.data.data
  },

  getBudget: async (token: string): Promise<BudgetStatus> => {
    const client = createApiClient(token)
    const res = await client.get<{ data: BudgetStatus }>('/metrics/budget')
    return res.data.data
  },

  setBudget: async (token: string, body: BudgetRequest): Promise<void> => {
    const client = createApiClient(token)
    await client.put('/metrics/budget', body)
  },
}
