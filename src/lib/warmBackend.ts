// Wake a sleeping Render free-tier backend BEFORE the user needs it.
//
// On the free tier the dyno spins down after ~15 min idle, and the first request
// then takes 30-50s to cold-start - which is what makes the very first login feel
// broken. Firing a cheap request the moment the login/signup page mounts overlaps
// that cold start with the time the user spends typing their email + password, so
// by the time they hit "Sign in" the server is usually already up.
//
// Fire-and-forget: no-cors + swallowed errors, so it never blocks or throws. Any
// hit wakes the dyno, even an opaque one.
let warmed = false

export function warmBackend(): void {
  if (warmed) return
  warmed = true
  try {
    const api = process.env.NEXT_PUBLIC_API_URL
    if (!api) return
    // The lightweight status root lives at the domain root, not under /api/v1.
    const origin = api.replace(/\/api\/v\d+\/?$/, '')
    void fetch(`${origin}/`, { method: 'GET', mode: 'no-cors', cache: 'no-store' }).catch(() => {})
  } catch {
    /* best-effort only */
  }
}
