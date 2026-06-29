import { createApiClient } from './client'
import type { ApiResponse, Company, DepartmentTemplate, Department } from '@/types'

export interface CreateCompanyPayload {
  name: string
  website?: string
  industry?: string
  description?: string
  company_size?: string
  knowledge?: string
  target_audience?: string[]
  target_markets?: string[]
  competitors?: string[]
  goals?: string[]
}

export const onboardingApi = {
  createCompany: async (token: string, data: CreateCompanyPayload): Promise<Company> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<Company>>('/onboarding/company', data)
    return res.data.data
  },

  getTemplates: async (token: string): Promise<DepartmentTemplate[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<DepartmentTemplate[]>>('/onboarding/departments/templates')
    return res.data.data
  },

  getRecommendations: async (
    token: string,
    params: { company_name: string; industries: string; company_size: string }
  ): Promise<(DepartmentTemplate & { ai_recommended: boolean })[]> => {
    const client = createApiClient(token)
    const query = new URLSearchParams(params).toString()
    const res = await client.get<ApiResponse<(DepartmentTemplate & { ai_recommended: boolean })[]>>(
      `/onboarding/departments/recommend?${query}`
    )
    return res.data.data
  },

  installDepartments: async (token: string, template_ids: string[]): Promise<Department[]> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<Department[]>>('/onboarding/departments/install', { template_ids })
    return res.data.data
  },

  complete: async (token: string): Promise<Company> => {
    const client = createApiClient(token)
    const res = await client.patch<ApiResponse<Company>>('/onboarding/complete')
    return res.data.data
  },
}
