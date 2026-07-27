/** Zavorik AI wordmark for the (dark) marketing site. The "Z" monogram is drawn as
 *  an orchestration flow - a node, the Z path, an accent node - agents connected by
 *  the orchestration between them. White rounded mark with a dark glyph. */
export function SiteLogo({ size = 30 }: { size?: number }) {
  const inner = Math.round(size * 0.68)
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
      <span
        style={{
          width: size,
          height: size,
          background: '#fff',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <svg width={inner} height={inner} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5.5 6.5H18.5L5.5 17.5H18.5" stroke="#060606" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="5.5" cy="6.5" r="1.9" fill="#060606" />
          <circle cx="18.5" cy="6.5" r="1.9" fill="#060606" />
          <circle cx="5.5" cy="17.5" r="1.9" fill="#060606" />
          <circle cx="18.5" cy="17.5" r="2.3" fill="#7C3AED" />
        </svg>
      </span>
      <span style={{ fontSize: 15, fontWeight: 800, color: '#fff', letterSpacing: '-0.3px' }}>Zavorik AI</span>
    </span>
  )
}
