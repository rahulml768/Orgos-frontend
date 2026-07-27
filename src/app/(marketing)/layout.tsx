import type { Metadata } from 'next'
import { Plus_Jakarta_Sans } from 'next/font/google'
import { SITE } from '@/lib/site'
import { SiteNav } from './_components/SiteNav'
import { SiteFooter } from './_components/SiteFooter'
import { CursorGlow } from './_components/CursorGlow'
import './marketing.css'

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.title,
    template: '%s - Zavorik AI',
  },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [
    'AI employees', 'AI workforce', 'AI agents', 'multi-agent orchestration',
    'AI for SMBs', 'AI marketing', 'AI sales SDR', 'AI customer support',
    'business automation', 'AI operating system',
  ],
  authors: [{ name: 'Zavorik AI' }],
  creator: 'Zavorik AI',
  publisher: 'Zavorik AI',
  // Google Search Console - only emits the meta tag if the token env is set.
  // Easiest path: verify via the existing GA tag (same Google account) - then no
  // token is needed here at all.
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION },
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    url: SITE.url,
    locale: 'en_US',
    images: [SITE.ogImage],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE.title,
    description: SITE.description,
    creator: SITE.twitter,
    images: [SITE.ogImage],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  category: 'technology',
}

const orgJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE.name,
  url: SITE.url,
  description: SITE.description,
  slogan: SITE.tagline,
}

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE.name,
  url: SITE.url,
}

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`orgos-site ${jakarta.variable}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />
      <CursorGlow />
      <SiteNav />
      {children}
      <SiteFooter />
    </div>
  )
}
