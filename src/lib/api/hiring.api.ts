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
    /** Auto-screen finished but a person must decide (human fail stays at sourced). */
    awaiting_decision?: boolean
    screen_notes?: string | null
    reject_reason?: string | null
    /** Deterministic ATS checklist result for this role's must/nice skills. */
    ats?: {
      matched_must?: string[]
      missed_must?: string[]
      matched_nice?: string[]
      missed_nice?: string[]
      adjacent_must?: Record<string, string>
      passed?: boolean
      skipped?: boolean
      must_match_pct?: number | null
      policy?: { strict?: boolean; minimum_must_match?: number }
      explanation?: {
        matched?: { skill: string; how?: string; via?: string | null }[]
        missing?: { skill: string }[]
        adjacent?: { skill: string; via?: string }[]
        nice_matched?: { skill: string }[]
        nice_missing?: { skill: string }[]
        summary?: string
      }
    } | null
    source: string | null
    email: string | null
    has_resume: boolean
    listing_id: string | null
    /** How many OTHER roles this person has been through here. */
    prior_applications: number
  }[]>
  total: number
}

/** A person in the talent pool - one record, however many roles they applied to. */
export interface TalentSummary {
  id: string
  name: string
  kind: HireKind
  email: string | null
  source: string | null
  status: string
  first_seen: string
  total_applications: number
  last_stage: string | null
  has_resume: boolean
}

export interface TalentHistory {
  id: string
  name: string
  email: string | null
  phone: string | null
  location: string | null
  links: string[]
  has_resume: boolean
  first_seen: string
  total_applications: number
  applications: {
    candidate_id: string
    requisition_id: string
    role: string | null
    stage: string
    screen_score: number | null
    interview_score: number | null
    reject_reason: string | null
    applied_at: string
  }[]
}

/** Hiring funnel analytics. Every figure carries the sample it was measured from -
 *  `null` means "not measured", which is never the same as zero. */
export interface HiringAnalytics {
  requisitions: number
  candidates: number
  funnel: {
    steps: {
      stage: string
      count: number
      from_previous_pct: number | null
      from_applied_pct: number | null
    }[]
    rejected: number
    withdrawn: number
    biggest_drop: { from: string; to: string; lost: number; drop_pct: number | null } | null
  }
  time_to_hire: {
    median_days: number | null
    fastest_days: number | null
    slowest_days: number | null
    measured_hires: number
    not_measurable: number
    stages: Record<string, { median_days: number | null; measured: number }>
  }
  sources: {
    source: string
    applied: number
    screened: number
    interviewed: number
    hired: number
    hire_rate_pct: number | null
  }[]
  stalls: {
    requisition_id: string
    title: string
    status: string
    candidates: number
    idle_days: number
  }[]
}

export type Recommendation = 'strong_yes' | 'yes' | 'no' | 'strong_no'

/** One panel member's assessment. `hidden` means the viewer has not filed theirs yet,
 *  so only the fact that it exists is shown - not what it says. */
export interface InterviewFeedback {
  id?: string
  interviewer: string
  interviewer_type: 'human' | 'agent'
  round: string | null
  overall_score?: number | null
  recommendation?: Recommendation | null
  competencies?: { name: string; score: number | null; notes: string | null }[]
  notes?: string | null
  submitted_at: string
  hidden: boolean
}

export interface FeedbackPanel {
  candidate_id: string
  feedback: InterviewFeedback[]
  locked: boolean
  lock_reason: string | null
  summary: {
    submissions: number
    median_score: number | null
    score_spread: number | null
    recommendations: Partial<Record<Recommendation, number>>
    split_decision: boolean
    verdict: string | null
  } | null
}

export interface InterviewKit {
  competencies?: { name: string; description?: string }[]
  questions?: string[]
}

export interface OfferLetter {
  id: string
  candidate_id: string
  version: number
  terms: Record<string, string | number>
  missing_fields: string[]
  status: 'draft' | 'sent' | 'accepted' | 'declined' | 'withdrawn'
  created_by: string | null
  sent_at: string | null
  responded_at: string | null
  created_at: string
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

  // ── Interview feedback ──────────────────────────────────────────────────────

