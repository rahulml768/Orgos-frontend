import type { MetadataRoute } from 'next'
import { SITE, MARKETING_ROUTES } from '@/lib/site'
import { listPosts } from './(marketing)/blog/data'
import { listJobs, OWN_WORKSPACE_ID } from './(marketing)/careers/data'
import { USE_CASES_PAGE_LIVE } from './(marketing)/_components/useCasesData'


export const revalidate = 300

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  const entries: {
    path: string
    priority: number
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']
  }[] = [
    { path: MARKETING_ROUTES.home, priority: 1.0, changeFrequency: 'weekly' },
    { path: MARKETING_ROUTES.product, priority: 0.9, changeFrequency: 'monthly' },
    ...(USE_CASES_PAGE_LIVE
      ? [{ path: MARKETING_ROUTES.useCases, priority: 0.8, changeFrequency: 'monthly' as const }]
      : []),
    { path: MARKETING_ROUTES.departments, priority: 0.8, changeFrequency: 'monthly' },
    { path: MARKETING_ROUTES.marketplace, priority: 0.8, changeFrequency: 'monthly' },
    { path: MARKETING_ROUTES.team, priority: 0.8, changeFrequency: 'monthly' },
    { path: '/demo', priority: 0.6, changeFrequency: 'monthly' },
  ]

 
  const staticEntries: MetadataRoute.Sitemap = entries.map(e => ({
    url: new URL(e.path, SITE.url).toString(),
    changeFrequency: e.changeFrequency,
    priority: e.priority,
  }))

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

  // Our own open roles are indexed individually - a job that only exists inside the list
  // page is a job Google's job search never sees. Tenants' careers pages are deliberately
  // absent: they are their pages to submit, not ours to enumerate.
  let jobEntries: MetadataRoute.Sitemap = []
  let companySlug: string | null | undefined
  try {
    const data = await listJobs(OWN_WORKSPACE_ID)
    companySlug = data?.company.slug
    jobEntries = companySlug
      ? (data?.jobs ?? []).map(j => ({
          url: new URL(`/careers/${companySlug}/${j.slug}`, SITE.url).toString(),
          lastModified: j.posted_at ? new Date(j.posted_at) : now,
          changeFrequency: 'weekly' as const,
          priority: 0.5,
        }))
      : []
  } catch {
    jobEntries = []
  }

  // The blog and careers indexes are noindex while empty (see their pages), and a sitemap
  // listing a noindex URL is a contradiction Search Console flags - so they join only once
  // there is something behind them.
  const indexEntries: MetadataRoute.Sitemap = [
    ...(postEntries.length
      ? [{ url: new URL(MARKETING_ROUTES.blog, SITE.url).toString(), changeFrequency: 'weekly' as const, priority: 0.7 }]
      : []),
    // Bare /careers redirects to our company page, so that page is the one listed.
    ...(jobEntries.length && companySlug
      ? [{ url: new URL(`/careers/${companySlug}`, SITE.url).toString(), changeFrequency: 'weekly' as const, priority: 0.6 }]
      : []),
  ]

  return [...staticEntries, ...indexEntries, ...postEntries, ...jobEntries]
}
