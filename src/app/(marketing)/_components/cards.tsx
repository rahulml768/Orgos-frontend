'use client'

/* Product surfaces shown as CARDS rather than screenshots.
 *
 * The site used to paste two 940px light-mode app screenshots into a dark page. They were
 * unreadable at any real viewport - at 820px they turned into a horizontally scrolling
 * box, so on a phone you dragged a picture sideways to read it - and the light chrome sat
 * on the dark page like a foreign object.
 *
 * A card shows the SAME information at whatever width it is given. It is not a picture of
 * the product; it is a piece of the product, in the site's own colours, that reflows. That
 * is the whole reason this file exists rather than a better screenshot.
 */

export const ACCENTS = {
  purple: '#8B5CF6',
  green: '#22C55E',
  blue: '#3B82F6',
  amber: '#F59E0B',
  pink: '#EC4899',
} as const

type Accent = (typeof ACCENTS)[keyof typeof ACCENTS]

/** The shared shell. One place decides what a card on this site looks like. */
export function Card({ children, accent, className = '', span }: {
  children: React.ReactNode
  accent?: Accent
  className?: string
  /** Columns to occupy in the bento grid. Uniform cards are what made the page feel flat. */
  span?: number
}) {
  return (
    <div
      className={`mk-card ${className}`}
      style={{
        ...(accent ? { ['--accent' as string]: accent } : {}),
        ...(span ? { ['--span' as string]: span } : {}),
      }}
    >
      {children}
    </div>
  )
}

export function CardHead({ label, accent, right }: {
  label: string; accent?: Accent; right?: React.ReactNode
}) {
  return (
    <div className="mk-card__head">
      <span className="mk-card__label" style={accent ? { color: accent } : undefined}>{label}</span>
      {right}
    </div>
  )
}

function LiveDot({ color = ACCENTS.green }: { color?: string }) {
  return (
    <span className="mk-dot" aria-hidden="true">
      <span className="mk-dot__ping" style={{ background: color }} />
      <span className="mk-dot__core" style={{ background: color }} />
    </span>
  )
}

/* ── The company, at company scale ────────────────────────────────────────────
   These deliberately do NOT star Alex. The page already introduces him twice - the
   "Meet Alex" band shows a brief flowing to specialists, and the proactive section
   shows the check-in he sends unasked. Repeating that here made the product look
   like one assistant with a nice UI, when the thing being sold is an ORGANISATION:
   departments that hand work to each other and report back without being asked. */

//: The five departments, with the codes and colours the rest of the site already uses.
//: `soon` is carried here too, not only on the departments page. These cards demonstrate
//: work flowing between departments, and three of the five do not exist yet - showing
//: them doing things is exactly the claim the product must not make.
const DEPARTMENTS = [
  { code: 'MK', name: 'Marketing', accent: ACCENTS.pink, doing: 'Q3 calendar published · SEO audit running', n: 14 },
  { code: 'HR', name: 'HR & People', accent: ACCENTS.amber, doing: '2 roles open · 6 interviews scheduled', n: 2 },
  { code: 'SL', name: 'Sales', accent: ACCENTS.green, doing: 'Prospecting, outreach and pipeline', soon: true },
  { code: 'SP', name: 'Support', accent: ACCENTS.blue, doing: 'Tickets, escalations and NPS', soon: true },
  { code: 'FN', name: 'Finance', accent: ACCENTS.purple, doing: 'Forecasts, invoices and weekly P&L', soon: true },
]

export function DepartmentsCard() {
  return (
    <Card span={2} accent={ACCENTS.blue}>
      <CardHead label="Your departments" accent={ACCENTS.blue} right={<LiveDot />} />
      <ul className="mk-depts">
        {DEPARTMENTS.map(d => (
          <li key={d.code} style={{ ['--accent' as string]: d.accent }}>
            <span className="mk-depts__code">{d.code}</span>
            <span className="mk-depts__body">
              <strong>{d.name}</strong>
              <em>{d.doing}</em>
            </span>
            {d.soon
              ? <span className="mk-soon">Soon</span>
              : <span className="mk-depts__n">{d.n}</span>}
          </li>
        ))}
      </ul>
    </Card>
  )
}

