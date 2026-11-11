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
// A plan nobody picked up within a day is stale: the visitor moved on, and sending it later
// would be an unprompted message about something they no longer remember asking for.
const TTL_MS = 24 * 60 * 60 * 1000

type Stored = { task: string; site: string; at: number; armed: boolean }

function hostOf(site: string): string {
  try {
    return new URL(/^https?:\/\//i.test(site) ? site : `https://${site}`).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return site.trim().toLowerCase()
  }
}

function read(): Stored | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    let v: Stored
    try { v = JSON.parse(raw) } catch { v = { task: raw, site: '', at: 0, armed: false } }   // older plain-text value
    if (!v || typeof v.task !== 'string' || !v.task.trim() || Date.now() - (v.at || 0) > TTL_MS) {
      localStorage.removeItem(KEY)
      return null
    }
    return v
  } catch {
    return null
  }
}

function write(v: Stored): void {
  try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* blocked storage: no carry-over */ }
}

/** `site` is the website the task is about; it lets the task be dropped if onboarding is for another. */
export function saveFirstTask(task: string, site = ''): void {
  const t = task.trim().slice(0, MAX)
  if (!t) return
  write({ task: t, site, at: Date.now(), armed: false })
}

/** Waiting to be picked up, whether or not onboarding has finished. */
export function hasPendingFirstTask(): boolean {
  return !!read()
}

/** Onboarding is for another website than the plan was made for: the plan is not theirs to send. */
export function dropFirstTaskIfSiteDiffers(website: string): void {
  const v = read()
  if (v && v.site && hostOf(v.site) !== hostOf(website)) {
    try { localStorage.removeItem(KEY) } catch { /* nothing to drop */ }
  }
}

/** Called when onboarding finishes: from here, and only from here, the first chat may send it. */
export function armFirstTask(): void {
  const v = read()
  if (v) write({ ...v, armed: true })
}

/** Ready to send: only after the new account's own onboarding armed it. */
export function hasFirstTask(): boolean {
  return !!read()?.armed
}

// A message for Alex typed elsewhere in the app; the next new chat sends it.
export function queueForAlex(task: string): void {
  const t = task.trim().slice(0, MAX)
  if (t) write({ task: t, site: '', at: Date.now(), armed: true })
}

export function takeFirstTask(): string {
  const v = read()
  if (!v?.armed) return ''
  try { localStorage.removeItem(KEY) } catch { /* nothing to remove */ }
  return v.task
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

const NAME_KEY = 'agentra_first_company'

export function saveFirstWebsite(website: string, companyName = ''): void {
  const w = normalizeWebsite(website)
  if (!w) return
  try {
    localStorage.setItem(WEBSITE_KEY, w)
    if (companyName.trim()) localStorage.setItem(NAME_KEY, companyName.trim().slice(0, 120))
    else localStorage.removeItem(NAME_KEY)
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

/** The company name the preview read off the site, if it found one. */
export function peekFirstCompany(): string {
  try {
    return localStorage.getItem(NAME_KEY)?.trim() || ''
  } catch {
    return ''
  }
}

export function clearFirstWebsite(): void {
  try {
    localStorage.removeItem(WEBSITE_KEY)
    localStorage.removeItem(NAME_KEY)
  } catch {
    // nothing to clear
  }
}

export function isSignedInBrowser(): boolean {
  if (typeof document === 'undefined') return false
  return document.cookie.split(';').some(c => c.trim().startsWith('orgos_token=') &&
    c.trim().length > 'orgos_token='.length)
}
