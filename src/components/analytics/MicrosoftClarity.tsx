import Script from 'next/script'

// Microsoft Clarity - free session recordings + heatmaps. Defaults to the
// agentra.live project ID, overridable per-environment via NEXT_PUBLIC_CLARITY_ID.
// The project ID is a public client-side value (visible in page source), so
// keeping the default in code is fine.
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID || 'xrunntlz6r'

export function MicrosoftClarity() {
  if (!CLARITY_ID) return null
  return (
    <Script id="ms-clarity" strategy="afterInteractive">
      {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${CLARITY_ID}");`}
    </Script>
  )
}
