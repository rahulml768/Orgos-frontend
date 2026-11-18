import { createApiClient } from './client'
import type { ApiResponse, Company, DepartmentTemplate, Department, TemplateModule } from '@/types'

export interface CreateCompanyPayload {
  name: string
  website?: string
  industry?: string
  description?: string
  company_size?: string
  knowledge?: string
  /** IANA zone. Filled in from the browser by createCompany - see below. */
  timezone?: string
  linkedin_url?: string
  x_handle?: string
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

export interface LearnedFact {
  label: string
  value: string
  /** false when the site never stated it - kept, because the gaps are the useful half. */
  stated: boolean
  /** Which part of the fact sheet it came from. Older backends leave it out. */
  origin?: 'site' | 'founder' | 'document' | 'profile'
  source?: string
}

/** Something the system asked the founder and is still waiting on. */
export interface LearnedQuestion {
  id: string
  question: string
  kind: string
}

export interface LearnedRival {
  name: string
  domain: string
  what_they_do: string
  /** Set for rivals the search found; absent for ones the founder named. */
  url?: string
  found_by?: 'search'
}

export interface OnboardingLearned {
  status: 'ready' | 'working' | 'nothing_to_read' | 'unknown'
  company: string
  site: string
  source: string
  facts: LearnedFact[]
  gaps: string[]
  brand: {
    category?: string
    category_confidence?: number
    category_is_not?: string[]
    positioning?: string
    worldview?: string
    primary_message?: string
    audience?: string[]
    proof_allowed?: string[]
    proof_not_allowed?: string[]
  }
  competitors: LearnedRival[]
  questions: string[]
  /** The same questions with ids, answerable through alexApi.answerQuestion. */
  open_questions?: LearnedQuestion[]
  /** Filenames of documents read into the fact sheet. */
  documents?: string[]
}

export interface GapAnswer {
  label: string
  answer: string
}

export interface UploadedDocument {
  filename: string
  facts: string[]
  chars: number
  learned: OnboardingLearned
}

export interface BrandColor {
  hex: string
  use?: string
  name?: string
}

export interface BrandVoiceRule {
  dimension: string
  guideline: string
  say?: string
  never?: string
}

export interface BrandStrategy {
  category: string
  positioning: string
  primary_message: string
  worldview: string
  audience: string[]
}

/** The brand signup set from the site, as the confirm step shows it. */
export interface BrandReview {
  status: 'working' | 'partial' | 'ready'
  has: { strategy: boolean; visuals: boolean; voice: boolean }
  confirmed: boolean
  confirmed_at?: string | null
  founder_set: string[]
  strategy: BrandStrategy & { category_is_not: string[] }
  visuals: {
    logo_url: string | null
    /** 'founder' once they uploaded one; 'site' when it was read off their site. */
    logo_source?: 'founder' | 'site' | null
    colors: BrandColor[]
    typography: string[]
    imagery_style: string
    terms: string[]
  }
  voice: BrandVoiceRule[]
  /** One line said three ways, to pick the one that sounds like you; empty until asked for. */
  voice_samples?: BrandVoiceSample[]
  voice_pick?: BrandVoiceSample | null
}

export interface BrandVoiceSample {
  label: string
  line: string
}

export interface BrandReviewChanges {
  strategy?: Partial<BrandStrategy>
  colors?: BrandColor[]
  voice?: BrandVoiceRule[]
  /** null takes a pick back. */
  voice_pick?: BrandVoiceSample | null
  confirm?: boolean
}

/** The sentence the backend wrote for the founder, or a fallback. */
export function apiErrorMessage(e: unknown, fallback: string): string {
  const data = (e as { response?: { data?: { message?: unknown; detail?: unknown } } })
    ?.response?.data
  if (typeof data?.message === 'string' && data.message) return data.message
  if (typeof data?.detail === 'string' && data.detail) return data.detail
  return fallback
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

  /** `modules` picks the parts of a department that comes in parts (Marketing); left out installs everything. */
  installDepartments: async (token: string, template_ids: string[], modules?: string[]): Promise<(Department & { setup_session_id?: string })[]> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<(Department & { setup_session_id?: string })[]>>(
      '/onboarding/departments/install', modules ? { template_ids, modules } : { template_ids })
    return res.data.data
  },

