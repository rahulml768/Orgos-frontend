import type { CompanyBrand, JobDetail } from './data'

/**
 * Structured data for Google's job search.
 *
 * Google for Jobs does not read our XML feed - it reads `JobPosting` JSON-LD on the page
 * it crawls. That makes this file the entire integration with the largest job-search
 * surface there is, and it needs no account, no approval and no fee. What it does need is
 * data Google considers valid, and the previous version quietly failed that in two ways:
 *
 *   - A remote role was published as a PLACE. "Remote, India" became a city called
 *     "Remote, India", which is not somewhere anyone can be, so the posting was either
 *     dropped or shown to the wrong region. Remote is the most-searched category, so this
 *     was the expensive one.
 *   - A role with no location emitted neither `jobLocation` nor `jobLocationType`. That is
 *     a hard eligibility failure: the posting simply never appears.
 *
 * The rule this file follows, which is the same rule the rest of the hiring code follows:
 * a field the company did not state is not invented. Google rewards a `baseSalary` and
 * ranks postings with one higher - which is exactly the pressure that produces a made-up
 * band - so an unstated salary is absent, not estimated. Where a required field is
 * missing, the posting is declared INELIGIBLE and no JSON-LD is emitted at all, because
 * invalid structured data is worse than none: it risks a manual action against the whole
 * domain, not just this page.
 */

export type JobPostingEligibility =
  | { eligible: true }
  | { eligible: false; missing: string[]; explanation: string }

/** Whether a location string describes remote work. Structural, not a place lookup. */
export function isRemote(location: string | null | undefined): boolean {
  const text = (location ?? '').toLowerCase()
  return /\b(remote|work from home|wfh|anywhere|distributed)\b/.test(text)
}

/**
 * The region a remote role hires from, read out of its own location text.
 *
 * "Remote, India" → "India"; "Remote (US)" → "US"; a bare "Remote" → null. Google asks
 * for `applicantLocationRequirements` on remote roles, and null is the honest answer when
 * the company never said where they can hire from - guessing a country would put the
 * role in front of people who cannot legally take it.
 */
export function remoteRegion(location: string | null | undefined): string | null {
  const raw = (location ?? '').trim()
  if (!raw) return null
  const remainder = raw
    .replace(/\b(fully|100%|100 percent)\b/gi, '')
    .replace(/\b(remote|work from home|wfh|anywhere|distributed)\b/gi, '')
    .replace(/[()\[\]]/g, ' ')
    .replace(/^[\s,\-–—/|]+|[\s,\-–—/|]+$/g, '')
    .trim()
  if (!remainder || remainder.length < 2) return null
  // "in India" / "within the EU" read as prepositions, not as part of the name.
  return remainder.replace(/^(in|within|across|from)\s+/i, '').trim() || null
}

/**
 * Can this role appear in Google's jobs widget?
 *
 * Reported rather than silently skipped, so the dashboard can tell a recruiter which
 * field to fill in. A posting that is invisible for a missing location is indist-
 * inguishable from one nobody applied to, and that is the failure worth surfacing.
 */
export function jobPostingEligibility(job: JobDetail): JobPostingEligibility {
  const missing: string[] = []
  if (!job.title?.trim()) missing.push('title')
  if (!(job.description ?? job.mission ?? '').trim()) missing.push('description')
  if (!job.posted_at) missing.push('posted date')
  // Either a place, or an explicit statement that it is remote. One of the two.
  if (!job.location?.trim() && !isRemote(job.location)) missing.push('location')

  if (missing.length === 0) return { eligible: true }
  return {
    eligible: false,
    missing,
    explanation:
      `Google's job search needs ${missing.join(', ')} before it will list this role. ` +
      `Until then it is only reachable from a direct link.`,
  }
}

type JsonLd = Record<string, unknown>

/**
 * The JobPosting document, or null when the role would not qualify.
 *
 * Returning null is deliberate. Emitting a JobPosting that fails validation invites a
 * structured-data manual action, which is applied to the site rather than the page.
 */
export function buildJobPostingJsonLd(
  job: JobDetail,
  brand: CompanyBrand,
  { url, siteName }: { url: string; siteName: string },
): JsonLd | null {
  if (!jobPostingEligibility(job).eligible) return null

  const remote = isRemote(job.location)
  const region = remote ? remoteRegion(job.location) : null

  const jsonLd: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description ?? job.mission ?? job.title,
    datePosted: job.posted_at,
    // A stable id, so a re-crawl updates this posting rather than adding a duplicate.
    identifier: {
      '@type': 'PropertyValue',
      name: brand.name ?? siteName,
      value: job.slug,
    },
    hiringOrganization: {
      '@type': 'Organization',
      name: brand.name ?? siteName,
      ...(brand.website ? { sameAs: brand.website } : {}),
    },
    // The applicant applies on this page rather than being bounced onward, which Google
    // both rewards and, for `directApply`, requires to be true when claimed.
    directApply: true,
    ...(job.employment_type ? { employmentType: job.employment_type } : {}),
  }

  if (remote) {
    // The fix that matters. A remote role is TELECOMMUTE with a hiring region - never a
    // Place named "Remote", which is what put these roles in front of nobody.
    jsonLd.jobLocationType = 'TELECOMMUTE'
    if (region) {
      jsonLd.applicantLocationRequirements = { '@type': 'Country', name: region }
    }
  } else if (job.location) {
    jsonLd.jobLocation = {
      '@type': 'Place',
      address: { '@type': 'PostalAddress', addressLocality: job.location },
    }
  }

  return jsonLd
}
