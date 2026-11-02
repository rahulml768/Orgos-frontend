import { ROUTES } from '@/lib/constants'

/** Where the proxy was sending them before it asked them to sign in.

    Only a path on this site is accepted. `next` arrives in the URL, so anyone can put
    anything in it - and a login page that forwards to an arbitrary address is a phishing
    page with our domain on it. A leading `//` is a full URL to another host in disguise,
    which is why a plain "starts with /" check is not enough. */
export function safeNext(next: string | null | undefined): string | null {
  if (!next) return null
  if (!next.startsWith('/') || next.startsWith('//')) return null
  return next
}

/** The `next` the proxy put in the URL, read at submit time.
 *
 *  Deliberately not `useSearchParams()`: that hook opts the whole page out of static
 *  prerendering and Next fails the build without a Suspense boundary around it. Nothing
 *  here is needed while rendering - only once the form is actually sent. */
export function nextParam(): string | null {
  if (typeof window === 'undefined') return null
  return safeNext(new URLSearchParams(window.location.search).get('next'))
}

export function authDestination(result: {
  has_workspace?: boolean
  pending_invite_token?: string | null
  active_workspace?: { companies?: { onboarding_completed?: boolean } | null } | null
}, next?: string | null): string {
  // An invite is a stronger claim than wherever they were headed: it decides which
  // workspace they are even in.
  if (result.pending_invite_token) {
    return `/invite/${result.pending_invite_token}`
  }
  if (result.active_workspace?.companies?.onboarding_completed === false) {
    return ROUTES.ONBOARDING
  }
  // Only once they have a workspace. Somebody mid-onboarding sent straight to a deep
  // link lands on a screen that needs the setup they have not finished.
  //
  // Alex is where someone with a workspace lands: the plan, the approvals and the team's
  // work all start from that conversation, and the dashboard is a row of zeros until the
  // team has done something.
  if (result.has_workspace) {
    return safeNext(next) ?? ROUTES.CHAT
  }
  return ROUTES.ONBOARDING
}
