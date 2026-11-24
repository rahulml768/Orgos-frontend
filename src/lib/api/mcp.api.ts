import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

/** The Agentra connector for Claude / ChatGPT (backend: app/mcp, app/api/v1/mcp_controller.py). */

export interface McpConnectorInfo {
  enabled: boolean
  /** The link pasted into Claude or ChatGPT as a custom connector. */
  url: string
}

export interface McpConsentRequest {
  /** Chosen by whoever registered the app - shown, but never trusted on its own. */
  client_name: string
  client_uri?: string | null
  /** Where the sign-in code is sent. This is what actually identifies the app. */
  redirect_hosts: string[]
  /** True only when every redirect host is one we know (claude.ai, chatgpt.com...). */
  verified: boolean
  scopes: string[]
  expires_at: string
  workspace: { id: string; name: string }
  account: string
  /** The workspace let its Sales team reply to leads without a per-email approval. */
  sales_replies_send_directly?: boolean
}

export interface McpConnection {
  id: string
  client_name: string
  redirect_hosts: string[]
  connected_at: string
}

export const mcpApi = {
  info: async (token: string): Promise<McpConnectorInfo> => {
    const res = await createApiClient(token).get<ApiResponse<McpConnectorInfo>>('/mcp/info')
    return res.data.data
  },

  getConsent: async (token: string, requestId: string): Promise<McpConsentRequest> => {
    const res = await createApiClient(token).get<ApiResponse<McpConsentRequest>>(
      `/mcp/consent/${encodeURIComponent(requestId)}`,
    )
    return res.data.data
  },

  /** Returns where to send the browser: back to the app, with a code or with access_denied. */
  decideConsent: async (token: string, requestId: string, allow: boolean): Promise<string> => {
    const res = await createApiClient(token).post<ApiResponse<{ redirect_url: string }>>(
      `/mcp/consent/${encodeURIComponent(requestId)}`,
      { allow },
    )
    return res.data.data.redirect_url
  },

  connections: async (token: string): Promise<McpConnection[]> => {
    const res = await createApiClient(token).get<ApiResponse<McpConnection[]>>('/mcp/connections')
    return res.data.data
  },

  disconnect: async (token: string, connectionId: string): Promise<void> => {
    await createApiClient(token).delete(`/mcp/connections/${encodeURIComponent(connectionId)}`)
  },
}
