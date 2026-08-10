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
  /** How many candidates sit on this requisition right now, and where. */
  candidate_count?: number
  candidates_by_stage?: Record<string, number>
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

/** Whether the attached résumé looks like it belongs to the person who applied.
 *  A flag with its evidence, never a decision - `needs_human` is the only field that
 *  should gate anything, and a work address on a CV never sets it. */
export interface IdentityCheck {
  status: 'confirmed' | 'different_contact' | 'weak' | 'mismatch' | 'unreadable' | 'unstated' | 'no_resume'
  needs_human: boolean
  headline: string
  detail: string
  email_matches: boolean | null
  name_matches: boolean | null
  other_emails: string[]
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
    phone: string | null
    location: string | null
    /** Self-reported on the application form. null means unanswered, never zero years. */
    experience_years: number | null
    links: string[]
    /** One line naming what produced the number on the card. */
    score_reason: { source: 'checklist' | 'ai' | 'human'; text: string } | null
    /** Structured résumé fields - what a recruiter filters and sorts on. */
    skills: string[]
    current_title: string | null
    education: { qualification: string | null; institution: string | null; year: string | null }[]
    applied_at: string | null
    last_activity_at: string | null
    screened_at: string | null
    screened_by: string | null
    interviewed_at: string | null
    has_resume: boolean
    /** Whether the attached résumé looks like it belongs to this applicant. */
    identity: IdentityCheck | null
    listing_id: string | null
    /** Where they stand in THIS company's own steps. The stage says how far along the
     *  canonical spine they are; this says what the recruiter is waiting for. */
    step?: {
      configured: boolean
      process?: string | null
      step?: string | null
      step_key?: string | null
      step_number?: number | null
      total_steps?: number
      completed?: string[]
      next?: string | null
      /** Parked at this step by a decision. Invisible everywhere else - the stage does
       *  not change and neither does the step - so held people are the ones who quietly
       *  never hear back unless the board says it. */
      on_hold?: boolean
    }
    /** How many OTHER roles this person has been through here. */
    prior_applications: number
  }[]>
  /** The steps this role runs candidates through, frozen when the owner confirmed them. */
  process?: {
    name: string
    steps: {
      key: string
      name: string
      stage: string
      owner?: string
      required?: boolean
      interview?: { mode?: string; duration_minutes?: number; panel?: string[]; focus?: string }
    }[]
  } | null
  total: number
}

/** One headline number on the board, with its movement over the comparison window.
 *  `change_pct` is null when the previous window was empty - not zero. */
export interface BoardStat {
  value: number
  this_period: number
  previous_period: number
  change: number
  change_pct: number | null
  label: string
}

export interface BoardStats {
  period_days: number
  open_requisitions: BoardStat
  applications: BoardStat
  waiting_review: BoardStat
  interviews: BoardStat
  offers: BoardStat
}

/** Why a candidate has the score they have. The checklist half is arithmetic; the
 *  screen half is a model's judgement. They are kept apart on purpose. */
export interface ScoreExplanation {
  candidate_id: string
  name: string
  stage: string
  role: string | null
  headline: { label: string; value: number | null; unit: string; source: string | null }
  identity: IdentityCheck | null
  ats: {
    ran: boolean
    value_pct: number | null
    matched_count?: number
    must_total?: number
    passed: boolean
    formula?: string
    bar_pct?: number
    strict?: boolean
    bar_explained?: string
    headline: string
    why?: string
    steps: { n: number; title: string; detail: string }[]
    matched: { skill: string; how?: string; via?: string | null }[]
    missing: { skill: string }[]
    adjacent: { skill: string; via?: string }[]
    nice: {
      matched: { skill: string }[]
      missing: { skill: string }[]
      hit_rate_pct: number | null
    } | null
    summary?: string | null
  } | null
  screen: {
    value: number | null
    scale: number
    by: string
    by_label: string
    is_machine: boolean
    at: string | null
    awaiting_human: boolean
    notes: string | null
    evidence_used: string[]
    headline: string
    steps: { n: number; title: string; detail: string }[]
  } | null
  interview: {
    value: number | null
    scale: number
    at: string | null
    notes: string | null
    live_test: boolean
    test_task: string | null
    test_error: string | null
  } | null
  note: string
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
  /** From the parsed résumé - empty when nothing has been parsed for this person yet. */
  skills?: string[]
  experience_years?: number | null
}

