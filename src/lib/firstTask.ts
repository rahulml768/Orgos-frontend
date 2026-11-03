/**
 * The task a visitor typed on the homepage, carried through signup and onboarding so it is
 * the first thing their organization does.
 *
 * Kept in the browser, not the URL: it survives the signup form, email verification and the
 * onboarding steps without every page having to pass it along, and it is never logged in a
 * server access log. Taken once - read and removed together - so a refresh cannot send it
 * twice.
 */
const KEY = 'agentra_first_task'
// Room for a typed task or the homepage preview's plan with its drafted post.
const MAX = 2400

export function saveFirstTask(task: string): void {
  const t = task.trim().slice(0, MAX)
  if (!t) return
  try {
    localStorage.setItem(KEY, t)
  } catch {
    // Private mode or blocked storage: the visitor still reaches signup, just without it.
  }
}

export function hasFirstTask(): boolean {
  try {
    return !!localStorage.getItem(KEY)?.trim()
  } catch {
    return false
  }
}

export function takeFirstTask(): string {
  try {
    const t = localStorage.getItem(KEY)?.trim() || ''
    localStorage.removeItem(KEY)
    return t
  } catch {
    return ''
  }
}

const WEBSITE_KEY = 'agentra_first_website'

/** A typed website as an address we can store: https:// added, one host, no spaces. Null if it is not one. */
export function normalizeWebsite(input: string): string | null {
  const raw = input.trim()
  if (!raw || /\s/.test(raw)) return null
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    const host = url.hostname
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(host)) return null
    return `${url.protocol}//${host}${url.pathname === '/' ? '' : url.pathname}`.slice(0, 300)
  } catch {
    return null
  }
}

export function saveFirstWebsite(website: string): void {
  const w = normalizeWebsite(website)
  if (!w) return
  try {
    localStorage.setItem(WEBSITE_KEY, w)
  } catch {
    // Blocked storage: they still reach signup, and onboarding simply asks for the site.
  }
}

/** The saved website, left in place until onboarding has used it (see clearFirstWebsite). */
export function peekFirstWebsite(): string {
  try {
    return localStorage.getItem(WEBSITE_KEY)?.trim() || ''
  } catch {
    return ''
  }
}

export function clearFirstWebsite(): void {
  try {
    localStorage.removeItem(WEBSITE_KEY)
  } catch {
    // nothing to clear
  }
}

export function isSignedInBrowser(): boolean {
  if (typeof document === 'undefined') return false
  return document.cookie.split(';').some(c => c.trim().startsWith('orgos_token=') &&
    c.trim().length > 'orgos_token='.length)
}
