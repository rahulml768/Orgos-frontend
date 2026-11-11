/**
 * The LinkedIn page and X handle as typed at signup, checked the way the server checks them
 * (app/schemas/company_schema.py), so a mistake is shown on the field instead of coming
 * back as a failed save. Both are optional: empty is fine.
 */

export type Checked = { value: string; error?: string }

export const LINKEDIN_ERROR = 'That is not a LinkedIn page - it should look like linkedin.com/company/your-company'
export const X_ERROR = 'That is not an X handle - it should look like @yourcompany'

export function checkLinkedIn(raw: string): Checked {
  const typed = raw.trim()
  if (!typed) return { value: '' }
  try {
    const url = new URL(/^https?:\/\//i.test(typed) ? typed : `https://${typed}`)
    const host = url.hostname.toLowerCase()
    const path = url.pathname.replace(/\/+$/, '')
    if ((host === 'linkedin.com' || host.endsWith('.linkedin.com')) && path) {
      return { value: `https://www.linkedin.com${path}` }
    }
  } catch {
    /* not a URL at all - refused below */
  }
  return { value: typed, error: LINKEDIN_ERROR }
}

export function checkXHandle(raw: string): Checked {
  const typed = raw.trim()
  if (!typed) return { value: '' }
  const link = typed.match(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/([^/?#\s]+)/i)
  const handle = (link ? link[1] : typed).replace(/^@+/, '')
  return /^[A-Za-z0-9_]{1,15}$/.test(handle) ? { value: handle } : { value: typed, error: X_ERROR }
}

/** "agentra.live" from whatever was typed as the website; '' when it is not an address. */
export function siteDomain(raw: string): string {
  const typed = raw.trim()
  if (!typed) return ''
  try {
    const host = new URL(/^https?:\/\//i.test(typed) ? typed : `https://${typed}`).hostname
    return /\.[a-z]{2,}$/i.test(host) ? host.replace(/^www\./, '') : ''
  } catch {
    return ''
  }
}
