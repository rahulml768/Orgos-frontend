'use client'

import { type CSSProperties } from 'react'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'
import { MARKETING_ROUTES } from '@/lib/site'
import { FAQS } from './faqData'
import { avatarUrl } from './agentRoster'
import { useMarketingAnim } from './useMarketingAnim'
import {
  ApprovalCard, ChannelCards, ChatRunCard, DepartmentsCard, ReportsCard,
} from './cards'
import {
  GmailMark, GoogleMark, HubSpotMark, InstagramMark, LinkedInMark, MailchimpMark,
  MetaMark, PipedriveMark, SalesforceMark, SlackMark, TikTokMark, WhatsAppMark,
  WordPressMark, XMark, ZohoMark,
} from '@/components/brand/logos'

const ACCENT = { pink: '#EC4899', green: '#22C55E', blue: '#3B82F6', amber: '#F59E0B', purple: '#8B5CF6' }

// The specialists one launch-blog brief actually flows through - shown so "Alex hands
// it to the team" is a thing you SEE, not just a claim. Slugs/accents match agentRoster.
const HANDOFF = [
  { slug: 'reese', name: 'Reese', role: 'Finds the keyword', accent: '#F3D9A4' },
  { slug: 'blake', name: 'Blake', role: 'Writes the post', accent: '#C7E3C0' },
  { slug: 'sage', name: 'Sage', role: 'Builds the page', accent: '#F5C6CB' },
  { slug: 'noa', name: 'Noa', role: 'Reports what worked', accent: '#BFDCC9' },
] as const

