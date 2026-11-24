import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { SITE } from '@/lib/site'

/**
 * The share card, generated on request at a stable URL.
 *
 * It was briefly a checked-in PNG, which broke the moment the hero line changed: the
 * site said one thing and every shared link said the old thing, with nothing to catch
 * it. Generating it means the card cannot drift from the site - as long as it reads the
 * site's words. It once kept its own copy of the headline and its own violet palette, and
 * drifted anyway; the headline now comes from SITE.hero, which the homepage also renders.
 *
 * A route handler rather than the `opengraph-image` file convention because Next serves
 * that one at a content-hashed path, and pages here have to name the image explicitly -
 * a nested `openGraph` object replaces the inherited one rather than merging with it,
 * so every page repeats `images: [SITE.ogImage]`, and that needs a URL we can write down.
 * Change the design here => bump `v` in SITE.ogImage, or WhatsApp keeps the old card.
 */
export const revalidate = 3600

// The marketing site's own palette (warm-marketing.css).
const PAPER = '#faf6ef'
const INK = '#141414'
const MUTED = '#5e584f'
const ACCENT = '#c04fa8'
const LINE = '#ebe3d6'

async function logo(): Promise<string | null> {
  try {
    // Relative to the project root, as Next's docs require for traced local assets.
    const data = await readFile(join(process.cwd(), 'public/brand/agentra-mark.png'), 'base64')
    return `data:image/png;base64,${data}`
  } catch {
    return null // a card without the mark beats no card
  }
}

export async function GET() {
  const mark = await logo()
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: PAPER,
          padding: '68px 80px',
          borderBottom: `14px solid ${ACCENT}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {mark && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mark} alt="" height={48} width={51} />
          )}
          <div style={{ fontSize: 34, fontWeight: 700, color: INK, letterSpacing: -1 }}>{SITE.name}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 78, fontWeight: 800, color: INK, letterSpacing: -1.5, lineHeight: 1.04 }}>
            {SITE.hero.top}
          </div>
          <div style={{ display: 'flex', fontSize: 78, fontWeight: 800, color: ACCENT, letterSpacing: -1.5, lineHeight: 1.04 }}>
            {SITE.hero.bottom}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', fontSize: 26, color: MUTED }}>{SITE.tagline}</div>
          <div
            style={{
              display: 'flex',
              fontSize: 22,
              color: INK,
              border: `2px solid ${LINE}`,
              background: '#ffffff',
              borderRadius: 999,
              padding: '10px 22px',
            }}
          >
            {SITE.url.replace(/^https?:\/\//, '')}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
