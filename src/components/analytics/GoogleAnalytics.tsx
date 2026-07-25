import Script from 'next/script'

// Google Analytics 4. The Measurement ID (G-XXXXXXXXXX) comes from the
// NEXT_PUBLIC_GA_ID env var - set it in Vercel (Project → Settings → Environment
// Variables) after creating the GA4 property. Until it's set this renders nothing,
// so nothing tracks locally or in previews. gtag loads after the page is
// interactive, so it never blocks first paint.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID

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
