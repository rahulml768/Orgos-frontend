import type { MetadataRoute } from 'next'
import { SITE, MARKETING_ROUTES } from '@/lib/site'
import { listPosts } from './(marketing)/blog/data'

// Posts appear when one is approved, so the sitemap is rebuilt on the same interval
// as the blog index rather than frozen at build time.
export const revalidate = 300

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  // Every indexable marketing page. /docs, /changelog and /help are deliberately
  // absent: they are noindex until they hold real content, and listing a page here
  // that also tells crawlers not to index it is a contradiction Search Console
  // reports back as an error.
  const entries: {
    path: string
    priority: number
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']
  }[] = [
    { path: MARKETING_ROUTES.home, priority: 1.0, changeFrequency: 'weekly' },
    { path: MARKETING_ROUTES.product, priority: 0.9, changeFrequency: 'monthly' },
    { path: MARKETING_ROUTES.pricing, priority: 0.9, changeFrequency: 'monthly' },
    { path: MARKETING_ROUTES.departments, priority: 0.8, changeFrequency: 'monthly' },
    { path: MARKETING_ROUTES.marketplace, priority: 0.8, changeFrequency: 'monthly' },
    { path: MARKETING_ROUTES.team, priority: 0.8, changeFrequency: 'monthly' },
    { path: MARKETING_ROUTES.blog, priority: 0.7, changeFrequency: 'weekly' },
    { path: '/demo', priority: 0.6, changeFrequency: 'monthly' },
  ]

  const staticEntries: MetadataRoute.Sitemap = entries.map(e => ({
    url: new URL(e.path, SITE.url).toString(),
    lastModified: now,
    changeFrequency: e.changeFrequency,
    priority: e.priority,
  }))

  // Posts are the part of the site that actually grows, so they matter most here.
  // A failure to reach the API must not take the whole sitemap down with it -
  // serving the static pages beats handing a crawler a 500.
  let postEntries: MetadataRoute.Sitemap = []
  try {
    const posts = await listPosts()
    postEntries = posts.map(p => ({
      url: new URL(`/blog/${p.slug}`, SITE.url).toString(),
      lastModified: p.published_at ? new Date(p.published_at) : now,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }))
  } catch {
    postEntries = []
  }

  return [...staticEntries, ...postEntries]
}
