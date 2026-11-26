import type { CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowUpRight,
  ArrowRight,
  Brain,
  Check,
  FileText,
  Search,
  Plus,
  Lock,
  ShieldCheck,
  History,
  Download,
} from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { MARKETING_ROUTES, SITE } from '@/lib/site'
import { GmailMark, SlackMark, WhatsAppMark } from '@/components/brand/logos'
import { AgentraMark } from '@/components/brand/AgentraMark'
import { ALL_ROSTERS, avatarUrl } from './agentRoster'
import { FAQS } from './faqData'
import { AppMarquee, ChatbotCompare } from './Showcase'
import { ReplayLoop } from './ReplayLoop'
import { MindList } from './MindList'
import { WeekGrid } from './WeekGrid'
import { HeroWebsiteBox } from './HeroWebsiteBox'
import { HowItWorks } from './HowItWorks'
import { ConnectorBand } from './ConnectorBand'
import { INTEGRATIONS } from './integrationsData'
import { UseCaseCard } from './UseCaseCard'
import { USE_CASES, USE_CASES_PAGE_LIVE } from './useCasesData'

// Stagger index for the CSS animations - each step of a flow starts `--i` beats later.
const beat = (i: number) => ({ '--i': i }) as CSSProperties


// Illustrative, and labelled as such - the real check-in is built from a customer's own
// data, none of which belongs on a public page.
const CHECK_IN = [
  { label: 'Marketing', tone: 'accent', body: 'Launch page goes live in 6 days - the copy is still in review.' },
  { label: 'Sales', tone: 'pop', body: 'Pipeline is running behind this month’s goal - 3 deals stalled.' },
  { label: 'Research', tone: 'mint', body: 'A competitor cut prices yesterday - summary saved to your Documents.' },
] as const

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

/** Kept for the product page, which still shows the brief-to-team preview. */
export function TeamPreview() {
  return (
    <div className="warm-preview" aria-label="Example of Alex coordinating your team">
      <div className="warm-preview-top">
        <span>
          <span className="warm-dot" /> Your workspace
        </span>
        <span>Illustrative preview</span>
      </div>
      <div className="warm-preview-alex">
        <Image className="warm-portrait" src={avatarUrl('alex')} alt="Alex, your chief of staff" width={76} height={76} priority />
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
          <Image className="warm-portrait" src={avatarUrl('reese')} alt="" width={84} height={84} />
          <strong>Reese</strong>
          <span>SEO Specialist</span>
          <div><Search size={13} aria-hidden="true" /> Research the opportunity</div>
        </div>
        <div className="warm-mini-agent" style={beat(1)}>
          <Image className="warm-portrait" src={avatarUrl('blake')} alt="" width={84} height={84} />
          <strong>Blake</strong>
          <span>Content Writer</span>
          <div><FileText size={13} aria-hidden="true" /> Shape the story</div>
        </div>
      </div>
      <div className="warm-review">
        <span className="warm-review-icon"><Check size={15} aria-hidden="true" /></span>
        <div>
          <strong>Ready for your review</strong>
          <span>You have the final say.</span>
        </div>
        <ArrowRight size={18} aria-hidden="true" />
      </div>
    </div>
  )
}

