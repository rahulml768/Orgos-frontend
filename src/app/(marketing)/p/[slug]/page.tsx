import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageGlow } from '../../_components/PageGlow'
import { DemoForm } from '../../_components/DemoForm'
import { getLandingPage } from '../data'

export const revalidate = 300

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getLandingPage(slug)
  if (!page) return { title: 'Page not found' }
  return {
    title: page.title,
    description: page.meta_description ?? page.content?.subhead ?? undefined,
    alternates: { canonical: `/p/${page.slug}` },
  }
}

export default async function LandingPage({ params }: Props) {
  const { slug } = await params
  const page = await getLandingPage(slug)
  if (!page) notFound()

  const c = page.content ?? {}

  return (
    <div className="orgos-site">
      <PageGlow />
      <section className="lp">
        <header className="lp__hero">
          <h1>{c.headline}</h1>
          {c.subhead && <p className="lp__subhead">{c.subhead}</p>}
        </header>

        <div className="lp__grid">
          <div className="lp__content">
            {(c.sections ?? []).map((s, i) => (
              <section key={i} className="lp__section">
                {s.heading && <h2>{s.heading}</h2>}
                {s.body && <p>{s.body}</p>}
              </section>
            ))}

            {(c.trust_elements ?? []).length > 0 && (
              <ul className="lp__trust">
                {c.trust_elements!.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            )}

            {(c.objections ?? []).length > 0 && (
              <section className="lp__objections">
                <h2>Questions people ask</h2>
                {c.objections!.map((o, i) => (
                  <div key={i} className="lp__objection">
                    <h3>{o.objection}</h3>
                    <p>{o.answer}</p>
                  </div>
                ))}
              </section>
            )}
          </div>

          {/* The form is the point of the page, so it sits beside the copy rather than
              at the bottom - and it tags the lead with this page, which is how the
              analyst can later say which offer actually converted. */}
          <div className="lp__form" id="form">
            <DemoForm
              sourceDetail={`/p/${page.slug}`}
              submitLabel={c.cta ?? 'Request a demo'}
            />
          </div>
        </div>
      </section>
    </div>
  )
}
