'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Image from 'next/image'
import { ArrowRight, Check, FileText, Globe, Image as ImageIcon, PenLine, Search, Sparkles } from 'lucide-react'
import {
  GmailMark, GoogleAnalyticsMark, LinkedInMark, MetaMark, RedditMark, SearchConsoleMark, XMark,
} from '@/components/brand/logos'
import { AgentraMark } from '@/components/brand/AgentraMark'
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

const beat = (i: number) => ({ '--i': i }) as CSSProperties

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

export function HowItWorks() {
  const root = useRef<HTMLElement>(null)
  const [seen, setSeen] = useState(false)

  // The documents fill in when the section comes into view, not while it is off screen.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setSeen(true); io.disconnect() }
    }, { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section ref={root} className={`zx-steps warm-container${seen ? ' is-in' : ''}`} aria-labelledby="zx-steps-title">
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
            <li key={d.title} style={beat(i)}>
              <FileText size={18} aria-hidden="true" />
              <div><strong>{d.title}</strong><span>{d.about}</span></div>
              <em>
                <span className="zx-doc-wait">Writing</span>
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
        <div className="zx-step-panels" aria-label="Examples of drafts from the team">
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
          <a className="warm-button zx-step-cta" href="#zx-first-site">
            Start with your website <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
        <PublishMap />
      </div>
    </section>
  )
}

/** What the team reads, and what comes out of it once approved - only things it really makes. */
const MAP_IN: { label: string; icon: ReactNode }[] = [
  { label: 'Your website', icon: <Globe size={17} className="zx-map-ico-plain" aria-hidden="true" /> },
  { label: 'Google Search Console', icon: <SearchConsoleMark size={17} /> },
  { label: 'Google Analytics', icon: <GoogleAnalyticsMark size={17} /> },
]
const MAP_OUT: { label: string; icon: ReactNode }[] = [
  { label: 'GEO fixes', icon: <Globe size={17} color="#60A5FA" aria-hidden="true" /> },
  { label: 'SEO fixes', icon: <Search size={17} color="#A78BFA" aria-hidden="true" /> },
  { label: 'Articles', icon: <PenLine size={17} color="#C084FC" aria-hidden="true" /> },
  { label: 'Images and decks', icon: <ImageIcon size={17} color="#FB923C" aria-hidden="true" /> },
  { label: 'Ready X posts', icon: <XMark size={15} /> },
  { label: 'Ready LinkedIn posts', icon: <LinkedInMark size={17} /> },
  { label: 'Reddit reply drafts', icon: <RedditMark size={17} /> },
  { label: 'Emails', icon: <GmailMark size={17} /> },
  { label: 'Meta and Google ads', icon: <MetaMark size={17} /> },
]

type Line = { d: string; delay: number }

/**
 * Data in on the left, Agentra in the middle with the founder's approval, the work out on
 * the right - joined by curves that are measured from where the boxes actually sit, so they
 * meet them at any width. A small dash runs along each one. Phones get the three groups
 * stacked, without the curves.
 */
function PublishMap() {
  const root = useRef<HTMLDivElement>(null)
  const hub = useRef<HTMLDivElement>(null)
  const ins = useRef<(HTMLLIElement | null)[]>([])
  const outs = useRef<(HTMLLIElement | null)[]>([])
  const [lines, setLines] = useState<{ w: number; h: number; paths: Line[] }>({ w: 0, h: 0, paths: [] })

  useEffect(() => {
    const el = root.current
    if (!el) return
    const draw = () => {
      const box = el.getBoundingClientRect()
      const centre = hub.current?.getBoundingClientRect()
      if (!centre || getComputedStyle(el).getPropertyValue('--zx-map-lines').trim() === 'off') {
        setLines({ w: 0, h: 0, paths: [] })
        return
      }
      const hy = centre.top + centre.height / 2 - box.top
      const curve = (x1: number, y1: number, x2: number, y2: number) => {
        const dx = (x2 - x1) * 0.55
        return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`
      }
      const paths: Line[] = []
      const fan = (i: number, n: number) => (i - (n - 1) / 2) * 3
      ins.current.forEach((chip, i) => {
        if (!chip) return
        const r = chip.getBoundingClientRect()
        paths.push({ d: curve(r.right - box.left, r.top + r.height / 2 - box.top, centre.left - box.left, hy + fan(i, MAP_IN.length)), delay: i * -0.9 })
      })
      outs.current.forEach((chip, i) => {
        if (!chip) return
        const r = chip.getBoundingClientRect()
        paths.push({ d: curve(centre.right - box.left, hy + fan(i, MAP_OUT.length), r.left - box.left, r.top + r.height / 2 - box.top), delay: i * -0.43 })
      })
      setLines({ w: box.width, h: box.height, paths })
    }
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={root} className="zx-map" aria-label="What your team reads, and what comes out once you approve it">
      {lines.paths.length > 0 && (
        <svg className="zx-map-lines" width={lines.w} height={lines.h} aria-hidden="true">
          {lines.paths.map((l, i) => <path key={`l${i}`} d={l.d} className="zx-map-line" />)}
          {lines.paths.map((l, i) => (
            <path key={`f${i}`} d={l.d} pathLength={100} className="zx-map-flow" style={{ animationDelay: `${l.delay}s` }} />
          ))}
        </svg>
      )}
      <div className="zx-map-col is-in">
        <span className="zx-map-label">Takes data from</span>
        <ul>
          {MAP_IN.map((item, i) => (
            <li key={item.label} ref={el => { ins.current[i] = el }} className="zx-map-chip">{item.icon} {item.label}</li>
          ))}
        </ul>
      </div>
      <div className="zx-map-hub">
        <div ref={hub} className="zx-map-tile"><AgentraMark size={44} /></div>
        <span>Agentra</span>
        <span>Approved by you</span>
      </div>
      <div className="zx-map-col is-out">
        <span className="zx-map-label">You get</span>
        <ul>
          {MAP_OUT.map((item, i) => (
            <li key={item.label} ref={el => { outs.current[i] = el }} className="zx-map-chip">{item.icon} {item.label}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}
