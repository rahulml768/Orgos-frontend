'use server'

/**
 * Careers-page application → the backend's public apply endpoint.
 *
 * A Server Action rather than a browser fetch, for the same reason the demo form is one:
 * the request is server-to-server, so there is no CORS setup and no public API surface
 * beyond what already exists.
 *
 * The company travels in the form because these pages are per-tenant - the page knows
 * whose careers page it is, and the applicant is never asked to pick. It is a public
 * slug, not a workspace id, and the backend resolves and validates it either way.
 */

export type ApplyFormState = {
  ok: boolean
  message: string
}

const RAW_API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
const API = RAW_API.replace(/\/$/, '').endsWith('/api/v1')
  ? RAW_API.replace(/\/$/, '')
  : `${RAW_API.replace(/\/$/, '')}/api/v1`

/** Matches the cap the backend enforces - the message here is just the kinder one. */
const MAX_RESUME_BYTES = 10 * 1024 * 1024

export async function submitApplication(
  _prev: ApplyFormState,
  formData: FormData,
): Promise<ApplyFormState> {
  // Honeypot: a real applicant never sees this field, so anything in it is a bot.
  // Answer as though it worked - a bot told it failed simply tries again.
  if (formData.get('website')) {
    return { ok: true, message: 'Application received.' }
  }

  const company = String(formData.get('company') ?? '').trim()
  const slug = String(formData.get('slug') ?? '').trim()
  const name = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  if (!company || !slug) {
    return { ok: false, message: 'Something went wrong - please reload the page and try again.' }
  }
  if (!name) {
    return { ok: false, message: 'Please tell us your name.' }
  }
  if (!email.includes('@')) {
    return { ok: false, message: 'Please enter a valid email address.' }
  }

  const links = [formData.get('portfolio'), formData.get('linkedin')]
    .map(v => String(v ?? '').trim())
    .filter(Boolean)

  const resume = formData.get('resume')
  const hasResume = resume instanceof File && resume.size > 0
  if (hasResume && resume.size > MAX_RESUME_BYTES) {
    // Caught here so an oversized file is refused before it is uploaded twice - once to
    // this action, once onward to the API.
    return { ok: false, message: `Please attach a résumé under ${MAX_RESUME_BYTES / (1024 * 1024)} MB.` }
  }

  // Sent as a form rather than JSON because of the file: a résumé is the one part of an
  // application that cannot travel as a string.
  const payload = new FormData()
  payload.set('name', name)
  payload.set('email', email)
  payload.set('phone', String(formData.get('phone') ?? '').trim())
  payload.set('location', String(formData.get('location') ?? '').trim())
  payload.set('cover_note', String(formData.get('cover_note') ?? '').trim())
  for (const link of links) payload.append('links', link)
  if (hasResume) payload.set('resume', resume, resume.name)

  try {
    const res = await fetch(
      `${API}/hiring/public/${encodeURIComponent(company)}/jobs/${encodeURIComponent(slug)}/apply`,
      {
        method: 'POST',
        // No Content-Type header: fetch sets it, with the multipart boundary attached.
        body: payload,
        cache: 'no-store',
      },
    )

    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      return {
        ok: false,
        message: body?.message ?? 'We could not submit that. Please try again.',
      }
    }
    return { ok: true, message: 'Application received.' }
  } catch (err) {
    console.error('careers application failed', err)
    return { ok: false, message: 'Something went wrong. Please try again in a moment.' }
  }
}
