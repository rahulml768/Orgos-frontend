import { ZavorikMark } from '@/components/brand/ZavorikMark'
import { SITE } from '@/lib/site'

/** Shared wordmark: the Zavorik mark, the name, and the tagline small beneath it. */
export function SiteLogo({ size = 30, tagline = true }: { size?: number; tagline?: boolean }) {
  return (
    <span className="warm-logo">
      <ZavorikMark size={size + 6} />
      <span className="warm-logo-text">
        <strong>Zavorik</strong>
        {tagline && <small>{SITE.tagline}</small>}
      </span>
    </span>
  )
}
