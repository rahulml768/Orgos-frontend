'use client'

import { useMarketingAnim } from './useMarketingAnim'
import { PageGlow } from './PageGlow'
import { avatarUrl, HR_ROSTER, ROSTER, SALES_ROSTER, type Agent } from './agentRoster'

// `soon` marks what is not shipped yet. A department page that lists five and delivers
// two is the kind of thing a founder discovers on day one, and every other claim on the
// site gets re-read in that light afterwards.
// The published roster for each department, so opening a card shows the actual seats
// and what each one owns - not a second paragraph of prose. Support and Finance have no
// roster yet; the card says that rather than inventing names to fill the space.
const TEAMS: Record<string, Agent[]> = {
  Marketing: ROSTER,
  Sales: SALES_ROSTER,
  'HR & People': HR_ROSTER,
}

const DEPTS = [
  { code: 'MK', c: '#EC4899', name: 'Marketing', who: 'Taylor · Blake · Reese · Sage · Noa - 14 AI employees', body: 'Blake writes content, blogs, and social posts. Reese handles SEO keyword research and audits. Logan and Kai run paid ads on Google and Meta. Noa tracks analytics and sends weekly reports.', tags: ['HubSpot', 'Google Ads', 'LinkedIn', 'Analytics', 'Google Docs'] },
  { code: 'SL', c: '#22C55E', name: 'Sales', soon: true, who: 'Dana · Jordan · Casey · Morgan · Sam - 5 AI employees', body: 'Dana directs the team and reviews pipeline. Jordan prospects leads, finds contacts on LinkedIn and Apollo, and writes cold outreach. Morgan handles AE calls and negotiations.', tags: ['HubSpot', 'Apollo', 'Gmail', 'LinkedIn', 'Salesforce'] },
  { code: 'SP', c: '#3B82F6', name: 'Customer Support', soon: true, who: 'Riley · Drew - 2 AI employees', body: 'Riley leads CS, owns NPS tracking, and handles escalations. Drew resolves technical tickets and writes FAQ documentation. Together they handle 300+ tickets a day.', tags: ['Zendesk', 'Intercom', 'Gmail'] },
  { code: 'HR', c: '#F59E0B', name: 'HR & People', who: 'Harper · Devin - 2 AI employees', body: 'Harper manages team culture and policies. Quinn handles talent acquisition - sourcing, screening, and scheduling interviews. Onboarding runs itself.', tags: ['LinkedIn', 'Notion'] },
  { code: 'FN', c: '#8B5CF6', name: 'Finance', soon: true, who: 'Morgan · River - 2 AI employees', body: 'Morgan is your CFO - forecasts, financial strategy, and board reports. River reconciles invoices, tracks cash flow, and generates weekly P&L summaries in plain English.', tags: ['Stripe', 'QuickBooks'] },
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
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: '#fff', margin: 0, display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
                  {d.name}
                  {d.soon && <span className="mk-soon">Coming soon</span>}
                </h2>
                <p style={{ fontSize: 12, color: 'rgba(255,255,255,.3)', margin: 0 }}>{d.who}</p>
              </div>
            </div>
            <p style={{ fontSize: 14, color: 'rgba(255,255,255,.3)', lineHeight: 1.7, margin: '0 0 18px' }}>{d.body}</p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>{d.tags.map(t => <span key={t} className="pill">{t}</span>)}</div>

            {/* The seats, one click away. A department is a list of specific people who
                own specific things, and that is the part a buyer wants to poke at - a
                paragraph saying "pre-configured with the right specialists" asks them to
                take it on faith. details/summary so it works without JS and so every
                name and capability is in the HTML for search to read. */}
            <details className="dept-team">
              <summary>
                {TEAMS[d.name]
                  ? <>Meet the {TEAMS[d.name].length} specialists</>
                  : <>What this department will do</>}
                <span className="dept-team__chevron" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M3.5 5.5L7 9l3.5-3.5" stroke="currentColor" strokeWidth="1.6"
                          strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </summary>

              {TEAMS[d.name] ? (
                <ul className="dept-team__list">
                  {TEAMS[d.name].map(a => (
                    <li key={a.slug} style={{ ['--accent' as string]: a.accent }}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- fixed 42px portrait */}
                      <img src={avatarUrl(a.slug)} alt="" width={42} height={42} />
                      <div className="dept-team__who">
                        <p>
                          {a.name}
                          <span>{a.role}</span>
                          {a.lead && <em className="dept-team__lead">Lead</em>}
                        </p>
                        <p className="dept-team__owns">{a.owns}</p>
                        <div className="dept-team__does">
                          {a.does.map(t => <span key={t}>{t}</span>)}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="dept-team__empty">
                  The seats for this department are not published yet. When it ships you
                  will see every specialist here, what each one owns, and the tools they
                  are allowed to touch - the same as Marketing and HR &amp; People above.
                </p>
              )}
            </details>
          </div>
        ))}
      </div>
      </main>
    </>
  )
}
