import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Brain, Check, Clock, Lock, ShieldCheck } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { MARKETING_ROUTES } from '@/lib/site'
import { GmailMark, SlackMark, WhatsAppMark } from '@/components/brand/logos'
import { ALEX, ALL_ROSTERS, avatarUrl } from './agentRoster'
import { INTEGRATIONS } from './integrationsData'
import { teamSize } from './orgChart'

/*
 * The homepage makes the claims; this page shows the mechanics. Nothing here repeats a
 * homepage visual - it is the detail a buyer checks before they sign up: what to ask,
 * who does it, what is remembered, where the approval line sits, what runs on a schedule,
 * what each tool is used for, and what happens to their data.
 */

const SECTIONS = [
  ['ask', 'What to ask'],
  ['plan', 'How it’s organized'],
  ['memory', 'Memory'],
  ['approvals', 'Approval rules'],
  ['rhythm', 'Daily rhythm'],
  ['integrations', 'Integrations'],
  ['data', 'Your data'],
] as const

const BRIEFS: { dept: string; asks: string[] }[] = [
  { dept: 'Marketing', asks: ['Audit our site’s SEO and fix the top three issues', 'Plan next month’s content around our launch', 'Why did traffic drop last week?'] },
  { dept: 'Sales', asks: ['Find 50 companies that match our best customers', 'Draft follow-ups for every lead that went quiet', 'How is the pipeline tracking against this month’s goal?'] },
  { dept: 'Across teams', asks: ['Launch our new product next week', 'Get me ready for Thursday’s board meeting', 'What needs my attention today?'] },
]

const MEMORY_KINDS = [
  { kind: 'Decisions', body: 'What you approved, rejected or changed - and why. The team stops asking twice.' },
  { kind: 'Customers & people', body: 'Who they are, what they asked for, what was promised and how long they have been waiting.' },
  { kind: 'Results', body: 'What worked and what didn’t, pulled from your own tools - so the next plan starts from evidence.' },
  { kind: 'Brand & voice', body: 'How you sound, what you never say, which claims need proof.' },
]

// A made-up customer (a bakery), never Agentra: the site gets read by research agents -
// ours included, at onboarding - and an example stated about "our" pricing or plans was
// recorded as a real fact about Agentra. Keep examples about someone else's business.
const TIMELINE = [
  { when: 'Changed 12 Aug', text: 'Delivery radius moved from 5 km to 8 km.' },
  { when: 'Decided 3 Sep', text: 'New menu posts go out on Friday mornings.' },
  { when: 'Learned 18 Sep', text: 'Recipe reels bring 3× more orders than photo posts.' },
]

// The rules the product actually enforces - sales director and account executive
// approvals, guardrail_service spend caps and the first-post-per-channel gate.
const RULES: { action: string; rule: string; tone: 'auto' | 'ask' | 'earned' | 'block' }[] = [
  { action: 'Research, drafts, internal reports', rule: 'Runs on its own', tone: 'auto' },
  { action: 'Anything that reaches a real prospect', rule: 'Always waits for you', tone: 'ask' },
  { action: 'Discounts or non-standard terms', rule: 'Always waits for you', tone: 'ask' },
  { action: 'Ad spend', rule: 'Always waits for you - and never past your spend caps', tone: 'ask' },
  { action: 'Social posts', rule: 'First post on every new channel waits for you; after that, only copy that passes review', tone: 'earned' },
  { action: 'Unsourced claims or made-up proof', rule: 'Refused outright', tone: 'block' },
]
const RULE_LABEL = { auto: 'Automatic', ask: 'Needs you', earned: 'Earned', block: 'Never' } as const

const RHYTHM = [
  { time: 'Every morning', title: 'Company review', body: 'Deadlines, slipping goals and promised follow-ups - safe work gets done, the rest is drafted.' },
  { time: 'Before 9 AM', title: 'Your check-in', body: 'What happened overnight and the few things that need you, on WhatsApp or email.' },
  { time: 'All day', title: 'Approvals', body: 'Requests reach you where you are - one tap in Slack or WhatsApp.' },
  { time: 'Monday 8 AM', title: 'Weekly review', body: 'Results against goals, from your connected tools, in your inbox.' },
]

