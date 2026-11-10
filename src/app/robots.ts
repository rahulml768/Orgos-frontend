import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/dashboard', '/departments', '/marketplace$', '/marketplace/', '/tasks',
        '/approvals', '/documents', '/integrations', '/settings', '/team', '/members', '/activity', '/chat',
        '/orchestrator', '/planner', '/discussions', '/agent-chat', '/ai-models',
        '/metrics', '/hiring', '/work', '/workflows', '/onboarding', '/invite',
        '/login', '/signup', '/verify-email', '/sso-callback',
      ],
    },
    sitemap: new URL('/sitemap.xml', SITE.url).toString(),
    host: SITE.url,
  }
}
