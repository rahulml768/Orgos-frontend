import { createApiClient } from './client'
import type { ApiResponse, Company, DepartmentTemplate, Department } from '@/types'

export interface CreateCompanyPayload {
  name: string
  website?: string
  industry?: string
  description?: string
  company_size?: string
  knowledge?: string
  /** IANA zone. Filled in from the browser by createCompany - see below. */
  timezone?: string
  target_audience?: string[]
  target_markets?: string[]
  competitors?: string[]
  goals?: string[]
}

/**
 * The zone this browser is in, or '' if it cannot say.
 *
 * The one moment the answer is free and certain. Everything the backend schedules - the
 * morning briefing, the proactive review, the weekly roster - runs on the company's zone,
 * and until one is stored it runs on UTC: a founder in Berlin gets their MORNING briefing
 * mid-afternoon, one in Sydney gets it before dawn. The feature works; it arrives at the
 * wrong end of the day, which for a morning briefing is the same as not working.
 *
 * Read here rather than inferred from a company address on purpose. A registered office is
 * frequently a different country from the person running the company, and geocoding one
 * would be a guess dressed as a fact. The browser is simply reporting where its user is.
 */
export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''
  } catch {
    return ''
  }
}

export const onboardingApi = {
  createCompany: async (token: string, data: CreateCompanyPayload): Promise<Company> => {
    const client = createApiClient(token)
    // Attached here rather than at every call site: this is the only moment a company is
    // created, and a caller that forgot it would leave that workspace on UTC forever with
    // nothing to show it had happened. An explicit timezone in `data` still wins.
    const body = { ...data, timezone: data.timezone || browserTimeZone() || undefined }
    const res = await client.post<ApiResponse<Company>>('/onboarding/company', body)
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