// What the team actually does with each tool - the part a logo wall never says.
const TOOL_USES: Record<string, string> = {
  Slack: 'Posts work to your channels, approvals with one-tap buttons',
  WhatsApp: 'Brief Alex from your phone, get reports back as files',
  Gmail: 'Reads the inbox for context, drafts replies you send',
  'Google Calendar': 'Books meetings and plans around your week',
  'Google Analytics': 'Pulls traffic and conversions into every report',
  'Search Console': 'Finds ranking drops and keyword opportunities',
  'Google Sheets': 'Reads and writes the sheets your team already keeps',
  'Google Ads': 'Plans and monitors campaigns within your budget',
  'Meta Ads': 'Plans and monitors campaigns within your budget',
  Mailchimp: 'Builds email campaigns for your approval',
  HubSpot: 'Keeps leads, deals and notes up to date',
  Salesforce: 'Keeps leads, deals and notes up to date',
  Pipedrive: 'Keeps leads, deals and notes up to date',
  'Zoho CRM': 'Keeps leads, deals and notes up to date',
  LinkedIn: 'Drafts and schedules posts for your approval',
  WordPress: 'Drafts pages and posts, publishes when you approve',
  Instagram: 'Drafts and schedules posts for your approval',
  TikTok: 'Drafts and schedules posts for your approval',
  X: 'Drafts and schedules posts for your approval',
}

