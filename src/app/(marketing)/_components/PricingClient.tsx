'use client'

import Link from 'next/link'
import { ROUTES } from '@/lib/constants'
import { useMarketingAnim } from './useMarketingAnim'
import { PageGlow } from './PageGlow'
import { FAQS } from './pricingData'

function Tick() {
  return <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 7l3 3 7-7" stroke="#22C55E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

const STARTER = ['1 AI employee', '1 department', '2 integrations', '100 tasks/month']
const GROWTH = ['Up to 5 AI employees', '3 departments', 'All 13+ integrations', '5,000 tasks/month', 'Marketplace access', 'Multi-agent orchestration', 'Priority support']
const ENTERPRISE = ['Unlimited employees', 'Unlimited departments', 'Custom integrations', 'SSO & SCIM', 'Dedicated success manager', 'SLA & compliance docs']

export function PricingClient() {
  useMarketingAnim()
  return (
    <>
      <PageGlow />
      <main style={{ position: 'relative', zIndex: 1, padding: '90px 40px 120px' }}>
      <div style={{ maxWidth: 1260, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 80 }}>
          <div className="section-label reveal">Pricing</div>
          <h1 className="reveal reveal-d1 cta-h2" style={{ fontSize: 72, fontWeight: 800, letterSpacing: '-3px', color: '#fff', margin: '0 0 20px' }}>Simple pricing.</h1>
          <p className="reveal reveal-d2" style={{ fontSize: 18, color: 'rgba(255,255,255,.35)', maxWidth: 480, margin: '0 auto' }}>Pay for what you use. Scale as you grow. Cancel any time.</p>
        </div>

        <div className="cards-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 60 }}>
          {/* Starter */}
          <div className="reveal step-card" style={{ background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.08)', borderRadius: 20, padding: 36, transition: 'all .3s' }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,.3)', textTransform: 'uppercase', letterSpacing: '.8px', margin: '0 0 10px' }}>Starter</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 6 }}><span style={{ fontSize: 52, fontWeight: 800, color: '#fff', letterSpacing: '-2px' }}>$0</span><span style={{ fontSize: 15, color: 'rgba(255,255,255,.28)' }}>/month</span></div>
            <p style={{ fontSize: 13.5, color: 'rgba(255,255,255,.28)', margin: '0 0 28px' }}>Free forever. No credit card.</p>
            <Link href={ROUTES.SIGNUP} className="btn-ghost" style={{ display: 'block', textAlign: 'center', width: '100%', padding: 12, border: '1px solid rgba(255,255,255,.15)', borderRadius: 10, fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,.5)', marginBottom: 28 }}>Get started free</Link>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {STARTER.map(f => <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Tick /><span style={{ fontSize: 13.5, color: 'rgba(255,255,255,.4)' }}>{f}</span></div>)}
            </div>
          </div>

          {/* Growth (highlight) */}
          <div className="reveal reveal-d1 pricing-featured" style={{ background: '#fff', borderRadius: 20, padding: 36, position: 'relative', transition: 'transform .3s' }}>
            <div style={{ position: 'absolute', top: 20, right: 20, background: '#060606', color: '#fff', fontSize: 10.5, fontWeight: 700, letterSpacing: '.5px', textTransform: 'uppercase', borderRadius: 100, padding: '4px 12px' }}>Most popular</div>
            <p style={{ fontSize: 12, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '.8px', margin: '0 0 10px' }}>Growth</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 6 }}><span style={{ fontSize: 52, fontWeight: 800, color: '#060606', letterSpacing: '-2px' }}>$79</span><span style={{ fontSize: 15, color: '#9CA3AF' }}>/month</span></div>
            <p style={{ fontSize: 13.5, color: '#6B7280', margin: '0 0 28px' }}>Per department · billed monthly</p>
            <Link href={ROUTES.SIGNUP} className="btn-dark" style={{ display: 'block', textAlign: 'center', width: '100%', padding: 12, background: '#060606', color: '#fff', borderRadius: 10, fontSize: 14, fontWeight: 700, marginBottom: 28 }}>Start 14-day free trial</Link>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {GROWTH.map(f => <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Tick /><span style={{ fontSize: 13.5, color: '#374151' }}>{f}</span></div>)}
            </div>
          </div>

          {/* Enterprise */}
          <div className="reveal reveal-d2 step-card" style={{ background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.08)', borderRadius: 20, padding: 36, transition: 'all .3s' }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,.3)', textTransform: 'uppercase', letterSpacing: '.8px', margin: '0 0 10px' }}>Enterprise</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 6 }}><span style={{ fontSize: 52, fontWeight: 800, color: '#fff', letterSpacing: '-2px' }}>Custom</span></div>
            <p style={{ fontSize: 13.5, color: 'rgba(255,255,255,.28)', margin: '0 0 28px' }}>Tailored to your team</p>
            <Link href={ROUTES.SIGNUP} className="btn-ghost" style={{ display: 'block', textAlign: 'center', width: '100%', padding: 12, border: '1px solid rgba(255,255,255,.15)', borderRadius: 10, fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,.5)', marginBottom: 28 }}>Talk to sales</Link>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {ENTERPRISE.map(f => <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Tick /><span style={{ fontSize: 13.5, color: 'rgba(255,255,255,.4)' }}>{f}</span></div>)}
            </div>
          </div>
        </div>

        {/* FAQ */}
        <div style={{ maxWidth: 700, margin: '0 auto' }}>
          <h2 className="reveal" style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-1px', color: '#fff', margin: '0 0 40px', textAlign: 'center' }}>FAQ</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {FAQS.map((f, i) => (
              <div key={f.q} className={`reveal ${i ? `reveal-d${i}` : ''}`} style={{ background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.07)', borderRadius: 12, padding: '22px 26px' }}>
                <p style={{ fontSize: 14, fontWeight: 700, color: '#fff', margin: '0 0 10px' }}>{f.q}</p>
                <p style={{ fontSize: 13.5, color: 'rgba(255,255,255,.3)', margin: 0, lineHeight: 1.7 }}>{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      </main>
    </>
  )
}
