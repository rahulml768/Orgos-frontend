/**
 * The task a visitor typed on the homepage, carried through signup and onboarding so it is
 * the first thing their organization does.
 *
 * Kept in the browser, not the URL: it survives the signup form, email verification and the
 * onboarding steps without every page having to pass it along, and it is never logged in a
 * server access log. Taken once - read and removed together - so a refresh cannot send it
 * twice.
 */
const KEY = 'zavorik_first_task'
const MAX = 1200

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

export function isSignedInBrowser(): boolean {
  if (typeof document === 'undefined') return false
  return document.cookie.split(';').some(c => c.trim().startsWith('orgos_token=') &&
    c.trim().length > 'orgos_token='.length)
}
