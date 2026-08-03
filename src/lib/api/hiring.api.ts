import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

// ── Types ─────────────────────────────────────────────────────────────────────

export type HireKind = 'human' | 'native_agent' | 'external_agent'
export type HireType = 'human' | 'agent' | 'paid_external_agent' | 'either'

export interface Requisition {
  id: string
  title: string
  role_slug: string | null
  role_spec: { mission?: string }
  hire_type: HireType
  headcount: number
  status: string
  target_department_id: string | null
  approval_id: string | null
  created_at: string
  // Careers page. published_at is the switch - a slug alone only means the role has
  // had an address at some point, not that it is live.
  public_slug: string | null
  published_at: string | null
  public_description: string | null
  location: string | null
  employment_type: string | null
}

export interface Candidate {
  id: string
  requisition_id: string
  name: string
  kind: HireKind
  source: string | null
  stage: string
  screen_score: number | null
  interview_score: number | null
  reject_reason: string | null
  hired_employee_id: string | null
}

export interface Listing {
  id: string
  title: string
  kind: HireKind
  source: string | null
  vendor: string | null
  price_amount: number | null
  price_currency: string | null
  price_period: string | null
  status: string
  created_at: string
}

export interface Entitlement {
  id: string
  employee_id: string
  vendor: string | null
  price_amount: number | null
  price_currency: string | null
  price_period: string | null
  status: 'active' | 'paused' | 'cancelled'
  started_at: string
}

export interface PipelineView {
  requisition: {
    id: string
    title: string
    status: string
    hire_type: HireType
    headcount: number
  }
  candidates_by_stage: Record<string, {
    id: string
    name: string
    kind: HireKind
    screen: number | null
    interview: number | null
    source: string | null
    email: string | null
  }[]>
  total: number
}

export interface DeployResult {
  deployed?: boolean
  kind?: HireKind
  deploy_status?: string
  pricing?: string
  next?: string
}

// ── API ───────────────────────────────────────────────────────────────────────

export const hiringApi = {
  listRequisitions: async (token: string, status?: string): Promise<Requisition[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<Requisition[]>>('/hiring/requisitions', {
      params: status ? { status } : {},
    })
    return res.data.data
  },

  createRequisition: async (token: string, body: {
    title: string
    target_department_id?: string
    hire_type?: HireType
    role_slug?: string
    mission?: string
    headcount?: number
  }): Promise<Requisition> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<Requisition>>('/hiring/requisitions', body)
    return res.data.data
  },

  getPipeline: async (token: string, requisitionId: string): Promise<PipelineView> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<PipelineView>>(`/hiring/requisitions/${requisitionId}/pipeline`)
    return res.data.data
  },

  publishRequisition: async (token: string, requisitionId: string, body: {
    description?: string
    location?: string
    employment_type?: string
  } = {}): Promise<{ published: boolean; slug: string; company_slug: string | null; careers_path: string | null }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{
      published: boolean; slug: string; company_slug: string | null; careers_path: string | null
    }>>(`/hiring/requisitions/${requisitionId}/publish`, body)
    return res.data.data
  },

  unpublishRequisition: async (token: string, requisitionId: string): Promise<{ published: boolean }> => {
    const client = createApiClient(token)
    const res = await client.delete<ApiResponse<{ published: boolean }>>(
      `/hiring/requisitions/${requisitionId}/publish`)
    return res.data.data
  },

  listListings: async (token: string, kind?: HireKind): Promise<Listing[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<Listing[]>>('/hiring/listings', {
      params: kind ? { kind } : {},
    })
    return res.data.data
  },

  createListing: async (token: string, body: {
    title: string
    kind: HireKind
    source?: string
    profile?: Record<string, unknown>
    vendor?: string
    price_amount?: number
    price_currency?: string
    price_period?: string
    endpoint?: { url?: string; auth_header?: string }
  }): Promise<Listing> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<Listing>>('/hiring/listings', body)
    return res.data.data
  },

  addCandidate: async (token: string, requisitionId: string, body: {
    listing_id?: string
    name?: string
    kind?: HireKind
    source?: string
    profile?: Record<string, unknown>
  }): Promise<Candidate> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<Candidate>>(`/hiring/requisitions/${requisitionId}/candidates`, body)
    return res.data.data
  },

  screen: async (token: string, candidateId: string, score: number, passed: boolean, notes = ''): Promise<Candidate> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<Candidate>>(`/hiring/candidates/${candidateId}/screen`, { score, passed, notes })
    return res.data.data
  },

  interview: async (token: string, candidateId: string, score: number, passed: boolean, notes = ''): Promise<Candidate> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<Candidate>>(`/hiring/candidates/${candidateId}/interview`, { score, passed, notes })
    return res.data.data
  },

  makeOffer: async (token: string, candidateId: string, terms: Record<string, unknown> = {}): Promise<Candidate> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<Candidate>>(`/hiring/candidates/${candidateId}/offer`, { terms })
    return res.data.data
  },

  deploy: async (token: string, candidateId: string): Promise<DeployResult> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<DeployResult>>(`/hiring/candidates/${candidateId}/deploy`, {})
    return res.data.data
  },

  onboard: async (token: string, candidateId: string, rampPlan = '', firstTask = ''): Promise<{ onboarded?: boolean }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ onboarded?: boolean }>>(`/hiring/candidates/${candidateId}/onboard`, {
      ramp_plan: rampPlan,
      first_task: firstTask,
    })
    return res.data.data
  },

  listEntitlements: async (token: string): Promise<Entitlement[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<Entitlement[]>>('/hiring/entitlements')
    return res.data.data
  },

  setExternalStatus: async (token: string, employeeId: string, status: 'active' | 'paused'): Promise<{ status: string }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ status: string }>>(`/hiring/external-agents/${employeeId}/status`, { status })
    return res.data.data
  },

  removeExternalAgent: async (token: string, employeeId: string): Promise<{ removed: boolean; memories_purged: number }> => {
    const client = createApiClient(token)
    const res = await client.delete<ApiResponse<{ removed: boolean; memories_purged: number }>>(`/hiring/external-agents/${employeeId}`)
    return res.data.data
  },
}
