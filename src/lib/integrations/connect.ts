'use client'

import axios from 'axios'
import { createFrontendClient } from '@pipedream/sdk/browser'
import { integrationsApi } from '@/lib/api/integrations.api'
import { rememberOAuthReturn } from '@/lib/integrations/oauth-return'

/**
 * Starting an OAuth flow, whichever integrations backend the server is on.
 *
 * This lived three times - the integrations page, the onboarding wizard, and Alex's
 * "connect this tool" card - and all three called the Pipedream SDK directly. So the
 * moment the server started answering with Composio, all three kept showing a Pipedream
 * modal for a token that was never coming.
 *
 * The two flows are genuinely different and cannot be papered over:
 *
 *   PIPEDREAM stays on the page. Its SDK opens a modal, and the account id comes back to
 *   a callback, so the connection can be saved before anything has moved.
 *
 *   COMPOSIO leaves. The browser goes to a hosted sign-in page and comes back later, by
 *   which time this function - and its callbacks - are gone. So the id is saved BEFORE the
 *   redirect: it is already known (the link response carries it), and a row saved for an
 *   OAuth somebody abandons is harmless, because an account that never went ACTIVE fails
 *   loudly on first use rather than pretending to work.
 */
/** Provider id -> the path segment of our own authorize endpoint. */
const OWN_OAUTH: Record<string, string> = {
  google_calendar: 'google-calendar',
  google_ads: 'google-ads',
  twitter: 'x',
  x: 'x',
}

/** Connected through our own OAuth client (X, Google Ads, Calendar), not through a connector catalogue. */
export function isOwnOAuthProvider(...ids: Array<string | undefined | null>): boolean {
  return ids.some(id => !!id && Object.prototype.hasOwnProperty.call(OWN_OAUTH, id))
}

export type ConnectOutcome =
  | { status: 'connected'; provider: string }
  | { status: 'redirecting'; provider: string }
  | { status: 'failed'; provider: string; error: string }

export async function startConnect(opts: {
  authToken: string
  /** Our provider id, e.g. 'google_calendar' - what the UI and the row use. */
  provider: string
  /** The backend's app slug where it differs, e.g. 'facebook_developer_app'. */
  app?: string
  /** Pipedream's SDK needs this; Composio does not. */
  companyId: string
  onConnected?: (provider: string) => void
}): Promise<ConnectOutcome> {
  const { authToken, provider, companyId, onConnected } = opts
  const app = opts.app ?? provider

  // Where the founder actually is. Composio's flow leaves the page entirely, so without
  // this they come back to the integrations list and have to find their way back to the
  // chat they were mid-sentence in - which is where people give up.
  const returnTo =
    typeof window === 'undefined'
      ? ''
      : window.location.pathname + window.location.search

  // OURS, not the integrations backend's. These two hold their own Google client - a Meet
  // link only exists if conferenceData goes in the same request as the event, and the Ads
  // API is not served by the connector platform at all. They sit in the same catalogue as
  // everything else, so without this the connect button opened a Pipedream modal for an
  // account that would never be created, and a founder who completed it had connected
  // nothing.
  const ownPath = OWN_OAUTH[provider] ?? OWN_OAUTH[app]
  if (ownPath) {
    const url = await integrationsApi.getOwnAuthorizeUrl(authToken, ownPath)
    if (!url) {
      return {
        status: 'failed', provider,
        error: 'This one is not configured on the server yet.',
      }
    }
    // These callbacks come back to a fixed /integrations; this is how it knows where to
    // send them on to.
    rememberOAuthReturn(returnTo)
    if (typeof window !== 'undefined') window.location.href = url
    return { status: 'redirecting', provider }
  }

  const started = await integrationsApi.getConnectToken(authToken, app, returnTo)

  // The server says this one is authorised by us (Analytics and Search Console, once our own
  // Google consent is switched on there) - decided server-side, so the same build works
  // before and after the switch.
  const ownStarted = (started as { backend?: string; own_path?: string })
  if (ownStarted.backend === 'own' && ownStarted.own_path) {
    const url = await integrationsApi.getOwnAuthorizeUrl(authToken, ownStarted.own_path)
    if (!url) {
      return { status: 'failed', provider, error: 'This one is not configured on the server yet.' }
    }
    rememberOAuthReturn(returnTo)
    if (typeof window !== 'undefined') window.location.href = url
    return { status: 'redirecting', provider }
  }

  if (started.backend === 'composio') {
    if (!started.redirect_url || !started.connection_id) {
      return {
        status: 'failed', provider,
        error: 'The sign-in link did not come back - try again in a moment.',
      }
    }
    try {
      await integrationsApi.saveConnection(authToken, {
        provider: app,
        account_id: started.connection_id,
        backend: 'composio',
      })
    } catch (e) {
      // Two different failures used to share one sentence, which made the message useless
      // exactly when it was needed: a second Gmail was being rejected by a unique index,
      // and all anyone could see was "could not start". Say which half failed, and say
      // what the server said.
      const detail = axios.isAxiosError(e)
        ? (e.response?.data as { message?: string })?.message ?? e.message
        : e instanceof Error ? e.message : ''
      return {
        status: 'failed', provider,
        error: `Could not save the connection${detail ? ` - ${detail}` : ''}`,
      }
    }
    // Full navigation, not a new tab: pop-up blockers eat the tab silently, and a
    // blocked pop-up looks exactly like a button that does nothing.
    rememberOAuthReturn(returnTo)
    window.location.href = started.redirect_url
    return { status: 'redirecting', provider }
  }

  // Pipedream - the in-page SDK flow.
  return new Promise<ConnectOutcome>(resolve => {
    const pd = createFrontendClient({
      externalUserId: companyId,
      tokenCallback: async () => ({
        token: started.token ?? '',
        expiresAt: new Date(Date.now() + 3_600_000),
        connectLinkUrl: started.connect_link_url ?? '',
      }),
    })

    void pd.connectAccount({
      app,
      onSuccess: ({ id: accountId }) => {
        void (async () => {
          try {
            await integrationsApi.saveConnection(authToken, {
              provider: app,
              account_id: accountId,
              backend: 'pipedream',
            })
            onConnected?.(provider)
            resolve({ status: 'connected', provider })
          } catch {
            resolve({
              status: 'failed', provider,
              error: 'Connected but failed to save - try again.',
            })
          }
        })()
      },
      onError: err =>
        resolve({ status: 'failed', provider, error: err.message ?? 'Connection failed' }),
    })
  })
}
