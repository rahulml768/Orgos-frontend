'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight, Check, FileText, Globe, Handshake, Inbox, PenLine, Search, Send, Sparkles, TrendingUp, UsersRound,
} from 'lucide-react'
import {
  GoogleAnalyticsMark, LinkedInMark, MetaMark, RedditMark, SearchConsoleMark,
} from '@/components/brand/logos'
import { ROUTES } from '@/lib/constants'
import { avatarUrl } from './agentRoster'

/**
 * How it works, in the order the product runs it: the team reads the business and writes
 * the five documents everything is built from, each specialist drafts in their own channel
 * from them, and nothing leaves until the founder approves it.
 *
 * Every panel is an example and says so. Each one is a thing the product really does: the
 * five documents are the playbook onboarding writes, Reddit replies stay drafts the founder
 * posts, and only the accounts a company connects publish anything.
 */


const DOCS = [
  { title: 'Product information', about: 'What you sell and who it is for' },
  { title: 'Marketing strategy', about: 'This month’s goal, channels and plan' },
  { title: 'Competitor analysis', about: 'Who you compete with and where you differ' },
  { title: 'Brand writing guide', about: 'How you sound, words to use and avoid' },
  { title: 'Content strategy', about: 'Topics your buyers search for, and when' },
]

/** One example panel in step 2: who drafted it, where it goes, the draft, and its buttons. */
function Panel({ slug, name, role, where, children, actions }: {
  slug: string
  name: string
  role: string
  where: ReactNode
  children: ReactNode
  actions: ReactNode
}) {
  return (
    <article className="zx-step-panel">
      <header>
        <Image src={avatarUrl(slug)} alt="" width={30} height={30} />
        <div><strong>{name}</strong><span>{role}</span></div>
        <em>{where}</em>
      </header>
      <div className="zx-step-panel-body">{children}</div>
      <footer>{actions}</footer>
    </article>
  )
}

/** One beat of the documents loop, and how many beats all five stay written before it starts over. */
const DOC_BEAT_MS = 1000
const DOC_HOLD_BEATS = 3

/** Beat 0 is all queued, beat k writes document k-1, then all five hold as written. */
function docState(i: number, beat: number): 'queued' | 'writing' | 'done' {
  if (i < beat - 1) return 'done'
  return i === beat - 1 ? 'writing' : 'queued'
}

