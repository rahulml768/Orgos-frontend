import { createApiClient } from './client'
import type { ApiResponse } from '@/types'
import type { ActionPermission } from '@/lib/integrations/catalog'

/**
 * What the backend hands back to start an OAuth flow.
 *
 * The two integrations backends answer differently and are NOT interchangeable: Pipedream
 * returns a short-lived token its browser SDK consumes in-page, Composio returns a hosted
 * URL to send the browser to. `backend` says which shape arrived - branching on a missing
 * `token` would guess.
 */
export interface ConnectTokenResponse {
  provider: string
  backend?: 'pipedream' | 'composio'
  /** pipedream */
  token?: string
  connect_link_url?: string
  /** composio - the hosted sign-in page, and the account it will fill in */
  redirect_url?: string
  connection_id?: string
  /** composio - the link is short-lived, so a stale tab can say so */
  expires_at?: string | null
}

export interface IntegrationConfig {
  pipedream_external_user_id?: string
  action_permissions?: Record<string, ActionPermission>
}

export interface CatalogConnector {
  id: string
  name: string
  description: string
  pipedream_app?: string
  icon_slug: string
  brand_color: string
}

export interface CatalogAction {
  id: string
  name: string
  description: string
  default_permission: ActionPermission
}

export interface IntegrationCatalog {
  connectors: CatalogConnector[]
  external_tools: CatalogConnector[]
}

export interface Integration {
  id: string
  company_id: string
  department_id: string | null
  provider: string
  status: string
  connection_id: string | null
  config?: IntegrationConfig | null
  created_at: string
}

export const integrationsApi = {
  getConnectToken: async (
    token: string,
    provider: string,
    // Where to land after the OAuth. Sent so a connection started from a chat comes back
    // to that chat - the server validates it as a relative path before it becomes part
    // of a redirect target.
    returnTo?: string,
  ): Promise<ConnectTokenResponse> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<ConnectTokenResponse>>(
      '/integrations/connect', { provider, return_to: returnTo ?? '' })
    return res.data.data
  },

  saveConnection: async (
    token: string,
    // `backend` is echoed back from the connect step rather than re-derived, so the row
    // records where the user ACTUALLY connected - even if the server's default changed
    // while they were on the OAuth page.
    data: { provider: string; account_id: string; department_id?: string; backend?: string },
  ): Promise<Integration> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<Integration>>('/integrations/save', data)
    return res.data.data
  },

  getIntegrations: async (token: string): Promise<Integration[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<Integration[]>>('/integrations/')
    return res.data.data
  },

  getCatalog: async (): Promise<IntegrationCatalog> => {
    const client = createApiClient()
    const res = await client.get<ApiResponse<IntegrationCatalog>>('/integrations/catalog')
    return res.data.data
  },

  getActions: async (provider: string): Promise<CatalogAction[]> => {
    const client = createApiClient()
    const res = await client.get<ApiResponse<CatalogAction[]>>(
      `/integrations/${encodeURIComponent(provider)}/actions`,
    )
    return res.data.data
  },

  disconnect: async (token: string, provider: string): Promise<Integration | null> => {
    const client = createApiClient(token)
    const res = await client.delete<ApiResponse<Integration>>(`/integrations/${encodeURIComponent(provider)}`)
    return res.data.data ?? null
  },

  updatePermissions: async (
    token: string,
    provider: string,
    permissions: Record<string, ActionPermission>,
  ): Promise<Integration | null> => {
    const client = createApiClient(token)
    const res = await client.put<ApiResponse<Integration>>(
      `/integrations/${encodeURIComponent(provider)}/permissions`,
      { permissions },
    )
    return res.data.data ?? null
  },
}
