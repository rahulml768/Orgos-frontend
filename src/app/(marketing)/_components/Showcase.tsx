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

/** Gemini, Claude and ChatGPT marks (paths from Simple Icons), naming the tools this is compared against. */
function ChatbotMarks() {
  return (
    <span className="sx-bots" aria-hidden="true">
      <span className="sx-bot">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <defs><linearGradient id="sxGemini" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#1c7df0" /><stop offset=".6" stopColor="#7b6cf2" /><stop offset="1" stopColor="#e86f9a" /></linearGradient></defs>
          <path d="M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81" fill="url(#sxGemini)" />
        </svg>
      </span>
      <span className="sx-bot is-claude">
        <svg viewBox="0 0 24 24" width="24" height="24"><path d="m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z" fill="#fff" /></svg>
      </span>
      <span className="sx-bot">
        <svg viewBox="0 0 24 24" width="24" height="24"><path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z" fill="#0d0d0d" /></svg>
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