export function HowItWorks() {
  const root = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(false)
  const [beat, setBeat] = useState(0)

  // The documents write themselves one after another, hold, and start over - only while the
  // section is on screen. Reduced motion skips the loop; the CSS shows them all written.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!visible || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(
      () => setBeat(b => (b + 1) % (DOCS.length + DOC_HOLD_BEATS + 1)),
      DOC_BEAT_MS,
    )
    return () => window.clearInterval(id)
  }, [visible])

  return (
    <section ref={root} className="zx-steps warm-container" aria-labelledby="zx-steps-title">
      <div className="zx-head">
        <span className="warm-eyebrow">HOW IT WORKS</span>
        <h2 id="zx-steps-title">From your website to work you approve, <em>in three steps.</em></h2>
      </div>

      {/* ── 1. Research ── */}
      <div className="zx-step">
        <div className="zx-step-copy">
          <span className="zx-step-num">Step 1 · Research</span>
          <h3>Your team reads your business first.</h3>
          <p>
            Before anyone writes a word, Alex reads your website and your competitors, and the
            team writes the five documents all of your marketing is built from. You can edit
            every one of them.
          </p>
        </div>
        <ol className="zx-docs" aria-label="The five documents your team writes first">
          {DOCS.map((d, i) => (
            <li key={d.title} data-state={docState(i, beat)}>
              <FileText size={18} aria-hidden="true" />
              <div><strong>{d.title}</strong><span>{d.about}</span></div>
              <em aria-hidden="true">
                <span className="zx-doc-queued">Queued</span>
                <span className="zx-doc-writing">Writing</span>
                <span className="zx-doc-done"><Check size={12} strokeWidth={3} aria-hidden="true" /> Written</span>
              </em>
            </li>
          ))}
        </ol>
      </div>

      {/* ── 2. Execution ── */}
      <div className="zx-step zx-step-wide">
        <div className="zx-step-copy">
          <span className="zx-step-num">Step 2 · Execution</span>
          <h3>Every specialist works from the same playbook.</h3>
          <p>
            Each person drafts in their own channel from those five documents, so the post, the
            page fix and the reply all sound like you and say the same thing.
          </p>
        </div>
        {/* Said BEFORE the drafts, in words a reader meets first: the preview reader, Google and
            AI search all took these invoicing drafts for what Agentra itself sells. */}
        <p className="zx-step-example">Example business: an invoicing app for tradespeople</p>
        <div className="zx-step-panels" data-nosnippet aria-label="Examples of drafts from the team">
          <Panel slug="quinn" name="Quinn" role="Social Media Manager"
            where={<><LinkedInMark size={14} /> LinkedIn</>}
            actions={<><b>Edit</b><b className="is-go">Approve</b></>}>
            <p>Most invoices are paid late for one reason: nobody follows up. Here is the
              simple routine our customers use to get paid on time, without awkward calls.</p>
          </Panel>
          <Panel slug="reese" name="Reese" role="SEO Specialist"
            where={<><Search size={14} aria-hidden="true" /> Your homepage</>}
            actions={<><b>Ignore</b><b className="is-go">Approve</b></>}>
            <p className="zx-step-fix-label">Google cuts off your homepage title</p>
            <p className="zx-step-before">Invoicing Software for Small Businesses, Freelancers and Tradespeople Everywhere</p>
            <p className="zx-step-after">Invoicing for tradespeople - get paid on time</p>
          </Panel>
          <Panel slug="gia" name="Gia" role="GEO Specialist"
            where={<><Sparkles size={14} aria-hidden="true" /> AI search</>}
            actions={<><b>Later</b><b className="is-go">Add to plan</b></>}>
            <p className="zx-step-fix-label">Would ChatGPT recommend you for “best invoicing app for plumbers”?</p>
            <p><span className="zx-step-chip">Not yet</span> No page compares you with the
              alternatives, and your prices sit behind a form. Gia adds both pages to Blake&apos;s plan.</p>
          </Panel>
          <Panel slug="riley" name="Riley" role="Reddit and Community"
            where={<>r/smallbusiness</>}
            actions={<><b>Edit</b><b className="is-go">Copy reply</b></>}>
            <p className="zx-step-fix-label">“How do you chase late invoices without being rude?”</p>
            <p>A short reminder three days before the due date does most of the work. Then a
              friendly nudge on the day, with the payment link right in it.</p>
          </Panel>
        </div>
        <p className="zx-step-note">Examples. Reddit replies stay drafts - you post them yourself.</p>
      </div>

      {/* ── 3. Publish ── */}
      <div className="zx-step zx-step-wide">
        <div className="zx-step-copy zx-step-copy-row">
          <div>
            <span className="zx-step-num">Step 3 · Publish</span>
            <h3>Nothing goes out until you approve it.</h3>
            <p>
              Approve in the app, in Slack or on WhatsApp. Then it goes out through the accounts
              you connected - and nowhere else.
            </p>
          </div>
          <Link className="warm-button zx-step-cta" href={ROUTES.SIGNUP}>
            Start with your website <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <PublishMap />
      </div>
    </section>
  )
}

/** What the team reads, and what comes back once approved - only things it really makes, each
 *  with the person who makes it. Sales rows follow the standing Sales work: finding companies
 *  and who to write to, first emails and follow-ups, call prep and a proposal draft around a
 *  booked meeting, and the Monday pipeline count with its forecast. */