/* ── The product itself, as it appears in the chat ────────────────────────────
   A list of departments describes delegation; this shows it. It is the same strip
   the app renders in the thread when Alex routes a brief - the round trip of who
   picked it up, who is on it now, and what is still waiting - so a visitor sees the
   real screen rather than an illustration of one.

   Redrawn in the site's colours rather than the app's white, because a white panel
   dropped into this page reads as a screenshot pasted in, which is the thing this
   whole section was built to get away from. */

type Phase = 'done' | 'active' | 'waiting'

const RUN: { slug: string; name: string; caption: string; phase: Phase; meta?: string }[] = [
  { slug: 'alex', name: 'Alex', caption: 'routed it', phase: 'done', meta: '0.9s' },
  { slug: 'blake', name: 'Blake', caption: '12 posts written', phase: 'done', meta: '48s' },
  { slug: 'reese', name: 'Reese', caption: 'auditing SEO', phase: 'active', meta: '8.2s' },
  { slug: 'hr-harper', name: 'Harper', caption: 'screening 6', phase: 'waiting' },
]

function StepDot({ phase }: { phase: Phase }) {
  if (phase === 'done') {
    return (
      <span className="mk-run__dot mk-run__dot--done">
        <svg width="9" height="9" viewBox="0 0 10 10" fill="none" aria-hidden="true">
          <path d="M1.5 5l2 2 5-5" stroke="#0C0C0F" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    )
  }
  if (phase === 'active') return <span className="mk-run__dot mk-run__dot--active" />
  return <span className="mk-run__dot mk-run__dot--waiting" />
}

export function ChatRunCard() {
  const done = RUN.filter(r => r.phase === 'done').length
  return (
    <Card span={2} accent={ACCENTS.purple}>
      <CardHead label="In your chat" accent={ACCENTS.purple} />

      <div className="mk-run__said">Run the Q3 campaign and fill the two open roles.</div>

      <div className="mk-run__panel">
        <div className="mk-run__panelhead">
          <span>Your team is on it</span>
          <span>{done}/{RUN.length} done</span>
        </div>
        <ol className="mk-run__steps">
          {RUN.map((r, i) => (
            <Fragment key={r.slug}>
              {i > 0 && (
                <li className={`mk-run__arrow${r.phase === 'waiting' ? '' : ' is-lit'}`} aria-hidden="true">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M4 2.5L7.5 6 4 9.5" stroke="currentColor" strokeWidth="1.5"
                          strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </li>
              )}
              <li className={`mk-run__step is-${r.phase}`}>
                <span className="mk-run__face">
                  {/* eslint-disable-next-line @next/next/no-img-element -- fixed 38px avatar */}
                  <img src={avatarUrl(r.slug)} alt="" width={38} height={38} />
                  <StepDot phase={r.phase} />
                </span>
                <strong>{r.name}</strong>
                <em>{r.caption}</em>
                {r.meta && <span className="mk-run__meta">{r.meta}</span>}
              </li>
            </Fragment>
          ))}
        </ol>
      </div>
    </Card>
  )
}

/* ── The thing an org chart is actually for ───────────────────────────────────── */

// One piece of work crossing three departments. This is the claim the site was making
// in prose - "Marketing hands leads to Sales" - and never showing.
const HANDOFF = [
  { code: 'MK', dept: 'Marketing', accent: ACCENTS.pink, did: 'Campaign published. 48 people filled the form.' },
  { code: 'HR', dept: 'HR & People', accent: ACCENTS.amber, did: 'Two of them applied for the open role. Screened, scheduled.' },
  { code: 'SL', dept: 'Sales', accent: ACCENTS.green, did: 'Picks them up, enriches them, books the demos.', soon: true },
  { code: 'FN', dept: 'Finance', accent: ACCENTS.purple, did: 'Logs the pipeline against the quarter’s forecast.', soon: true },
]