  getInterviewKit: async (token: string, requisitionId: string): Promise<InterviewKit> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<InterviewKit>>(`/hiring/requisitions/${requisitionId}/interview-kit`)
    return res.data.data
  },

  setInterviewKit: async (token: string, requisitionId: string, kit: InterviewKit): Promise<{ kit: InterviewKit }> => {
    const client = createApiClient(token)
    const res = await client.put<ApiResponse<{ kit: InterviewKit }>>(
      `/hiring/requisitions/${requisitionId}/interview-kit`,
      { competencies: kit.competencies ?? [], questions: kit.questions ?? [] })
    return res.data.data
  },

  /** `asInterviewer` opts into the anti-anchoring rule: the panel stays hidden until
   *  that person has filed their own. Omit it to read as whoever runs the process. */
  listFeedback: async (token: string, candidateId: string, asInterviewer?: string): Promise<FeedbackPanel> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<FeedbackPanel>>(`/hiring/candidates/${candidateId}/feedback`, {
      params: asInterviewer ? { as_interviewer: asInterviewer } : {},
    })
    return res.data.data
  },

  submitFeedback: async (token: string, candidateId: string, body: {
    interviewer: string
    round?: string
    overall_score?: number
    recommendation?: Recommendation
    competencies?: { name: string; score?: number | null; notes?: string }[]
    notes?: string
  }): Promise<{ submitted: boolean }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ submitted: boolean }>>(
      `/hiring/candidates/${candidateId}/feedback`, body)
    return res.data.data
  },

  // ── Offer letters ───────────────────────────────────────────────────────────

  draftOfferLetter: async (token: string, candidateId: string, terms: Record<string, unknown>): Promise<{
    offer: OfferLetter; missing_fields: string[]; ready_to_send: boolean; note: string
  }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{
      offer: OfferLetter; missing_fields: string[]; ready_to_send: boolean; note: string
    }>>(`/hiring/candidates/${candidateId}/offer-letter`, { terms })
    return res.data.data
  },

  listOfferLetters: async (token: string, candidateId: string): Promise<OfferLetter[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<OfferLetter[]>>(`/hiring/candidates/${candidateId}/offer-letters`)
    return res.data.data
  },

  /** The letter is behind auth, so it is fetched and opened rather than linked. */
  previewOfferLetter: async (token: string, offerId: string): Promise<string> => {
    const client = createApiClient(token)
    const res = await client.get<string>(`/hiring/offer-letters/${offerId}/preview`, {
      responseType: 'text',
    })
    return res.data
  },

  sendOfferLetter: async (token: string, offerId: string): Promise<{ sent: boolean }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ sent: boolean }>>(`/hiring/offer-letters/${offerId}/send`, {})
    return res.data.data
  },

  recordOfferResponse: async (token: string, offerId: string, accepted: boolean, note = ''): Promise<{ recorded: boolean }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ recorded: boolean }>>(
      `/hiring/offer-letters/${offerId}/response`, { accepted, note })
    return res.data.data
  },

  analytics: async (token: string, requisitionId?: string): Promise<HiringAnalytics> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<HiringAnalytics>>('/hiring/analytics', {
      params: requisitionId ? { requisition_id: requisitionId } : {},
    })
    return res.data.data
  },

  searchTalent: async (token: string, q?: string): Promise<TalentSummary[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<TalentSummary[]>>('/hiring/talent', {
      params: q ? { q } : {},
    })
    return res.data.data
  },

  talentHistory: async (token: string, listingId: string): Promise<TalentHistory> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<TalentHistory>>(`/hiring/talent/${listingId}`)
    return res.data.data
  },

  /** Fetches the résumé as a blob - it is behind auth, so it cannot be a plain href. */
  downloadResume: async (token: string, candidateId: string): Promise<Blob> => {
    const client = createApiClient(token)
    const res = await client.get<Blob>(`/hiring/candidates/${candidateId}/resume`, {
      responseType: 'blob',
      validateStatus: () => true,
    })
    const blob = res.data
    // Axios turns error JSON into a blob too - surface that instead of a corrupt download.
    if (res.status >= 400) {
      let message = 'Résumé file is missing'
      try {
        const text = await blob.text()
        const parsed = JSON.parse(text) as { message?: string }
        if (parsed?.message) message = parsed.message
      } catch { /* keep default */ }
      throw new Error(message)
    }
    const rawType = res.headers['content-type']
    const type = (typeof rawType === 'string' ? rawType : blob.type) || 'application/octet-stream'
    return blob.type === type ? blob : new Blob([blob], { type })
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
