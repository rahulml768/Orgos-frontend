import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface MarketingDocument {
  company_id: string
  document_key: string
  title: string
  content: string
  status: 'draft' | 'reviewed'
  version: number
  updated_at: string
  sources: { kind: string; label: string; url?: string | null; recorded_at?: string | null }[]
}
export interface MarketingFoundation {
  documents: MarketingDocument[]
  can_edit: boolean
  setup?: { status: 'queued' | 'running' | 'ready' | 'failed'; stage: string; error?: string | null; attempts: number } | null
  connections?: { provider: string; connected: boolean | null }[]
}
export const marketingFoundationApi = {
  get: async (token: string) => {
    const res = await createApiClient(token).get<ApiResponse<MarketingFoundation>>('/marketing/foundation')
    return res.data.data
  },
  prepare: async (token: string, companyId: string) => {
    const res = await createApiClient(token).post<ApiResponse<MarketingFoundation>>('/marketing/foundation/prepare', { company_id: companyId })
    return res.data.data
  },
  retry: async (token: string, companyId: string) => {
    const res = await createApiClient(token).post<ApiResponse<MarketingFoundation>>('/marketing/foundation/retry', { company_id: companyId })
    return res.data.data
  },
  save: async (token: string, doc: MarketingDocument, content: string) => {
    const res = await createApiClient(token).patch<ApiResponse<MarketingDocument>>(
      `/marketing/foundation/${doc.document_key}`, { company_id: doc.company_id, content, version: doc.version },
    )
    return res.data.data
  },
}

export interface VoiceQuestion {
  key: string
  question: string
  hint: string
  answer: string
  updated_at?: string | null
}
export interface FounderVoice {
  questions: VoiceQuestion[]
  can_edit: boolean
  max_chars: number
}
export const founderVoiceApi = {
  get: async (token: string) => {
    const res = await createApiClient(token).get<ApiResponse<FounderVoice>>('/marketing/foundation/voice')
    return res.data.data
  },
  save: async (token: string, companyId: string, key: string, answer: string) => {
    const res = await createApiClient(token).put<ApiResponse<VoiceQuestion>>(
      `/marketing/foundation/voice/${key}`, { company_id: companyId, answer },
    )
    return res.data.data
  },
}
