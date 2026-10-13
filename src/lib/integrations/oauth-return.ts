/**
 * Getting back to where a connection was started, whichever OAuth flow ran.
 *
 * Composio carries the return path through its callback (`/integrations?next=...`), but
 * our own flows - Google Ads, X - come back to a fixed /integrations, and nothing told that
 * page where the founder had been. So the path is also kept here, in the browser, just
 * before the redirect, and the integrations page sends them on from either source.
 *
 * Short-lived on purpose: an OAuth someone abandoned must not hijack their next visit to
 * the integrations page an hour later.
 */

const KEY = 'orgos-oauth-return'
const TTL_MS = 20 * 60 * 1000

/** A relative in-app path, never protocol-relative ("//evil.com" is an origin to a browser). */
export function isSafeReturnPath(path: string | null | undefined): path is string {
  return !!path && path.startsWith('/') && !path.startsWith('//')
}

export function rememberOAuthReturn(path: string): void {
  // Starting from the integrations page itself, there is nowhere to go back to.
  if (!isSafeReturnPath(path) || path.startsWith('/integrations')) return
  try {
    localStorage.setItem(KEY, JSON.stringify({ path, at: Date.now() }))
  } catch {
    /* storage unavailable: the Composio `next` parameter still covers most flows */
  }
}

/** The remembered path, once - reading it clears it. */
export function takeOAuthReturn(now = Date.now()): string | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    localStorage.removeItem(KEY)
    const { path, at } = JSON.parse(raw) as { path?: string; at?: number }
    if (!isSafeReturnPath(path) || typeof at !== 'number' || now - at > TTL_MS) return null
    return path
  } catch {
    return null
  }
}
