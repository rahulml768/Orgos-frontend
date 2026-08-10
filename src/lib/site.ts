// Central marketing-site config used for SEO metadata, sitemap, robots, JSON-LD.
export const SITE = {
  name: 'Zavorik AI',
  // Root marketing domain. The product app lives on the `app.` subdomain.
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://zavorik.com',
  // This is the search result - the one place the positioning has to survive being read
  // by someone who has never heard of us, out of context, in one line.
  //
  // It used to say "orchestrated across Marketing, Sales, Support, HR and Finance". Three
  // of those are marked "coming soon" on every page of the site; the meta description was
  // the one surface still promising all five, and it is the surface nobody proof-reads
  // because it never appears on the page.
  title: 'Zavorik AI - AI employees for your marketing, hiring and reporting',
  description:
    'Zavorik AI staffs your company with AI employees - they write your content, run your SEO, screen your candidates and report back every week, working alongside your people with your sign-off on anything that matters.',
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
