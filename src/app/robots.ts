import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Keep the authenticated product app out of the index.
      //
      // The app route /marketplace is anchored with `$` (plus /marketplace/ for its
      // subpaths) so it does NOT also block the PUBLIC marketing page
      // /marketplace-agents - a bare `/marketplace` is a prefix that swallows it,
      // which is exactly why Search Console rejected indexing that page. The other
      // app routes have no public page sharing their prefix (marketing uses
      // /ai-departments, /ai-team etc.), so they stay as simple prefixes.
      disallow: [
        '/dashboard', '/departments', '/marketplace$', '/marketplace/', '/tasks',
        '/approvals', '/documents', '/integrations', '/settings', '/team', '/chat',
        '/orchestrator', '/planner', '/discussions', '/agent-chat', '/ai-models',
        '/metrics', '/hiring', '/work', '/workflows', '/onboarding', '/invite',
        '/login', '/signup', '/verify-email', '/sso-callback',
      ],
    },
    sitemap: new URL('/sitemap.xml', SITE.url).toString(),
    host: SITE.url,
  }
}
