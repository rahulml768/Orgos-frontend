import type { Viewport } from 'next'
import { Plus_Jakarta_Sans } from 'next/font/google'
import { Providers } from './providers'
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics'
import './globals.css'

// App-wide typeface - matches the Zavorik AI design (Plus Jakarta Sans).
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
})

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`h-full antialiased ${jakarta.variable}`}>
      <body className="min-h-full bg-background font-sans text-foreground">
        <Providers>{children}</Providers>
        <GoogleAnalytics />
      </body>
    </html>
  )
}