// Who Alex handed each part of the brief to - the delegation, with faces, so "three
// teams are working" is something you can see, not take on trust.
const PLAN_LABEL = { done: 'Done', running: 'Running', waiting: 'Needs you' } as const
// The hero rotates through a few real jobs so a returning eye sees something new each
// time - different brief, different people, different numbers. Only live departments
// (Marketing, incl. its research analyst, and Sales). Illustrative, in the shape the
// product reports results: a result, not a to-do.
type HeroRow = { dept: string; agents: string[]; task: string; meta: string; state: keyof typeof PLAN_LABEL; handoff?: string }
type HeroScene = { brief: string; recall: string; rows: HeroRow[]; approval: string }
const HERO_SCENES: HeroScene[] = [
  {
    brief: 'Launch our new product next week.',
    recall: 'your ICP · last launch’s results · brand voice',
    rows: [
      { dept: 'Research', agents: ['taylor', 'morgan'], task: '6 competitors mapped', meta: '4m', state: 'done' },
      { dept: 'Marketing', agents: ['taylor', 'blake', 'reese'], task: '12 launch posts written', meta: '48s', state: 'done', handoff: '48 sign-ups handed to Sales' },
      { dept: 'Sales', agents: ['sales-dana', 'sales-jordan', 'sales-casey'], task: '48 leads enriched', meta: '', state: 'waiting' },
    ],
    approval: 'Casey wants to email 250 prospects.',
  },
  {
    brief: 'Get me 20 qualified leads this week.',
    recall: 'your best customers · past objections · pricing',
    rows: [
      { dept: 'Research', agents: ['morgan'], task: 'Top 3 industries identified', meta: '3m', state: 'done' },
      { dept: 'Sales', agents: ['sales-dana', 'sales-jordan', 'sales-sam'], task: '20 qualified leads found', meta: '6m', state: 'done', handoff: '20 leads handed to outreach' },
      { dept: 'Sales', agents: ['sales-casey'], task: 'Emails drafted for all 20', meta: '', state: 'waiting' },
    ],
    approval: 'Casey wants to email 20 new leads.',
  },
  {
    brief: 'Why did our traffic drop last week?',
    recall: 'last month’s traffic · site changes · keywords',
    rows: [
      { dept: 'Analytics', agents: ['noa'], task: 'Found why traffic fell 18%', meta: '2m', state: 'done' },
      { dept: 'SEO', agents: ['reese'], task: '3 pages lost their rankings', meta: '5m', state: 'done', handoff: 'Fixes handed to Blake' },
      { dept: 'Content', agents: ['blake'], task: 'Copy fixed on 3 pages', meta: '', state: 'waiting' },
    ],
    approval: 'Blake wants to publish 3 page updates.',
  },
  {
    brief: 'Prep me for Thursday’s board meeting.',
    recall: 'last board deck · Q3 goals · open risks',
    rows: [
      { dept: 'Marketing', agents: ['noa'], task: 'Q3 marketing numbers pulled', meta: '3m', state: 'done' },
      { dept: 'Sales', agents: ['sales-sam'], task: 'Pipeline forecast built', meta: '4m', state: 'done', handoff: 'Numbers handed to Taylor' },
      { dept: 'Marketing', agents: ['taylor'], task: 'Board summary drafted', meta: '', state: 'waiting' },
    ],
    approval: 'Taylor needs your review of the summary.',
  },
]

/**
 * The hero's one visual: the product itself, in a browser frame. Alex takes the brief,
 * delegates it across departments, holds the one thing that needs you, and reports back.
 * Illustrative content - the frame, sidebar and components are the real product's shape.
 */
