import Script from 'next/script'

// Microsoft Clarity - free session recordings + heatmaps. The project ID comes
// from clarity.microsoft.com (Settings → Overview → the id in the tracking code).
// Set it as NEXT_PUBLIC_CLARITY_ID in Vercel; until then this renders nothing.
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID

export function MicrosoftClarity() {
  if (!CLARITY_ID) return null
  return (
    <Script id="ms-clarity" strategy="afterInteractive">
      {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${CLARITY_ID}");`}
    </Script>
  )
}
