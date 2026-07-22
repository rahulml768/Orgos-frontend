'use client'

import { useMarketingAnim } from './useMarketingAnim'
import { PageGlow } from './PageGlow'

const DEPTS = [
  { code: 'MK', c: '#EC4899', name: 'Marketing', who: 'Taylor · Blake · Reese · Sage · Noa - 14 AI employees', body: 'Blake writes content, blogs, and social posts. Reese handles SEO keyword research and audits. Logan and Kai run paid ads on Google and Meta. Noa tracks analytics and sends weekly reports.', tags: ['HubSpot', 'Google Ads', 'LinkedIn', 'Analytics', 'Google Docs'] },
  { code: 'SL', c: '#22C55E', name: 'Sales', who: 'Dana · Jordan · Casey · Morgan · Sam - 5 AI employees', body: 'Dana directs the team and reviews pipeline. Jordan prospects leads, finds contacts on LinkedIn and Apollo, and writes cold outreach. Morgan handles AE calls and negotiations.', tags: ['HubSpot', 'Apollo', 'Gmail', 'LinkedIn', 'Salesforce'] },
  { code: 'SP', c: '#3B82F6', name: 'Customer Support', who: 'Riley · Drew - 2 AI employees', body: 'Riley leads CS, owns NPS tracking, and handles escalations. Drew resolves technical tickets and writes FAQ documentation. Together they handle 300+ tickets a day.', tags: ['Zendesk', 'Intercom', 'Gmail'] },
  { code: 'HR', c: '#F59E0B', name: 'HR & People', who: 'Harper · Devin - 2 AI employees', body: 'Harper manages team culture and policies. Quinn handles talent acquisition - sourcing, screening, and scheduling interviews. Onboarding runs itself.', tags: ['LinkedIn', 'Notion'] },
  { code: 'FN', c: '#8B5CF6', name: 'Finance', who: 'Morgan · River - 2 AI employees', body: 'Morgan is your CFO - forecasts, financial strategy, and board reports. River reconciles invoices, tracks cash flow, and generates weekly P&L summaries in plain English.', tags: ['Stripe', 'QuickBooks'] },
]

export function DepartmentsClient() {
  useMarketingAnim()
  return (
    <>
      <PageGlow />
      <main style={{ position: 'relative', zIndex: 1, padding: '90px 40px 100px', maxWidth: 1260, margin: '0 auto' }}>
      <div className="section-label reveal">Departments</div>
      <h1 className="reveal reveal-d1 cta-h2" style={{ fontSize: 72, fontWeight: 800, letterSpacing: '-3px', color: '#fff', margin: '0 0 20px' }}>
        Your whole company,<br /><span style={{ color: 'rgba(255,255,255,.22)' }}>fully staffed.</span>
      </h1>
      <p className="reveal reveal-d2" style={{ fontSize: 18, color: 'rgba(255,255,255,.35)', lineHeight: 1.75, maxWidth: 560, margin: '0 0 64px' }}>
        Pre-configured departments with the right AI specialists, integrations, and goals - ready from minute one.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {DEPTS.map((d, i) => (
          <div key={d.name} className={`reveal ${i ? `reveal-d${Math.min(i, 4)}` : ''} dept-card`} style={{ background: 'rgba(255,255,255,.028)', border: '1px solid rgba(255,255,255,.07)', borderRadius: 16, padding: '36px 40px', transition: 'all .3s', ['--accent' as string]: d.c }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
              <div style={{ width: 40, height: 40, background: d.c, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><span style={{ fontSize: 12, fontWeight: 800, color: '#fff' }}>{d.code}</span></div>
              <div><h2 style={{ fontSize: 18, fontWeight: 800, color: '#fff', margin: 0 }}>{d.name}</h2><p style={{ fontSize: 12, color: 'rgba(255,255,255,.3)', margin: 0 }}>{d.who}</p></div>
            </div>
            <p style={{ fontSize: 14, color: 'rgba(255,255,255,.3)', lineHeight: 1.7, margin: '0 0 18px' }}>{d.body}</p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{d.tags.map(t => <span key={t} className="pill">{t}</span>)}</div>
          </div>
        ))}
      </div>
      </main>
    </>
  )
}
