import type { ReactElement } from 'react'
import Image from 'next/image'
import { Check, Copy, MessageSquare, Repeat, X } from 'lucide-react'
import { ZavorikMark } from '@/components/brand/ZavorikMark'
import { GmailMark, LinkedInMark } from '@/components/brand/logos'
import { avatarUrl } from './agentRoster'
import { INTEGRATIONS } from './integrationsData'

/**
 * Three homepage sections drawn entirely in markup - no screenshots to go stale:
 * the four things the organization does (FeatureGrid), the tools it works in (AppMarquee),
 * and what changes against a chatbot (ChatbotCompare). Every claim here is one the
 * product already makes elsewhere on the page.
 */

const FEATURES = [
  {
    title: 'Memory that compounds',
    body: 'Every decision, customer and result goes into your organization’s memory, so the next piece of work starts with full context.',
    art: (
      <div className="sx-folders" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => <span key={i} style={{ '--i': i } as React.CSSProperties} />)}
        <span className="sx-folder-front"><ZavorikMark size={46} /></span>
      </div>
    ),
  },
  {
    title: 'Finished work, not suggestions',
    body: 'Blog posts, social posts, graphics and decks come back done, in your voice and ready for your sign-off.',
    art: (
      <div className="sx-fan" aria-hidden="true">
        <div className="sx-fan-card is-deck"><small>Q3 LAUNCH</small><strong>The future is <em>organized.</em></strong></div>
        <div className="sx-fan-card is-post">
          <div className="sx-fan-head"><LinkedInMark size={16} /> <span>Your company · 1h</span></div>
          <p>We shipped the feature you asked for most. Here is what changed, and why.</p>
          <span className="sx-fan-img" />
        </div>
        <div className="sx-fan-card is-blog"><small>BLOG</small><strong>How to cut onboarding time in half</strong><span /><span /><span /></div>
      </div>
    ),
  },
  {
    title: 'Works while you sleep',
    body: 'Set it once and the work repeats on schedule: a weekly review, a daily check-in, follow-ups that never slip.',
    art: (
      <div className="sx-flow" aria-hidden="true">
        <div className="sx-flow-card"><small>When</small><div><Repeat size={16} /> Every <b>Monday 8:00</b></div></div>
        <span className="sx-flow-line" />
        <div className="sx-flow-card is-then">
          <small>Then</small>
          <div><Image src={avatarUrl('noa')} alt="" width={22} height={22} /> Noa sends your weekly review <GmailMark size={15} /><Check size={15} className="sx-ok" /></div>
        </div>
      </div>
    ),
  },
  {
    title: 'Nothing leaves without you',
    body: 'Anything that spends money or goes public waits for your approval, in the app, in Slack or on WhatsApp.',
    art: (
      <div className="sx-approve" aria-hidden="true">
        <div className="sx-approve-card">
          <div className="sx-approve-who"><Image src={avatarUrl('sales-casey')} alt="" width={30} height={30} /><div><b>Casey</b><span>Sales · Outreach</span></div></div>
          <p>Wants to email <b>250 prospects</b> the launch announcement.</p>
          <div className="sx-approve-actions"><span>Edit</span><span className="is-go">Approve</span></div>
        </div>
      </div>
    ),
  },
]

