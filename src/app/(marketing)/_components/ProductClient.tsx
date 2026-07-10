'use client'

import { useMarketingAnim } from './useMarketingAnim'
import { PageGlow } from './PageGlow'

const FEATURES = [
  {
    title: 'Persistent AI Employees',
    body: 'Every AI employee has a name, a role, and permanent memory. They know your brand, your decisions, and your preferences.',
    tags: ['Persistent memory', 'Role-based', 'Brand-aware'],
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="8" r="4" stroke="rgba(255,255,255,.6)" strokeWidth="1.5" /><path d="M3 20c0-4.4 3.6-8 8-8s8 3.6 8 8" stroke="rgba(255,255,255,.6)" strokeWidth="1.5" strokeLinecap="round" /></svg>
    ),
  },
  {
    title: 'Native Integrations',
    body: 'HubSpot, Gmail, Slack, LinkedIn, Apollo, Notion, Stripe, Zendesk, and more — real OAuth, not simulated actions.',
    tags: ['13+ integrations', 'OAuth', 'Real actions'],
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M6 11h10M11 6l5 5-5 5" stroke="rgba(255,255,255,.6)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><circle cx="11" cy="11" r="9" stroke="rgba(255,255,255,.6)" strokeWidth="1.3" /></svg>
    ),
  },
  {
    title: 'Human-in-the-Loop',
    body: 'Sensitive actions — sending emails, making purchases — require your approval first. You define the thresholds.',
    tags: ['Approval flows', 'Custom thresholds', 'Audit trail'],
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M5 10l3.5 3.5 9-9" stroke="rgba(255,255,255,.6)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><rect x="2" y="2" width="18" height="18" rx="3" stroke="rgba(255,255,255,.6)" strokeWidth="1.3" /></svg>
    ),
  },
  {
    title: 'Multi-Agent Orchestration',
    body: 'Employees work together across departments. Marketing hands leads to Sales automatically. The orchestrator runs the chain.',
    tags: ['Cross-dept', 'Auto-handoffs', 'Workflows'],
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="5" cy="11" r="2.5" stroke="rgba(255,255,255,.6)" strokeWidth="1.4" /><circle cx="17" cy="11" r="2.5" stroke="rgba(255,255,255,.6)" strokeWidth="1.4" /><circle cx="11" cy="5" r="2.5" stroke="rgba(255,255,255,.6)" strokeWidth="1.4" /><circle cx="11" cy="17" r="2.5" stroke="rgba(255,255,255,.6)" strokeWidth="1.4" /><path d="M7.5 11h4M11 7.5v4" stroke="rgba(255,255,255,.6)" strokeWidth="1.3" strokeLinecap="round" /></svg>
    ),
  },
]

export function ProductClient() {
  useMarketingAnim()
  return (
    <>
      <PageGlow />
      <main style={{ position: 'relative', zIndex: 1, padding: '90px 40px 100px', maxWidth: 1260, margin: '0 auto' }}>
      <div className="section-label reveal">Product</div>
      <h1 className="reveal reveal-d1 cta-h2" style={{ fontSize: 72, fontWeight: 800, letterSpacing: '-3px', color: '#fff', margin: '0 0 20px' }}>
        The AI OS<br /><span style={{ color: 'rgba(255,255,255,.22)' }}>for your company.</span>
      </h1>
      <p className="reveal reveal-d2" style={{ fontSize: 18, color: 'rgba(255,255,255,.35)', lineHeight: 1.75, maxWidth: 560, margin: '0 0 80px' }}>
        A complete AI workforce — not a toolbox — that learns your business, connects to your stack, and delivers every day.
      </p>
      <div className="split-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {FEATURES.map((f, i) => (
          <div key={f.title} className={`reveal ${i ? `reveal-d${i}` : ''} step-card`} style={{ background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.08)', borderRadius: 18, padding: 36, transition: 'all .3s' }}>
            <div style={{ width: 48, height: 48, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>{f.icon}</div>
            <h3 style={{ fontSize: 20, fontWeight: 700, color: '#fff', margin: '0 0 12px' }}>{f.title}</h3>
            <p style={{ fontSize: 14, color: 'rgba(255,255,255,.32)', lineHeight: 1.75, margin: '0 0 20px' }}>{f.body}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{f.tags.map(t => <span key={t} className="pill">{t}</span>)}</div>
          </div>
        ))}
      </div>
      </main>
    </>
  )
}
