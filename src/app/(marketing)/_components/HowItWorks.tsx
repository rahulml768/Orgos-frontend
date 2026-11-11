'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Image from 'next/image'
import { ArrowRight, Check, FileText, Search, Sparkles } from 'lucide-react'
import { GmailMark, GoogleMark, LinkedInMark, WordPressMark, XMark } from '@/components/brand/logos'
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
      <div className="zx-step">
        <div className="zx-step-copy">
          <span className="zx-step-num">Step 3 · Publish</span>
          <h3>Nothing goes out until you approve it.</h3>
          <p>
            Approve in the app, in Slack or on WhatsApp. Then it goes out through the accounts
            you connected - and nowhere else.
          </p>
          <a className="warm-button zx-step-cta" href="#zx-first-site">
            Start with your website <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
        <div className="zx-publish" aria-label="Your data comes in, you approve, the work goes out">
          <ul className="zx-publish-col">
            <li className="zx-publish-label">Reads from</li>
            <li><span className="zx-publish-dot" aria-hidden="true" /> Your website</li>
            <li><GoogleMark size={16} /> Search Console</li>
            <li><GoogleMark size={16} /> Google Analytics</li>
          </ul>
          <div className="zx-publish-mid">
            <span className="zx-publish-brand"><AgentraMark size={22} /> Agentra</span>
            <span className="zx-publish-line" aria-hidden="true" />
            <span className="zx-publish-ok"><Check size={14} strokeWidth={3} aria-hidden="true" /> Approved by you</span>
          </div>
          <ul className="zx-publish-col">
            <li className="zx-publish-label">Goes out to</li>
            <li><LinkedInMark size={16} /> LinkedIn posts</li>
            <li><span className="zx-publish-x"><XMark size={12} /></span> X posts</li>
            <li><WordPressMark size={16} /> Blog articles</li>
            <li><GmailMark size={16} /> Emails</li>
          </ul>
        </div>
      </div>
    </section>
  )
}
