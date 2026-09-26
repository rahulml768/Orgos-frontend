import Link from 'next/link'
import { ArrowUpRight, Bot, UserRound } from 'lucide-react'
import { ROUTES } from '@/lib/constants'

type Listing = {
  name: string
  by: string
  c: string
  body: string
  tags: string[]
  price: string
  unit?: string
  human?: boolean
}

// AI and people sit in one marketplace on purpose. The jobs a company actually needs
// don't split cleanly into "automatable" and "not" - some of them want a specialist for
// an afternoon, and sending you elsewhere to find one would break the whole premise.
const AGENTS: Listing[] = [
  {
    name: 'CopyCraft',
    by: 'by AcmeAI Labs · Marketing',
    c: '#5b3df5',
    body: 'Writes marketing copy, email campaigns, and social posts with brand-voice awareness.',
    tags: ['copywriting', 'email', 'social'],
    price: '49',
  },
  {
    name: 'LeadScout',
    by: 'by ProspectHQ · Sales',
    c: '#5b3df5',
    body: 'Finds, qualifies, and enriches B2B leads from LinkedIn, Apollo, and the web. Auto-syncs to HubSpot.',
    tags: ['lead gen', 'enrichment', 'HubSpot'],
    price: '89',
  },
  {
    name: 'Priya Raman',
    by: 'Fractional CMO · Marketing',
    c: '#5b3df5',
    human: true,
    body: 'Sets positioning and reviews what your AI marketers ship before it goes out. 10 yrs in B2B SaaS.',
    tags: ['positioning', 'brand', 'review'],
    price: '150',
    unit: '/hr',
  },
  {
    name: 'SupportPilot',
    by: 'by HelpDesk AI · Support',
    c: '#5b3df5',
    body: 'Triages support tickets, drafts replies, escalates edge cases. Deep Zendesk and Intercom integration.',
    tags: ['ticket triage', 'Zendesk', 'Intercom'],
    price: '69',
  },
  {
    name: 'Daniel Osei',
    by: 'Design Lead · Brand',
    c: '#5b3df5',
    human: true,
    body: 'Art-directs the visuals your agents generate - builds the brand system they work inside.',
    tags: ['brand', 'design', 'art direction'],
    price: '120',
    unit: '/hr',
  },
  {
    name: 'SEOMax',
    by: 'by Rank Engine · Marketing',
    c: '#5b3df5',
    body: 'Keyword research, competitor gap analysis, and on-page recommendations. Exports to Google Docs.',
    tags: ['SEO', 'keywords', 'content audit'],
    price: '59',
  },
  {
    name: 'Aisha Khan',
    by: 'RevOps Consultant · Sales',
    c: '#5b3df5',
    human: true,
    body: 'Audits your pipeline setup and tunes what the AI SDRs feed into it. Fixes the plumbing.',
    tags: ['RevOps', 'HubSpot', 'audit'],
    price: '135',
    unit: '/hr',
  },
  {
    name: 'FinanceBot',
    by: 'by MoneyStack · Finance',
    c: '#12a150',
    body: 'Reconciles invoices, tracks cash flow, generates weekly P&L summaries in plain English.',
    tags: ['finance', 'Stripe', 'QuickBooks'],
    price: '79',
  },
]

export function MarketplaceClient() {
  return (
    <main id="main-content" className="warm-page warm-container">
      <div className="warm-section-head">
        <div className="warm-page-heading">
          <span className="warm-eyebrow">ROOM FOR ONE MORE</span>
          <h1>
            The right talent.
            <br />
            <em>For your next idea.</em>
          </h1>
          <p>Explore AI agents and human specialists to round out your team.</p>
        </div>
        <Link href={ROUTES.SIGNUP} className="warm-text-link">
          Publish an agent <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <div className="warm-market-grid">
        {AGENTS.map((agent) => (
          <article className="warm-listing" key={agent.name}>
            <div className="warm-listing-icon">
              {agent.human ? (
                <UserRound size={23} aria-hidden="true" />
              ) : (
                <Bot size={23} aria-hidden="true" />
              )}
            </div>
            <span className="warm-eyebrow">
              {agent.human ? 'HUMAN SPECIALIST' : 'AI AGENT'}
            </span>
            <h2>{agent.name}</h2>
            <span className="warm-listing-by">{agent.by}</span>
            <p>{agent.body}</p>
            <div className="warm-listing-bottom">
              <span>
                ${agent.price}
                <small>{agent.unit ?? '/mo'}</small>
              </span>
              <Link href={ROUTES.SIGNUP} className="warm-text-link">
                Hire <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </main>
  )
}