export function HandoffCard() {
  return (
    <Card span={2} accent={ACCENTS.green}>
      <CardHead
        label="Cross-department"
        accent={ACCENTS.green}
        right={<span className="mk-card__meta">nobody coordinated this</span>}
      />
      <ol className="mk-handoff">
        {HANDOFF.map(h => (
          <li key={h.code} style={{ ['--accent' as string]: h.accent }}>
            <span className="mk-handoff__code">{h.code}</span>
            <span className="mk-handoff__body">
              <strong>
                {h.dept}
                {h.soon && <span className="mk-soon">Soon</span>}
              </strong>
              <em>{h.did}</em>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  )
}

/* ── Reports, which is how a founder finds out any of this happened ───────────── */

const REPORTS = [
  { name: 'SEO audit', dept: 'Marketing', accent: ACCENTS.pink, file: 'seo-audit.html', to: 'WhatsApp' },
  { name: 'Team roster', dept: 'HR & People', accent: ACCENTS.amber, file: 'roster.xlsx', to: 'Email' },
  { name: 'Search performance', dept: 'Marketing', accent: ACCENTS.pink, file: 'search-w32.csv', to: 'Slack + email' },
  { name: 'Hiring pipeline', dept: 'HR & People', accent: ACCENTS.amber, file: 'pipeline.xlsx', to: 'Email' },
]

export function ReportsCard() {
  return (
    <Card span={3} accent={ACCENTS.purple}>
      <CardHead
        label="Reports this week"
        accent={ACCENTS.purple}
        right={<span className="mk-card__meta">you asked for none of them</span>}
      />
      <ul className="mk-reports">
        {REPORTS.map(r => (
          <li key={r.name} style={{ ['--accent' as string]: r.accent }}>
            <span className="mk-reports__name">{r.name}</span>
            <span className="mk-reports__dept">{r.dept}</span>
            <span className="mk-file">
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M8 1.5H3.5v11h7V4L8 1.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                <path d="M8 1.5V4h2.5" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
              </svg>
              {r.file}
            </span>
            <span className="mk-reports__to">{r.to}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

/* ── The sign-off, which is where "you stay in control" actually lives ─────────── */

export function ApprovalCard() {
  return (
    <Card accent={ACCENTS.amber}>
      <CardHead label="Waiting on you" accent={ACCENTS.amber} />
      <p className="mk-approval__what">Casey wants to send 250 cold emails.</p>
      <p className="mk-approval__why">Above your 100-email limit, so it stops here.</p>
      <div className="mk-approval__actions">
        <span className="mk-btn mk-btn--solid">Approve</span>
        <span className="mk-btn">Review</span>
      </div>
    </Card>
  )
}

import { Fragment } from 'react'

import { avatarUrl } from './agentRoster'
import { GmailMark, SlackMark, WhatsAppMark } from '@/components/brand/logos'

/* ── Where the work reaches you ──────────────────────────────────────────────────
   These are drawn as the actual apps - WhatsApp's wallpaper and green bubbles,
   Slack's channel header, Gmail's subject line - rather than as three identical
   chat cards with different labels on top.

   The reason is recognition, not decoration. A visitor scanning the page has to
   understand "this works inside the thing I already use" without reading a word,
   and a generic bubble in the site's own colours says the opposite: that this is
   another inbox to check. */

function Ticks() {
  return (
    <svg width="15" height="10" viewBox="0 0 16 11" fill="none" aria-hidden="true">
      <path d="M1 6l3 3 5.5-6.5M6.5 6l3 3L15 2.5" stroke="#53BDEB" strokeWidth="1.4"
            strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function FileChip({ name, size, tone }: { name: string; size: string; tone: string }) {
  return (
    <span className="mk-doc">
      <span className="mk-doc__icon" style={{ background: tone }}>
        <svg width="11" height="11" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path d="M8 1.5H3.5v11h7V4L8 1.5z" stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M8 1.5V4h2.5" stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="mk-doc__body">
        <strong>{name}</strong>
        <em>{size}</em>
      </span>
    </span>
  )
}

function WhatsAppCard() {
  return (
    <div className="mk-app mk-app--wa">
      <div className="mk-app__bar">
        <span className="mk-app__avatar">A</span>
        <span className="mk-app__title">
          <strong>Alex</strong>
          <em>online</em>
        </span>
      </div>
      <div className="mk-wa__thread">
        <div className="mk-wa__msg mk-wa__msg--out">
          audit zavorik.ai
          <span className="mk-wa__meta">11:04 <Ticks /></span>
        </div>
        <div className="mk-wa__msg">
          Score 79/100. LCP is 4.2s - that&apos;s the one to fix first.
          <span className="mk-wa__meta">11:06</span>
        </div>
        <div className="mk-wa__msg mk-wa__msg--doc">
          <FileChip name="seo-audit.html" size="HTML · 84 kB" tone="#7F3E3E" />
          <span className="mk-wa__meta">11:06</span>
        </div>
      </div>
    </div>
  )
}

function SlackCard() {
  return (
    <div className="mk-app mk-app--slack">
      <div className="mk-app__bar">
        <span className="mk-slack__hash">#</span>
        <span className="mk-app__title">
          <strong>marketing</strong>
          <em>12 members</em>
        </span>
      </div>
      <div className="mk-slack__body">
        <div className="mk-slack__msg">
          <span className="mk-slack__avatar">A</span>
          <div>
            <p className="mk-slack__who">
              Alex <span className="mk-slack__app">APP</span>
              <span className="mk-slack__time">9:04 AM</span>
            </p>
            <p className="mk-slack__text">
              Casey wants to send 250 cold emails - that&apos;s above your 100 limit,
              so it&apos;s stopped here.
            </p>
            <div className="mk-slack__actions">
              <span className="mk-slack__btn mk-slack__btn--go">Approve</span>
              <span className="mk-slack__btn">Reject</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function EmailCard() {
  return (
    <div className="mk-app mk-app--mail">
      <div className="mk-mail__subject">Weekly review · 3 new hires</div>
      <div className="mk-mail__from">
        <span className="mk-mail__avatar">A</span>
        <span className="mk-app__title">
          <strong>Alex · Zavorik AI</strong>
          <em>to me</em>
        </span>
        <span className="mk-mail__time">Mon 08:00</span>
      </div>
      <p className="mk-mail__body">
        Three people joined this week - they&apos;re highlighted in the sheet. Sales is
        18% behind pace; everything else is on track.
      </p>
      <FileChip name="team-roster.xlsx" size="Sheet · 42 kB" tone="#1D6F42" />
    </div>
  )
}

const CHANNEL_NOTES = [
  { id: 'wa', name: 'WhatsApp', mark: <WhatsAppMark size={16} />, node: <WhatsAppCard />,
    line: 'Ask from a taxi. The report arrives as a file you can open.' },
  { id: 'slack', name: 'Slack', mark: <SlackMark size={16} />, node: <SlackCard />,
    line: 'Work lands in the channel, and sign-off is two buttons.' },
  { id: 'mail', name: 'Email', mark: <GmailMark size={16} />, node: <EmailCard />,
    line: 'The weekly review, with the roster attached.' },
]

/**
 * The three apps as a loose stack rather than a row of three equal columns.
 *
 * In a row they read as a comparison table - pick one - when the point is the opposite:
 * these are one conversation happening in three places at once. Overlapping them at
 * different heights says "all of these, together" in a way three tidy columns cannot.
 *
 * The overlap is desktop-only. Below 900px they unstack into a plain column, because
 * cards that overlap on a narrow screen just cover each other up.
 */
export function ChannelCards() {
  return (
    <div className="mk-stack">
      {CHANNEL_NOTES.map((c, i) => (
        <div key={c.id} className={`mk-stack__item mk-stack__item--${i + 1}`}>
          {/* Named above the card. Drawn in each app's own dark theme they are
              recognisable side by side, but a visitor meeting one of them alone -
              scrolling past on a phone, where they unstack - should not have to work
              out which app they are looking at. */}
          <p className="mk-stack__name">{c.mark}{c.name}</p>
          {c.node}
          <p className="mk-channel__line">{c.line}</p>
        </div>
      ))}
    </div>
  )
}