export function FeatureGrid() {
  return (
    <section className="sx-features warm-container">
      <h2 className="sx-title">Everything a team does, <em>in one place</em></h2>
      <div className="sx-feature-grid">
        {FEATURES.map((f) => (
          <article key={f.title} className="sx-feature">
            <div className="sx-feature-art">{f.art}</div>
            <h3>{f.title}</h3>
            <p>{f.body}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

/**
 * One row of named app tiles drifting past, faded at both edges. One row, not several:
 * with sixteen tools, extra rows only repeat the same icons in another order.
 */
export function AppMarquee() {
  // One tile per distinct mark: the Google products all share Google's mark.
  const markOf = (a: (typeof INTEGRATIONS)[number]) => (a.mark as ReactElement).type
  const apps = INTEGRATIONS.filter((a, i, all) => all.findIndex((b) => markOf(b) === markOf(a)) === i)
    .map((a) => (a.name.startsWith('Google') ? { ...a, name: 'Google' } : a))
  return (
    <div className="sx-marquee" aria-label={`Works with ${INTEGRATIONS.map((a) => a.name).join(', ')}`}>
      <div className="sx-marquee-row" aria-hidden="true">
        {[...apps, ...apps].map((a, i) => (
          <span key={a.name + i} className="sx-app-item">
            {/* X's mark is drawn white, for a dark tile */}
            <span className={`sx-app${a.name === 'X' ? ' is-dark' : ''}`}>{a.mark}</span>
            <small>{a.name}</small>
          </span>
        ))}
      </div>
    </div>
  )
}

const CHATBOT = ['You copy every answer into another tool', 'Forgets your business between chats', 'One task at a time, and you run it']
const ZAVORIK = ['The work gets done where it belongs', 'Remembers your customers, voice and results', 'A whole team in parallel, you just approve']

/** Generic stand-ins for "the chatbots": a sparkle, a starburst and a knot, not anyone's actual logo. */
function ChatbotMarks() {
  return (
    <span className="sx-bots" aria-hidden="true">
      <span className="sx-bot">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <defs><linearGradient id="sxSpark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4f8df7" /><stop offset=".55" stopColor="#9b72f2" /><stop offset="1" stopColor="#f06f8f" /></linearGradient></defs>
          <path d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10Z" fill="url(#sxSpark)" />
        </svg>
      </span>
      <span className="sx-bot is-burst">
        <svg viewBox="0 0 24 24" width="24" height="24" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
          {Array.from({ length: 6 }, (_, i) => <line key={i} x1="12" y1="3.5" x2="12" y2="20.5" transform={`rotate(${i * 30} 12 12)`} />)}
        </svg>
      </span>
      <span className="sx-bot">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#1d1a2b" strokeWidth="1.7">
          {Array.from({ length: 3 }, (_, i) => <ellipse key={i} cx="12" cy="12" rx="9" ry="4.2" transform={`rotate(${i * 60} 12 12)`} />)}
        </svg>
      </span>
    </span>
  )
}

const POSTS = [['Mon', 'Teaser: something new is coming'], ['Tue', 'Behind the build'], ['Wed', 'Launch day announcement'], ['Thu', 'Customer story']]

/**
 * Both mockups loop on a 9s cycle. The chatbot side: a cursor ferries one copied answer
 * into an empty sheet, by hand. The Zavorik side: the team's tasks finish one by one, the
 * plan fills itself in, and the one thing that goes out waits for approval.
 */
export function ChatbotCompare() {
  return (
    <div className="sx-compare">
      <div className="sx-compare-col">
        <div className="sx-compare-head"><ChatbotMarks /><strong>Working with chatbots</strong></div>
        <div className="sx-compare-art" aria-hidden="true">
          <div className="sx-win sx-win-li">
            <div className="sx-win-bar"><i /><i /><i /></div>
            <div className="sx-li-top"><LinkedInMark size={14} /><span>Search</span></div>
            <div className="sx-li-banner" />
            <span className="sx-li-logo">N</span>
            <b>Northstar</b>
            <span className="sx-line" /><span className="sx-line is-short" />
          </div>
          <div className="sx-win sx-win-sheet">
            <div className="sx-win-bar"><i /><i /><i /></div>
            <div className="sx-sheet-title"><span className="sx-sheet-ico" /> Launch calendar</div>
            <div className="sx-grid">
              {['Day', 'Post', 'Status'].map((h) => <b key={h}>{h}</b>)}
              <span /><span className="sx-paste">Teaser post</span><span />
              {Array.from({ length: 6 }, (_, i) => <span key={i} />)}
            </div>
          </div>
          <div className="sx-win sx-win-chat">
            <div className="sx-win-bar"><i /><i /><i /></div>
            <small className="sx-chat-name">Chatbot</small>
            <p className="me">Write a launch post for LinkedIn</p>
            <p>Here are three ideas:</p>
            <ol><li>A teaser for the week before</li><li>A behind-the-scenes story</li><li>A launch-day announcement</li></ol>
            <span className="sx-copy"><Copy size={11} /> Copy</span>
          </div>
          <svg className="sx-cursor is-chat" viewBox="0 0 16 16" width="18" height="18"><path d="M2 1l11 6-5 1.4L5.6 14z" fill="#1d1a2b" stroke="#fff" strokeWidth="1" /></svg>
        </div>
        <ul>{CHATBOT.map((t) => <li key={t}><X size={13} className="sx-x" /> {t}</li>)}</ul>
      </div>
      <div className="sx-compare-col is-us">
        <div className="sx-compare-head"><span className="sx-compare-icon is-us"><ZavorikMark size={22} /></span><strong>Working with Zavorik</strong></div>
        <div className="sx-compare-art" aria-hidden="true">
          <div className="sx-win sx-win-us">
            <div className="sx-win-bar"><i /><i /><i /></div>
            <div className="sx-us-split">
              <div className="sx-us-chat">
                <p className="me">Launch our new product next week</p>
                {[
                  ['taylor', 'Marketing', 'Plan and 12 posts', 'Done'],
                  ['blake', 'Content', 'Launch blog post', 'Done'],
                  ['sales-casey', 'Sales', 'Email 250 prospects', 'Needs you'],
                ].map(([slug, team, task, state], i) => (
                  <div key={slug} className="sx-win-row" style={{ '--i': i } as React.CSSProperties}>
                    <Image src={avatarUrl(slug)} alt="" width={22} height={22} />
                    <div><b>{team}</b><span>{task}</span></div>
                    <em className="sx-state">
                      <i className="is-work">Working</i>
                      <i className={state === 'Done' ? 'is-done' : 'is-ask'}>{state}</i>
                    </em>
                  </div>
                ))}
              </div>
              <div className="sx-us-doc">
                <div className="sx-sheet-title"><span className="sx-sheet-ico" /> Launch calendar</div>
                <div className="sx-grid is-us">
                  {['Day', 'Post'].map((h) => <b key={h}>{h}</b>)}
                  {POSTS.map(([day, post], i) => (
                    <span key={day} className="sx-fill" style={{ '--i': i } as React.CSSProperties}><span>{day}</span><span>{post}</span></span>
                  ))}
                </div>
                <span className="sx-tag"><Image src={avatarUrl('taylor')} alt="" width={14} height={14} /> Taylor</span>
              </div>
            </div>
            <div className="sx-toast">
              <Image src={avatarUrl('sales-casey')} alt="" width={20} height={20} />
              <span>Casey wants to send the launch email</span>
              <b>Approve</b>
            </div>
          </div>
        </div>
        <ul>{ZAVORIK.map((t) => <li key={t}><Check size={13} className="sx-ok" /> {t}</li>)}</ul>
      </div>
    </div>
  )
}
