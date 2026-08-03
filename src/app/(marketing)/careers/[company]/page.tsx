import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageGlow } from '../../_components/PageGlow'
import { SITE } from '@/lib/site'
import { listJobs, jobMeta } from '../data'

// Roles go up and come down whenever someone publishes one from their hiring board, so
// the list is revalidated on a short interval rather than baked in at build time.
export const revalidate = 300

type Props = { params: Promise<{ company: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { company } = await params
  const data = await listJobs(company)
  if (!data) return { title: 'Careers' }

  const name = data.company.name ?? 'this company'
  return {
    title: `Careers at ${name}`,
    description: data.company.description
      ?? `Open roles at ${name}. Apply directly - a person reads every application.`,
    alternates: { canonical: `/careers/${company}` },
    openGraph: {
      title: `Careers at ${name}`,
      description: `${data.jobs.length} open role${data.jobs.length === 1 ? '' : 's'} at ${name}.`,
      url: `/careers/${company}`,
      images: [SITE.ogImage],
    },
  }
}

export default async function CompanyCareersPage({ params }: Props) {
  const { company } = await params
  const data = await listJobs(company)
  // An unknown company is a 404, not an empty page: a careers page for a workspace that
  // does not exist would happily accept applications into nothing.
  if (!data) notFound()

  const { company: brand, jobs } = data
  const name = brand.name ?? 'We'

  return (
    <div className="orgos-site">
      <PageGlow />
      <section className="careers">
        <header className="careers__head">
          <p className="careers__eyebrow">{brand.name ?? 'Careers'}</p>
          <h1>Open roles</h1>
          {brand.description ? (
            <p>{brand.description}</p>
          ) : (
            <p>
              {name} is hiring. Apply directly below - no account, no ten-step form, and a
              person reads every application.
            </p>
          )}
          {brand.website && (
            <p className="careers__site">
              <a href={brand.website} target="_blank" rel="noreferrer noopener">
                {brand.website.replace(/^https?:\/\//, '')} ↗
              </a>
            </p>
          )}
        </header>

        {jobs.length === 0 ? (
          <div className="careers__empty">
            <h2>No open roles right now.</h2>
            <p>
              Nothing is being hired for at the moment. Roles appear here as soon as
              they&rsquo;re published, so it&rsquo;s worth checking back.
            </p>
          </div>
        ) : (
          <>
            <p className="careers__count">
              {jobs.length} open {jobs.length === 1 ? 'role' : 'roles'}
            </p>
            <ul className="careers-list">
              {jobs.map(job => (
                <li key={job.slug} className="careers-card">
                  <Link href={`/careers/${company}/${job.slug}`}>
                    <div className="careers-card__main">
                      <h2>{job.title}</h2>
                      {job.summary && <p>{job.summary}</p>}
                      <span className="careers-card__meta">{jobMeta(job) || brand.name}</span>
                    </div>
                    <span className="careers-card__cta" aria-hidden="true">
                      View role →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}

        <p className="careers__powered">
          Hiring run on <Link href="/">{SITE.name}</Link>
        </p>
      </section>
    </div>
  )
}