const MAP_IN: { label: string; icon: ReactNode }[] = [
  { label: 'Your website', icon: <Globe size={17} color="#c04fa8" aria-hidden="true" /> },
  { label: 'Google Search Console', icon: <SearchConsoleMark size={18} /> },
  { label: 'Google Analytics', icon: <GoogleAnalyticsMark size={17} /> },
  { label: 'Replies from prospects', icon: <Inbox size={17} color="#0891B2" aria-hidden="true" /> },
]
const MAP_DEPTS = ['Marketing', 'Sales'] as const
const MAP_OUT: { dept: (typeof MAP_DEPTS)[number]; label: string; icon: ReactNode; by: string; name: string }[] = [
  { dept: 'Marketing', label: 'SEO fixes', icon: <Search size={17} color="#c04fa8" aria-hidden="true" />, by: 'reese', name: 'Reese' },
  { dept: 'Marketing', label: 'GEO fixes', icon: <Sparkles size={17} color="#2563EB" aria-hidden="true" />, by: 'gia', name: 'Gia' },
  { dept: 'Marketing', label: 'Articles', icon: <PenLine size={17} color="#0fa3a3" aria-hidden="true" />, by: 'blake', name: 'Blake' },
  { dept: 'Marketing', label: 'LinkedIn and X posts', icon: <LinkedInMark size={17} />, by: 'quinn', name: 'Quinn' },
  { dept: 'Marketing', label: 'Reddit reply drafts', icon: <RedditMark size={17} />, by: 'riley', name: 'Riley' },
  { dept: 'Marketing', label: 'Meta and Google ads', icon: <MetaMark size={17} />, by: 'parker', name: 'Parker' },
  { dept: 'Sales', label: 'Leads, and who to write to', icon: <UsersRound size={17} color="#0891B2" aria-hidden="true" />, by: 'sales-jordan', name: 'Jordan' },
  { dept: 'Sales', label: 'Cold emails and follow-ups', icon: <Send size={16} color="#E11D48" aria-hidden="true" />, by: 'sales-casey', name: 'Casey' },
  { dept: 'Sales', label: 'Call prep and proposals', icon: <Handshake size={17} color="#D97706" aria-hidden="true" />, by: 'sales-morgan', name: 'Morgan' },
  { dept: 'Sales', label: 'Weekly pipeline forecast', icon: <TrendingUp size={17} color="#16A34A" aria-hidden="true" />, by: 'sales-sam', name: 'Sam' },
]
/** 12 in Marketing and 5 in Sales: six faces shown, the rest counted. */
const TEAM_FACES = ['taylor', 'reese', 'quinn', 'sales-dana', 'sales-casey', 'sales-morgan']

type Line = { d: string; delay: number; out: boolean }

/**
 * The work's route, drawn as ours: what the team reads goes in to Alex and the team, every
 * piece stops at the founder's approval, and only then comes back out - each output with the
 * face of the person who makes it. Curves are measured from where the boxes sit, so they meet
 * them at any width; a dot travels along each. Phones get the groups stacked, without curves.
 */