export function ProductClient() {
  return (
    <main id="main-content" className="warm-home zx-product">
      <section className="zx-phero warm-container">
        <span className="warm-eyebrow">PRODUCT</span>
        <h1>Inside the AI Organization OS.</h1>
        <p>
          The detail behind the promise - what you can ask, who does the work, what your
          organization remembers, where it stops for you, and what happens to your data.
        </p>
        <nav className="zx-pnav" aria-label="On this page">
          {SECTIONS.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
      </section>

      {/* ── WHAT TO ASK ── */}
      <section id="ask" className="zx-block warm-container">
        <div className="zx-head">
          <span className="warm-eyebrow">WHAT TO ASK ALEX</span>
          <h2>Describe the outcome. <em>Alex works out the rest.</em></h2>
          <p className="zx-head-sub">No commands to learn. Write it the way you&apos;d brief a chief of staff - from wherever you are.</p>
        </div>
        <div className="zx-briefs">
          {BRIEFS.map((b) => (
            <div key={b.dept}>
              <h3>{b.dept}</h3>
              {b.asks.map((a) => <p key={a}>“{a}”</p>)}
            </div>
          ))}
        </div>
        <div className="zx-channels">
          <span><Image src={avatarUrl('alex')} alt="" width={20} height={20} /> In the app</span>
          <span><WhatsAppMark size={18} /> WhatsApp</span>
          <span><SlackMark size={18} /> Slack</span>
          <span><GmailMark size={18} /> Email</span>
        </div>
      </section>

      {/* ── HOW IT'S ORGANIZED ── */}
      <section id="plan" className="zx-block warm-container">
        <div className="zx-split-inner">
          <div>
            <span className="warm-eyebrow">HOW IT&apos;S ORGANIZED</span>
            <h2>Alex routes. <em>Directors plan. Specialists deliver.</em></h2>
            <p className="zx-head-sub">
              Like a real company: {ALEX.name}{' '}decides which departments a brief needs, each
              department&apos;s director breaks it into a plan, and every task goes to the
              specialist who owns that job.
            </p>
            <ul className="zx-points">
              <li><Check size={16} aria-hidden="true" /> A director for every department, with its own specialists</li>
              <li><Check size={16} aria-hidden="true" /> Work that crosses departments is handed over on its own</li>
              <li><Check size={16} aria-hidden="true" /> Only live departments take work - the rest are marked soon</li>
            </ul>
          </div>
          <div className="zx-tree" aria-label="Alex at the top, a director for each department, specialists beneath">
            <div className="zx-tree-root">
              <Image src={avatarUrl('alex')} alt="" width={56} height={56} />
              <div><strong>{ALEX.name}</strong><span>Chief of staff</span></div>
            </div>
            <div className="zx-tree-branches">
              {ALL_ROSTERS.map((d) => {
                const director = d.agents.find((a) => a.lead) ?? d.agents[0]
                return (
                  <div key={d.dept} className={d.live ? '' : 'is-soon'}>
                    <Image src={avatarUrl(director.slug)} alt="" width={44} height={44} className="zx-tree-dir" />
                    <strong>{d.dept}</strong>
                    <span>{director.name}, director{d.live ? '' : ' · soon'}</span>
                    <span>{teamSize(d)} specialists</span>
                    <div className="zx-tree-faces">
                      {d.agents.filter((a) => a !== director).slice(0, 3).map((a) => (
                        <Image key={a.slug} src={avatarUrl(a.slug)} alt="" width={30} height={30} />
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── MEMORY ── */}
      <section id="memory" className="zx-block warm-container">
        <div className="zx-head">
          <span className="warm-eyebrow">MEMORY</span>
          <h2>One memory, <em>shared by every department.</em></h2>
          <p className="zx-head-sub">Recalled by meaning, not keywords - and it keeps the timeline, so it knows what is true now and what used to be.</p>
        </div>
        <div className="zx-mem-grid">
          <div className="zx-mem-kinds">
            {MEMORY_KINDS.map((m) => (
              <div key={m.kind}>
                <Brain size={18} aria-hidden="true" />
                <strong>{m.kind}</strong>
                <p>{m.body}</p>
              </div>
            ))}
          </div>
          <ol className="zx-timeline" aria-label="Example from a bakery’s workspace: facts that changed over time">
            {TIMELINE.map((t) => (
              <li key={t.when}><span>{t.when}</span><p>{t.text}</p></li>
            ))}
            <li className="zx-timeline-note">Example from a bakery’s workspace. Ask “how far do we deliver?” and you get 8 km - with the date it changed.</li>
          </ol>
        </div>
      </section>

      {/* ── APPROVAL RULES ── */}
      <section id="approvals" className="zx-block warm-container">
        <div className="zx-head">
          <span className="warm-eyebrow">APPROVAL RULES</span>
          <h2>You decide <em>where the line is.</em></h2>
          <p className="zx-head-sub">Every kind of action has a rule. Spend caps and limits are yours to set, and an approval left waiting 48 hours comes back to you as a reminder.</p>
        </div>
        <table className="zx-rules">
          <thead><tr><th scope="col">Action</th><th scope="col">Default rule</th><th scope="col"><span className="sr-only">Type</span></th></tr></thead>
          <tbody>
            {RULES.map((r) => (
              <tr key={r.action}>
                <th scope="row">{r.action}</th>
                <td>{r.rule}</td>
                <td><em className={`is-${r.tone}`}>{RULE_LABEL[r.tone]}</em></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* ── DAILY RHYTHM ── */}
      <section id="rhythm" className="zx-block warm-container">
        <div className="zx-head">
          <span className="warm-eyebrow">DAILY RHYTHM</span>
          <h2>It works <em>on a schedule, not just on request.</em></h2>
        </div>
        <ol className="zx-rhythm">
          {RHYTHM.map((r) => (
            <li key={r.title}>
              <span><Clock size={14} aria-hidden="true" /> {r.time}</span>
              <strong>{r.title}</strong>
              <p>{r.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── INTEGRATIONS ── */}
      <section id="integrations" className="zx-block warm-container">
        <div className="zx-head">
          <span className="warm-eyebrow">INTEGRATIONS</span>
          <h2>{INTEGRATIONS.length} tools - <em>and what the team does with each.</em></h2>
          <p className="zx-head-sub">One-click sign-in. Your specialists only get the access you grant, and anything a customer would see still waits for you.</p>
        </div>
        <div className="zx-tools">
          {INTEGRATIONS.map((i) => (
            <div key={i.name}>
              <span className="zx-tools-name">{i.mark}{i.name}</span>
              <p>{TOOL_USES[i.name]}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── YOUR DATA ── */}
      <section id="data" className="zx-block warm-container">
        <div className="zx-head">
          <span className="warm-eyebrow">YOUR DATA</span>
          <h2>Your company&apos;s knowledge <em>stays yours.</em></h2>
        </div>
        <div className="zx-data">
          <div><Lock size={20} aria-hidden="true" /><strong>Never used for training</strong><p>Your data stays in your workspace and is never used to train any model.</p></div>
          <div><ShieldCheck size={20} aria-hidden="true" /><strong>Only the access you grant</strong><p>Each tool is connected by you, with its own sign-in, and can be disconnected any time.</p></div>
          <div><Brain size={20} aria-hidden="true" /><strong>Export or delete anytime</strong><p>Take everything with you, or have it deleted - see our <Link href={MARKETING_ROUTES.privacy}>privacy policy</Link>.</p></div>
        </div>
      </section>

      <section className="warm-final warm-container">
        <span className="warm-eyebrow">YOUR ORGANIZATION STARTS TODAY</span>
        <h2>Don&apos;t hire agents. <br /><em>Get an organization.</em></h2>
        <p>Free during early access. No credit card. Live in under 5 minutes.</p>
        <div className="warm-actions">
          <Link className="warm-button" href={ROUTES.SIGNUP}>Start for free <ArrowUpRight size={18} aria-hidden="true" /></Link>
          <Link className="warm-text-link" href={MARKETING_ROUTES.demo}>Book a demo <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>
    </main>
  )
}
