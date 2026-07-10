import type { MetadataRoute } from 'next'
import { SITE, MARKETING_ROUTES } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const entries: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
    { path: MARKETING_ROUTES.home, priority: 1.0, changeFrequency: 'weekly' },
    { path: MARKETING_ROUTES.product, priority: 0.9, changeFrequency: 'monthly' },
    { path: MARKETING_ROUTES.departments, priority: 0.8, changeFrequency: 'monthly' },
    { path: MARKETING_ROUTES.marketplace, priority: 0.8, changeFrequency: 'monthly' },
    { path: MARKETING_ROUTES.pricing, priority: 0.9, changeFrequency: 'monthly' },
  ]
  return entries.map(e => ({
    url: new URL(e.path, SITE.url).toString(),
    lastModified: now,
    changeFrequency: e.changeFrequency,
    priority: e.priority,
  }))
}
