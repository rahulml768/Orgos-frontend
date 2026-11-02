/**
 * The Agentra mark: the folded violet-to-pink triangle. One component for every surface
 * (site, sign-in, app), so the logo can never exist in two versions again. The image is
 * 480px wide and drawn at `size` high, so it stays sharp on retina screens.
 */
export function AgentraMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/agentra-mark.png"
      alt=""
      aria-hidden="true"
      height={size}
      width={Math.round(size * (480 / 452))}
      className={className}
      style={{ height: size, width: 'auto', objectFit: 'contain', display: 'block' }}
    />
  )
}
