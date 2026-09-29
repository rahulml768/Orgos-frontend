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
  CalendarClock,
  ListTodo,
  BellRing,
  Handshake,
  Inbox,
  NotebookPen,
} from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { MARKETING_ROUTES } from '@/lib/site'
import { GmailMark, SlackMark, WhatsAppMark } from '@/components/brand/logos'
import { ZavorikMark } from '@/components/brand/ZavorikMark'
import { ALL_ROSTERS, avatarUrl } from './agentRoster'
import { FAQS } from './faqData'
import { PlanCard } from './PlanCard'
import { ReplayLoop } from './ReplayLoop'
import { HeroTaskBox } from './HeroTaskBox'
import { FEATURED_INTEGRATIONS, INTEGRATIONS } from './integrationsData'

// Stagger index for the CSS animations - each step of a flow starts `--i` beats later.
const beat = (i: number) => ({ '--i': i }) as CSSProperties


// The signature moment: one instruction becomes an organisation's work and comes back as
// a result - in the order the product really runs it. Alex routes and remembers; the
// department directors make the plan; their specialists do the work. A different job from
// the hero on purpose.
const WORKFLOW: { who: string; slugs: string[]; what: string; memory?: boolean }[] = [
  { who: 'You', slugs: ['human-founder'], what: '“Win back customers who went quiet.”' },
  { who: 'Alex', slugs: ['alex'], what: 'Recalls 34 accounts quiet for 60+ days, briefs the directors', memory: true },
  { who: 'Directors', slugs: ['taylor', 'sales-dana'], what: 'Taylor and Dana make the plan' },
  { who: 'Marketing', slugs: ['blake'], what: 'Blake writes a win-back email per segment' },
  { who: 'Sales', slugs: ['sales-jordan'], what: 'Jordan calls the top 10 accounts' },
  { who: 'Alex', slugs: ['alex'], what: 'Reports 9 replies, 3 renewals - and saves it to memory' },
]

