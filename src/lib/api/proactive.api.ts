import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface ProactiveRunAck {
  status: string
  message: string
}

/** Whether promises are read from the founder's sent mail (a separate consent). */
export interface PromiseSettings {
  /** A mailbox is connected for reading - the precondition for turning this on. */
  available: boolean
  enabled: boolean
}

/** Work Alex prepared for a promise, from the proactive-work queue. */
export interface PreparedWork {
  id: string
  status: string
  title: string | null
  summary: string | null
  completed_at: string | null
  /** The specialist who made it, when it was not Alex, e.g. "Morgan (presentation specialist)". */
  prepared_by?: string | null
  /** The approval that sends the promised email, when one was raised. */
  approval_id?: string | null
  approval_status?: 'pending' | 'approved' | 'rejected' | 'expired' | string | null
}

/** Something the founder said they would do, found in an email they sent. */
export interface SentPromise {
  id: string
  description: string
  kind: 'deliverable' | 'reply' | 'meeting' | 'intro' | 'other' | null
  due_date: string | null
  counterparty: string | null
  counterparty_name: string | null
  /** The founder's own sentence, exactly as sent. */
  evidence: string | null
  created_at: string
  prepared: PreparedWork | null
}

export const proactiveApi = {
  // Fire the self-initiated check-in now. The endpoint ACKs immediately and the
  // real work runs in the background - the resulting digest lands in the briefing
  // (and Slack + inbox), so the caller polls briefings.getLatest to see it appear.
  run: async (token: string): Promise<ProactiveRunAck | null> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<ProactiveRunAck>>('/proactive/run', {})
    return res.data.data
  },

  promiseSettings: async (token: string): Promise<PromiseSettings> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<PromiseSettings>>('/proactive/promises/settings')
    return res.data.data ?? { available: false, enabled: false }
  },

  setPromises: async (token: string, enabled: boolean): Promise<PromiseSettings> => {
    const client = createApiClient(token)
    const res = await client.put<ApiResponse<PromiseSettings>>(
      '/proactive/promises/settings', { enabled })
    return res.data.data ?? { available: false, enabled: false }
  },

  listPromises: async (token: string): Promise<SentPromise[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<SentPromise[]>>('/proactive/promises')
    return res.data.data ?? []
  },

  closePromise: async (token: string, id: string, status: 'done' | 'cancelled') => {
    const client = createApiClient(token)
    await client.post<ApiResponse<{ id: string }>>(`/proactive/promises/${id}/close`, { status })
  },
}