export function ProductScreen({ scene = HERO_SCENES[0] }: { scene?: HeroScene }) {
  const live = ALL_ROSTERS.filter((r) => r.live)
  const teams = new Set(scene.rows.map((r) => r.dept)).size
  const reply = `On it - ${teams === 3 ? 'three teams are' : teams === 2 ? 'two teams are' : 'the team is'} working.`
  return (
    <div className="zx-screen" data-nosnippet aria-label={`Illustrative screen: ${scene.brief}`}>
      <div className="zx-chrome" aria-hidden="true">
        <i /><i /><i />
        <span>app.agentra.live</span>
      </div>
      <div className="zx-app">
        <aside className="zx-side" aria-hidden="true">
          <div className="zx-side-brand"><AgentraMark size={20} /> Agentra</div>
          <span className="is-active">
            <Image src={avatarUrl('alex')} alt="" width={20} height={20} /> Alex
          </span>
          {live.map((d) => <span key={d.dept}>{d.dept}</span>)}
          <span>Approvals <b className="zx-badge">1</b></span>
        </aside>
        <div className="zx-main">
          <div className="zx-msg zx-msg-me">{scene.brief}</div>
          <div className="zx-msg zx-msg-alex">
            <Image src={avatarUrl('alex')} alt="" width={30} height={30} />
            <div>
              <strong>Alex</strong>
              {/* Alex "types": dots first, then the reply writes itself out one character
                  per step. The text is in the DOM from the start, so it is still read. */}
              <p className="zx-reply">
                <span className="zx-reply-dots" aria-hidden="true"><i /><i /><i /></span>
                <span className="zx-reply-text" style={{ '--n': reply.length } as CSSProperties}>{reply}</span>
              </p>
            </div>
          </div>
          <div className="zx-recall">
            <Brain size={13} aria-hidden="true" />
            <span>Remembered</span> {scene.recall}
          </div>
          {/* Plays once: rows arrive, "Running" turns into a result, the handoff draws,
              then the one thing that needs you slides up. */}
          <ul className="zx-plan">
            {scene.rows.map((row, i) => (
              <li key={row.task} className={`is-${row.state}${row.handoff ? ' has-handoff' : ''}`} style={beat(i)}>
                <div className="zx-plan-faces">
                  {row.agents.map((slug) => (
                    <Image key={slug} src={avatarUrl(slug)} alt="" width={26} height={26} />
                  ))}
                </div>
                <div className="zx-plan-who">
                  <span>{row.dept}</span>
                  <p>{row.task}</p>
                </div>
                <em className="zx-st">
                  <span className="zx-st-run">Running</span>
                  <span className="zx-st-end">
                    {row.state === 'done' && <Check size={12} aria-hidden="true" />}
                    {row.state === 'done' && row.meta ? row.meta : PLAN_LABEL[row.state]}
                  </span>
                </em>
                {row.handoff && <div className="zx-handoff"><i aria-hidden="true" /> {row.handoff}</div>}
              </li>
            ))}
          </ul>
          <div className="zx-approval">
            <div>
              <strong>Approval needed</strong>
              <span>{scene.approval}</span>
            </div>
            <b>Approve</b>
          </div>
        </div>
      </div>
    </div>
  )
}

