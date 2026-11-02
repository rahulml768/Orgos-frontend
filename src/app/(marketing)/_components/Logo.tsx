import { AgentraMark } from '@/components/brand/AgentraMark'
import { SITE } from '@/lib/site'

/** Shared wordmark: the Agentra mark, the name, and the tagline small beneath it. */
export function SiteLogo({ size = 30, tagline = true }: { size?: number; tagline?: boolean }) {
  return (
    <span className="warm-logo">
      <AgentraMark size={size + 6} />
      <span className="warm-logo-text">
        <strong>Agentra</strong>
        {tagline && <small>{SITE.tagline}</small>}
      </span>
    </span>
  )
}
