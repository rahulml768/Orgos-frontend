// Central marketing-site config used for SEO metadata, sitemap, robots, JSON-LD.
export const SITE = {
  name: 'Agentra',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://agentra.live',

  //
  // Kept under ~60 characters: the longer version was cut off mid-phrase in results.
  title: 'Agentra - AI employees for marketing, sales & reporting',
  // Under ~160 characters, for the same reason as the title: the 219-character version was
  // cut off in results (the homepage preview flags it on our own site too).
  description:
    'AI employees for marketing, sales and reporting. They write your content, run SEO, reach prospects and report weekly, with your sign-off on what matters.',
  // Sits under the name wherever the full logo appears (site header, sign-in) and is
  // the Organization slogan in structured data - one line, one place.
  tagline: 'Your whole organization, in one conversation.',
  twitter: '@agentra',
  // Share card. Next replaces a nested `openGraph` object wholesale rather than merging
  // it, so any page that sets its own openGraph drops the one inherited from the layout
  // - which is why every such page repeats `images: [SITE.ogImage]` explicitly.
  ogImage: { url: '/og', width: 1200, height: 630 },
} as const

// Public marketing routes. Note: /departments and /marketplace are already used
// by the authenticated app (the (dashboard) group), so the marketing equivalents
// use keyword-rich, non-colliding slugs while keeping the nav labels intact.
export const MARKETING_ROUTES = {
  home: '/',
  product: '/product',
  departments: '/ai-departments',
  // `/team` belongs to the dashboard, so the public roster lives at /ai-team.
  team: '/ai-team',
  marketplace: '/marketplace-agents',
  demo: '/demo',
  blog: '/blog',
  careers: '/careers',
  docs: '/docs',
  changelog: '/changelog',
  help: '/help',
  privacy: '/privacy',
  terms: '/terms',
  dataDeletion: '/data-deletion',
} as const