export function HomeClient() {
  return (
    <main id="main-content" className="warm-home">
      {/* ── HERO: one line of category, one promise, one visual ── */}
      <section className="zx-hero warm-container">
        <div className="zx-hero-copy">
          <span className="warm-eyebrow">Building is easy now. Getting customers is the hard part.</span>
          <h1>
            {SITE.hero.top}
            <br />
            <em>{SITE.hero.bottom}</em>
          </h1>
          <p>
            Marketing, sales and hiring, planned and run by AI employees and coordinated by Alex,
            who messages you first when something needs you. Emails, campaigns and spend wait
            for your approval.
          </p>
          <HeroWebsiteBox />
          <Link className="warm-text-link zx-hero-demo" href={MARKETING_ROUTES.demo}>
            See it in action <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <ReplayLoop slides={HERO_SCENES.map((sc) => <ProductScreen key={sc.brief} scene={sc} />)} />
      </section>

      {/* ── STATEMENT: the positioning, in type alone ── */}
      <section className="zx-statement warm-container">
        <h2>
          Don&apos;t build agents.
          <br />
          <em>Build organizations.</em>
        </h2>
        <div className="zx-ladder">
          <div><span>An assistant</span><strong>answers.</strong></div>
          <div><span>An agent</span><strong>performs a task.</strong></div>
          <div className="is-us"><span>Agentra</span><strong>runs an organization.</strong></div>
        </div>
      </section>

      {/* ── ALEX MESSAGES FIRST: WhatsApp, Slack and email, before you ask ── */}
      <section className="zx-split zx-anywhere warm-container">
        <div>
          <span className="warm-eyebrow">WHATSAPP, SLACK &amp; EMAIL</span>
          <h2>Alex messages you first. <em>You just answer.</em></h2>
          <p>
            No app to open and no dashboard to check. Each morning Alex looks across every
            department and tells you the three things that need you. Reply to answer, tap to
            approve, and the work carries on.
          </p>
          <ul className="zx-points">
            <li><WhatsAppMark size={18} /> Every morning: the three things that need you, before you ask</li>
            <li><SlackMark size={18} /> Approve, reject or edit in one tap, in WhatsApp or Slack</li>
            <li><GmailMark size={18} /> One email a morning, with the week&apos;s review on Fridays</li>
          </ul>
        </div>
        <div className="zx-phone-wrap" aria-label="Example: Alex messaging first on WhatsApp, and the morning email">
          <div className="zx-phone">
            <div className="zx-phone-top">
              <Image src={avatarUrl('alex')} alt="" width={30} height={30} />
              <div><strong>Alex</strong><span>Agentra</span></div>
              <WhatsAppMark size={18} />
            </div>
            <div className="zx-phone-chat">
              <p className="them">Morning. Three things need you today.</p>
              <p className="them">1. This week&apos;s LinkedIn posts<br />2. A lead asked about pricing<br />3. Connect Search Console for Reese</p>
              <p className="them zx-wa-card">
                Quinn&apos;s 5 LinkedIn posts for this week are ready.
                <span className="zx-wa-buttons"><b>Approve</b><b>Reject</b><b>Edit</b></span>
              </p>
              <p className="me">Approve</p>
              <p className="them">Approved. The first one goes out Tuesday at 9:00.</p>
            </div>
          </div>
          <div className="zx-mail">
            <div className="zx-mail-head"><GmailMark size={16} /> Inbox · Fri, morning</div>
            <strong>Morning briefing + weekly review</strong>
            <span>What needs you, what got done, and how the week went.</span>
          </div>
        </div>
      </section>

      {/* ── OFF YOUR MIND: the list you carry, handed to Alex, back done ── */}
      <MindList />

      {/* ── HOW IT WORKS: research, execution, publish - what the team delivers, not how
          it is arranged ── */}
      <HowItWorks />

      {/* ── EVERY DAY: one example week alone, and with the team ── */}
      <WeekGrid />

      {/* ── JOBS: concrete work, each one real, the full list one click away ── */}
      <section className="zx-jobs warm-container">
        <div className="zx-head">
          <span className="warm-eyebrow">USE CASES</span>
          <h2>Not a pile of features. <em>Jobs that come back done.</em></h2>
        </div>
        <div className="zx-jobs-grid">
          {USE_CASES.filter((j) => j.home).map((job) => <UseCaseCard key={job.title} job={job} />)}
        </div>
        {USE_CASES_PAGE_LIVE && (
          <Link className="warm-text-link zx-center-link" href={MARKETING_ROUTES.useCases}>
            See all {USE_CASES.length} jobs <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        )}
      </section>

      {/* ── BEFORE / AFTER: the benefit is not more agents - the founder stops coordinating ── */}
      <section className="zx-cos warm-container">
        <div className="zx-head">
          <span className="warm-eyebrow">WHAT ACTUALLY CHANGES</span>
          <h2>Not more AI agents. <em>You stop coordinating the work.</em></h2>
          <p className="zx-head-sub">
            Today you are the relay between every tool and every person. With Agentra you say
            what you want once - Alex and your organization do the rest, and you approve what
            leaves the company.
          </p>
        </div>
        <ChatbotCompare />
        <Link className="warm-text-link zx-center-link" href={ROUTES.SIGNUP}>
          Stop coordinating. Start approving <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </section>

      {/* ── CLAUDE + CHATGPT: the whole organization inside the assistant they already use ── */}
      <ConnectorBand />

      {/* ── DEPARTMENTS: stacking cards ── */}
      <section className="warm-section warm-container warm-stack-section">
        <div className="zx-head">
          <span className="warm-eyebrow">DEPARTMENTS</span>
          <h2>Hire an organization, <em>not a pile of bots.</em></h2>
        </div>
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
                  <Link className="warm-text-link" href={`${MARKETING_ROUTES.team}?department=${encodeURIComponent(card.dept)}`}>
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

      {/* ── INTEGRATIONS: eight logos, the rest one click away ── */}
      <section className="zx-integrations warm-container">
        <div className="zx-head zx-head-center">
          <h2>Works with the tools your company <em>already uses.</em></h2>
        </div>
        <AppMarquee />
        <Link className="warm-text-link zx-center-link" href={`${MARKETING_ROUTES.product}#integrations`}>
          View all {INTEGRATIONS.length} integrations <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </section>

      {/* ── PROACTIVE ── */}
      <section className="zx-split warm-container">
        <div>
          <span className="warm-eyebrow">PROACTIVE</span>
          <h2>It doesn&apos;t wait <em>to be asked.</em></h2>
          <p>
            Every morning every department checks its own numbers and deadlines - Marketing its
            traffic, Sales its pipeline - handles what&apos;s safe, and sends you one summary.
          </p>
        </div>
        <div className="warm-checkin" aria-label="Example of a morning check-in from Alex">
          <div className="warm-checkin-top">
            <Image src={avatarUrl('alex')} alt="" width={40} height={40} />
            <div>
              <strong>Morning check-in</strong>
              <span>Every department · 9:04 AM · nobody asked</span>
            </div>
            <span className="warm-tag">Example</span>
          </div>
          {CHECK_IN.map((row, i) => (
            <div className="warm-checkin-row" key={row.label} style={beat(i)}>
              <span className={`warm-chip warm-chip-${row.tone}`}>{row.label}</span>
              <p>{row.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── APPROVALS ── */}
      <section className="zx-split zx-split-rev warm-container">
        <div>
          <span className="warm-eyebrow">HUMAN APPROVALS</span>
          <h2>You set the rules. <em>Agentra works within them.</em></h2>
          <p>
            Campaigns, emails and spend wait for you, in the app, in Slack or on WhatsApp. A
            social post waits the first time on each channel; after that, only copy that passes
            review goes out on its own, unless you switch that off.
          </p>
          <p className="zx-promise-note">
            <strong>Even the promises you make.</strong>{' '}Write &ldquo;I&apos;ll send it by
            Friday&rdquo; in an email and Alex gets the right people to make it, reminds you the
            day before, and waits for your one-tap send.
          </p>
        </div>
        {/* The one approval nobody else raises: a promise the founder made in their own
            sent mail, made by the team and waiting only on "Send". Highlighted because it
            is the thing a founder has never seen software do for them. */}
        <div className="zx-approve-card is-promise" aria-label="Example: a promise from your sent mail, ready to send">
          <div className="zx-approve-head">
            <GmailMark size={16} /> From your sent mail
            <span className="zx-promise-chip">Promise kept</span>
          </div>
          <div className="zx-approve-body">
            <Image src={avatarUrl('alex')} alt="" width={34} height={34} />
            <div>
              <strong>Alex · Chief of Staff</strong>
              <blockquote className="zx-promise-quote">
                <span>You promised Rohan on Tuesday</span>
                &ldquo;I&apos;ll send you the Q3 pricing comparison by Friday.&rdquo;
              </blockquote>
              <p>Due tomorrow. It&apos;s made, and the email is drafted in your voice.</p>
              <div className="zx-promise-team">
                <span>
                  <Image src={avatarUrl('sales-sam')} alt="" width={22} height={22} />
                  Sam pulled the numbers
                </span>
                <span>
                  <Image src={avatarUrl('jordan')} alt="" width={22} height={22} />
                  Jordan designed the one-pager
                </span>
              </div>
              <div className="zx-approve-actions"><b>Send</b><b>Edit</b></div>
            </div>
          </div>
        </div>
      </section>

      {/* ── TRUST: one slim strip, only what the product actually does ── */}
      <section className="zx-trust warm-container" aria-label="Security and your data">
        <strong>Your data stays yours.</strong>
        <ul>
          <li><Lock size={16} aria-hidden="true" /> Never used to train any model</li>
          <li><ShieldCheck size={16} aria-hidden="true" /> Only the access you grant, per tool</li>
          <li><History size={16} aria-hidden="true" /> Every action logged, undoable where possible</li>
          <li><Download size={16} aria-hidden="true" /> Export or delete anytime</li>
        </ul>
      </section>

      {/* ── FAQ ── */}
      <section className="warm-faq warm-section warm-container">
        <div>
          <h2 className="zx-faq-title">Questions<span>?</span></h2>
          <p className="zx-faq-sub">The things people ask first.</p>
          <a className="warm-text-link" href="mailto:agentra69@gmail.com">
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
        <span className="warm-eyebrow">YOUR ORGANIZATION STARTS TODAY</span>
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
