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

/**
 * One connected account of a provider.
 *
 * A founder can have two Gmails on one workspace - a personal one and the shared mailbox
 * customers write to - and telling them apart is not cosmetic: the address a reply leaves
 * from is chosen per account, so a screen that shows only "Gmail: connected" cannot say
 * which mailbox anything is about to happen from.
 *
 * `connection_id` is deliberately absent. It is a credential handle and has no business in
 * a browser.
 */
/** One LinkedIn company page this connection administers. */
export interface LinkedInPage {
  /** `urn:li:organization:<id>` - what the post's author field carries. */
  urn: string
  id: string
  /** May be empty: LinkedIn does not always return a name, and an unnamed page is still
   *  a page the founder administers, so it is offered rather than hidden. */
  name: string
}

export interface LinkedInPages {
  ok: boolean
  pages: LinkedInPage[]
  error: string | null
  /** The page currently posted from, or null for the person's own profile. */
  selected: string | null
  /** True when the failure was "not connected" rather than a permission problem. */
  not_connected?: boolean
}

export interface ProviderAccount {
  account_ref: string
  /** The address the account signs in as - the only name a founder recognises. */
  label: string
  /** Everything it can send as, including verified Gmail send-as aliases. */
  addresses: string[]
  is_primary: boolean
  status?: string
  /**
   * Whether scheduling mail from THIS mailbox goes out without asking.
   *
   * Here rather than in `action_permissions` because it is not one of them, and because
   * leaving it out made the screen wrong rather than incomplete: `gmail-send-email`
   * renders as "Ask" while a scheduling email from this account has already gone.
   */
  scheduling_autosend?: boolean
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
  /**
   * Start an OAuth we run ourselves, and get the URL to send the browser to.
   *
   * A few providers are not on the integrations backend at all - Google Calendar and
   * Google Ads hold their own client, because the things they have to do (a Meet link
   * minted in the same request as the event; the Ads API at all) are not expressible
   * through a prebuilt connector. They still appear in the same catalogue, so the connect
   * button has to know which door to open.
   */
  getOwnAuthorizeUrl: async (token: string, path: string): Promise<string> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<{ authorize_url?: string }>>(
      `/integrations/${path}/authorize`,
      // Ads, Site Data and X bind OAuth state to an HttpOnly browser cookie on the API origin.
      // Without credentials the browser drops that cookie from this cross-origin response, and
      // the callback then reports "request belongs to another browser" on a perfectly good consent.
      { withCredentials: path === 'google-ads' || path === 'google-site-data' || path === 'x' })
    return res.data.data?.authorize_url ?? ''
  },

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

  /**
   * Finish connections whose sign-in completed after they were saved.
   *
   * Composio's flow leaves the page, so the row is written before anyone has signed in -
   * at which point the account cannot say which Google account it is. This asks again,
   * and the moment to ask is when the founder lands back here.
   */
  reconcileAccounts: async (token: string, provider: string): Promise<number> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ identified: number }>>(
      `/integrations/${encodeURIComponent(provider)}/reconcile`,
    )
    return res.data.data?.identified ?? 0
  },

  /** Every account connected for one provider, primary first. */
  getAccounts: async (token: string, provider: string): Promise<ProviderAccount[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<ProviderAccount[]>>(
      `/integrations/${encodeURIComponent(provider)}/accounts`,
    )
    return res.data.data ?? []
  },

  /**
   * Disconnect one account, or the whole provider when none is named.
   *
   * `accountRef` is optional because every caller written before a provider could have two
   * accounts means "disconnect Gmail" and means all of it. Passing it is what a screen
   * showing two must do - the default would take down a mailbox the founder never touched.
   */
  disconnect: async (
    token: string,
    provider: string,
    accountRef?: string,
  ): Promise<Integration | null> => {
    const client = createApiClient(token)
    const query = accountRef ? `?account_ref=${encodeURIComponent(accountRef)}` : ''
    const res = await client.delete<ApiResponse<Integration>>(
      `/integrations/${encodeURIComponent(provider)}${query}`,
    )
    return res.data.data ?? null
  },

  /** Move the default - what every caller that does not name an account will now use. */
  setPrimaryAccount: async (
    token: string,
    provider: string,
    accountRef: string,
  ): Promise<boolean> => {
    const client = createApiClient(token)
    const res = await client.put<ApiResponse<{ moved: boolean }>>(
      `/integrations/${encodeURIComponent(provider)}/primary`,
      { account_ref: accountRef },
    )
    return Boolean(res.data.data?.moved)
  },

  /**
   * Turn scheduling's send-without-asking on or off for one mailbox.
   *
   * Its own call rather than a key in `permissions`: it grants one narrow behaviour on one
   * account, and folding it in would let somebody set the whole of gmail-send-email to
   * Allow believing they had agreed only to scheduling.
   */
  setSchedulingAutosend: async (
    token: string,
    provider: string,
    accountRef: string,
    enabled: boolean,
  ): Promise<boolean> => {
    const client = createApiClient(token)
    const res = await client.put<ApiResponse<{ scheduling_autosend: boolean }>>(
      `/integrations/${encodeURIComponent(provider)}/scheduling-autosend`,
      { account_ref: accountRef, enabled },
    )
    return Boolean(res.data.data?.scheduling_autosend)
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

  /**
   * The LinkedIn pages this connection may post from, and which one is chosen.
   *
   * Also the only honest test of whether page posting is available: LinkedIn answers this
   * only when the connection carries organization permission, so an error here is the
   * answer - and it arrives before a post is queued rather than after one went out under
   * the wrong name.
   */
  getLinkedInPages: async (token: string): Promise<LinkedInPages> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<LinkedInPages>>('/integrations/linkedin/pages')
    return res.data.data ?? { ok: false, pages: [], error: null, selected: null }
  },

  /** Choose the page to post from. Empty string means post as the person. */
  chooseLinkedInPage: async (
    token: string,
    organizationUrn: string,
  ): Promise<{ ok: boolean; organization_urn: string | null; error?: string }> => {
    const client = createApiClient(token)
    const res = await client.put<ApiResponse<{
      ok: boolean; organization_urn: string | null; error?: string
    }>>('/integrations/linkedin/page', { organization_urn: organizationUrn })
    return res.data.data ?? { ok: false, organization_urn: null }
  },
}