export interface TalentHistory {
  id: string
  name: string
  email: string | null
  phone: string | null
  location: string | null
  experience_years: number | null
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

/** Adverse-impact audit. A group with fewer applicants than `minimum_group_for_rate`
 *  comes back with counts and a null rate - never a percentage over a handful of people. */
export interface BiasAuditGroup {
  group: string
  eligible: number
  selected: number
  selection_rate_pct: number | null
  impact_ratio: number | null
  reportable: boolean
  flagged: boolean
  note: string | null
}

export interface BiasAuditReport {
  window_days: number
  applicants: number
  self_identified: number
  self_identification_rate_pct: number | null
  minimum_group_for_rate: number
  impact_ratio_floor: number
  decision_points: {
    key: string
    title: string
    description: string
    automated: boolean
    eligible: number
    selected: number
    selection_rate_pct: number | null
    categories: {
      category: string
      groups: BiasAuditGroup[]
      benchmark_rate_pct: number | null
      reportable: boolean
      note: string | null
    }[]
    reportable: boolean
  }[]
  flagged: {
    decision_point: string
    category: string
    group: string
    impact_ratio: number | null
    selection_rate_pct: number | null
  }[]
  reportable: boolean
  note: string
}

export interface RetentionPolicy {
  retention_days: number
  consent_version: string
  consent_text: string
  explanation: string
  due: { candidate_id: string; stage: string; last_activity: string; days_held: number }[]
}

/** Where a role can be sent. `pull` channels are crawled from a feed we publish;
 *  `push` channels are APIs we call and need credentials. */
export interface DistributionChannel {
  key: string
  label: string
  delivery: 'pull' | 'push'
  configured: boolean
}

export interface DistributionChannels {
  channels: DistributionChannel[]
  feed_urls: { xml: string | null; json: string | null }
  note: string
}

/** How far one role got on one channel. `listed` means it is in a document a crawler can
 *  read - not that anyone has read it. Only a push channel can honestly report `live`. */
export interface DistributionStatus {
  channel: string
  state: 'listed' | 'submitted' | 'live' | 'withdrawn' | 'failed' | 'not_configured'
  detail: string | null
  url: string | null
  last_synced_at: string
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

// ── The company's own hiring steps, and when it can interview ────────────────

export interface HiringProcess {
  id?: string
  name: string
  hire_type?: string | null
  department_id?: string | null
  steps: import('./chat.api').HiringProcessStep[]
  is_default?: boolean
  updated_at?: string
}

export interface HiringProcessCatalog {
  processes: HiringProcess[]
  /** The skeleton to start from when nothing is saved - the same one the chat card falls
   *  back to, so the two screens never open with different starting points. */
  starter: import('./chat.api').HiringProcessStep[]
  /** Agents that exist in this workspace, so a step can be handed to one by name. */
  agents: { role: string; name?: string | null }[]
  stages: { stage: string; label: string; hint: string }[]
  stage_options: string[]
  interview_modes: string[]
  owner_options: string[]
  actions: { key: string; label: string; hooks: string[]; needs_approval: boolean }[]
}

/** When this company is available to interview. `configured` is false until a time zone
 *  has been recorded - and until then nothing proposes times automatically. */
export interface HiringScheduling {
  timezone: string | null
  work_days: number[]
  work_start: string
  work_end: string
  slot_minutes: number
  lead_time_hours: number
  horizon_days: number
  options_offered: number
  configured: boolean
}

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

