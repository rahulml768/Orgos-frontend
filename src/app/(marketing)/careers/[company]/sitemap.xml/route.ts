import { listJobs } from '../../data'
import { SITE } from '@/lib/site'

/**
 * One workspace's careers sitemap: `/careers/{company}/sitemap.xml`.
 *
 * Google for Jobs reads `JobPosting` structured data off the page, which means the whole
 * integration comes down to whether Google ever fetches the page. A role nobody links to
 * is a role Google never finds, and the JSON-LD on it might as well not exist.
 *
 * Deliberately per tenant, with no global index that lists every workspace. A single
 * sitemap enumerating all the companies using this product would publish the customer
 * list to anyone who asked - competitors included - which is a business disclosure, not a
 * technical detail. Each workspace gets its own address to link from their own website or
 * hand to Search Console, and nothing here reveals the existence of anyone else.
 *
 * A route handler rather than Next's `sitemap.ts` convention because the file name has to
 * be exactly `sitemap.xml` under a dynamic segment, and the document is small enough that
 * building the XML directly is clearer than configuring a generator to produce it.
 */

export const revalidate = 300

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function urlEntry(loc: string, lastMod: string | null, priority: string): string {
  return [
    '  <url>',
    `    <loc>${xmlEscape(loc)}</loc>`,
    lastMod ? `    <lastmod>${xmlEscape(lastMod)}</lastmod>` : null,
    '    <changefreq>daily</changefreq>',
    `    <priority>${priority}</priority>`,
    '  </url>',
  ].filter(Boolean).join('\n')
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ company: string }> },
) {
  const { company } = await params
  const data = await listJobs(company)

  // An unknown workspace gets a 404 rather than an empty sitemap. An empty document says
  // "this company has no jobs"; a 404 says "there is no such careers page", and a crawler
  // should be told which of those is true.
  if (!data) {
    return new Response('Not found', { status: 404 })
  }

  const base = `${SITE.url}/careers/${encodeURIComponent(company)}`
  const entries = [
    // The index page first, then every open role. Roles carry the higher priority: they
    // are what a candidate searches for, and the list page is only the way in.
    urlEntry(base, null, '0.6'),
    ...data.jobs.map(job =>
      urlEntry(`${base}/${encodeURIComponent(job.slug)}`, job.posted_at, '0.9')),
  ]

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
  ].join('\n')

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  })
}
