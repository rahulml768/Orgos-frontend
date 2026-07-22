import { ImageResponse } from 'next/og'
import { SITE } from '@/lib/site'

/**
 * The share card, generated on request at a stable URL.
 *
 * It was briefly a checked-in PNG, which broke the moment the hero line changed: the
 * site said one thing and every shared link said the old thing, with nothing to catch
 * it. Generating it means the card cannot drift from the site.
 *
 * A route handler rather than the `opengraph-image` file convention because Next serves
 * that one at a content-hashed path, and pages here have to name the image explicitly —
 * a nested `openGraph` object replaces the inherited one rather than merging with it,
 * so every page repeats `images: [SITE.ogImage]`, and that needs a URL we can write down.
 */
export const revalidate = 3600

const HEADLINE_TOP = 'You own the vision.'
const HEADLINE_BOTTOM = 'Your organization delivers it.'

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#060606',
          padding: '72px 80px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'linear-gradient(135deg,#8B5CF6,#3B82F6)',
              display: 'flex',
            }}
          />
          <div style={{ fontSize: 30, fontWeight: 700, color: '#ffffff', letterSpacing: -1 }}>
            {SITE.name}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              fontSize: 74,
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: -3,
              lineHeight: 1.05,
            }}
          >
            {HEADLINE_TOP}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 74,
              fontWeight: 800,
              color: '#A78BFA',
              letterSpacing: -3,
              lineHeight: 1.05,
            }}
          >
            {HEADLINE_BOTTOM}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 10, height: 10, borderRadius: 10, background: '#22C55E', display: 'flex' }} />
          <div style={{ fontSize: 25, color: 'rgba(255,255,255,0.45)' }}>
            An AI team that collaborates with your human team — always in your control.
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
