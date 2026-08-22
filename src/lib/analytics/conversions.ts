/**
 * Telling Google Ads that something actually happened.
 *
 * The config in GoogleAnalytics.tsx loads the Ads tag; this is the other half - the tag on
 * its own records page views, not outcomes. A conversion action in Google that nothing ever
 * fires stays ENABLED forever and reports zero, which is indistinguishable from advertising
 * that doesn't work, and is the state this account was in.
 *
 * The event names are Google's, taken from the snippets it generated for the account's own
 * conversion actions - not invented here. If a conversion action is renamed or recreated in
 * the Ads UI its event name changes with it, and this file is where that has to be updated.
 */

type GtagArgs =
  | ['event', string, Record<string, unknown>?]
  | ['config', string, Record<string, unknown>?]
  | ['js', Date]

declare global {
  interface Window {
    gtag?: (...args: GtagArgs) => void
    dataLayer?: unknown[]
  }
}

/** Google's event name for the "Sign Up" conversion action on AW-18317831637. */
const SIGNUP_EVENT = 'ads_conversion_Sign_Up_1'

function fire(event: string, params: Record<string, unknown> = {}): void {
  // gtag loads afterInteractive, and a fast signup can finish before it arrives. Missing a
  // conversion is bad; breaking the signup over it would be far worse, so this never
  // throws and never blocks - the user's account is the thing that matters here.
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return
  try {
    window.gtag('event', event, params)
  } catch {
    /* analytics must never take the page down */
  }
}

/**
 * Report a completed signup. Call this only after the account genuinely exists - firing on
 * form submit would count every failed attempt, and a conversion figure that includes
 * failures is worse than none, because bidding would optimise toward producing more of them.
 */
export function reportSignupConversion(): void {
  fire(SIGNUP_EVENT)
}