  boardStats: async (token: string, days = 7): Promise<BoardStats> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<BoardStats>>('/hiring/board-stats', { params: { days } })
    return res.data.data
  },

  distributionChannels: async (token: string): Promise<DistributionChannels> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<DistributionChannels>>('/hiring/distribution')
    return res.data.data
  },

  distributionStatus: async (token: string, requisitionId: string): Promise<DistributionStatus[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<DistributionStatus[]>>(
      `/hiring/requisitions/${requisitionId}/distribution`)
    return res.data.data
  },

  distributionRetry: async (token: string, requisitionId: string): Promise<DistributionStatus[]> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<DistributionStatus[]>>(
      `/hiring/requisitions/${requisitionId}/distribution/retry`)
    return res.data.data
  },

  biasAudit: async (token: string, days = 365): Promise<BiasAuditReport> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<BiasAuditReport>>('/hiring/bias-audit',
      { params: { days } })
    return res.data.data
  },

  retention: async (token: string): Promise<RetentionPolicy> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<RetentionPolicy>>('/hiring/retention')
    return res.data.data
  },

  retentionSweep: async (token: string): Promise<{ due: number; erased: number; failed: number }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ due: number; erased: number; failed: number }>>(
      '/hiring/retention/sweep')
    return res.data.data
  },

  eraseCandidate: async (token: string, candidateId: string): Promise<{ erased: boolean }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ erased: boolean }>>(
      `/hiring/candidates/${candidateId}/erase`)
    return res.data.data
  },

  candidateScore: async (token: string, candidateId: string): Promise<ScoreExplanation> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<ScoreExplanation>>(
      `/hiring/candidates/${candidateId}/score`)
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

  searchTalent: async (token: string, q?: string, filters: {
    skill?: string
    minExperienceYears?: number
  } = {}): Promise<TalentSummary[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<TalentSummary[]>>('/hiring/talent', {
      params: {
        ...(q ? { q } : {}),
        ...(filters.skill ? { skill: filters.skill } : {}),
        ...(filters.minExperienceYears != null
          ? { min_experience_years: filters.minExperienceYears }
          : {}),
      },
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
  // ── Hiring process + interview hours ───────────────────────────────────────

  listProcesses: async (token: string): Promise<HiringProcessCatalog> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<HiringProcessCatalog>>('/hiring/processes')
    return res.data.data
  },

  saveProcess: async (token: string, body: {
    name?: string
    steps: import('./chat.api').HiringProcessStep[]
    hire_type?: string | null
    department_id?: string | null
    process_id?: string | null
    make_default?: boolean
  }): Promise<{ process: HiringProcess; reordered?: boolean; errors?: string[] }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ process: HiringProcess; reordered?: boolean; errors?: string[] }>>(
      '/hiring/processes', body)
    return res.data.data
  },

  getScheduling: async (token: string): Promise<HiringScheduling> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<HiringScheduling>>('/hiring/scheduling')
    return res.data.data
  },

  saveScheduling: async (token: string, body: Partial<HiringScheduling>): Promise<{ scheduling: HiringScheduling }> => {
    const client = createApiClient(token)
    const res = await client.put<ApiResponse<{ scheduling: HiringScheduling }>>('/hiring/scheduling', body)
    return res.data.data
  },

  /** The times a candidate would actually be offered - shown before anyone is sent any. */
  previewSlots: async (token: string, durationMinutes = 45): Promise<{ slots: string[]; timezone: string }> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<{ slots: string[]; timezone: string }>>(
      '/hiring/scheduling/preview', { params: { duration_minutes: durationMinutes } })
    return res.data.data
  },

  liftHold: async (token: string, candidateId: string, notes?: string): Promise<{ held: boolean }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ held: boolean }>>(
      `/hiring/candidates/${candidateId}/lift-hold`, { notes: notes ?? '' })
    return res.data.data
  },
}
