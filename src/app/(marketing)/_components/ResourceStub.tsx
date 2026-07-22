import Link from 'next/link'
import { MARKETING_ROUTES } from '@/lib/site'
import { PageGlow } from './PageGlow'

/**
 * A resource page that exists in the nav before its content does.
 *
 * The alternative was leaving Documentation, Changelog and Help Center pointing at
 * nothing — a 404 from a nav link reads as a broken product, which is a worse first
 * impression than an honest empty room. So this says plainly that the page is being
 * written and puts a real way to get the answer next to it, rather than inventing
 * documentation that doesn't describe anything.
 */
export function ResourceStub({
  eyebrow,
  title,
  body,
}: {
  eyebrow: string
  title: string
  body: string
}) {
  return (
    <div className="orgos-site">
      <PageGlow />
      <main
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: 760,
          margin: '0 auto',
          padding: '120px 40px 140px',
        }}
      >
        <div className="section-label">{eyebrow}</div>
        <h1
          style={{
            fontSize: 56,
            fontWeight: 800,
            letterSpacing: '-2.5px',
            lineHeight: 1.05,
            color: '#fff',
            margin: '0 0 20px',
          }}
        >
          {title}
        </h1>
        <p
          style={{
            fontSize: 17,
            color: 'rgba(255,255,255,.35)',
            lineHeight: 1.75,
            margin: '0 0 36px',
            maxWidth: 560,
          }}
        >
          {body}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Link
            href="/demo"
            style={{
              background: '#fff',
              color: '#060606',
              borderRadius: 10,
              padding: '13px 26px',
              fontSize: 14,
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Talk to us →
          </Link>
          <Link
            href={MARKETING_ROUTES.blog}
            style={{
              border: '1px solid rgba(255,255,255,.14)',
              color: 'rgba(255,255,255,.55)',
              borderRadius: 10,
              padding: '13px 22px',
              fontSize: 14,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Read the blog
          </Link>
        </div>
      </main>
    </div>
  )
}
