import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { listJobs, OWN_WORKSPACE_ID } from './data'
import { SITE } from '@/lib/site'

// The fallback screens below are setup instructions, not a careers page - they stay out
// of search. When there is a slug the page redirects, so the target is what gets indexed.
export async function generateMetadata(): Promise<Metadata> {
  const data = OWN_WORKSPACE_ID ? await listJobs(OWN_WORKSPACE_ID).catch(() => null) : null
  return {
    title: 'Careers',
    alternates: { canonical: '/careers' },
    ...(!data?.company.slug && { robots: { index: false, follow: true } }),
  }
}

export const revalidate = 15

/**
 * Our own careers page.
 *
 * Zavorik is a workspace like any customer's, so this is not a second implementation -
 * it resolves our workspace to its public slug and hands over to the same
 * /careers/<company> route every tenant uses. One code path, so our page can never
 * quietly drift from the one we ship to them.
 *
 * Bare `/careers` is NOT a tenant careers page. Customer roles live at
 * `/careers/<company-slug>/<job-slug>` — the link Quinn returns after Publish.
 */
export default async function OwnCareersPage() {
  if (!OWN_WORKSPACE_ID) {
    return (
      <div className="orgos-site" style={{ padding: '4rem 1.5rem', maxWidth: 560, margin: '0 auto' }}>
        <h1>Careers</h1>
        <p>
          This path (<code>/careers</code>) is only for {SITE.name}&apos;s own workspace.
          Your company&apos;s open roles are at a URL like:
        </p>
        <p>
          <code>/careers/&lt;your-company-slug&gt;/&lt;job-slug&gt;</code>
        </p>
        <p>
          After you tap <strong>Publish this listing</strong> in chat, use the exact Careers
          link Quinn returns — opening plain <code>/careers</code> will look broken.
        </p>
        <p>
          <Link href="/">← Back home</Link>
        </p>
      </div>
    )
  }

  const data = await listJobs(OWN_WORKSPACE_ID)
  if (!data?.company.slug) {
    return (
      <div className="orgos-site" style={{ padding: '4rem 1.5rem', maxWidth: 560, margin: '0 auto' }}>
        <h1>Careers</h1>
        <p>
          No public careers slug yet for this workspace. Publish a role from hiring first,
          then this page will redirect to <code>/careers/&lt;slug&gt;</code>.
        </p>
        <p>
          <Link href="/">← Back home</Link>
        </p>
      </div>
    )
  }
  redirect(`/careers/${data.company.slug}`)
}
