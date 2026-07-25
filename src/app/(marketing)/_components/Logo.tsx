/** Zavorik AI wordmark for the (dark) marketing site - white rounded mark. */
export function SiteLogo({ size = 30 }: { size?: number }) {
  const inner = Math.round(size / 2)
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
        <svg width={inner} height={inner} viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <rect x="2" y="6" width="14" height="10" rx="2.5" stroke="#060606" strokeWidth="1.6" />
          <circle cx="6.5" cy="10" r="1.5" fill="#060606" />
          <circle cx="11.5" cy="10" r="1.5" fill="#060606" />
          <path d="M6.5 13h5" stroke="#060606" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="9" y1="6" x2="9" y2="3.5" stroke="#060606" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="9" cy="3" r="1.2" fill="#060606" />
        </svg>
      </span>
      <span style={{ fontSize: 15, fontWeight: 800, color: '#fff', letterSpacing: '-0.3px' }}>Zavorik AI</span>
    </span>
  )
}
