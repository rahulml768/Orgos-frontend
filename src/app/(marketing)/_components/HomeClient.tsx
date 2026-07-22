'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import Link from 'next/link'
import { ROUTES } from '@/lib/constants'
import { MARKETING_ROUTES } from '@/lib/site'
import { avatarUrl } from './agentRoster'
import { useMarketingAnim } from './useMarketingAnim'
import { BrowserFrame, DashboardMock, OrchestratorMock, TeamMock, HiringMock } from './mockups'

const ACCENT = { pink: '#EC4899', green: '#22C55E', blue: '#3B82F6', amber: '#F59E0B', purple: '#8B5CF6' }

// The specialists one launch-blog brief actually flows through — shown so "Alex hands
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

const ROTATOR = [
  { w: 'Marketer.', c: ACCENT.purple },
  { w: 'SDR.', c: ACCENT.green },
  { w: 'Support.', c: ACCENT.blue },
  { w: 'HR.', c: ACCENT.amber },
  { w: 'CFO.', c: ACCENT.pink },
]
const LINE_H = 96

const HERO_PILLS = [
  { label: 'Marketing · 4 employees', c: ACCENT.pink },
  { label: 'Sales · 3 employees', c: ACCENT.green },
  { label: 'Support · 2 employees', c: ACCENT.blue },
  { label: 'HR · 2 employees', c: ACCENT.amber },
  { label: 'Finance · 2 employees', c: ACCENT.purple },
]

const TICKER = ['HubSpot', 'Salesforce', 'Slack', 'Gmail', 'LinkedIn', 'Apollo', 'Notion', 'Stripe', 'Zendesk', 'Intercom', 'QuickBooks', 'Google Analytics']

const STATS = [
  { target: '400', suffix: '', label: 'companies running AI employees' },
  { target: '12000', suffix: '+', label: 'tasks completed daily' },
  { target: '5', suffix: ' min', label: 'avg setup time' },
  { target: '4.9', suffix: '★', label: 'avg customer rating' },
]

const PROOF = [
  { big: '5×', t: 'more output than a human team of the same size' },
  { big: '24/7', t: 'always on — no sick days, no holidays, no context switches' },
  { big: '100%', t: 'human oversight on every sensitive action via approval flows' },
]

const AUTOMATIONS = [
  { c: ACCENT.blue, tag: 'Daily · 9 AM', title: 'Morning briefing', body: "Your team's daily summary — pipeline updates, content published, tickets resolved, and what's planned today." },
  { c: ACCENT.green, tag: 'Triggered', title: 'Lead follow-up sequences', body: 'When a lead goes cold, Casey auto-sends a tailored follow-up. 3-touch sequence, personalised every time.' },
  { c: ACCENT.amber, tag: 'Weekly · Monday', title: 'Finance reports', body: 'Morgan sends a plain-English P&L summary every Monday morning. Cash flow, invoices, anomalies flagged.' },
  { c: ACCENT.pink, tag: 'On publish', title: 'Content repurposing', body: 'Blake turns every blog post into 5 social posts, 1 newsletter section, and a LinkedIn article. Automatically.' },
  { c: ACCENT.purple, tag: 'Triggered', title: 'Ticket auto-resolution', body: 'Drew resolves common support tickets instantly using your knowledge base. Escalates only what needs a human.' },
  { c: 'rgba(255,255,255,.5)', tag: 'Custom', title: 'Build your own', body: 'Create custom automations in plain English. No code. Just tell OrgOS what you need.' },
]

const COMPARE = [
  ['Memory', 'Per session', 'Permanent'],
  ['Tool access', 'Limited', 'Full stack'],
  ['Proactive', 'No', 'Daily'],
  ['Multi-agent', 'No', 'Built-in'],
  ['Approval flows', 'No', 'Yes'],
  ['Setup time', 'Weeks', '<5 minutes'],
]

const STEPS = [
  { n: '01', title: 'Tell us about your company', body: 'Name, industry, size. Your AI team reads this before day one.' },
  { n: '02', title: 'Pick your departments', body: 'Each arrives pre-staffed with the right specialists.' },
  { n: '03', title: 'Connect your tools', body: 'One-click OAuth. HubSpot, Gmail, Slack, and 10+ more.' },
  { n: '04 · Done', title: 'Meet your team', body: 'Your AI employees are active. They work proactively, you stay in control.', done: true },
]

