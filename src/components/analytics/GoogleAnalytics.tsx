import Script from 'next/script'

// Google Analytics 4. Defaults to the agentra.live property's Measurement ID, and
// can be overridden per-environment via NEXT_PUBLIC_GA_ID (e.g. a separate ID for
// previews). A GA4 Measurement ID is a public, client-side value - it's visible in
// the page source regardless - so keeping the default in code is fine. gtag loads
// after the page is interactive, so it never blocks first paint.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || 'G-K1P5XR4SKG'

// Google Ads conversion tracking, riding on the SAME gtag.js that GA4 already loads.
// One loader, two destinations - which is how Google intends it, and the only version
// that doesn't fetch the same script twice.
//
// Without this config line the Ads account counts nothing. It had two conversion actions
// switched on ("Purchase", "Sign Up"), both marked primary, and zero conversions recorded
// in thirty days - which reads exactly like ads that don't work, and isn't. Any smart
// bidding strategy on that account was optimising toward a permanent zero.
const ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || 'AW-18317831637'

export function GoogleAnalytics() {
  if (!GA_ID && !ADS_ID) return null
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID || ADS_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
${GA_ID ? `gtag('config', '${GA_ID}');` : ''}
${ADS_ID ? `gtag('config', '${ADS_ID}');` : ''}`}
      </Script>
    </>
  )
}
