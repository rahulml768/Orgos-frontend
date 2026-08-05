import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageGlow } from '../../../_components/PageGlow'
import { ApplyForm } from '../../../_components/ApplyForm'
import { AiScreeningNotice } from '../../../_components/AiScreeningNotice'
import { JobDescription } from '../../../_components/JobDescription'
import { SITE } from '@/lib/site'
import { getJob, jobMeta } from '../../data'

export const revalidate = 15

type Props = { params: Promise<{ company: string; job: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { company, job: jobSlug } = await params
  const data = await getJob(company, jobSlug)
  if (!data) return { title: 'Role not found' }

  const { company: brand, job } = data
  const description = job.mission ?? job.description?.slice(0, 200) ?? undefined
  return {
    title: `${job.title} at ${brand.name ?? 'us'}`,
    description,
    alternates: { canonical: `/careers/${company}/${job.slug}` },
    openGraph: {
      title: `${job.title} at ${brand.name ?? 'us'}`,
      description,
      url: `/careers/${company}/${job.slug}`,
      images: [SITE.ogImage],
    },
  }
}

export default async function JobPage({ params }: Props) {
  const { company, job: jobSlug } = await params
  const data = await getJob(company, jobSlug)
  if (!data) notFound()

  const { company: brand, job, ai_notice: aiNotice } = data

  // Google reads this to list the role in job search. The hiring organisation is the
  // company doing the hiring, not the platform - and only fields they actually filled in
  // are emitted, because a guessed salary or location would be a lie in structured form.
  const jobJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description ?? job.mission ?? job.title,
    ...(job.posted_at ? { datePosted: job.posted_at } : {}),
    ...(job.employment_type ? { employmentType: job.employment_type } : {}),
    hiringOrganization: {
      '@type': 'Organization',
      name: brand.name ?? SITE.name,
      ...(brand.website ? { sameAs: brand.website } : {}),
    },
    ...(job.location
      ? { jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: job.location } } }
      : {}),
    directApply: true,
  }

  const posted = job.posted_at
    ? new Date(job.posted_at).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'long', year: 'numeric',
      })
    : null

  return (
    <div className="orgos-site">
      {/* `<` is escaped so a description containing markup can never close this tag early. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jobJsonLd).replace(/</g, '\\u003c') }}
      />
      <PageGlow />
      <article className="job">
        <Link href={`/careers/${company}`} className="job__back">
          ← All roles at {brand.name ?? 'this company'}
        </Link>

        <header className="job__head">
          <h1>{job.title}</h1>
          <p className="job__meta">{jobMeta(job)}</p>
          {job.mission && <p className="job__mission">{job.mission}</p>}
        </header>

        <div className="job__body">
          {job.description ? (
            // Raw HTML is deliberately not enabled - same rule the blog follows.
            // Guard: a bad markdown tree must not take down the whole apply page.
            <JobDescription markdown={job.description} />
          ) : (
            <p>
              The long version of this one isn&rsquo;t written yet. Tell them below what
              you&rsquo;ve built and they&rsquo;ll take it from there.
            </p>
          )}
        </div>

        <section className="job__apply" id="apply">
          <h2>Apply</h2>
          <p className="job__apply-note">
            No account needed, no ten-step form. Our HR department reads every application.
            {posted && ` Posted ${posted}.`}
          </p>
          {/* Above the form on purpose - the notice is owed before the tool is used,
              and the moment of use is the submit button below it. */}
          {aiNotice && <AiScreeningNotice notice={aiNotice} />}
          <ApplyForm company={company} slug={job.slug} roleTitle={job.title} />
        </section>
      </article>
    </div>
  )
}