function Check({ color = '#22C55E' }: { color?: string }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
      <path d="M1.5 5l2 2 5-5" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Counts come from the departments page, which is where the roster actually lives.
// They disagreed before - these totalled 13 while the roster totalled 25 - and a
// visitor who opens both pages is the person who notices.
const HERO_PILLS = [
  { label: 'Marketing · 14 employees', c: ACCENT.pink },
  { label: 'Sales · coming soon', c: ACCENT.green },
  { label: 'Support · coming soon', c: ACCENT.blue },
  { label: 'HR & People · 2 employees', c: ACCENT.amber },
  { label: 'Finance · coming soon', c: ACCENT.purple },
]

// Only what is actually connected. The old list named Notion, Stripe, Zendesk, Intercom,
// QuickBooks and Apollo - none of which exist as integrations. A buyer who picks the one
// tool they care about and finds it missing does not conclude "that one is missing", they
// conclude the page cannot be trusted.
const WORKS_WITH: { name: string; mark: React.ReactNode }[] = [
  { name: 'Slack', mark: <SlackMark /> },
  { name: 'WhatsApp', mark: <WhatsAppMark /> },
  { name: 'Gmail', mark: <GmailMark /> },
  { name: 'Google Calendar', mark: <GoogleMark /> },
  { name: 'Google Analytics', mark: <GoogleMark /> },
  { name: 'Search Console', mark: <GoogleMark /> },
  { name: 'Google Sheets', mark: <GoogleMark /> },
  { name: 'Google Ads', mark: <GoogleMark /> },
  { name: 'LinkedIn', mark: <LinkedInMark /> },
  { name: 'Meta Ads', mark: <MetaMark /> },
  { name: 'HubSpot', mark: <HubSpotMark /> },
  { name: 'Salesforce', mark: <SalesforceMark /> },
  { name: 'Pipedrive', mark: <PipedriveMark /> },
  { name: 'Zoho CRM', mark: <ZohoMark /> },
  { name: 'Mailchimp', mark: <MailchimpMark /> },
  { name: 'WordPress', mark: <WordPressMark /> },
  { name: 'Instagram', mark: <InstagramMark /> },
  { name: 'TikTok', mark: <TikTokMark /> },
  { name: 'X', mark: <XMark /> },
]

/**
 * One thing Alex noticed, shown the way it actually appears in the product.
 *
 * REPLACED THREE NUMBERS - "0 invented figures", "24/7 always on", "100% human oversight".
 * Every one was a claim, and every competitor's page carries the same three; a visitor has
 * read them before arriving and skips the row. This is the one thing the page can show that
 * they cannot: not that the product remembers, but a specific thing it remembered.
 *
 * INVENTED PEOPLE, DELIBERATELY. The real version of this card is built from a customer's
 * own mail - their name, their project, how long they have been waiting. None of that
 * belongs on a public page, and a screenshot of it would be worse. The shape is real; the
 * names are not.
 *
 * The caption says what happened and not how. "Nobody typed any of this in" is the question
 * a visitor should leave with - explaining the mechanism here answers it for them, and an
 * answered question is one they stop carrying to the demo.
 */
const NOTICED = {
  who: 'Daniel Osei',
  waiting: '3d',
  subject: 'Wheel finder: any update on the vehicle search?',
  knows: [
    'Web build — Northgate Motors',
    'asked about vehicle search, brand filter',
  ],
  receipt: 'from Daniel Osei · 12 Aug',
}

const COMPARE = [
  ['Memory', 'Per session', 'Permanent'],
  ['Tool access', 'Limited', 'Full stack'],
  ['Proactive', 'No', 'Daily'],
  ['Multi-agent', 'No', 'Built-in'],
  ['Approval flows', 'No', 'Yes'],
  ['Setup time', 'Weeks', '<5 minutes'],
]

const STEPS = [
  { n: '01', title: 'Your company', body: 'Name, industry, size. Your AI team reads this before day one.' },
  { n: '02', title: 'Your departments', body: 'Each arrives pre-staffed with the right specialists.' },
  { n: '03', title: 'Connect your apps', body: 'One-click OAuth - Slack, Gmail, LinkedIn, Analytics and more.' },
  { n: '04 · Done', title: 'Meet your team', body: 'They start working. Proactively. You keep the sign-off.', done: true },
]

// All five, because the page above now says five and a preview showing three read as
// though the other two were coming later.
const DEPTS = [
  { code: 'MK', c: ACCENT.pink, name: 'Marketing', who: 'Taylor · Blake · Reese · Sage · Noa', body: 'Content, SEO, paid ads, and analytics - all running in sync, all day.', tags: ['Content', 'SEO', 'Paid Ads', 'Analytics'] },
  { code: 'SL', c: ACCENT.green, name: 'Sales', soon: true, who: 'Dana · Jordan · Casey · Morgan · Sam', body: 'Prospecting, outreach, pipeline management, and closing. End-to-end.', tags: ['Pipeline', 'Prospecting', 'Outreach', 'Closing'] },
  { code: 'SP', c: ACCENT.blue, name: 'Customer Support', soon: true, who: 'Riley · Drew', body: 'Tickets, escalations, NPS, and docs. Customers never wait.', tags: ['Tickets', 'NPS', 'Escalation', 'Docs'] },
  { code: 'HR', c: ACCENT.amber, name: 'HR & People', who: 'Harper · Quinn', body: 'Sourcing, screening, interviews, and onboarding - the whole pipeline.', tags: ['Hiring', 'Screening', 'Interviews', 'Onboarding'] },
  { code: 'FN', c: ACCENT.purple, name: 'Finance', soon: true, who: 'Morgan · River', body: 'Forecasts, invoices, cash flow, and a weekly P&L in plain English.', tags: ['P&L', 'Invoices', 'Cash flow', 'Forecast'] },
]

export function HomeClient() {
  useMarketingAnim()


  return (
    <main>
      {/* ── HERO ── */}
      <section className="grid-bg" style={{ position: 'relative', overflow: 'hidden', minHeight: '95vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '100px 40px 120px' }}>
        <div className="a-glow" style={{ position: 'absolute', top: -200, left: -200, width: 700, height: 700, background: 'radial-gradient(circle,rgba(139,92,246,.08),transparent 65%)', pointerEvents: 'none' }} />
        <div className="a-glow" style={{ position: 'absolute', bottom: -100, right: -100, width: 600, height: 600, background: 'radial-gradient(circle,rgba(34,197,94,.06),transparent 65%)', pointerEvents: 'none', animationDelay: '2s' }} />
        <div className="a-glow" style={{ position: 'absolute', top: '30%', right: '5%', width: 400, height: 400, background: 'radial-gradient(circle,rgba(59,130,246,.06),transparent 65%)', pointerEvents: 'none', animationDelay: '1s' }} />

        {/* corner marks */}
        {([['top', 'left'], ['top', 'right'], ['bottom', 'left'], ['bottom', 'right']] as const).map(([v, h]) => (
          <div key={`${v}${h}`} style={{ position: 'absolute', [v]: 40, [h]: 40, width: 24, height: 24, [`border${v === 'top' ? 'Top' : 'Bottom'}`]: '1px solid rgba(255,255,255,.12)', [`border${h === 'left' ? 'Left' : 'Right'}`]: '1px solid rgba(255,255,255,.12)' } as CSSStyleFallback} />
        ))}

        {/* floating live-activity card */}
        <div className="hero-float a-float" style={{ position: 'absolute', top: 120, right: 60, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 14, padding: '14px 18px', minWidth: 220, backdropFilter: 'blur(12px)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span style={{ position: 'relative', width: 8, height: 8 }}>
              <span className="a-ping" style={{ position: 'absolute', inset: 0, background: '#22C55E', borderRadius: '50%' }} />
              <span style={{ position: 'relative', display: 'block', width: 8, height: 8, background: '#22C55E', borderRadius: '50%' }} />
            </span>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: 'rgba(255,255,255,.35)', letterSpacing: '.5px', textTransform: 'uppercase' }}>Live activity</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {/* A human line sits in the same feed on purpose - the loop is people AND AI,
                and an all-AI ticker quietly says otherwise. */}
            {[['blake', ACCENT.pink, 'Blake drafted 3 posts'], ['sales-jordan', ACCENT.green, 'Jordan found 12 leads'], ['human-founder', '#FFFFFF', 'You approved 2 campaigns'], ['hr-harper', ACCENT.blue, 'Harper closed 4 tickets']].map(([slug, c, t]) => (
              <div key={t} className="a-slidein" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <img src={avatarUrl(slug as string)} alt="" width={22} height={22} style={{ width: 22, height: 22, borderRadius: 5, objectFit: 'cover', flexShrink: 0 }} />
                <span style={{ fontSize: 11.5, color: 'rgba(255,255,255,.5)' }}>{t}</span>
              </div>
            ))}
          </div>
        </div>

        {/* floating stat card */}
        <div className="hero-float a-floatR" style={{ position: 'absolute', bottom: 160, right: 80, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 14, padding: '16px 22px', backdropFilter: 'blur(12px)' }}>
          <p style={{ fontSize: 28, fontWeight: 800, color: '#fff', letterSpacing: '-1px', margin: '0 0 2px' }}>24/7</p>
          <p style={{ fontSize: 11.5, color: 'rgba(255,255,255,.45)', margin: 0 }}>your team, always on</p>
        </div>

        <div style={{ maxWidth: 1260, margin: '0 auto', width: '100%', position: 'relative', zIndex: 1 }}>
          <div className="reveal in" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 100, padding: '7px 18px', marginBottom: 20 }}>
            <div className="a-pulse" style={{ width: 6, height: 6, background: '#22C55E', borderRadius: '50%' }} />
            <span style={{ fontSize: 11.5, fontWeight: 600, color: 'rgba(255,255,255,.5)', letterSpacing: '.7px', textTransform: 'uppercase' }}>Now in early access</span>
          </div>

          <div className="reveal in" style={{ marginBottom: 40 }}>
            <div className="hero-tagline" style={{ display: 'inline-flex', alignItems: 'center', gap: 12, background: 'rgba(139,92,246,.08)', border: '1px solid rgba(139,92,246,.2)', borderRadius: 12, padding: '10px 20px' }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke="#8B5CF6" strokeWidth="1.3" /><circle cx="5" cy="7" r="1.5" fill="#8B5CF6" /><circle cx="11" cy="7" r="1.5" fill="#8B5CF6" /><path d="M5 10.5c.8 1.2 5.2 1.2 6 0" stroke="#8B5CF6" strokeWidth="1.2" strokeLinecap="round" /></svg>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(139,92,246,.9)', letterSpacing: '-.1px' }}>AI + Human · Together. Orchestrated. Automated.</span>
              <div className="hero-tagline-sep" style={{ width: 1, height: 14, background: 'rgba(139,92,246,.2)' }} />
              <span className="hero-tagline-sub" style={{ fontSize: 12, color: 'rgba(255,255,255,.45)' }}>The OS your company actually runs on</span>
            </div>
          </div>

          {/* Sized to the longer second line - at 100px it ran past the 1260 container. */}
          <h1 className="reveal reveal-d1 in hero-h1" style={{ fontSize: 76, fontWeight: 800, lineHeight: 1, letterSpacing: '-3px', margin: '0 0 36px' }}>
            <span style={{ color: '#fff', display: 'block' }}>You own the vision.</span>
            <span style={{ color: '#fff', display: 'block' }}>Your <span style={{ background: 'linear-gradient(90deg,#8B5CF6,#3B82F6)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>organization</span> delivers it.</span>
          </h1>

          {/* Plain English, and concrete verbs. The line here used to be "an AI team that
              collaborates with your human team, orchestrated across departments" - every
              word of which is clear only to someone who already built this. A founder
              landing cold cannot tell it apart from a chatbot, from Zapier, from an ATS.
              Naming the actual jobs answers "what is this" before they scroll. */}
          <p className="reveal reveal-d2 in" style={{ fontSize: 20, color: 'rgba(255,255,255,.35)', lineHeight: 1.65, maxWidth: 580, margin: '0 0 22px', fontWeight: 400 }}>
            Zavorik AI staffs your company with <strong style={{ color: '#fff', fontWeight: 600 }}>AI employees</strong> who
            write your content, run your SEO, screen your candidates and report back every
            week - working alongside your people, not instead of them.
          </p>
          <p className="reveal reveal-d2 in" style={{ fontSize: 15, color: 'rgba(255,255,255,.42)', lineHeight: 1.7, maxWidth: 560, margin: '0 0 46px' }}>
            Not a chatbot and not a workflow builder. You hire a department, connect your
            tools, and it runs - with your sign-off on anything that matters.
          </p>

          <div className="reveal reveal-d3 in" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 72 }}>
            <Link href={ROUTES.SIGNUP} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '16px 32px', background: '#fff', color: '#060606', borderRadius: 11, fontSize: 15, fontWeight: 800, letterSpacing: '-.2px' }}>
              Build your organization
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M2 7.5h11M8 3.5l4 4-4 4" stroke="#060606" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>
            <Link href={MARKETING_ROUTES.product} className="btn-ghost" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '16px 26px', border: '1px solid rgba(255,255,255,.12)', color: 'rgba(255,255,255,.5)', borderRadius: 11, fontSize: 15, fontWeight: 600 }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3" /><polygon points="5.5,4.5 10.5,7 5.5,9.5" fill="currentColor" /></svg>
              Watch demo
            </Link>
          </div>

          <div className="reveal reveal-d4 in" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {HERO_PILLS.map(p => (
              <div key={p.label} style={{ display: 'flex', alignItems: 'center', gap: 8, background: `${p.c}14`, border: `1px solid ${p.c}26`, borderRadius: 100, padding: '7px 16px' }}>
                <div style={{ width: 7, height: 7, background: p.c, borderRadius: '50%' }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,.5)' }}>{p.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHAT THE PRODUCT ACTUALLY SHOWS ──
          Cards, not a screenshot. A picture of the app was unreadable on a phone (it
          became a sideways-scrolling box) and sat on the dark page as a light-mode
          rectangle. These carry the same information and reflow to any width. */}
      <section style={{ padding: '90px 40px 20px', position: 'relative' }}>
        <div style={{ maxWidth: 1260, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 44 }}>
            <div className="section-label reveal">Inside Zavorik AI</div>
            <h2 className="reveal reveal-d1 h2-lg" style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-1.8px', color: '#fff', margin: '0 0 16px' }}>
              The hand-offs happen<br />
              <span style={{ color: 'rgba(255,255,255,.22)' }}>without you.</span>
            </h2>
            <p className="reveal reveal-d2" style={{ fontSize: 16, color: 'rgba(255,255,255,.3)', lineHeight: 1.75, maxWidth: 520, margin: '0 auto' }}>
              One campaign, four departments, no one chasing anyone. This is the part of
              running a company that quietly eats your week.
            </p>
          </div>

          {/* Two cards, not six. Six landed at once and none of them got looked at -
              a wall of cards is the same problem as a wall of text. The others now sit
              in the sections whose argument they actually support. */}
          <div className="mk-bento reveal reveal-d1">
            <ChatRunCard />
            <DepartmentsCard />
          </div>
        </div>
      </section>

      {/* ── WORKS WITH ──
          Was a scrolling text ticker at 14% opacity, which is a way of mentioning
          integrations without anyone reading them. For a buyer deciding whether this
          fits their stack, this is one of the two or three things on the page they
          actually came for, so it gets to be a section. */}
      <section style={{ padding: '70px 40px', borderTop: '1px solid rgba(255,255,255,.06)', borderBottom: '1px solid rgba(255,255,255,.06)' }}>
        <div style={{ maxWidth: 1260, margin: '0 auto' }}>
          <p className="reveal" style={{ textAlign: 'center', fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,.28)', letterSpacing: '1px', textTransform: 'uppercase', margin: '0 0 8px' }}>
            Works with the tools you already pay for
          </p>
          <p className="reveal reveal-d1" style={{ textAlign: 'center', fontSize: 13.5, color: 'rgba(255,255,255,.24)', margin: '0 0 34px' }}>
            One-click OAuth. Your AI employees use these the way your people do.
          </p>
          <div className="mk-logos reveal reveal-d1">
            {WORKS_WITH.map(w => (
              <span key={w.name} className="mk-logo">
                {w.mark}
                {w.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="grid-bg" style={{ padding: '100px 40px', borderTop: '1px solid rgba(255,255,255,.06)' }}>
        <div style={{ maxWidth: 1260, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 72 }}>
            <div className="section-label reveal">How it works</div>
            <h2 className="reveal reveal-d1 h2-xl" style={{ fontSize: 56, fontWeight: 800, letterSpacing: '-2.2px', color: '#fff', margin: '0 0 16px' }}>Live in 5 minutes.</h2>
            <p className="reveal reveal-d2" style={{ fontSize: 16, color: 'rgba(255,255,255,.28)', maxWidth: 400, margin: '0 auto' }}>Four steps from zero to a full AI company.</p>
          </div>
          {/* Arrows between the steps. Four cards side by side are four things you could
              do; four cards with arrows are one path you follow, and the promise of this
              section is a sequence with an end. */}
          <div className="cards-4 mk-steps" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 3 }}>
            {STEPS.map((s, i) => (
              <div key={s.n} className={`reveal ${i ? `reveal-d${i}` : ''} step-card`} style={{ background: s.done ? 'rgba(255,255,255,.028)' : 'rgba(255,255,255,.028)', border: `1px solid ${s.done ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.07)'}`, borderRadius: 16, padding: '32px 26px', marginTop: i % 2 === 1 ? 20 : 0, transition: 'all .3s' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: s.done ? 'rgba(34,197,94,.5)' : 'rgba(255,255,255,.15)', letterSpacing: '.5px', textTransform: 'uppercase', marginBottom: 24 }}>{s.n}</div>
                <div style={{ width: 44, height: 44, background: s.done ? 'rgba(34,197,94,.1)' : 'rgba(255,255,255,.06)', border: `1px solid ${s.done ? 'rgba(34,197,94,.2)' : 'rgba(255,255,255,.08)'}`, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 22 }}>
                  {s.done
                    ? <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M5 10l3.5 3.5 7-7" stroke="#22C55E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    : <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2" y="5" width="16" height="13" rx="2" stroke="rgba(255,255,255,.55)" strokeWidth="1.4" /><path d="M7 5V4a3 3 0 0 1 6 0v1" stroke="rgba(255,255,255,.55)" strokeWidth="1.4" /></svg>}
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: '#fff', margin: '0 0 10px' }}>{s.title}</h3>
                <p style={{ fontSize: 13, color: 'rgba(255,255,255,.28)', lineHeight: 1.7, margin: 0 }}>{s.body}</p>
                {i < STEPS.length - 1 && (
                  <span className="mk-steps__arrow" aria-hidden="true">
                    <svg width="18" height="10" viewBox="0 0 20 10" fill="none">
                      <path d="M0 5h17M13 1l4 4-4 4" stroke="currentColor" strokeWidth="1.4"
                            strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── DEPARTMENTS PREVIEW ── */}
      <section style={{ padding: '100px 40px', borderTop: '1px solid rgba(255,255,255,.06)' }}>
        <div style={{ maxWidth: 1260, margin: '0 auto' }}>
          <div className="dept-head" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 56, gap: 24, flexWrap: 'wrap' }}>
            <div>
              <div className="section-label reveal">Departments</div>
              <h2 className="reveal reveal-d1 h2-lg" style={{ fontSize: 52, fontWeight: 800, letterSpacing: '-2px', color: '#fff', margin: 0 }}>Your whole company,<br /><span style={{ color: 'rgba(255,255,255,.22)' }}>fully staffed.</span></h2>
            </div>
            <Link href={MARKETING_ROUTES.departments} className="reveal btn-ghost" style={{ display: 'flex', alignItems: 'center', gap: 7, border: '1px solid rgba(255,255,255,.12)', borderRadius: 9, padding: '10px 20px', fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,.4)' }}>
              See all departments <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6h8M6.5 2.5l4 3.5-4 3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>
          </div>
          <div className="cards-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
            {DEPTS.map((d, i) => (
              <div key={d.name} className={`reveal ${i ? `reveal-d${i}` : ''} dept-card`} style={{ background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.07)', borderRadius: 16, padding: 28, transition: 'all .3s', ['--accent' as string]: d.c }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                  <div style={{ width: 38, height: 38, background: d.c, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><span style={{ fontSize: 11, fontWeight: 800, color: '#fff' }}>{d.code}</span></div>
                  <div>
                    <p style={{ fontSize: 15, fontWeight: 700, color: '#fff', margin: 0, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {d.name}
                      {d.soon && <span className="mk-soon">Soon</span>}
                    </p>
                    <p style={{ fontSize: 11.5, color: 'rgba(255,255,255,.28)', margin: 0 }}>{d.who}</p>
                  </div>
                </div>
                <p style={{ fontSize: 13, color: 'rgba(255,255,255,.3)', lineHeight: 1.65, margin: '0 0 16px' }}>{d.body}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>{d.tags.map(t => <span key={t} className="pill">{t}</span>)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── MEET ALEX ──
          Placed straight after the product shot and before everything else, because
          this is the answer to the first question a visitor has: who am I talking to?
          Every other section describes capability; this one names the person. */}
      <section className="alex-band">
        <div className="alex-band__inner">
          <div className="alex-band__portrait reveal">
            {/* eslint-disable-next-line @next/next/no-img-element -- fixed-size decorative portrait */}
            <img src={avatarUrl('alex')} alt="" width={320} height={320} />
            <span className="alex-band__pulse" aria-hidden="true" />
          </div>

          <div className="alex-band__copy">
            <div className="section-label reveal">Meet Alex</div>
            <h2 className="reveal reveal-d1 alex-band__title">
              You brief one person.<br />
              <span style={{ color: 'rgba(255,255,255,.28)' }}>The company does the rest.</span>
            </h2>
            <p className="reveal reveal-d2 alex-band__lede">
              Alex is your chief of staff - the only one you have to talk to. Say what you
              want done and Alex picks the department, briefs the right specialist, and
              brings back finished work. Not a plan to do it. The work.
            </p>

            <div className="alex-band__points">
              {[
                ['Delegates for you', 'Picks who does it - you never learn an org chart'],
                ['Remembers everything', 'Decisions, context and what changed since'],
                ['Works while you sleep', 'A daily pass that acts on what is safe'],
                ['Admits what it can’t see', 'No invented numbers, ever'],
              ].map(([t, s], i) => (
                <div key={t} className={`reveal ${i ? `reveal-d${Math.min(i, 4)}` : ''} alex-band__point`}>
                  <Check color="#A78BFA" />
                  <div>
                    <p>{t}</p>
                    <span>{s}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="alex-band__actions reveal reveal-d3">
              <Link href={MARKETING_ROUTES.team} className="alex-band__cta">
                Meet the whole team →
              </Link>
              <span className="alex-band__note">25 specialists across 5 departments</span>
            </div>
          </div>
        </div>

        {/* The hand-off, made visible: one brief flows through Alex to the specialists
            it needs and comes back done. Says "engages the team" better than any bullet. */}
        <div className="alex-flow reveal reveal-d2" aria-label="How Alex routes one brief to the team">
          <div className="alex-flow__brief">
            <span className="alex-flow__tag">You say</span>
            <p>“Write &amp; publish a launch blog post.”</p>
          </div>

          <span className="alex-flow__arrow" aria-hidden="true">→</span>

          <div className="alex-flow__hub">
            {/* eslint-disable-next-line @next/next/no-img-element -- small decorative avatar */}
            <img src={avatarUrl('alex')} alt="" width={46} height={46} />
            <div>
              <p>Alex routes it</p>
              <span>picks who, briefs them</span>
            </div>
          </div>

          <span className="alex-flow__arrow" aria-hidden="true">→</span>

          <div className="alex-flow__team">
            {HANDOFF.map((a, i) => (
              <div
                key={a.slug}
                className="alex-flow__agent"
                style={{ ['--accent' as string]: a.accent, animationDelay: `${i * 0.09}s` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- small decorative avatar */}
                <img src={avatarUrl(a.slug)} alt="" width={40} height={40} />
                <span className="alex-flow__agent-name">{a.name}</span>
                <span className="alex-flow__agent-role">{a.role}</span>
              </div>
            ))}
          </div>

          <span className="alex-flow__arrow" aria-hidden="true">→</span>

          <div className="alex-flow__done">
            <Check color="#22C55E" />
            <div>
              <p>Finished work back</p>
              <span>not a to-do list</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── WHERE ALEX REACHES YOU ──
          The newest thing the product does and the site said nothing about it. Alex is
          on WhatsApp, in Slack and in your inbox, and this is where a visitor finds out
          that "always on" means somewhere they already are. */}
      <section style={{ padding: '110px 40px', borderTop: '1px solid rgba(255,255,255,.06)', position: 'relative', overflow: 'hidden' }}>
        <div className="a-glow" style={{ position: 'absolute', top: -140, left: '30%', width: 620, height: 620, background: 'radial-gradient(circle,rgba(34,197,94,.05),transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1260, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div style={{ textAlign: 'center', marginBottom: 52 }}>
            <div className="section-label reveal">One Alex, everywhere</div>
            <h2 className="reveal reveal-d1 h2-xl" style={{ fontSize: 52, fontWeight: 800, letterSpacing: '-2.2px', color: '#fff', margin: '0 0 18px' }}>
              You don&apos;t have to be<br /><span style={{ color: 'rgba(255,255,255,.22)' }}>at your desk.</span>
            </h2>
            <p className="reveal reveal-d2" style={{ fontSize: 16, color: 'rgba(255,255,255,.3)', lineHeight: 1.75, maxWidth: 520, margin: '0 auto' }}>
              Same memory, same team, same approvals - whether you ask from a phone, a
              channel or the app. The work comes back where you asked for it.
            </p>
          </div>
          <div className="reveal reveal-d2">
            <ChannelCards />
          </div>
        </div>
      </section>

      {/* ── PROACTIVE ── */}
      <section style={{ padding: '120px 40px', borderTop: '1px solid rgba(255,255,255,.06)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -120, left: -120, width: 720, height: 720, background: 'radial-gradient(circle,rgba(139,92,246,.06),transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1260, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div className="split-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 80, alignItems: 'center' }}>
            <div>
              <div className="section-label reveal">Proactive</div>
              <h2 className="reveal reveal-d1 h2-xl" style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.04, letterSpacing: '-2.5px', color: '#fff', margin: '0 0 24px' }}>
                It doesn’t wait<br /><span style={{ color: 'rgba(255,255,255,.2)' }}>to be asked.</span>
              </h2>
              <p className="reveal reveal-d2" style={{ fontSize: 16, color: 'rgba(255,255,255,.35)', lineHeight: 1.8, margin: '0 0 40px' }}>
                Every morning, before you open your laptop, Alex reviews the company on his own -
                deadlines coming up, goals slipping, follow-ups you promised. He handles what’s safe,
                drafts what you’d have to write, and emails you the rest.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  ['Notices what’s landing soon', 'A deadline days out - surfaced while there’s still time to act on it'],
                  ['Measures your goals for real', 'Pulls the live number from whatever’s connected, never a guess'],
                  ['Drafts what you’d have to write', 'A one-pager, a summary - waiting in your Documents, not on your to-do list'],
                  ['Says what it assumed', 'Every gap it filled is labelled, so you can correct it in a glance'],
                ].map(([t, s], i) => (
                  <div key={t} className={`reveal reveal-d${i + 2}`} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ width: 22, height: 22, background: 'rgba(139,92,246,.12)', border: '1px solid rgba(139,92,246,.22)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}><Check color="#A78BFA" /></div>
                    <div><p style={{ fontSize: 13.5, fontWeight: 600, color: 'rgba(255,255,255,.65)', margin: '0 0 3px' }}>{t}</p><p style={{ fontSize: 12.5, color: 'rgba(255,255,255,.25)', margin: 0, lineHeight: 1.6 }}>{s}</p></div>
                  </div>
                ))}
              </div>
            </div>

            {/* The money shot - the check-in that lands unasked, made concrete. */}
            <div className="reveal-scale" style={{ background: 'rgba(255,255,255,.03)', border: '1px solid rgba(139,92,246,.18)', borderRadius: 18, overflow: 'hidden', boxShadow: '0 24px 60px -30px rgba(139,92,246,.5)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,.07)', background: 'linear-gradient(120deg,rgba(139,92,246,.14),transparent)' }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- small decorative avatar */}
                <img src={avatarUrl('alex')} alt="" width={34} height={34} style={{ borderRadius: 10, objectFit: 'cover' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#fff', margin: 0 }}>Morning check-in</p>
                  <p style={{ fontSize: 11, color: 'rgba(255,255,255,.3)', margin: '2px 0 0' }}>Alex · 9:04 AM · nobody asked</p>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10, fontWeight: 700, color: '#34D399', background: 'rgba(52,211,153,.1)', border: '1px solid rgba(52,211,153,.25)', borderRadius: 100, padding: '4px 10px' }}>
                  <span style={{ width: 6, height: 6, borderRadius: 100, background: '#34D399' }} />Sent to inbox
                </span>
              </div>
              <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  ['Landing soon', '#A78BFA', 'Investor demo day in 6 days - the deck is still in draft.'],
                  ['Off pace', '#F59E0B', 'MRR is running 18% behind where it needs to be this month.'],
                  ['Did', '#34D399', 'Drafted a 1-page investor summary → saved to your Documents.'],
                  ['Assumed', 'rgba(255,255,255,.35)', '85% gross margin on the software line - correct me if that’s off.'],
                ].map(([label, c, body]) => (
                  <div key={label} style={{ display: 'flex', gap: 12 }}>
                    <span style={{ flexShrink: 0, width: 84, fontSize: 11, fontWeight: 700, color: c as string, textTransform: 'uppercase', letterSpacing: '.4px', paddingTop: 1 }}>{label}</span>
                    <p style={{ fontSize: 13, color: 'rgba(255,255,255,.6)', margin: 0, lineHeight: 1.6 }}>{body}</p>
                  </div>
                ))}
              </div>
              <div style={{ padding: '13px 20px', borderTop: '1px solid rgba(255,255,255,.06)', fontSize: 11.5, color: 'rgba(255,255,255,.3)', fontStyle: 'italic' }}>
                No prompt. No dashboard to check. It came to you.
              </div>
            </div>
          </div>

          {/* The two halves of working unprompted: what it finished on its own, and
              where it stopped because the next step was yours. Neither belongs in a
              wall of cards at the top of the page - they only make sense after the
              claim above them. */}
          <div className="mk-bento reveal" style={{ marginTop: 60 }}>
            <ReportsCard />
            <ApprovalCard />
          </div>
        </div>
      </section>

      {/* ── AI + HUMAN COLLABORATION ── */}
      <section style={{ padding: '120px 40px', borderTop: '1px solid rgba(255,255,255,.06)', position: 'relative', overflow: 'hidden' }}>
        <div className="a-glow" style={{ position: 'absolute', top: 0, right: 0, width: 600, height: 600, background: 'radial-gradient(ellipse,rgba(139,92,246,.06),transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1260, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div style={{ textAlign: 'center', marginBottom: 80 }}>
            <div className="section-label reveal">AI + Human Collaboration</div>
            <h2 className="reveal reveal-d1 h2-xl" style={{ fontSize: 58, fontWeight: 800, letterSpacing: '-2.5px', color: '#fff', margin: '0 0 20px' }}>Your team, <span style={{ color: 'rgba(139,92,246,.9)' }}>minus the busywork.</span></h2>
            <p className="reveal reveal-d2" style={{ fontSize: 17, color: 'rgba(255,255,255,.3)', lineHeight: 1.75, maxWidth: 520, margin: '0 auto' }}>Your AI team doesn&apos;t replace your people - it amplifies them. Humans set strategy, approve decisions, and handle nuance. AI does the volume, speed, and consistency.</p>
          </div>

          <div className="reveal-scale collab-diagram" style={{ background: 'rgba(255,255,255,.025)', border: '1px solid rgba(255,255,255,.08)', borderRadius: 24, padding: '56px 48px', marginBottom: 60, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,.018) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.018) 1px,transparent 1px)', backgroundSize: '40px 40px', pointerEvents: 'none' }} />
            <div className="collab-grid" style={{ position: 'relative', zIndex: 1, display: 'grid', gridTemplateColumns: '1fr 120px 1fr', gap: 0, alignItems: 'center' }}>
              {/* human */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,.25)', letterSpacing: '.8px', textTransform: 'uppercase', marginBottom: 8 }}>Your human team</div>
                {/* Your own people get faces too - a column of generic person glyphs
                    beside a column of named specialists reads as though only one side
                    is real. Neutral backdrops, no department colour: these are yours. */}
                {[['Set strategy', 'Goals, brand voice, priorities', 'human-founder'],
                  ['Approve decisions', 'High-stakes actions need sign-off', 'human-lead'],
                  ['Handle nuance', 'Relationships, edge cases, judgment', 'human-ops']].map(([t, s, slug]) => (
                  <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 12, padding: '14px 16px' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- fixed 36px decorative avatar */}
                    <img src={avatarUrl(slug as string)} alt="" width={36} height={36} style={{ width: 36, height: 36, borderRadius: 9, objectFit: 'cover', flexShrink: 0, border: '1px solid rgba(255,255,255,.16)' }} />
                    <div><p style={{ fontSize: 13, fontWeight: 600, color: '#fff', margin: '0 0 2px' }}>{t}</p><p style={{ fontSize: 11.5, color: 'rgba(255,255,255,.3)', margin: 0 }}>{s}</p></div>
                  </div>
                ))}
              </div>
              {/* center node */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', height: 160 }}>
                <div className="a-spin" style={{ position: 'absolute', width: 100, height: 100, border: '1px dashed rgba(139,92,246,.2)', borderRadius: '50%' }} />
                <div className="a-spin-rev" style={{ position: 'absolute', width: 70, height: 70, border: '1px dashed rgba(139,92,246,.15)', borderRadius: '50%' }} />
                <div className="a-node" style={{ width: 48, height: 48, background: 'rgba(139,92,246,.15)', border: '1.5px solid rgba(139,92,246,.4)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 3v14M3 10h14M5.5 5.5l9 9M14.5 5.5l-9 9" stroke="rgba(139,92,246,.8)" strokeWidth="1.4" strokeLinecap="round" /></svg>
                </div>
                <div className="a-orbit" style={{ position: 'absolute', width: 8, height: 8, background: '#8B5CF6', borderRadius: '50%', opacity: .8 }} />
              </div>
              {/* ai */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(139,92,246,.5)', letterSpacing: '.8px', textTransform: 'uppercase', marginBottom: 8 }}>Your AI team</div>
                {/* Real faces here, not another robot glyph. The whole claim of this
                    section is that the AI side is staffed by specific specialists - a
                    generic icon quietly says the opposite. */}
                {[['Execute at scale', '1,000 emails, posts, leads/day', 'blake'],
                  ['Work proactively', 'No prompts needed - runs daily', 'sage'],
                  ['Never forget context', 'Permanent memory, always learning', 'noa']].map(([t, s, slug]) => (
                  <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(139,92,246,.06)', border: '1px solid rgba(139,92,246,.15)', borderRadius: 12, padding: '14px 16px' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- fixed 36px decorative avatar */}
                    <img src={avatarUrl(slug as string)} alt="" width={36} height={36} style={{ width: 36, height: 36, borderRadius: 9, objectFit: 'cover', flexShrink: 0, border: '1px solid rgba(139,92,246,.3)' }} />
                    <div><p style={{ fontSize: 13, fontWeight: 600, color: '#fff', margin: '0 0 2px' }}>{t}</p><p style={{ fontSize: 11.5, color: 'rgba(255,255,255,.3)', margin: 0 }}>{s}</p></div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Centred and narrow: it is one thing, and three columns of anything reads as a
              feature grid to be scanned rather than a single moment to be read. */}
          <div className="reveal" style={{ maxWidth: 560, margin: '0 auto' }}>
            <div style={{ background: 'rgba(255,255,255,.025)', border: '1px solid rgba(255,255,255,.07)', borderRadius: 16, padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', color: '#A78BFA' }}>
                  Waiting on a reply
                </span>
                <span style={{ fontSize: 11, fontWeight: 600, color: '#FCA5A5', background: 'rgba(239,68,68,.12)', borderRadius: 999, padding: '2px 8px' }}>
                  {NOTICED.waiting}
                </span>
              </div>

              <p style={{ fontSize: 15, fontWeight: 700, color: '#fff', margin: '0 0 4px' }}>{NOTICED.who}</p>
              <p style={{ fontSize: 13.5, color: 'rgba(255,255,255,.45)', margin: '0 0 16px', lineHeight: 1.6 }}>
                “{NOTICED.subject}”
              </p>

              <div style={{ borderTop: '1px solid rgba(255,255,255,.07)', paddingTop: 14 }}>
                <p style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,.28)', margin: '0 0 8px' }}>
                  What Alex knows about them
                </p>
                {NOTICED.knows.map(k => (
                  <p key={k} style={{ fontSize: 13, color: 'rgba(255,255,255,.6)', margin: '0 0 5px', lineHeight: 1.55 }}>· {k}</p>
                ))}
                {/* The receipt is the part that is hard to fake, and the reason the rest is
                    worth believing. Small on purpose - it should read as a footnote the eye
                    catches, not as a feature being sold. */}
                <p style={{ fontSize: 11.5, color: 'rgba(255,255,255,.25)', margin: '10px 0 0' }}>
                  {NOTICED.receipt}
                </p>
              </div>
            </div>

            <p className="reveal reveal-d1" style={{ fontSize: 15, color: 'rgba(255,255,255,.45)', textAlign: 'center', margin: '18px 0 0', lineHeight: 1.7 }}>
              Nobody typed any of this in.
            </p>
          </div>
        </div>
      </section>

      {/* ── THE DIFFERENCE ── */}
      <section style={{ padding: '120px 40px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 800, height: 600, background: 'radial-gradient(ellipse,rgba(139,92,246,.05),transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1260, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div className="split-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 80, alignItems: 'center' }}>
            <div>
              <div className="section-label reveal">The Difference</div>
              <h2 className="reveal reveal-d1 h2-xl" style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.04, letterSpacing: '-2.5px', color: '#fff', margin: '0 0 24px' }}>Agents do tasks.<br /><span style={{ color: 'rgba(255,255,255,.2)' }}>Employees own work.</span></h2>
              <p className="reveal reveal-d2" style={{ fontSize: 16, color: 'rgba(255,255,255,.35)', lineHeight: 1.8, margin: '0 0 40px' }}>An agent answers a prompt. An AI employee shows up every day, knows your business, uses your tools, and delivers - without being asked twice.</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[['Permanent memory', 'Remembers every decision, context, and preference across sessions'], ['Real tool access', 'Connected to HubSpot, Slack, Gmail, and 10+ more. Not sandboxed.'], ['Human-in-the-loop approvals', 'You define what they do autonomously vs what needs sign-off'], ['Cross-department coordination', 'Marketing hands leads to Sales. Sales flags issues to Support. All automatic.']].map(([t, s], i) => (
                  <div key={t} className={`reveal reveal-d${i + 2}`} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ width: 22, height: 22, background: 'rgba(34,197,94,.12)', border: '1px solid rgba(34,197,94,.2)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}><Check /></div>
                    <div><p style={{ fontSize: 13.5, fontWeight: 600, color: 'rgba(255,255,255,.65)', margin: '0 0 3px' }}>{t}</p><p style={{ fontSize: 12.5, color: 'rgba(255,255,255,.25)', margin: 0, lineHeight: 1.6 }}>{s}</p></div>
                  </div>
                ))}
              </div>
            </div>
            <div className="reveal-scale" style={{ background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.08)', borderRadius: 18, overflow: 'hidden' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', padding: '16px 22px', borderBottom: '1px solid rgba(255,255,255,.07)' }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: 'rgba(255,255,255,.2)', textTransform: 'uppercase', letterSpacing: '.6px' }}>Feature</span>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: 'rgba(255,255,255,.2)', textTransform: 'uppercase', letterSpacing: '.6px' }}>Chatbots</span>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#22C55E', textTransform: 'uppercase', letterSpacing: '.6px' }}>Zavorik AI</span>
              </div>
              {COMPARE.map((row, idx) => (
                <div key={row[0]} style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', padding: '14px 22px', borderBottom: idx < COMPARE.length - 1 ? '1px solid rgba(255,255,255,.04)' : 'none' }}>
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,.38)' }}>{row[0]}</span>
                  <span style={{ fontSize: 12.5, color: 'rgba(255,255,255,.2)' }}>{row[1]}</span>
                  <span style={{ fontSize: 12.5, color: '#22C55E', fontWeight: 600 }}>{row[2]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── PRICING ──
          Pricing is not decided, so this says that. The three plans that were here -
          $0 / $79 / Custom - were copied from the pricing page to keep the two in
          step, which turned out to be spreading a number nobody has agreed to. A
          buyer who plans around $79 and is later quoted something else does not
          remember it as a page that changed; they remember being quoted a price. */}
      <section style={{ padding: '100px 40px', borderTop: '1px solid rgba(255,255,255,.06)', position: 'relative', overflow: 'hidden' }}>
        <div className="a-glow" style={{ position: 'absolute', top: -100, left: '50%', transform: 'translateX(-50%)', width: 700, height: 500, background: 'radial-gradient(ellipse,rgba(34,197,94,.05),transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 720, margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <div className="section-label reveal">Pricing</div>
          <h2 className="reveal reveal-d1 h2-xl" style={{ fontSize: 52, fontWeight: 800, letterSpacing: '-2.2px', color: '#fff', margin: '0 0 18px' }}>
            Free while we&apos;re in early access.
          </h2>
          <p className="reveal reveal-d2" style={{ fontSize: 16, color: 'rgba(255,255,255,.32)', lineHeight: 1.75, margin: '0 0 34px' }}>
            We haven&apos;t set our plans yet, and we would rather say that than put up a
            number we might change. Everything is free while you&apos;re in early access,
            and you&apos;ll hear from us before that changes - no card, nothing to cancel.
          </p>
          <div className="reveal reveal-d3" style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap' }}>
            <Link href={ROUTES.SIGNUP} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '15px 30px', background: '#fff', color: '#060606', borderRadius: 11, fontSize: 15, fontWeight: 800 }}>
              Start free
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M2 7.5h11M8 3.5l4 4-4 4" stroke="#060606" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>
            <Link href={MARKETING_ROUTES.demo} className="btn-ghost" style={{ padding: '15px 28px', border: '1px solid rgba(255,255,255,.12)', color: 'rgba(255,255,255,.5)', borderRadius: 11, fontSize: 15, fontWeight: 600 }}>
              Talk to us
            </Link>
          </div>
        </div>
      </section>

      {/* ── FAQ ──
          These lived on the pricing page, which is gone - and they were mostly about
          billing, which was never what anyone was stuck on. A visitor who has read this
          far has specific doubts: what is it, what works today, what will it do without
          me. Answering those beside the CTA is the last thing standing between reading
          and signing up. Details/summary rather than React state: it works before the
          JS loads, and every answer is in the HTML for search engines to read. */}
      <section style={{ padding: '100px 40px', borderTop: '1px solid rgba(255,255,255,.06)' }}>
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div className="section-label reveal">Questions</div>
            <h2 className="reveal reveal-d1 h2-lg" style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-1.8px', color: '#fff', margin: 0 }}>
              The things people ask first.
            </h2>
          </div>
          <div className="mk-faq reveal reveal-d1">
            {FAQS.map((f, i) => (
              <details key={f.q} className="mk-faq__item" open={i === 0}>
                <summary>
                  {f.q}
                  <span className="mk-faq__chevron" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M3.5 5.5L7 9l3.5-3.5" stroke="currentColor" strokeWidth="1.6"
                            strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="grid-bg" style={{ padding: '120px 40px', position: 'relative', overflow: 'hidden' }}>
        <div className="a-glow" style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: 900, height: 600, background: 'radial-gradient(ellipse,rgba(139,92,246,.06),transparent 60%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 760, margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <div className="reveal" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(34,197,94,.07)', border: '1px solid rgba(34,197,94,.16)', borderRadius: 100, padding: '8px 20px', marginBottom: 44 }}>
            <div className="a-pulse" style={{ width: 6, height: 6, background: '#22C55E', borderRadius: '50%' }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,.4)' }}>Your team starts today</span>
          </div>
          <h2 className="reveal reveal-d1 cta-h2" style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.03, letterSpacing: '-3px', color: '#fff', margin: '0 0 22px' }}>Hire your first<br />AI department today.</h2>
          <p className="reveal reveal-d2" style={{ fontSize: 17, color: 'rgba(255,255,255,.3)', lineHeight: 1.7, margin: '0 0 52px' }}>Free to start. No credit card. Your first department is live in under 5 minutes.</p>
          <div className="reveal reveal-d3" style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap' }}>
            <Link href={ROUTES.SIGNUP} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '17px 36px', background: '#fff', color: '#060606', borderRadius: 12, fontSize: 15, fontWeight: 800, letterSpacing: '-.2px' }}>
              Start for free
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M2 7.5h11M8 3.5l4 4-4 4" stroke="#060606" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>
            <Link href={MARKETING_ROUTES.demo} className="btn-ghost" style={{ padding: '17px 32px', border: '1px solid rgba(255,255,255,.12)', color: 'rgba(255,255,255,.4)', borderRadius: 12, fontSize: 15, fontWeight: 600 }}>Book a demo</Link>
          </div>
        </div>
      </section>
    </main>
  )
}

// Loose typing helper for computed border-side keys in the corner-mark map.
type CSSStyleFallback = CSSProperties & Record<string, string | number>
