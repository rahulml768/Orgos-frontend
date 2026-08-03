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

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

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

  try {
    const res = await fetch(
      `${API}/hiring/public/${encodeURIComponent(company)}/jobs/${encodeURIComponent(slug)}/apply`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone: String(formData.get('phone') ?? '').trim(),
          location: String(formData.get('location') ?? '').trim(),
          links,
          cover_note: String(formData.get('cover_note') ?? '').trim(),
        }),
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
