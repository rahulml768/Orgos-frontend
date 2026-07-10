import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface MarketplaceAgent {
  id: string
  slug: string | null
  vendor: string
  name: string
  description: string | null
  capabilities: string[]
  price_amount: number | null
  price_currency: string | null
  price_period: string | null
  status: string
  verified_at: string | null
  endpoint: { url?: string }
}

export interface RegisterResult {
  agent: MarketplaceAgent
  verified: boolean
  detail?: string
  score?: number
  sample_output?: string
  signing_secret?: string  // shown ONCE at registration — the vendor stores it
}

export interface HireResult {
  listing?: { id: string; vendor?: string | null }
  next?: string
}

export interface RegisterBody {
  vendor: string
  name: string
  endpoint: { url: string; auth_header?: string; timeout_s?: number }
  description?: string
  capabilities?: string[]
  price_amount?: number
  price_currency?: string
  price_period?: string
  contact_email?: string
}

// ── API ───────────────────────────────────────────────────────────────────────

export const marketplaceApi = {
  // Public catalog — only verified agents are returned.
  listCatalog: async (token: string): Promise<MarketplaceAgent[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<MarketplaceAgent[]>>('/marketplace/agents')
    return res.data.data
  },

  // Publish an agent (register + auto-verify against the contract).
  register: async (token: string, body: RegisterBody): Promise<RegisterResult> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<RegisterResult>>('/marketplace/agents', body)
    return res.data.data
  },

  // Re-run the verification handshake for an existing agent.
  verify: async (token: string, agentId: string): Promise<RegisterResult> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<RegisterResult>>(`/marketplace/agents/${agentId}/verify`, {})
    return res.data.data
  },

  // Import a verified agent into the current company's hiring pool.
  hire: async (token: string, agentId: string): Promise<HireResult> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<HireResult>>(`/marketplace/agents/${agentId}/hire`, {})
    return res.data.data
  },
}
