/**
 * Reads a company's published roles from the backend's public hiring endpoints.
 *
 * Hiring is per-company: every workspace runs its own requisitions, so every workspace
 * has its own careers page at /careers/<company>. The company is named in the URL by its
 * public slug, which is a deliberate public handle - never the workspace uuid.
 *
 * Only roles a human explicitly published are exposed by these endpoints, so an
 * unfinished requisition cannot leak by guessing a URL.
 */

export type Job = {
  slug: string
  title: string
  team: string | null
  location: string | null
  employment_type: string | null
  posted_at: string | null
  summary?: string | null
}

export type JobDetail = Job & {
  description: string | null
  mission: string | null
}

/** The disclosure an applicant is owed before an automated tool screens them.
 *  Served with the job because "before use" is the only timing the law accepts, and the
 *  application form is on that same page. */
export type AiNotice = {
  version: string
  headline: string
  summary: string
  what_it_assesses: string
  assessed_skills: string[]
  helpful_skills: string[]
  how_it_works: { title: string; detail: string }[]
  data_used: string[]
  data_not_used: string[]
  your_rights: { title: string; detail: string }[]
  accommodation: string
}

export type CompanyBrand = {
  slug: string | null
  name: string | null
  description: string | null
  website: string | null
  industry: string | null
}

const RAW_API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
/** Accept both `http://host:8000` and `http://host:8000/api/v1`. */
const API = RAW_API.replace(/\/$/, '').endsWith('/api/v1')
  ? RAW_API.replace(/\/$/, '')
  : `${RAW_API.replace(/\/$/, '')}/api/v1`

/** Agentra's own workspace. Its careers page is not a special case - it is one of these
 *  companies, reached through the same routes as every tenant. */
export const OWN_WORKSPACE_ID = process.env.ORGOS_COMPANY_ID ?? ''

export async function listJobs(company: string): Promise<{ company: CompanyBrand; jobs: Job[] } | null> {
  if (!company) return null
  try {
    const res = await fetch(`${API}/hiring/public/${encodeURIComponent(company)}/jobs`, {
      // Publish from chat must show up quickly — long cache looked like a 404 after go-live.
      next: { revalidate: 15 },
    })
    if (!res.ok) return null
    const body = await res.json()
    return (body?.data ?? null) as { company: CompanyBrand; jobs: Job[] } | null
  } catch {
    // An unreachable API should render "no roles", not crash the site.
    return null
  }
}

export async function getJob(
  company: string,
  slug: string,
): Promise<{ company: CompanyBrand; job: JobDetail; ai_notice: AiNotice | null } | null> {
  if (!company || !slug) return null
  try {
    const res = await fetch(
      `${API}/hiring/public/${encodeURIComponent(company)}/jobs/${encodeURIComponent(slug)}`,
      { next: { revalidate: 15 } },
    )
    if (!res.ok) return null
    const body = await res.json()
    return (body?.data ?? null) as {
      company: CompanyBrand; job: JobDetail; ai_notice: AiNotice | null
    } | null
  } catch {
    return null
  }
}

/** The one line under a role's title - team, place and shape of the work. */
export function jobMeta(job: Job): string {
  return [job.team, job.location, job.employment_type].filter(Boolean).join(' · ')
}
