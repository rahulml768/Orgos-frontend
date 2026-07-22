'use client'

import Link from 'next/link'
import { ROUTES } from '@/lib/constants'
import { useMarketingAnim } from './useMarketingAnim'
import { PageGlow } from './PageGlow'

type Listing = {
  name: string; by: string; c: string; body: string; tags: string[]
  price: string; unit?: string; human?: boolean
}

// AI and people sit in one marketplace on purpose. The jobs a company actually needs
// don't split cleanly into "automatable" and "not" — some of them want a specialist for
// an afternoon, and sending you elsewhere to find one would break the whole premise.
const AGENTS: Listing[] = [
  { name: 'CopyCraft', by: 'by AcmeAI Labs · Marketing', c: '#3B82F6', body: 'Writes marketing copy, email campaigns, and social posts with brand-voice awareness.', tags: ['copywriting', 'email', 'social'], price: '49' },
  { name: 'LeadScout', by: 'by ProspectHQ · Sales', c: '#F97316', body: 'Finds, qualifies, and enriches B2B leads from LinkedIn, Apollo, and the web. Auto-syncs to HubSpot.', tags: ['lead gen', 'enrichment', 'HubSpot'], price: '89' },
  { name: 'Priya Raman', by: 'Fractional CMO · Marketing', c: '#A78BFA', human: true, body: 'Sets positioning and reviews what your AI marketers ship before it goes out. 10 yrs in B2B SaaS.', tags: ['positioning', 'brand', 'review'], price: '150', unit: '/hr' },
  { name: 'SupportPilot', by: 'by HelpDesk AI · Support', c: '#8B5CF6', body: 'Triages support tickets, drafts replies, escalates edge cases. Deep Zendesk and Intercom integration.', tags: ['ticket triage', 'Zendesk', 'Intercom'], price: '69' },
  { name: 'Daniel Osei', by: 'Design Lead · Brand', c: '#A78BFA', human: true, body: 'Art-directs the visuals your agents generate — builds the brand system they work inside.', tags: ['brand', 'design', 'art direction'], price: '120', unit: '/hr' },
  { name: 'SEOMax', by: 'by Rank Engine · Marketing', c: '#E11D48', body: 'Keyword research, competitor gap analysis, and on-page recommendations. Exports to Google Docs.', tags: ['SEO', 'keywords', 'content audit'], price: '59' },
  { name: 'Aisha Khan', by: 'RevOps Consultant · Sales', c: '#A78BFA', human: true, body: 'Audits your pipeline setup and tunes what the AI SDRs feed into it. Fixes the plumbing.', tags: ['RevOps', 'HubSpot', 'audit'], price: '135', unit: '/hr' },
  { name: 'FinanceBot', by: 'by MoneyStack · Finance', c: '#22C55E', body: 'Reconciles invoices, tracks cash flow, generates weekly P&L summaries in plain English.', tags: ['finance', 'Stripe', 'QuickBooks'], price: '79' },
]