// Alex as the founder's chief of staff: the work that eats a founder's own week, not only
// the company's. Every card is a tool Alex has today (see app/agents/ceo/tools.py) and the
// example is the shape of what it does - illustrative, never a customer's data. A card is
// added here only once its tool has been seen working end to end.
const CHIEF_OF_STAFF = [
  { icon: CalendarClock, title: 'Meetings, arranged',
    ask: '“Find 30 minutes with Priya next week.”',
    does: 'Emails her three times you are actually free, reads her reply and books it. If she asks for later, he asks what works.' },
  { icon: ListTodo, title: 'Your day, planned',
    ask: '“Plan my Tuesday.”',
    does: 'Builds the day from your open tasks, deadlines and calendar - and blocks focus time so it stays yours.' },
  { icon: BellRing, title: 'Nothing slips',
    ask: '“Remind me to call the bank Friday at 5.”',
    does: 'Reminders that repeat and snooze, and watches on the web - “tell me when they publish pricing”.' },
  { icon: Handshake, title: 'Promises you made',
    ask: '“I’ll send the deck by Friday.”',
    does: 'Spots it in the mail you send, gets the right people to make it, and reminds you the day before.' },
  { icon: Inbox, title: 'Inbox, handled',
    ask: 'Who is waiting on you?',
    does: 'Surfaces the people waiting on a reply and drafts it in your voice for your OK. Newsletters and job alerts stay out of the way.' },
  { icon: NotebookPen, title: 'Every meeting, prepared',
    ask: 'Before your 3pm with Northwind',
    does: 'A brief on who they are and what is still open - and afterwards, the follow-ups captured so nothing is lost.' },
] as const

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
    <div className="zx-screen" aria-label={`Illustrative screen: ${scene.brief}`}>
      <div className="zx-chrome" aria-hidden="true">
        <i /><i /><i />
        <span>app.zavorik.com</span>
      </div>
      <div className="zx-app">
        <aside className="zx-side" aria-hidden="true">
          <div className="zx-side-brand"><ZavorikMark size={20} /> Zavorik</div>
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
          <span className="warm-eyebrow">THE AI ORGANIZATION OS</span>
          <h1>
            You set the direction.
            <br />
            <em>Your organization delivers.</em>
          </h1>
          <p>
            AI employees who plan, produce and report back - organized into departments,
            coordinated by Alex, with your sign-off on anything that matters.
          </p>
          <HeroTaskBox />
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
          <div className="is-us"><span>Zavorik</span><strong>runs an organization.</strong></div>
        </div>
      </section>

      {/* ── SIGNATURE: one instruction, the whole organization, one result ── */}
      <section className="zx-workflow warm-container">
        <div className="zx-head">
          <span className="warm-eyebrow">HOW WORK FLOWS</span>
          <h2>One instruction. <em>A whole organization moves.</em></h2>
          <p className="zx-head-sub">And it remembers. Every decision, customer and result goes into your organization&apos;s memory, so the next piece of work starts smarter than the last.</p>
        </div>
        <ol className="zx-flow">
          {WORKFLOW.map((s, i) => (
            <li key={`${s.who}-${i}`} style={beat(i)} className={s.memory ? 'is-memory' : undefined}>
              <div className="zx-flow-faces">
                {s.slugs.map((slug) => (
                  <Image key={slug} src={avatarUrl(slug)} alt="" width={52} height={52} />
                ))}
                {s.memory && <span className="zx-flow-brain" title="Organization memory"><Brain size={13} aria-hidden="true" /></span>}
              </div>
              <strong>{s.who}</strong>
              <span>{s.what}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* ── CHIEF OF STAFF: Alex takes the founder's own work, not just the team's ── */}
      <section className="zx-cos warm-container">
        <div className="zx-head">
          <span className="warm-eyebrow">ALEX · YOUR CHIEF OF STAFF</span>
          <h2>Not just an assistant. <em>He takes the founder’s job off your plate.</em></h2>
          <p className="zx-head-sub">
            Alex runs your team - and your day. The meetings, follow-ups, promises and inbox
            that fill a founder’s week get done before you think of them, and nothing reaches
            anyone outside your company without your say.
          </p>
        </div>
        <ul className="zx-cos-grid">
          {CHIEF_OF_STAFF.map(({ icon: Icon, title, ask, does }, i) => (
            <li key={title} className="zx-cos-card" style={beat(i)}>
              <span className="zx-cos-icon"><Icon size={18} aria-hidden="true" /></span>
              <strong>{title}</strong>
              <em>{ask}</em>
              <p>{does}</p>
            </li>
          ))}
        </ul>
        <Link className="warm-text-link zx-center-link" href={ROUTES.SIGNUP}>
          Hand Alex your week <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </section>

      {/* ── INSIDE A PLAN: Alex routes, the director plans ── */}
      <section className="zx-alex warm-container">
        <div className="zx-alex-copy">
          <span className="warm-eyebrow">INSIDE A PLAN</span>
          <h2>Directors don&apos;t just assign. <em>They plan.</em></h2>
          <p>
            Alex routes your brief to the right director - and the director breaks it into a
            real plan, the way a head of department would.
          </p>
          <ul className="zx-points">
            <li><Check size={16} aria-hidden="true" /> One owner for every task; what can run at once, does</li>
            <li><Check size={16} aria-hidden="true" /> Decisions every specialist shares, so the pieces match</li>
            <li><Check size={16} aria-hidden="true" /> What no one can do is flagged, never faked</li>
          </ul>
        </div>
        <PlanCard />
      </section>

      {/* ── WHATSAPP + EMAIL: Alex where you already are ── */}
      <section className="zx-split zx-anywhere warm-container">
        <div>
          <span className="warm-eyebrow">WHATSAPP &amp; EMAIL</span>
          <h2>Run your organization from WhatsApp. <em>Get results in your inbox.</em></h2>
          <p>
            You don&apos;t have to open an app to run your company. Message it from your phone -
            the right department picks it up, and the work comes back where you asked.
          </p>
          <ul className="zx-points">
            <li><WhatsAppMark size={18} /> Ask from WhatsApp - reports come back as files you can open</li>
            <li><GmailMark size={18} /> Your weekly review lands in your inbox before Monday starts</li>
            <li><SlackMark size={18} /> Approvals reach you in Slack or WhatsApp, one tap to sign off</li>
          </ul>
        </div>
        <div className="zx-phone-wrap" aria-label="Example: briefing Alex on WhatsApp and the report arriving by email">
          <div className="zx-phone">
            <div className="zx-phone-top">
              <Image src={avatarUrl('alex')} alt="" width={30} height={30} />
              <div><strong>Alex</strong><span>Zavorik</span></div>
              <WhatsAppMark size={18} />
            </div>
            <div className="zx-phone-chat">
              <p className="me">How did last week&apos;s campaign do?</p>
              <p className="them">Marketing: traffic up 22%, 18 new leads. Sales is on it. Report attached.</p>
              <p className="them zx-file"><FileText size={14} aria-hidden="true" /> weekly-report.pdf</p>
              <p className="me">Great. Send the follow-ups.</p>
              <p className="them">Casey in Sales has them ready for your OK in Slack.</p>
            </div>
          </div>
          <div className="zx-mail">
            <div className="zx-mail-head"><GmailMark size={16} /> Inbox · Mon 8:00</div>
            <strong>Your weekly review</strong>
            <span>What got done, what&apos;s off pace, what needs you.</span>
          </div>
        </div>
      </section>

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
        <div className="zx-logo-grid">
          {FEATURED_INTEGRATIONS.map((w) => (
            <span key={w.name}>{w.mark}{w.name}</span>
          ))}
        </div>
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
          <h2>Nothing ships <em>without your sign-off.</em></h2>
          <p>
            You decide where the line is. Anything a customer would see - a campaign, an email,
            a post, a spend - stops and waits for you, in the app, in Slack or on WhatsApp.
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
