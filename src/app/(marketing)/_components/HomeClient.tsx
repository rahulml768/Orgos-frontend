import type { CSSProperties, ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  FileText,
  Paperclip,
  Search,
  Plus,
} from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { MARKETING_ROUTES } from '@/lib/site'
import {
  GmailMark, GoogleMark, HubSpotMark, InstagramMark, LinkedInMark, MailchimpMark,
  MetaMark, PipedriveMark, SalesforceMark, SlackMark, TikTokMark, WhatsAppMark,
  WordPressMark, XMark, ZohoMark,
} from '@/components/brand/logos'
import { ZavorikMark } from '@/components/brand/ZavorikMark'
import { ALL_ROSTERS, PLANNED_DEPTS, avatarUrl } from './agentRoster'
import { FAQS } from './faqData'

// Stagger index for the CSS animations - each step of a flow starts `--i` beats later.
const beat = (i: number) => ({ '--i': i }) as CSSProperties

// Only what is actually connected - a buyer who finds their tool missing stops trusting
// the whole page.
const WORKS_WITH: { name: string; mark: ReactNode }[] = [
  { name: 'Slack', mark: <SlackMark /> },
  { name: 'WhatsApp', mark: <WhatsAppMark /> },
  { name: 'Gmail', mark: <GmailMark /> },
  { name: 'Google Calendar', mark: <GoogleMark /> },
  { name: 'Google Analytics', mark: <GoogleMark /> },
  { name: 'Search Console', mark: <GoogleMark /> },
  { name: 'Google Sheets', mark: <GoogleMark /> },
  { name: 'Google Ads', mark: <GoogleMark /> },
  { name: 'Meta Ads', mark: <MetaMark /> },
  { name: 'LinkedIn', mark: <LinkedInMark /> },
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

// Live and planned, straight from the roster - never typed out here.
const DEPT_PILLS = [
  ...ALL_ROSTERS.map((r) => ({ name: r.dept, live: r.live })),
  ...PLANNED_DEPTS.map((name) => ({ name, live: false })),
]

// One brief, routed: the hand-off Alex does, drawn as the flow it is.
const HANDOFF = [
  { slug: 'reese', name: 'Reese', role: 'Finds the keyword' },
  { slug: 'blake', name: 'Blake', role: 'Writes the post' },
  { slug: 'sage', name: 'Sage', role: 'Builds the page' },
  { slug: 'noa', name: 'Noa', role: 'Reports what worked' },
]

const ALEX_POINTS = [
  ['Delegates for you', 'Picks who does it - you never learn an org chart.'],
  ['Remembers everything', 'Decisions, context and what changed since.'],
  ['Works while you sleep', 'A daily pass that acts on what is safe.'],
  ['Admits what it can’t see', 'No invented numbers, ever.'],
] as const

const STEPS = [
  { title: 'Your company', body: 'Name, industry, size. Your team reads this before day one.' },
  { title: 'Your departments', body: 'Each one arrives pre-staffed with the right specialists.' },
  { title: 'Connect your apps', body: 'One-click sign-in for Slack, Gmail, LinkedIn, Analytics and more.' },
  { title: 'Meet your team', body: 'They start working. Proactively. You keep the sign-off.' },
]

// Illustrative, and labelled as such - the real check-in is built from a customer's own
// data, none of which belongs on a public page.
const CHECK_IN = [
  { label: 'Landing soon', tone: 'accent', body: 'Investor demo day in 6 days - the deck is still in draft.' },
  { label: 'Off pace', tone: 'pop', body: 'Pipeline is running behind this month’s goal.' },
  { label: 'Did', tone: 'mint', body: 'Drafted a 1-page investor summary → saved to your Documents.' },
  { label: 'Assumed', tone: 'muted', body: 'Used last quarter’s margin - correct me if that’s off.' },
] as const

const REPORTS = [
  ['SEO audit', 'WhatsApp'],
  ['Search performance', 'Slack + email'],
  ['Pipeline review', 'Email'],
] as const

const HUMAN_SIDE = [
  ['human-founder', 'Set strategy', 'Goals, brand voice, priorities'],
  ['human-lead', 'Approve decisions', 'High-stakes actions need sign-off'],
  ['human-ops', 'Handle nuance', 'Relationships, edge cases, judgment'],
] as const

const AI_SIDE = [
  ['blake', 'Carry the volume', 'Posts, audits, outreach, reports'],
  ['sage', 'Work proactively', 'No prompts needed - runs daily'],
  ['noa', 'Never forget context', 'Permanent memory, always learning'],
] as const

const COMPARE = [
  ['Memory', 'Per session', 'Permanent'],
  ['Tool access', 'Limited', 'Your real stack'],
  ['Works unprompted', 'No', 'Daily'],
  ['A team, not one bot', 'No', 'Built in'],
  ['Your sign-off', 'No', 'On what matters'],
  ['Setup time', 'Weeks', 'Under 5 minutes'],
]

// The department stack. Copy and example rows only - whether a department is live is read
// from ALL_ROSTERS, so a card can never claim work its department does not do yet.
const STATE_LABEL = { done: 'Completed', running: 'Running', waiting: 'Needs you' } as const
const STACK: {
  dept: string
  tone: 'ink' | 'lav' | 'peach'
  title: string
  em: string
  body: string
  panel: string
  rows: { slug: string; name: string; task: string; state: keyof typeof STATE_LABEL }[]
}[] = [
  {
    dept: 'Marketing', tone: 'ink', title: 'Your always-on', em: 'marketing team.',
    body: 'Content, SEO, campaigns and analytics - planned, produced and reported back every week, with your sign-off on anything that goes out.',
    panel: 'This week in Marketing',
    rows: [
      { slug: 'blake', name: 'Blake', task: 'Wrote 12 launch posts', state: 'done' },
      { slug: 'reese', name: 'Reese', task: 'Auditing 38 pages for SEO', state: 'running' },
      { slug: 'noa', name: 'Noa', task: 'Weekly report ready to send', state: 'waiting' },
    ],
  },
  {
    dept: 'Sales', tone: 'lav', title: 'Your proactive', em: 'sales team.',
    body: 'Finds prospects that match your ideal customer, enriches them, runs the outreach - and stops for your approval before anything is sent.',
    panel: 'Outbound leads',
    rows: [
      { slug: 'sales-jordan', name: 'Jordan', task: 'Found 48 leads that fit your ICP', state: 'done' },
      { slug: 'sales-sam', name: 'Sam', task: 'Enriching company and contact data', state: 'running' },
      { slug: 'sales-casey', name: 'Casey', task: 'Outreach to 250 prospects', state: 'waiting' },
    ],
  },
  {
    dept: 'HR & People', tone: 'peach', title: 'Your hiring team,', em: 'fully staffed.',
    body: 'Sourcing, screening, interviews and onboarding - the whole hiring pipeline, run by specialists who hand each candidate to the next.',
    panel: 'Open role: Designer',
    rows: [
      { slug: 'hr-quinn', name: 'Quinn', task: 'Sourcing candidates', state: 'done' },
      { slug: 'hr-noa', name: 'Noa', task: 'Screening applications', state: 'running' },
      { slug: 'hr-reese', name: 'Reese', task: 'Scheduling interviews', state: 'waiting' },
    ],
  },
]

export function TeamPreview() {
  return (
    <div
      className="warm-preview"
      aria-label="Example of Alex coordinating your AI team"
    >
      <div className="warm-preview-top">
        <span>
          <span className="warm-dot" /> Your workspace
        </span>
        <span>Illustrative preview</span>
      </div>
      <div className="warm-preview-alex">
        <Image
          className="warm-portrait"
          src={avatarUrl('alex')}
          alt="Alex, your AI chief of staff"
          width={76}
          height={76}
          priority
        />
        <div>
          <span className="warm-eyebrow">YOUR GO-TO</span>
          <h2>Meet Alex.</h2>
          <p>One conversation. A whole team behind it.</p>
        </div>
      </div>
      <div className="warm-brief">
        <span>YOUR BRIEF</span>
        <p>“Let’s turn our new idea into a great launch.”</p>
        <ArrowUpRight size={18} aria-hidden="true" />
      </div>
      <div className="warm-assignment-label">
        <span className="warm-thread" /> Alex brings the right people together
      </div>
      <div className="warm-mini-grid">
        <div className="warm-mini-agent" style={beat(0)}>
          <Image
            className="warm-portrait"
            src={avatarUrl('reese')}
            alt=""
            width={84}
            height={84}
          />
          <strong>Reese</strong>
          <span>SEO Specialist</span>
          <div>
            <Search size={13} aria-hidden="true" /> Research the opportunity
          </div>
        </div>
        <div className="warm-mini-agent" style={beat(1)}>
          <Image
            className="warm-portrait"
            src={avatarUrl('blake')}
            alt=""
            width={84}
            height={84}
          />
          <strong>Blake</strong>
          <span>Content Writer</span>
          <div>
            <FileText size={13} aria-hidden="true" /> Shape the story
          </div>
        </div>
      </div>
      <div className="warm-review">
        <span className="warm-review-icon">
          <Check size={15} aria-hidden="true" />
        </span>
        <div>
          <strong>Ready for your review</strong>
          <span>You have the final say.</span>
        </div>
        <ArrowRight size={18} aria-hidden="true" />
      </div>
    </div>
  )
}

// The hero shows the ORGANISATION at work - departments running and handing work to
// each other - not Alex delegating, which the flow section further down already shows.
// Only live departments are shown working; the rest appear as "coming soon".
const CONSOLE_LANES = [
  {
    dept: 'Marketing',
    rows: [
      { slug: 'blake', name: 'Blake', task: '12 launch posts written', state: 'done', meta: '48s' },
      { slug: 'reese', name: 'Reese', task: 'SEO audit of 38 pages', state: 'running', meta: '' },
    ],
  },
  {
    dept: 'Sales',
    rows: [
      { slug: 'sales-jordan', name: 'Jordan', task: '48 new leads enriched', state: 'done', meta: '2m' },
      { slug: 'sales-casey', name: 'Casey', task: 'Outreach to 250 prospects', state: 'waiting', meta: '' },
    ],
  },
] as const

export function CompanyConsole() {
  const soon = [...ALL_ROSTERS.filter((r) => !r.live).map((r) => r.dept), ...PLANNED_DEPTS]
  return (
    <div className="warm-console" aria-label="Illustrative example of your departments at work">
      <div className="warm-console-top">
        <span><span className="warm-dot warm-dot-pulse" /> Your company · today</span>
        <span className="warm-console-note">Illustrative</span>
      </div>
      <div className="warm-console-ask">
        <Image src={avatarUrl('human-founder')} alt="" width={28} height={28} />
        <p>Run the Q3 launch and book the demos.<span className="warm-caret" aria-hidden="true" /></p>
      </div>
      {CONSOLE_LANES.map((lane, li) => (
        <div className="warm-lane" key={lane.dept}>
          <div className="warm-lane-head">
            <strong>{lane.dept}</strong>
            <span className="warm-status is-live">Live</span>
          </div>
          {lane.rows.map((r, ri) => (
            <div className={`warm-job is-${r.state}`} key={r.name} style={beat(li * 2 + ri)}>
              <Image src={avatarUrl(r.slug)} alt="" width={30} height={30} />
              <div>
                <strong>{r.name}</strong>
                <span>{r.task}</span>
                {r.state === 'running' && <span className="warm-job-bar" aria-hidden="true"><i /></span>}
              </div>
              {r.state === 'done' && <em><Check size={12} aria-hidden="true" /> {r.meta}</em>}
              {r.state === 'running' && <em className="warm-job-live">running</em>}
              {r.state === 'waiting' && <b>Approve</b>}
            </div>
          ))}
          {li === 0 && (
            <div className="warm-handoff" aria-hidden="true">
              <span className="warm-handoff-line" />
              48 form fills handed to Sales
            </div>
          )}
        </div>
      ))}
      <div className="warm-console-foot">
        <span><b>3</b> done</span>
        <span><b>1</b> running</span>
        <span className="is-waiting"><b>1</b> waiting on you</span>
        <span className="warm-console-soon">{soon.join(' · ')} - soon</span>
      </div>
    </div>
  )
}

export function HomeClient() {
  return (
    <main id="main-content" className="warm-home">
      {/* ── HERO ── */}
      <section className="warm-hero warm-container">
        <div className="warm-hero-copy">
          <span className="warm-eyebrow">
            <span className="warm-dot warm-dot-pulse" /> NOW IN EARLY ACCESS
          </span>
          <h1>
            You own the vision. Your <em>organization</em> delivers it.
          </h1>
          <p>
            Zavorik staffs your company with AI employees who write your content, run
            your SEO, reach your prospects and report back every week. Not a chatbot, not a
            workflow builder - a department that runs, with your sign-off on anything that
            matters.
          </p>
          <div className="warm-actions">
            <Link className="warm-button" href={ROUTES.SIGNUP}>
              Build your organization <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
            <Link className="warm-text-link" href={MARKETING_ROUTES.demo}>
              See it in action <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className="warm-dept-pills">
            {DEPT_PILLS.map((d) => (
              <span key={d.name} className={d.live ? 'is-live' : undefined}>
                <span className="warm-dot" /> {d.name}
                {d.live ? '' : ' · soon'}
              </span>
            ))}
          </div>
        </div>
        <div className="warm-hero-visual">
          <div className="warm-orbit" aria-hidden="true" />
          <CompanyConsole />
        </div>
      </section>

      {/* ── WORKS WITH: a slow marquee - the stack, always moving past ── */}
      <section className="warm-works">
        <p className="warm-works-head warm-container">
          <strong>Works with the tools you already pay for.</strong>
          <span>One-click sign-in. Your team uses them the way your people do.</span>
        </p>
        <div className="warm-marquee">
          <div className="warm-marquee-track">
            {[0, 1].map((copy) => (
              <div className="warm-logos" key={copy} aria-hidden={copy === 1 || undefined}>
                {WORKS_WITH.map((w) => (
                  <span key={w.name}>
                    {w.mark}
                    {w.name}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── MEET ALEX + THE HAND-OFF FLOW ── */}
      <section className="warm-section warm-container">
        <div className="warm-alex-head">
          <div>
            <span className="warm-eyebrow">MEET ALEX, YOUR CHIEF OF STAFF</span>
            <h2>
              You brief one person.
              <br />
              <em>The hand-offs happen without you.</em>
            </h2>
          </div>
          <p className="warm-lede">
            Say what you want done. Alex picks the department, briefs the right specialist
            and brings back finished work - not a plan to do it. The work.
          </p>
        </div>

        <div className="warm-flow" aria-label="How Alex routes one brief to the team">
          <div className="warm-flow-node warm-flow-brief" style={beat(0)}>
            <span className="warm-flow-tag">You say</span>
            <p>“Write &amp; publish a launch blog post.”</p>
          </div>
          <span className="warm-flow-link" style={beat(0)} aria-hidden="true" />
          <div className="warm-flow-node warm-flow-hub" style={beat(1)}>
            <Image src={avatarUrl('alex')} alt="" width={46} height={46} />
            <div>
              <strong>Alex routes it</strong>
              <span>picks who, briefs them</span>
            </div>
          </div>
          <span className="warm-flow-link" style={beat(1)} aria-hidden="true" />
          <div className="warm-flow-node warm-flow-team" style={beat(2)}>
            {HANDOFF.map((a, i) => (
              <div key={a.slug} className="warm-flow-agent" style={beat(i)}>
                <Image src={avatarUrl(a.slug)} alt="" width={40} height={40} />
                <strong>{a.name}</strong>
                <span>{a.role}</span>
                <i aria-hidden="true"><Check size={10} /></i>
              </div>
            ))}
          </div>
          <span className="warm-flow-link" style={beat(2)} aria-hidden="true" />
          <div className="warm-flow-node warm-flow-done" style={beat(3)}>
            <span className="warm-check"><Check size={13} aria-hidden="true" /></span>
            <div>
              <strong>Finished work back</strong>
              <span>not a to-do list</span>
            </div>
          </div>
        </div>

        <div className="warm-points warm-points-4">
          {ALEX_POINTS.map(([t, s]) => (
            <div key={t}>
              <span className="warm-check"><Check size={13} aria-hidden="true" /></span>
              <div>
                <strong>{t}</strong>
                <span>{s}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── DEPARTMENTS ── */}
      <section className="warm-section warm-section-tight warm-container warm-stack-section">
        <div className="warm-section-head">
          <div>
            <span className="warm-eyebrow">DEPARTMENTS</span>
            <h2>
              Departments, <em>fully staffed.</em>
            </h2>
          </div>
          <Link className="warm-text-link" href={MARKETING_ROUTES.departments}>
            See all departments <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
        {/* Stacking cards: each department is a card that sticks under the nav while
            the next slides up over it - the scroll does the storytelling. */}
        <div className="warm-stack">
          {STACK.map((card, i) => {
            const live = ALL_ROSTERS.find((r) => r.dept === card.dept)?.live ?? false
            return (
              <article key={card.dept} className={`warm-stack-card tone-${card.tone}`} style={beat(i)}>
                <div className="warm-stack-copy">
                  <span className={`warm-status${live ? ' is-live' : ''}`}>{live ? 'Live' : 'Coming soon'}</span>
                  <h3>
                    {card.title}
                    <br />
                    <em>{live ? card.em : 'coming soon.'}</em>
                  </h3>
                  <p>{card.body}</p>
                  <Link
                    className="warm-text-link"
                    href={`${MARKETING_ROUTES.team}?department=${encodeURIComponent(card.dept)}`}
                  >
                    {live ? 'Meet the team' : 'Preview the team'} <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                </div>
                <div className="warm-stack-panel" aria-label={`Example of the ${card.dept} team at work`}>
                  <div className="warm-stack-panel-head">
                    <strong>{card.panel}</strong>
                    <span>Example</span>
                  </div>
                  {card.rows.map((r, ri) => (
                    <div key={r.task} className={`warm-stack-row is-${live ? r.state : 'soon'}`} style={beat(ri)}>
                      <Image src={avatarUrl(r.slug)} alt="" width={34} height={34} />
                      <div>
                        <strong>{r.name}</strong>
                        <span>{r.task}</span>
                      </div>
                      <em>{live ? STATE_LABEL[r.state] : 'Soon'}</em>
                    </div>
                  ))}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* ── HOW IT WORKS: a progress line runs through the four steps ── */}
      <section className="warm-process-band">
        <div className="warm-container">
          <div className="warm-section-head">
            <div>
              <span className="warm-eyebrow">HOW IT WORKS</span>
              <h2>
                Live in <em>5 minutes.</em>
              </h2>
            </div>
            <Link className="warm-text-link" href={MARKETING_ROUTES.product}>
              See the product <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <div className="warm-steps-track" aria-hidden="true"><span /></div>
          <div className="warm-steps warm-steps-4">
            {STEPS.map((step, i) => (
              <div className="warm-step" key={step.title} style={beat(i)}>
                <span>{i === STEPS.length - 1 ? <Check size={18} aria-hidden="true" /> : `0${i + 1}`}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CHANNELS: the conversation plays out in each card ── */}
      <section className="warm-section warm-container">
        <div className="warm-section-head">
          <div>
            <span className="warm-eyebrow">ONE ALEX, EVERYWHERE</span>
            <h2>
              Your team on WhatsApp, Slack <em>and email.</em>
            </h2>
          </div>
          <p className="warm-lede warm-lede-side">
            Same memory, same team, same approvals - the work comes back where you asked for it.
          </p>
        </div>
        <div className="warm-channels">
          <div className="warm-chat">
            <div className="warm-chat-top"><WhatsAppMark size={18} /> WhatsApp</div>
            <div className="warm-bubble warm-bubble-me">audit zavorik.ai</div>
            <div className="warm-typing" aria-hidden="true"><i /><i /><i /></div>
            <div className="warm-bubble warm-bubble-reply">
              Score 79/100. LCP is 4.2s - that’s the one to fix first.
              <span className="warm-file"><Paperclip size={12} aria-hidden="true" /> seo-audit.pdf</span>
            </div>
            <p>Ask from a taxi. The report arrives as a file you can open.</p>
          </div>
          <div className="warm-chat">
            <div className="warm-chat-top"><SlackMark size={18} /> #growth</div>
            <div className="warm-bubble warm-bubble-app">
              <strong>Alex</strong> Casey wants to send 250 cold emails - that’s above your
              100 limit, so it’s stopped here.
              <span className="warm-approve"><b>Approve</b><b>Reject</b></span>
            </div>
            <p>Work lands in the channel. Sign-off is two buttons.</p>
          </div>
          <div className="warm-chat">
            <div className="warm-chat-top"><GmailMark size={18} /> Inbox · Mon 08:00</div>
            <div className="warm-bubble warm-bubble-app">
              <strong>Weekly review</strong> Organic clicks are up, and 12 new leads reached
              the pipeline. One goal is off pace - details inside.
            </div>
            <p>The weekly review, waiting before you are.</p>
          </div>
        </div>
      </section>

      {/* ── PROACTIVE ── */}
      <section className="warm-split warm-section warm-section-tight warm-container">
        <div>
          <span className="warm-eyebrow">PROACTIVE</span>
          <h2>
            A team that
            <br />
            <em>doesn’t wait to be asked.</em>
          </h2>
          <p className="warm-lede">
            Every morning, before you open your laptop, Alex reviews the company - deadlines
            coming up, goals slipping, follow-ups you promised. He handles what’s safe,
            drafts what you’d have to write, and sends you the rest.
          </p>
          <div className="warm-reports">
            <span>Reports this week - you asked for none of them</span>
            {REPORTS.map(([name, where], i) => (
              <div key={name} style={beat(i)}>
                <FileText size={14} aria-hidden="true" />
                <strong>{name}</strong>
                <small>{where}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="warm-checkin" aria-label="Example of a morning check-in from Alex">
          <div className="warm-checkin-top">
            <Image src={avatarUrl('alex')} alt="" width={40} height={40} />
            <div>
              <strong>Morning check-in</strong>
              <span>Alex · 9:04 AM · nobody asked</span>
            </div>
            <span className="warm-tag">Example</span>
          </div>
          {CHECK_IN.map((row, i) => (
            <div className="warm-checkin-row" key={row.label} style={beat(i)}>
              <span className={`warm-chip warm-chip-${row.tone}`}>{row.label}</span>
              <p>{row.body}</p>
            </div>
          ))}
          <div className="warm-checkin-foot">No prompt. No dashboard to check. It came to you.</div>
        </div>
      </section>

      {/* ── AI + HUMAN ── */}
      <section className="warm-section warm-container">
        <div className="warm-section-head warm-section-head-center">
          <div>
            <span className="warm-eyebrow">PEOPLE + SPECIALISTS</span>
            <h2>
              Your team, <em>minus the busywork.</em>
            </h2>
            <p className="warm-lede">
              Your specialists don’t replace your people - they amplify them. Your people set
              direction and make the calls; the specialists carry the volume, speed and consistency.
            </p>
          </div>
        </div>
        <div className="warm-collab">
          <div className="warm-collab-side">
            <span className="warm-collab-label">Your human team</span>
            {HUMAN_SIDE.map(([slug, t, s]) => (
              <div key={t}>
                <Image src={avatarUrl(slug)} alt="" width={40} height={40} />
                <div><strong>{t}</strong><span>{s}</span></div>
              </div>
            ))}
          </div>
          <div className="warm-collab-core" aria-hidden="true">
            <span className="warm-collab-ring" />
            <span className="warm-collab-ring warm-collab-ring-2" />
            <span className="warm-collab-dot"><ZavorikMark size={44} /></span>
          </div>
          <div className="warm-collab-side">
            <span className="warm-collab-label">Your specialists</span>
            {AI_SIDE.map(([slug, t, s]) => (
              <div key={t}>
                <Image src={avatarUrl(slug)} alt="" width={40} height={40} />
                <div><strong>{t}</strong><span>{s}</span></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── THE DIFFERENCE ── */}
      <section className="warm-split warm-section warm-section-tight warm-container">
        <div>
          <span className="warm-eyebrow">THE DIFFERENCE</span>
          <h2>
            Agents do tasks.
            <br />
            <em>Employees own work.</em>
          </h2>
          <p className="warm-lede">
            An agent answers a prompt. An employee shows up every day, knows your
            business, uses your tools, and delivers - without being asked twice.
          </p>
        </div>
        <table className="warm-compare">
          <caption className="sr-only">Chatbots compared with Zavorik</caption>
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">Feature</span></th>
              <th scope="col">Chatbots</th>
              <th scope="col">Zavorik</th>
            </tr>
          </thead>
          <tbody>
            {COMPARE.map(([feature, bot, us]) => (
              <tr key={feature}>
                <th scope="row">{feature}</th>
                <td>{bot}</td>
                <td><Check size={14} aria-hidden="true" /> {us}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* ── FAQ ── */}
      <section className="warm-faq warm-section warm-container">
        <div>
          <span className="warm-eyebrow">QUESTIONS</span>
          <h2>
            The things people
            <br />
            <em>ask first.</em>
          </h2>
          <a className="warm-text-link" href="mailto:info@zavorik.com">
            Ask us anything <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
        <div className="warm-faq-list">
          {FAQS.map((faq, i) => (
            <details key={faq.q} open={i === 0}>
              <summary>
                {faq.q}
                <Plus size={18} aria-hidden="true" />
              </summary>
              <p>{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="warm-final warm-container">
        <span className="warm-eyebrow">YOUR TEAM STARTS TODAY</span>
        <h2>
          Hire your first
          <br />
          <em>department today.</em>
        </h2>
        <p>Free during early access. No credit card. Live in under 5 minutes.</p>
        <div className="warm-actions">
          <Link className="warm-button" href={ROUTES.SIGNUP}>
            Start for free <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
          <Link className="warm-text-link" href={MARKETING_ROUTES.demo}>
            Book a demo <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  )
}
