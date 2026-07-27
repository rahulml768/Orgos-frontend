import Script from 'next/script'

// Google Analytics 4. Defaults to the zavorik.com property's Measurement ID, and
// can be overridden per-environment via NEXT_PUBLIC_GA_ID (e.g. a separate ID for
// previews). A GA4 Measurement ID is a public, client-side value - it's visible in
// the page source regardless - so keeping the default in code is fine. gtag loads
// after the page is interactive, so it never blocks first paint.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || 'G-K1P5XR4SKG'

export function GoogleAnalytics() {
  if (!GA_ID) return null
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}');`}
      </Script>
    </>
  )
}
