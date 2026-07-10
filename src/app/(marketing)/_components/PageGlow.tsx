/** Soft ambient background glow for the inner marketing pages so they don't
    read as flat/empty. Fixed + behind content, purely decorative. */
export function PageGlow() {
  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      <div className="a-glow" style={{ position: 'absolute', top: -160, left: '18%', width: 620, height: 620, background: 'radial-gradient(circle,rgba(139,92,246,.07),transparent 65%)' }} />
      <div className="a-glow" style={{ position: 'absolute', top: '38%', right: '-6%', width: 560, height: 560, background: 'radial-gradient(circle,rgba(59,130,246,.05),transparent 65%)', animationDelay: '2s' }} />
      <div className="a-glow" style={{ position: 'absolute', bottom: '-10%', left: '-6%', width: 560, height: 560, background: 'radial-gradient(circle,rgba(34,197,94,.045),transparent 65%)', animationDelay: '1s' }} />
    </div>
  )
}
