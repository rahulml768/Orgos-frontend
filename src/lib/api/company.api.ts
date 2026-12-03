import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface CompanyProfile {
  id: string
  name: string
  /** The company's public address (its careers page). Null until it first publishes
   *  something - the backend mints it at that moment, not at signup. */
  public_slug?: string | null
  website?: string
  industry?: string
  description?: string
  company_size?: string
  knowledge?: string
  timezone?: string
  logo_url?: string | null
  /** Where updates are mailed instead of the owner's login email; null means the login email. */
  updates_email?: string | null
  /** Where the company already posts, and two signup answers (migration 145). */
  linkedin_url?: string | null
  x_handle?: string | null
  heard_about?: string | null
  marketing_tools?: string[]
  onboarding_completed?: boolean
  created_at?: string
  target_audience: string[]
  target_markets: string[]
  competitors: string[]
  goals: string[]
}

export type CompanyProfileInput = {
  name?: string
  website?: string
  industry?: string
  description?: string
  company_size?: string
  knowledge?: string
  timezone?: string
  /** A small image data URL; an empty string removes the logo. */
  logo_url?: string
  /** An empty string goes back to the login email. */
  updates_email?: string
  /** An empty string clears one. */
  linkedin_url?: string
  x_handle?: string
  heard_about?: string
  marketing_tools?: string[]
  target_audience?: string[]
  target_markets?: string[]
  competitors?: string[]
  goals?: string[]
}

export interface CompanyGuardrails {
  max_workflow_runtime_minutes?: number | null
  max_workflow_step_failures?: number | null
  max_paid_spend_inr?: number | null
  max_daily_paid_spend_inr?: number | null
  max_daily_agent_failures?: number | null
  monitoring_enabled?: boolean
  alert_stale_approval_hours?: number | null
  /** ATS: every must-have required when true (default). */
  ats_strict?: boolean
  /** ATS: when not strict, % of must-haves needed to pass (e.g. 80). */
  ats_minimum_must_match?: number | null
  /** May Marketing post organic social copy that passed review without asking? Backend default: on. */
  auto_publish_organic?: boolean
}

export interface CompetitorSearch {
  status: 'idle' | 'running' | 'done' | 'failed'
  found?: number
  added?: string[]
  note?: string
}

export const companyApi = {
  getProfile: async (token: string): Promise<CompanyProfile> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<CompanyProfile>>('/company/profile')
    return res.data.data
  },

  /** Take the logo from the company's own website. An uploaded logo is kept unless `replace`. */
  logoFromWebsite: async (token: string, replace = false): Promise<{ logo_url: string | null; found: boolean; kept?: boolean }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ logo_url: string | null; found: boolean; kept?: boolean }>>(
      '/company/logo/from-website', null, { params: { replace }, timeout: 60000 })
    return res.data.data
  },

  /** Look for competitors again in the background; new ones are added to the list. */
  searchCompetitors: async (token: string): Promise<CompetitorSearch> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<CompetitorSearch>>('/company/competitors/search')
    return res.data.data
  },

  competitorSearchStatus: async (token: string): Promise<CompetitorSearch> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<CompetitorSearch>>('/company/competitors/search')
    return res.data.data
  },

  updateProfile: async (token: string, data: CompanyProfileInput): Promise<CompanyProfile> => {
    const client = createApiClient(token)
    const res = await client.patch<ApiResponse<CompanyProfile>>('/company/profile', data)
    return res.data.data
  },

  getGuardrails: async (token: string): Promise<CompanyGuardrails> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<CompanyGuardrails>>('/company/guardrails')
    return res.data.data
  },

  updateGuardrails: async (token: string, data: Partial<CompanyGuardrails>): Promise<CompanyGuardrails> => {
    const client = createApiClient(token)
    const res = await client.patch<ApiResponse<CompanyGuardrails>>('/company/guardrails', data)
    return res.data.data
  },
}
