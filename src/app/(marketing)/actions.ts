'use server'

/**
 * Demo-request form → the backend's public lead capture endpoint.
 *
 * Runs as a Server Action rather than a browser fetch for two reasons: the workspace
 * id stays on the server instead of shipping in the client bundle, and the request is
 * server-to-server, so no CORS setup and no public API surface beyond what already
 * exists.
 */

export type LeadFormState = {
  ok: boolean
  message: string
}

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
const WORKSPACE_ID = process.env.ORGOS_COMPANY_ID ?? ''

export async function submitDemoRequest(
  _prev: LeadFormState,
  formData: FormData,
): Promise<LeadFormState> {
  // Honeypot: a real person never sees this field, so anything in it is a bot.
  // Answer as though it worked - a bot told it failed simply tries again.
  if (formData.get('website')) {
    return { ok: true, message: "Thanks - we'll be in touch shortly." }
  }

  const email = String(formData.get('email') ?? '').trim()
  if (!email.includes('@')) {
    return { ok: false, message: 'Please enter a valid email address.' }
  }
  if (!WORKSPACE_ID) {
    // Better to say the form is not wired up than to drop someone's details silently.
    console.error('ORGOS_COMPANY_ID is not set - demo form cannot capture leads')
    return { ok: false, message: 'Something went wrong on our side. Please email us instead.' }
  }

  try {
    const res = await fetch(`${API}/leads/public/${WORKSPACE_ID}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        name: String(formData.get('name') ?? '').trim(),
        company: String(formData.get('company') ?? '').trim(),
        message: String(formData.get('message') ?? '').trim(),
        source: 'form',
        source_detail: String(formData.get('page') ?? '/demo'),
        utm: {
          utm_source: String(formData.get('utm_source') ?? ''),
          utm_medium: String(formData.get('utm_medium') ?? ''),
          utm_campaign: String(formData.get('utm_campaign') ?? ''),
          gclid: String(formData.get('gclid') ?? ''),
          gbraid: String(formData.get('gbraid') ?? ''),
          wbraid: String(formData.get('wbraid') ?? ''),
        },
        gclid: String(formData.get('gclid') ?? ''),
        gbraid: String(formData.get('gbraid') ?? ''),
        wbraid: String(formData.get('wbraid') ?? ''),
      }),
      cache: 'no-store',
    })

    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      return {
        ok: false,
        message: body?.message ?? 'We could not save that. Please try again.',
      }
    }
    return { ok: true, message: "Thanks - we'll be in touch shortly." }
  } catch (err) {
    console.error('demo form capture failed', err)
    return { ok: false, message: 'Something went wrong. Please try again in a moment.' }
  }
}