const DEPTS = [
  { code: 'MK', c: ACCENT.pink, name: 'Marketing', who: 'Taylor · Blake · Reese · Sage', body: 'Content, SEO, paid ads, and analytics — all running in sync, all day.', tags: ['Content', 'SEO', 'Paid Ads', 'Analytics'] },
  { code: 'SL', c: ACCENT.green, name: 'Sales', who: 'Dana · Jordan · Casey', body: 'Prospecting, outreach, pipeline management, and closing. End-to-end.', tags: ['Pipeline', 'Prospecting', 'Outreach', 'Closing'] },
  { code: 'SP', c: ACCENT.blue, name: 'Support', who: 'Riley · Drew', body: 'Tickets, escalations, NPS, and docs. Customers never wait.', tags: ['Tickets', 'NPS', 'Escalation', 'Docs'] },
]

const TESTIMONIALS = [
  { quote: 'We replaced our content marketing agency with OrgOS. Blake produces better work, faster, and knows our brand voice inside out. 5× output at a third of the cost.', i: 'SK', c: ACCENT.pink, name: 'Sarah Kim', role: 'CEO, Threadly' },
  { quote: 'Jordan booked 43 qualified demos in our first month. Our human SDR averaged 8. Dana coordinates everything and I barely touch the pipeline. Surreal.', i: 'MP', c: ACCENT.green, name: 'Marcus Park', role: 'Founder, Velociti' },
  { quote: 'NPS went from 52 to 78 in 6 weeks. Riley handles 300 tickets a day. I finally have time to focus on the product.', i: 'JL', c: ACCENT.blue, name: 'Jade Liu', role: 'CTO, Kaizen Labs' },
]

function Star() {
  return <svg width="13" height="13" viewBox="0 0 13 13" fill="#F59E0B"><path d="M6.5 1l1.5 4h4l-3.3 2.4 1.3 4L6.5 9l-3.5 2.4 1.3-4L1 5h4z" /></svg>
}