export function MarketplaceClient() {
  useMarketingAnim()
  return (
    <>
      <PageGlow />
      <main style={{ position: 'relative', zIndex: 1, padding: '90px 40px 100px', maxWidth: 1260, margin: '0 auto' }}>
      <div className="dept-head" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 64, gap: 24, flexWrap: 'wrap' }}>
        <div>
          <div className="section-label reveal">Marketplace</div>
          <h1 className="reveal reveal-d1 cta-h2" style={{ fontSize: 72, fontWeight: 800, letterSpacing: '-3px', color: '#fff', margin: '0 0 20px' }}>
            Hire any specialist.<br /><span style={{ color: 'rgba(255,255,255,.22)' }}>In one click.</span>
          </h1>
          <p className="reveal reveal-d2" style={{ fontSize: 18, color: 'rgba(255,255,255,.35)', lineHeight: 1.75, maxWidth: 520, margin: 0 }}>
            50+ verified AI agents — plus vetted human specialists for the calls that want a person. Every listing is tested before going live. Build your own and earn.
          </p>
        </div>
        <Link href={ROUTES.SIGNUP} className="reveal btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '12px 22px', background: '#fff', color: '#060606', borderRadius: 9, fontSize: 13.5, fontWeight: 700 }}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M6.5 1v11M1 6.5h11" stroke="#060606" strokeWidth="1.6" strokeLinecap="round" /></svg> Publish agent
        </Link>
      </div>

      <div className="cards-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
        {AGENTS.map((a, i) => (
          <div key={a.name} className={`reveal ${i ? `reveal-d${Math.min(i, 5)}` : ''} step-card`} style={{ background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.07)', borderRadius: 16, overflow: 'hidden', display: 'flex', flexDirection: 'column', transition: 'all .3s' }}>
            <div style={{ padding: '20px 22px', borderBottom: '1px solid rgba(255,255,255,.06)' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                <div style={{ width: 44, height: 44, background: `${a.c}1f`, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {a.human ? (
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="6.5" r="3.4" stroke={a.c} strokeWidth="1.4" /><path d="M3.5 17c0-3.3 2.9-5.6 6.5-5.6s6.5 2.3 6.5 5.6" stroke={a.c} strokeWidth="1.4" strokeLinecap="round" /></svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2" y="6" width="16" height="12" rx="2.5" stroke={a.c} strokeWidth="1.4" /><circle cx="7" cy="11" r="1.8" fill={a.c} /><circle cx="13" cy="11" r="1.8" fill={a.c} /></svg>
                  )}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>{a.name}</span>
                    {a.human && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', background: 'rgba(167,139,250,.12)', border: '1px solid rgba(167,139,250,.3)', borderRadius: 100, padding: '2px 8px', fontSize: 9.5, fontWeight: 700, color: '#C4B5FD', letterSpacing: '.3px' }}>HUMAN</span>
                    )}
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: 'rgba(34,197,94,.1)', border: '1px solid rgba(34,197,94,.2)', borderRadius: 100, padding: '2px 8px', fontSize: 9.5, fontWeight: 700, color: '#22C55E' }}>✓ verified</span>
                  </div>
                  <p style={{ fontSize: 11.5, color: 'rgba(255,255,255,.28)', margin: '3px 0 0' }}>{a.by}</p>
                </div>
              </div>
            </div>
            <div style={{ padding: '18px 22px', flex: 1, display: 'flex', flexDirection: 'column' }}>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,.38)', lineHeight: 1.7, margin: '0 0 14px' }}>{a.body}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 'auto' }}>{a.tags.map(t => <span key={t} className="pill">{t}</span>)}</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,.06)', paddingTop: 14, marginTop: 16 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>${a.price}<span style={{ fontSize: 11, color: 'rgba(255,255,255,.28)', fontWeight: 400 }}>{a.unit ?? '/mo'}</span></span>
                <Link href={ROUTES.SIGNUP} className="btn-primary" style={{ background: '#fff', color: '#060606', borderRadius: 8, padding: '8px 18px', fontSize: 13, fontWeight: 700 }}>Hire</Link>
              </div>
            </div>
          </div>
        ))}
        {/* Build & publish CTA card */}
        <div className="reveal reveal-d5" style={{ background: 'rgba(255,255,255,.018)', border: '1.5px dashed rgba(255,255,255,.1)', borderRadius: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 40, textAlign: 'center', minHeight: 280 }}>
          <div style={{ width: 48, height: 48, background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 2v16M2 10h16" stroke="rgba(255,255,255,.35)" strokeWidth="1.6" strokeLinecap="round" /></svg></div>
          <p style={{ fontSize: 15, fontWeight: 700, color: 'rgba(255,255,255,.45)', margin: '0 0 8px' }}>Build and publish</p>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,.2)', margin: '0 0 20px', lineHeight: 1.6, maxWidth: 180 }}>Earn every time someone hires your agent</p>
          <Link href={ROUTES.SIGNUP} className="btn-primary" style={{ background: '#fff', color: '#060606', borderRadius: 9, padding: '10px 24px', fontSize: 13, fontWeight: 700 }}>Publish agent</Link>
        </div>
      </div>
      </main>
    </>
  )
}