function PublishMap() {
  const root = useRef<HTMLDivElement>(null)
  const team = useRef<HTMLDivElement>(null)
  const gate = useRef<HTMLDivElement>(null)
  const ins = useRef<(HTMLLIElement | null)[]>([])
  const outs = useRef<(HTMLLIElement | null)[]>([])
  const [lines, setLines] = useState<{ w: number; h: number; paths: Line[] }>({ w: 0, h: 0, paths: [] })

  useEffect(() => {
    const el = root.current
    if (!el) return
    const draw = () => {
      const box = el.getBoundingClientRect()
      const t = team.current?.getBoundingClientRect()
      const g = gate.current?.getBoundingClientRect()
      if (!t || !g || getComputedStyle(el).getPropertyValue('--zx-map-lines').trim() === 'off') {
        setLines({ w: 0, h: 0, paths: [] })
        return
      }
      const curve = (x1: number, y1: number, x2: number, y2: number) => {
        const dx = (x2 - x1) * 0.55
        return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`
      }
      const fan = (i: number, n: number, step: number) => (i - (n - 1) / 2) * step
      const teamY = t.top + t.height / 2 - box.top
      const gateY = g.top + g.height / 2 - box.top
      const paths: Line[] = []
      ins.current.forEach((chip, i) => {
        if (!chip) return
        const r = chip.getBoundingClientRect()
        paths.push({ d: curve(r.right - box.left, r.top + r.height / 2 - box.top, t.left - box.left, teamY + fan(i, MAP_IN.length, 14)), delay: i * -1.1, out: false })
      })
      // Out of the card's right edge, spread over the approval row's height. Starting them all
      // 2px apart drew a solid hatch where ten curves left one point.
      const spread = Math.min(8, (g.height - 8) / Math.max(1, MAP_OUT.length - 1))
      outs.current.forEach((chip, i) => {
        if (!chip) return
        const r = chip.getBoundingClientRect()
        paths.push({ d: curve(t.right - box.left, gateY + fan(i, MAP_OUT.length, spread), r.left - box.left, r.top + r.height / 2 - box.top), delay: i * -0.47, out: true })
      })
      setLines({ w: box.width, h: box.height, paths })
    }
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={root} className="zx-map" aria-label="What your team reads, your approval, and what comes back">
      {lines.paths.length > 0 && (
        <svg className="zx-map-lines" width={lines.w} height={lines.h} aria-hidden="true">
          {lines.paths.map((l, i) => <path key={`l${i}`} d={l.d} className="zx-map-line" />)}
          {lines.paths.map((l, i) => (
            <path key={`f${i}`} d={l.d} pathLength={100} className={`zx-map-flow${l.out ? ' is-out' : ''}`} style={{ animationDelay: `${l.delay}s` }} />
          ))}
        </svg>
      )}

      <div className="zx-map-col">
        <span className="zx-map-label">What the team reads</span>
        <ul>
          {MAP_IN.map((item, i) => (
            <li key={item.label} ref={el => { ins.current[i] = el }} className="zx-map-chip">
              {item.icon} <span className="zx-map-chip-text">{item.label}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="zx-map-mid">
        <div ref={team} className="zx-map-team">
          <span className="zx-map-label">Your AI team</span>
          <div className="zx-map-alex">
            <Image src={avatarUrl('alex')} alt="" width={44} height={44} />
            <div><strong>Alex</strong><small>Chief of Staff</small></div>
          </div>
          <div className="zx-map-faces" aria-hidden="true">
            {TEAM_FACES.map(slug => <Image key={slug} src={avatarUrl(slug)} alt="" width={26} height={26} />)}
            <span>+11</span>
          </div>
          <small className="zx-map-team-note">Marketing, Sales and more, all in one team.</small>
          {/* The approval is the team card's last row rather than a pill hung below it on a
              dashed stem: the work leaves the team only through it, so it belongs inside. */}
          <div ref={gate} className="zx-map-gate">
            <span className="zx-map-gate-face">
              <Image src={avatarUrl('human-founder')} alt="" width={28} height={28} />
              <i><Check size={10} strokeWidth={3.4} aria-hidden="true" /></i>
            </span>
            <strong>You approve</strong>
          </div>
        </div>
      </div>

      <div className="zx-map-col">
        <span className="zx-map-label">What comes back</span>
        {MAP_DEPTS.map(dept => (
          <div key={dept} className="zx-map-group">
            <span className="zx-map-dept">{dept}</span>
            <ul>
              {MAP_OUT.map((item, i) => item.dept === dept && (
                <li key={item.label} ref={el => { outs.current[i] = el }} className="zx-map-chip">
                  {item.icon} <span className="zx-map-chip-text">{item.label}</span>
                  <Image className="zx-map-by" src={avatarUrl(item.by)} alt={`by ${item.name}`} title={`by ${item.name}`} width={22} height={22} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
