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
  // The homepage hero, read by the page AND the share card. Written in two places it
  // drifted: the card still said "You own the vision" long after the hero changed, so
  // every link shared on WhatsApp previewed a line the site no longer said.
  hero: { top: 'Add your website.', bottom: 'Your whole growth team gets to work.' },
  // The Claude / ChatGPT connector link, as printed on the public site. Written out rather
  // than built from NEXT_PUBLIC_API_URL: that still names the old api.zavorik.com host in
  // production, and a link people copy into another product should carry today's domain.
  // The signed-in Settings card reads the live value from the API instead.
  mcpUrl: 'https://api.agentra.live/mcp',
  twitter: '@agentra',
  // Share card. Next replaces a nested `openGraph` object wholesale rather than merging
  // it, so any page that sets its own openGraph drops the one inherited from the layout
  // - which is why every such page repeats `images: [SITE.ogImage]` explicitly.
  //
  // `v` is bumped whenever the card's design changes. WhatsApp, LinkedIn and Slack cache a
  // preview image by its URL, so a new card served at the same address keeps showing the
  // old one wherever the link was shared before. Never reuse an old value.
  ogImage: { url: '/og?v=2', width: 1200, height: 630 },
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
  useCases: '/use-cases',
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
