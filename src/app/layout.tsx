import type { Metadata, Viewport } from 'next'
import { DM_Sans, Inter_Tight, Outfit } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { Providers } from './providers'
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics'
import { MicrosoftClarity } from '@/components/analytics/MicrosoftClarity'
import './globals.css'

// The same pair as Canvas Client: DM Sans for everything you read, Outfit for headings.
// Both are variable fonts, so every weight comes from one file each. DM Sans carries its
// real italic too - without it, emphasis and quoted text get a synthesised slant.
const body = DM_Sans({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-body',
  display: 'swap',
})

// Headings on the public site and sign-in: tighter and more mature than Outfit at display
// sizes. Scoped by CSS (--font-display is re-pointed under .orgos-site / .zv-auth), so the
// app itself is untouched.
const tight = Inter_Tight({
  subsets: ['latin'],
  variable: '--font-tight',
  display: 'swap',
})

const display = Outfit({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
})

// The app's tabs read "Agentra", not the address. The public site sets its own title in its layout.
export const metadata: Metadata = { title: 'Agentra' }

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`h-full antialiased ${body.variable} ${display.variable} ${tight.variable}`}>
      <body className="min-h-full bg-background font-sans text-foreground">
        <Providers>{children}</Providers>
        <GoogleAnalytics />
        <MicrosoftClarity />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