  /** Marketing's modules for this workspace: which are installed, which can still be added. */
  getMarketingModules: async (token: string): Promise<{ installed: boolean; modules: TemplateModule[] }> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<{ installed: boolean; modules: TemplateModule[] }>>('/onboarding/departments/marketing/modules')
    return res.data.data
  },

  /** Add modules to the Marketing team that is already installed; nobody there is touched. */
  addMarketingModules: async (token: string, modules: string[]): Promise<{ installed: boolean; modules: TemplateModule[]; added: string[] }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ installed: boolean; modules: TemplateModule[]; added: string[] }>>(
      '/onboarding/departments/marketing/modules', { modules })
    return res.data.data
  },

  /**
   * What signup read about this company, for the empty chat screen to render.
   *
   * Polled rather than pushed: the research runs in a background thread for roughly a
   * hundred seconds after signup, so a founder can easily reach the chat before it
   * finishes. `status` says which of those it is - `working` is a reason to wait, not a
   * blank screen.
   */
  learned: async (token: string): Promise<OnboardingLearned> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<OnboardingLearned>>('/onboarding/learned')
    return res.data.data
  },

  /**
   * Close gaps the site left ("Pricing: not stated") in the founder's own words. Stored
   * exactly as typed; returns the refreshed `learned` payload with those gaps gone.
   */
  answerGaps: async (token: string, answers: GapAnswer[]): Promise<OnboardingLearned> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<OnboardingLearned>>('/onboarding/gaps', { answers })
    return res.data.data
  },

  /** A pitch deck, pricing sheet or one-pager, read into the fact sheet. */
  uploadDocument: async (token: string, file: File): Promise<UploadedDocument> => {
    const client = createApiClient(token)
    const form = new FormData()
    form.append('file', file)
    const res = await client.post<ApiResponse<UploadedDocument>>('/onboarding/documents', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data.data
  },

  removeDocument: async (token: string, filename: string): Promise<OnboardingLearned> => {
    const client = createApiClient(token)
    const res = await client.delete<ApiResponse<OnboardingLearned>>(
      `/onboarding/documents/${encodeURIComponent(filename)}`,
    )
    return res.data.data
  },

  getBrand: async (token: string): Promise<BrandReview> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<BrandReview>>('/onboarding/brand')
    return res.data.data
  },

  /** "Looks right" is `{ confirm: true }`; an edit sends only the parts that changed. */
  reviewBrand: async (token: string, changes: BrandReviewChanges): Promise<BrandReview> => {
    const client = createApiClient(token)
    const res = await client.patch<ApiResponse<BrandReview>>('/onboarding/brand', changes)
    return res.data.data
  },

  /** Writes the three sample lines once; later calls return the same three. */
  brandVoiceSamples: async (token: string): Promise<BrandReview> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<BrandReview>>('/onboarding/brand/voice-samples')
    return res.data.data
  },

  /** Replace the site's logo with the founder's own (PNG, JPG or WebP, up to 5 MB). */
  uploadLogo: async (token: string, file: File): Promise<BrandReview & { logo_persisted?: boolean }> => {
    const client = createApiClient(token)
    const form = new FormData()
    form.append('file', file)
    const res = await client.post<ApiResponse<BrandReview & { logo_persisted?: boolean }>>(
      '/onboarding/brand/logo', form, { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    return res.data.data
  },

  /**
   * The captured logo as an object URL. Fetched rather than linked: the endpoint needs the
   * bearer token, which an <img src> cannot send. The caller revokes it.
   */
  brandLogo: async (token: string): Promise<string | null> => {
    const client = createApiClient(token)
    try {
      const res = await client.get<Blob>('/onboarding/brand/logo', { responseType: 'blob' })
      return URL.createObjectURL(res.data)
    } catch {
      return null
    }
  },

  /** `plan_session_id` is the chat thread where Alex writes the first growth plan. */
  complete: async (token: string): Promise<Company & { plan_session_id?: string }> => {
    const client = createApiClient(token)
    const res = await client.patch<ApiResponse<Company & { plan_session_id?: string }>>('/onboarding/complete')
    return res.data.data
  },
}
