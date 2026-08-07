// Central marketing-site config used for SEO metadata, sitemap, robots, JSON-LD.
export const SITE = {
  name: 'Zavorik AI',
  // Root marketing domain. The product app lives on the `app.` subdomain.
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://zavorik.com',
  title: 'Zavorik AI - Build Your Organization with an AI Team',
  description:
    'Zavorik AI is the AI operating system for modern companies. Build an AI team that collaborates with your people - orchestrated across Marketing, Sales, Support, HR and Finance, automated end-to-end, with you always in control.',
  tagline: 'AI + Human · Together. Orchestrated. Automated.',
  twitter: '@zavorik',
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
  pricing: '/pricing',
  blog: '/blog',
  careers: '/careers',
  docs: '/docs',
  changelog: '/changelog',
  help: '/help',
  privacy: '/privacy',
  terms: '/terms',
} as const
