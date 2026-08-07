import type { ReactNode } from 'react'
import { PageGlow } from './PageGlow'

/**
 * The shell both legal pages share.
 *
 * Deliberately plainer than the rest of the site: this is the page somebody opens when
 * they are deciding whether to trust us with their calendar, or when a reviewer at Google
 * or Meta is checking whether we describe what we actually do. Glow in the background,
 * everything else out of the way of the text.
 *
 * `Section` numbers itself from the order it is written in, because a privacy policy IS a
 * sequence people cite by number ("section 4 says…") and hand-numbering drifts the first
 * time one is inserted.
 */

export function LegalDoc({
  title,
  updated,
  intro,
  children,
}: {
  title: string
  updated: string
  intro: ReactNode
  children: ReactNode
}) {
  return (
    <div className="orgos-site">
      <PageGlow />
      <main
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: 720,
          margin: '0 auto',
          padding: '110px 40px 120px',
        }}
      >
        <div className="section-label">Legal</div>
        <h1
          style={{
            fontSize: 44,
            fontWeight: 800,
            letterSpacing: '-1.6px',
            lineHeight: 1.1,
            color: '#fff',
            margin: '0 0 10px',
          }}
        >
          {title}
        </h1>
        <p style={{ fontSize: 13, color: 'rgba(255,255,255,.35)', margin: '0 0 28px' }}>
          Last updated {updated}
        </p>
        <div style={{ fontSize: 15.5, color: 'rgba(255,255,255,.62)', lineHeight: 1.8 }}>
          {intro}
        </div>
        <div style={{ marginTop: 40 }}>{children}</div>
      </main>
    </div>
  )
}

export function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section style={{ marginBottom: 36 }}>
      <h2
        style={{
          fontSize: 19,
          fontWeight: 700,
          color: '#fff',
          letterSpacing: '-0.3px',
          margin: '0 0 12px',
        }}
      >
        {heading}
      </h2>
      <div
        style={{
          fontSize: 15,
          color: 'rgba(255,255,255,.6)',
          lineHeight: 1.8,
        }}
      >
        {children}
      </div>
    </section>
  )
}

/** Something the company still has to supply. Visible on purpose - a legal page that ships
 *  with a silent gap is worse than one that shows where the gap is. */
export function Fill({ what }: { what: string }) {
  return (
    <mark
      style={{
        background: 'rgba(245,158,11,.15)',
        color: '#fbbf24',
        padding: '1px 7px',
        borderRadius: 5,
        fontSize: 13.5,
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      [FILL: {what}]
    </mark>
  )
}

export const listStyle: React.CSSProperties = {
  margin: '10px 0 0',
  paddingLeft: 20,
}