export function HomeClient() {
  useMarketingAnim()
  const rotatorRef = useRef<HTMLSpanElement>(null)

  // Word rotator + staggered workflow reveal
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let interval: ReturnType<typeof setInterval> | undefined
    if (!prefersReduced && rotatorRef.current) {
      let idx = 0
      interval = setInterval(() => {
        idx = (idx + 1) % ROTATOR.length
        const el = rotatorRef.current
        if (!el) return
        // Step by the actual window height so it stays aligned across breakpoints.
        const step = (el.parentElement?.clientHeight || LINE_H)
        el.style.transform = `translateY(-${idx * step}px)`
      }, 2200)
    }

    const steps = ['wf-step-1', 'wf-step-2', 'wf-step-3', 'wf-step-4']
    const observers: IntersectionObserver[] = []
    steps.forEach((id, i) => {
      const el = document.getElementById(id)
      if (!el) return
      if (prefersReduced) { el.style.opacity = '1'; el.style.transform = 'none'; return }
      const obs = new IntersectionObserver(
        entries => entries.forEach(e => {
          if (!e.isIntersecting) return
          setTimeout(() => { el.style.opacity = '1'; el.style.transform = 'translateX(0)' }, i * 300)
          obs.unobserve(el)
        }),
        { threshold: 0.2 },
      )
      obs.observe(el)
      observers.push(obs)
    })

    return () => { if (interval) clearInterval(interval); observers.forEach(o => o.disconnect()) }
  }, [])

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
            <span style={{ fontSize: 10.5, fontWeight: 700, color: 'rgba(255,255,255,.4)', letterSpacing: '.5px', textTransform: 'uppercase' }}>Live activity</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[['blake', ACCENT.pink, 'Blake drafted 3 posts'], ['sales-jordan', ACCENT.green, 'Jordan found 12 leads'], ['hr-harper', ACCENT.blue, 'Harper closed 4 tickets']].map(([slug, c, t]) => (
              <div key={t} className="a-slidein" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <img src={avatarUrl(slug as string)} alt="" width={22} height={22} style={{ width: 22, height: 22, borderRadius: 5, objectFit: 'cover', flexShrink: 0 }} />
                <span style={{ fontSize: 11.5, color: 'rgba(255,255,255,.5)' }}>{t}</span>
              </div>
            ))}
          </div>
        </div>

        {/* floating stat card */}
        <div className="hero-float a-floatR" style={{ position: 'absolute', bottom: 160, right: 80, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 14, padding: '16px 22px', backdropFilter: 'blur(12px)' }}>
          <p style={{ fontSize: 28, fontWeight: 800, color: '#fff', letterSpacing: '-1px', margin: '0 0 2px' }}>12,430</p>
          <p style={{ fontSize: 11.5, color: 'rgba(255,255,255,.3)', margin: 0 }}>tasks done today</p>
        </div>

        <div style={{ maxWidth: 1260, margin: '0 auto', width: '100%', position: 'relative', zIndex: 1 }}>
          <div className="reveal in" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 100, padding: '7px 18px', marginBottom: 20 }}>
            <div className="a-pulse" style={{ width: 6, height: 6, background: '#22C55E', borderRadius: '50%' }} />
            <span style={{ fontSize: 11.5, fontWeight: 600, color: 'rgba(255,255,255,.45)', letterSpacing: '.7px', textTransform: 'uppercase' }}>Early access · 400+ companies</span>
          </div>

          <div className="reveal in" style={{ marginBottom: 40 }}>
            <div className="hero-tagline" style={{ display: 'inline-flex', alignItems: 'center', gap: 12, background: 'rgba(139,92,246,.08)', border: '1px solid rgba(139,92,246,.2)', borderRadius: 12, padding: '10px 20px' }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke="#8B5CF6" strokeWidth="1.3" /><circle cx="5" cy="7" r="1.5" fill="#8B5CF6" /><circle cx="11" cy="7" r="1.5" fill="#8B5CF6" /><path d="M5 10.5c.8 1.2 5.2 1.2 6 0" stroke="#8B5CF6" strokeWidth="1.2" strokeLinecap="round" /></svg>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(139,92,246,.9)', letterSpacing: '-.1px' }}>AI + Human · Together. Orchestrated. Automated.</span>
              <div className="hero-tagline-sep" style={{ width: 1, height: 14, background: 'rgba(139,92,246,.2)' }} />
              <span className="hero-tagline-sub" style={{ fontSize: 12, color: 'rgba(255,255,255,.3)' }}>The OS your company actually runs on</span>
            </div>
          </div>

          <h1 className="reveal reveal-d1 in hero-h1" style={{ fontSize: 100, fontWeight: 800, lineHeight: .95, letterSpacing: '-4.5px', margin: '0 0 36px' }}>
            <span style={{ color: '#fff', display: 'block' }}>Your AI</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <span style={{ display: 'inline-block', height: LINE_H, overflow: 'hidden', verticalAlign: 'top', position: 'relative' }}>
                <span ref={rotatorRef} style={{ display: 'flex', flexDirection: 'column', transition: 'transform .5s cubic-bezier(.16,1,.3,1)' }}>
                  {[...ROTATOR, ROTATOR[0]].map((r, i) => (
                    <span key={i} style={{ color: r.c, lineHeight: .95, paddingBottom: 8 }}>{r.w}</span>
                  ))}
                </span>
              </span>
              <span style={{ color: 'rgba(255,255,255,.18)' }}>is here.</span>
            </span>
          </h1>

          <p className="reveal reveal-d2 in" style={{ fontSize: 20, color: 'rgba(255,255,255,.36)', lineHeight: 1.7, maxWidth: 560, margin: '0 0 52px', fontWeight: 400 }}>
            AI employees that collaborate with your human team — orchestrated across departments, automated end-to-end, with you always in control. This is how modern companies run.
          </p>

          <div className="reveal reveal-d3 in" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 72 }}>
            <Link href={ROUTES.SIGNUP} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '16px 32px', background: '#fff', color: '#060606', borderRadius: 11, fontSize: 15, fontWeight: 800, letterSpacing: '-.2px' }}>
              Hire your first department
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

      {/* ── DASHBOARD SCREENSHOT ── */}
      <section style={{ padding: '80px 40px 0', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom,transparent 60%,#060606 100%)', pointerEvents: 'none', zIndex: 2 }} />
        <div style={{ maxWidth: 1260, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <p className="reveal" style={{ fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,.2)', letterSpacing: '1px', textTransform: 'uppercase', margin: '0 0 12px' }}>Inside OrgOS</p>
            <h2 className="reveal reveal-d1 h2-lg" style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-1.8px', color: '#fff', margin: 0 }}>Your command centre — at a glance.</h2>
          </div>
          <div className="reveal-scale" style={{ borderRadius: '16px 16px 0 0', border: '1px solid rgba(255,255,255,.12)', borderBottom: 'none', overflow: 'hidden', boxShadow: '0 -20px 80px rgba(0,0,0,.6)' }}>
            <div style={{ background: '#111', padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid rgba(255,255,255,.08)' }}>
              <div style={{ display: 'flex', gap: 6 }}><div style={{ width: 10, height: 10, background: '#FF5F57', borderRadius: '50%' }} /><div style={{ width: 10, height: 10, background: '#FEBC2E', borderRadius: '50%' }} /><div style={{ width: 10, height: 10, background: '#28C840', borderRadius: '50%' }} /></div>
              <div style={{ flex: 1, background: 'rgba(255,255,255,.06)', borderRadius: 6, padding: '5px 14px', fontSize: 11.5, color: 'rgba(255,255,255,.25)', textAlign: 'center' }}>app.orgos.ai / dashboard</div>
              <div style={{ width: 60 }} />
            </div>
            <div className="mock-scroll"><DashboardMock /></div>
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
              Alex is your chief of staff — the only one you have to talk to. Say what you
              want done and Alex picks the department, briefs the right specialist, and
              brings back finished work. Not a plan to do it. The work.
            </p>

            <div className="alex-band__points">
              {[
                ['Delegates for you', 'Picks who does it — you never learn an org chart'],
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
              <span className="alex-band__note">25 specialists across 3 departments</span>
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

      {/* ── TICKER ── */}
      <div style={{ borderTop: '1px solid rgba(255,255,255,.06)', borderBottom: '1px solid rgba(255,255,255,.06)', padding: '16px 0', overflow: 'hidden' }}>
        <div className="a-ticker" style={{ display: 'flex', width: 'max-content' }}>
          {[0, 1].map(dup => (
            <div key={dup} aria-hidden={dup === 1} style={{ display: 'flex', alignItems: 'center', gap: 40, padding: '0 40px', flexShrink: 0 }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.8px', textTransform: 'uppercase', color: 'rgba(255,255,255,.14)' }}>Works with</span>
              {TICKER.map((t, i) => (
                <span key={t} style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,.22)' }}>{t}</span>
                  {i < TICKER.length - 1 && <span style={{ color: 'rgba(255,255,255,.07)' }}>·</span>}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ── STATS COUNTERS ── */}
      <section style={{ padding: '80px 40px', borderBottom: '1px solid rgba(255,255,255,.06)' }}>
        <div className="stats-grid" style={{ maxWidth: 1260, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 1, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.06)', borderRadius: 16, overflow: 'hidden' }}>
          {STATS.map((s, i) => (
            <div key={s.label} className={`reveal ${i ? `reveal-d${i}` : ''}`} style={{ background: '#060606', padding: '40px 36px', textAlign: 'center' }}>
              <p className="counter" data-target={s.target} data-suffix={s.suffix} style={{ fontSize: 56, fontWeight: 800, color: '#fff', letterSpacing: '-2px', margin: '0 0 6px' }}>0</p>
              <p style={{ fontSize: 13.5, color: 'rgba(255,255,255,.28)', margin: 0 }}>{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── AI + HUMAN COLLABORATION ── */}
      <section style={{ padding: '120px 40px', borderTop: '1px solid rgba(255,255,255,.06)', position: 'relative', overflow: 'hidden' }}>
        <div className="a-glow" style={{ position: 'absolute', top: 0, right: 0, width: 600, height: 600, background: 'radial-gradient(ellipse,rgba(139,92,246,.06),transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1260, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div style={{ textAlign: 'center', marginBottom: 80 }}>
            <div className="section-label reveal">AI + Human Collaboration</div>
            <h2 className="reveal reveal-d1 h2-xl" style={{ fontSize: 58, fontWeight: 800, letterSpacing: '-2.5px', color: '#fff', margin: '0 0 20px' }}>Your team, <span style={{ color: 'rgba(139,92,246,.9)' }}>supercharged.</span></h2>
            <p className="reveal reveal-d2" style={{ fontSize: 17, color: 'rgba(255,255,255,.3)', lineHeight: 1.75, maxWidth: 520, margin: '0 auto' }}>AI employees don&apos;t replace your people — they amplify them. Humans set strategy, approve decisions, and handle nuance. AI does the volume, speed, and consistency.</p>
          </div>

          <div className="reveal-scale collab-diagram" style={{ background: 'rgba(255,255,255,.025)', border: '1px solid rgba(255,255,255,.08)', borderRadius: 24, padding: '56px 48px', marginBottom: 60, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,.018) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.018) 1px,transparent 1px)', backgroundSize: '40px 40px', pointerEvents: 'none' }} />
            <div className="collab-grid" style={{ position: 'relative', zIndex: 1, display: 'grid', gridTemplateColumns: '1fr 120px 1fr', gap: 0, alignItems: 'center' }}>
              {/* human */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,.25)', letterSpacing: '.8px', textTransform: 'uppercase', marginBottom: 8 }}>Your human team</div>
                {/* Your own people get faces too — a column of generic person glyphs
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
                    section is that the AI side is staffed by specific specialists — a
                    generic icon quietly says the opposite. */}
                {[['Execute at scale', '1,000 emails, posts, leads/day', 'blake'],
                  ['Work proactively', 'No prompts needed — runs daily', 'sage'],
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

          <div className="proof-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
            {PROOF.map((p, i) => (
              <div key={p.big} className={`reveal ${i ? `reveal-d${i}` : ''}`} style={{ background: 'rgba(255,255,255,.025)', border: '1px solid rgba(255,255,255,.07)', borderRadius: 16, padding: 28, textAlign: 'center' }}>
                <div style={{ fontSize: 44, fontWeight: 800, color: '#fff', letterSpacing: '-2px', marginBottom: 8 }}>{p.big}</div>
                <p style={{ fontSize: 14, color: 'rgba(255,255,255,.35)', margin: 0, lineHeight: 1.6 }}>{p.t}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ORCHESTRATION WORKFLOWS ── */}
      <section style={{ padding: '120px 40px', borderTop: '1px solid rgba(255,255,255,.06)', background: 'rgba(255,255,255,.012)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: 1000, height: 400, background: 'radial-gradient(ellipse,rgba(34,197,94,.04),transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1260, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div className="split-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 80, alignItems: 'center' }}>
            <div className="reveal-scale">
              <div style={{ background: 'rgba(255,255,255,.025)', border: '1px solid rgba(255,255,255,.08)', borderRadius: 20, padding: 32, position: 'relative', overflow: 'hidden' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,.2)', letterSpacing: '.8px', textTransform: 'uppercase', marginBottom: 24 }}>Orchestrated workflow · Marketing → Sales → Support</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0, position: 'relative' }}>
                  <div style={{ position: 'absolute', left: 20, top: 40, bottom: 40, width: 1, background: 'linear-gradient(to bottom,rgba(236,72,153,.3),rgba(34,197,94,.3),rgba(59,130,246,.3))' }} />
                  {[
                    { id: 'wf-step-1', slug: 'blake', c: ACCENT.pink, name: 'Blake (Marketing)', status: 'done ✓', sc: 'rgba(236,72,153,.7)', body: 'Published 3 LinkedIn posts → 48 warm leads generated → passing to Sales', bg: 'rgba(236,72,153,.08)', bd: 'rgba(236,72,153,.18)' },
                    { id: 'wf-step-2', slug: 'sales-jordan', c: ACCENT.green, name: 'Jordan (Sales SDR)', status: 'running →', sc: 'rgba(34,197,94,.7)', body: 'Enriching 48 leads via Apollo → drafting personalised outreach → 12 booked demos', bg: 'rgba(34,197,94,.08)', bd: 'rgba(34,197,94,.18)' },
                    { id: 'wf-step-3', slug: 'hr-harper', c: ACCENT.blue, name: 'Harper (People)', status: 'waiting', sc: 'rgba(255,255,255,.2)', body: 'Ready to onboard demo attendees → send welcome sequence → triage first tickets', bg: 'rgba(59,130,246,.08)', bd: 'rgba(59,130,246,.18)' },
                  ].map((s, idx) => (
                    <div key={s.id}>
                      <div id={s.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 16, padding: '14px 0', opacity: 0, transform: 'translateX(-12px)', transition: 'all .5s' }}>
                        <img src={avatarUrl(s.slug)} alt="" width={40} height={40} style={{ width: 40, height: 40, borderRadius: 10, objectFit: 'cover', flexShrink: 0, zIndex: 1, border: `1px solid ${s.c}` }} />
                        <div style={{ flex: 1, background: s.bg, border: `1px solid ${s.bd}`, borderRadius: 10, padding: '12px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}><span style={{ fontSize: 12.5, fontWeight: 700, color: '#fff' }}>{s.name}</span><span style={{ fontSize: 10, color: s.sc, fontWeight: 600 }}>{s.status}</span></div>
                          <p style={{ fontSize: 11.5, color: 'rgba(255,255,255,.35)', margin: 0 }}>{s.body}</p>
                        </div>
                      </div>
                      <div style={{ paddingLeft: 56, margin: '-4px 0' }}><svg width="16" height="24" viewBox="0 0 16 24"><path d="M8 0v24" stroke="rgba(255,255,255,.08)" strokeWidth="1.5" strokeDasharray="3 3" /></svg></div>
                    </div>
                  ))}
                  <div id="wf-step-4" style={{ display: 'flex', alignItems: 'flex-start', gap: 16, padding: '14px 0', opacity: 0, transform: 'translateX(-12px)', transition: 'all .5s' }}>
                    <div style={{ width: 40, height: 40, background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.12)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, zIndex: 1 }}><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="rgba(255,255,255,.4)" strokeWidth="1.3" /><path d="M5 7l1.5 1.5 3-3" stroke="rgba(255,255,255,.4)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
                    <div style={{ flex: 1, background: 'rgba(255,255,255,.04)', border: '1px dashed rgba(255,255,255,.1)', borderRadius: 10, padding: '12px 16px' }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,.3)' }}>You review &amp; approve the campaign →</span>
                      <span style={{ fontSize: 12, color: 'rgba(255,255,255,.18)' }}> 1-click approval in OrgOS</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="section-label reveal">Orchestrated Workflows</div>
              <h2 className="reveal reveal-d1 h2-lg" style={{ fontSize: 52, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-2px', color: '#fff', margin: '0 0 24px' }}>Your AI employees work <span style={{ color: 'rgba(34,197,94,.9)' }}>as a team.</span></h2>
              <p className="reveal reveal-d2" style={{ fontSize: 16, color: 'rgba(255,255,255,.35)', lineHeight: 1.8, margin: '0 0 36px' }}>OrgOS orchestrates work across all departments automatically. Marketing generates leads → Sales qualifies and reaches out → Support onboards. No manual handoff. No dropped context.</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[['Automatic cross-dept handoffs', 'Work flows from one team to the next with full context preserved'], ['Configurable triggers & conditions', 'Define when to escalate, pause, or notify — no code needed'], ['Full audit trail', 'Every action logged — who did what, when, and why']].map(([t, s], i) => (
                  <div key={t} className={`reveal reveal-d${i + 3}`} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ width: 22, height: 22, background: 'rgba(34,197,94,.12)', border: '1px solid rgba(34,197,94,.2)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}><Check /></div>
                    <div><p style={{ fontSize: 13.5, fontWeight: 600, color: 'rgba(255,255,255,.6)', margin: '0 0 3px' }}>{t}</p><p style={{ fontSize: 12.5, color: 'rgba(255,255,255,.25)', margin: 0, lineHeight: 1.6 }}>{s}</p></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── AUTOMATION ── */}
      <section style={{ padding: '120px 40px', borderTop: '1px solid rgba(255,255,255,.06)', position: 'relative', overflow: 'hidden' }}>
        <div className="a-glow" style={{ position: 'absolute', top: -100, right: -100, width: 700, height: 700, background: 'radial-gradient(circle,rgba(59,130,246,.05),transparent 65%)', pointerEvents: 'none', animationDelay: '3s' }} />
        <div style={{ maxWidth: 1260, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div style={{ textAlign: 'center', marginBottom: 72 }}>
            <div className="section-label reveal">Automation</div>
            <h2 className="reveal reveal-d1 h2-xl" style={{ fontSize: 58, fontWeight: 800, letterSpacing: '-2.5px', color: '#fff', margin: '0 0 20px' }}>Repetitive work, <span style={{ color: 'rgba(59,130,246,.9)' }}>eliminated.</span></h2>
            <p className="reveal reveal-d2" style={{ fontSize: 17, color: 'rgba(255,255,255,.3)', lineHeight: 1.75, maxWidth: 520, margin: '0 auto' }}>OrgOS runs recurring workflows without being asked — daily reports, weekly summaries, lead follow-ups, ticket responses. Set it once. It runs forever.</p>
          </div>
          <div className="cards-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
            {AUTOMATIONS.map((a, i) => (
              <div key={a.title} className={`reveal ${i ? `reveal-d${Math.min(i, 5)}` : ''} auto-card`} style={{ background: 'rgba(255,255,255,.025)', border: '1px solid rgba(255,255,255,.07)', borderRadius: 16, padding: 26, transition: 'all .3s', ['--hoverBorder' as string]: `${a.c}4d` }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div style={{ width: 36, height: 36, background: `${a.c}1f`, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2v4l2.5 2.5" stroke={a.c} strokeWidth="1.4" strokeLinecap="round" /><circle cx="8" cy="8" r="6" stroke={a.c} strokeWidth="1.3" /></svg></div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: a.c === 'rgba(255,255,255,.5)' ? 'rgba(255,255,255,.3)' : `${a.c}b3`, background: `${a.c === 'rgba(255,255,255,.5)' ? 'rgba(255,255,255,.06)' : `${a.c}1a`}`, border: `1px solid ${a.c === 'rgba(255,255,255,.5)' ? 'rgba(255,255,255,.1)' : `${a.c}33`}`, borderRadius: 100, padding: '3px 9px' }}>{a.tag}</span>
                </div>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: '#fff', margin: '0 0 8px' }}>{a.title}</h3>
                <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,.28)', lineHeight: 1.65, margin: 0 }}>{a.body}</p>
              </div>
            ))}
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
                Every morning, before you open your laptop, Alex reviews the company on his own —
                deadlines coming up, goals slipping, follow-ups you promised. He handles what’s safe,
                drafts what you’d have to write, and emails you the rest.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  ['Notices what’s landing soon', 'A deadline days out — surfaced while there’s still time to act on it'],
                  ['Measures your goals for real', 'Pulls the live number from whatever’s connected, never a guess'],
                  ['Drafts what you’d have to write', 'A one-pager, a summary — waiting in your Documents, not on your to-do list'],
                  ['Says what it assumed', 'Every gap it filled is labelled, so you can correct it in a glance'],
                ].map(([t, s], i) => (
                  <div key={t} className={`reveal reveal-d${i + 2}`} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ width: 22, height: 22, background: 'rgba(139,92,246,.12)', border: '1px solid rgba(139,92,246,.22)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}><Check color="#A78BFA" /></div>
                    <div><p style={{ fontSize: 13.5, fontWeight: 600, color: 'rgba(255,255,255,.65)', margin: '0 0 3px' }}>{t}</p><p style={{ fontSize: 12.5, color: 'rgba(255,255,255,.25)', margin: 0, lineHeight: 1.6 }}>{s}</p></div>
                  </div>
                ))}
              </div>
            </div>

            {/* The money shot — the check-in that lands unasked, made concrete. */}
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
                  ['Landing soon', '#A78BFA', 'Investor demo day in 6 days — the deck is still in draft.'],
                  ['Off pace', '#F59E0B', 'MRR is running 18% behind where it needs to be this month.'],
                  ['Did', '#34D399', 'Drafted a 1-page investor summary → saved to your Documents.'],
                  ['Assumed', 'rgba(255,255,255,.35)', '85% gross margin on the software line — correct me if that’s off.'],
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
              <p className="reveal reveal-d2" style={{ fontSize: 16, color: 'rgba(255,255,255,.35)', lineHeight: 1.8, margin: '0 0 40px' }}>An agent answers a prompt. An AI employee shows up every day, knows your business, uses your tools, and delivers — without being asked twice.</p>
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
                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#22C55E', textTransform: 'uppercase', letterSpacing: '.6px' }}>OrgOS</span>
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

      {/* ── ORCHESTRATOR CHAT MOCKUP ── */}
      <section style={{ padding: '0 40px 80px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom,rgba(255,255,255,.012) 0%,#060606 100%)', pointerEvents: 'none', zIndex: 0 }} />
        <div style={{ maxWidth: 1260, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <p className="reveal" style={{ fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,.2)', letterSpacing: '1px', textTransform: 'uppercase', margin: '0 0 10px' }}>Orchestrator Chat</p>
            <h3 className="reveal reveal-d1 h3-lg" style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-1.4px', color: '#fff', margin: 0 }}>One message. Your whole team moves.</h3>
          </div>
          <BrowserFrame className="reveal-scale" url="app.orgos.ai / orchestrator"><OrchestratorMock /></BrowserFrame>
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
          <div className="cards-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 3 }}>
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
                  <div><p style={{ fontSize: 15, fontWeight: 700, color: '#fff', margin: 0 }}>{d.name}</p><p style={{ fontSize: 11.5, color: 'rgba(255,255,255,.28)', margin: 0 }}>{d.who}</p></div>
                </div>
                <p style={{ fontSize: 13, color: 'rgba(255,255,255,.3)', lineHeight: 1.65, margin: '0 0 16px' }}>{d.body}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>{d.tags.map(t => <span key={t} className="pill">{t}</span>)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── AI TEAM MOCKUP ── */}
      <section style={{ padding: '0 40px 80px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom,rgba(255,255,255,.012) 0%,#060606 100%)', pointerEvents: 'none', zIndex: 0 }} />
        <div style={{ maxWidth: 1260, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <p className="reveal" style={{ fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,.2)', letterSpacing: '1px', textTransform: 'uppercase', margin: '0 0 10px' }}>Your AI Departments</p>
            <h3 className="reveal reveal-d1 h3-lg" style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-1.4px', color: '#fff', margin: 0 }}>Everyone working. All at once.</h3>
          </div>
          <BrowserFrame className="reveal-scale" url="app.orgos.ai / departments"><TeamMock /></BrowserFrame>
        </div>
      </section>

      {/* ── HIRING MOCKUP ── */}
      <section style={{ padding: '0 40px 100px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom,rgba(255,255,255,.012) 0%,#060606 100%)', pointerEvents: 'none', zIndex: 0 }} />
        <div style={{ maxWidth: 1260, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <p className="reveal" style={{ fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,.2)', letterSpacing: '1px', textTransform: 'uppercase', margin: '0 0 10px' }}>Hiring Pipeline</p>
            <h3 className="reveal reveal-d1 h3-lg" style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-1.4px', color: '#fff', margin: 0 }}>Humans, AI agents, and paid externals — one pipeline.</h3>
          </div>
          <BrowserFrame className="reveal-scale" url="app.orgos.ai / hiring"><HiringMock /></BrowserFrame>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section style={{ padding: '100px 40px', borderTop: '1px solid rgba(255,255,255,.06)', background: 'rgba(255,255,255,.01)' }}>
        <div style={{ maxWidth: 1260, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 60 }}>
            <div className="section-label reveal">What people say</div>
            <h2 className="reveal reveal-d1 h2-lg" style={{ fontSize: 52, fontWeight: 800, letterSpacing: '-2px', color: '#fff', margin: 0 }}>Teams that made the switch.</h2>
          </div>
          <div className="cards-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
            {TESTIMONIALS.map((t, i) => (
              <div key={t.name} className={`reveal ${i ? `reveal-d${i}` : ''}`} style={{ background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.08)', borderRadius: 16, padding: 28 }}>
                <div style={{ display: 'flex', gap: 3, marginBottom: 18 }}>{Array.from({ length: 5 }).map((_, k) => <Star key={k} />)}</div>
                <p style={{ fontSize: 14.5, color: 'rgba(255,255,255,.5)', lineHeight: 1.75, margin: '0 0 24px', fontStyle: 'italic' }}>&quot;{t.quote}&quot;</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, background: t.c, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><span style={{ fontSize: 11, fontWeight: 700, color: '#fff' }}>{t.i}</span></div>
                  <div><p style={{ fontSize: 13, fontWeight: 700, color: '#fff', margin: 0 }}>{t.name}</p><p style={{ fontSize: 11.5, color: 'rgba(255,255,255,.3)', margin: 0 }}>{t.role}</p></div>
                </div>
              </div>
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
            <Link href={MARKETING_ROUTES.pricing} className="btn-ghost" style={{ padding: '17px 32px', border: '1px solid rgba(255,255,255,.12)', color: 'rgba(255,255,255,.4)', borderRadius: 12, fontSize: 15, fontWeight: 600 }}>View pricing</Link>
          </div>
        </div>
      </section>
    </main>
  )
}

// Loose typing helper for computed border-side keys in the corner-mark map.
type CSSStyleFallback = CSSProperties & Record<string, string | number>
