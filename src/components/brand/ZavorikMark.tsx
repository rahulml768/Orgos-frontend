/**
 * The Zavorik mark: a Z from three flat pills - violet, coral, amber - each a different
 * length, the diagonal the longest. (Two pills and a dot read as a "7": a Z needs its
 * bottom bar.) Simple enough to read at a 16px browser tab, on cream, white or dark,
 * with nothing behind it. One component for
 * every surface (site, sign-in, app), so the logo can never exist in two versions again.
 */
export const MARK_COLORS = { top: '#5B3DF5', middle: '#FF6A3D', bottom: '#FFB020' } as const

export function ZavorikMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <line x1="18" y1="20" x2="64" y2="20" stroke={MARK_COLORS.top} strokeWidth="18" strokeLinecap="round" />
      <line x1="68" y1="32" x2="26" y2="74" stroke={MARK_COLORS.middle} strokeWidth="18" strokeLinecap="round" />
      <line x1="44" y1="82" x2="70" y2="82" stroke={MARK_COLORS.bottom} strokeWidth="18" strokeLinecap="round" />
    </svg>
  )
}
