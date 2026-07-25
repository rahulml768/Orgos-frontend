/* Static in-browser product screenshots used across the marketing site.
   Pure presentational markup - faithful to the Zavorik AI design. */
import type { CSSProperties } from 'react'
import { avatarUrl } from './agentRoster'

const MARK = (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5.5 6.5H18.5L5.5 17.5H18.5" stroke="#060606" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="5.5" cy="6.5" r="2" fill="#060606" />
    <circle cx="18.5" cy="6.5" r="2" fill="#060606" />
    <circle cx="5.5" cy="17.5" r="2" fill="#060606" />
    <circle cx="18.5" cy="17.5" r="2.3" fill="#7C3AED" />
  </svg>
)

function Chrome({ url }: { url: string }) {
  return (
    <div style={{ background: '#111', padding: '11px 18px', display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid rgba(255,255,255,.08)' }}>
      <div style={{ display: 'flex', gap: 6 }}>
        <div style={{ width: 9, height: 9, background: '#FF5F57', borderRadius: '50%' }} />
        <div style={{ width: 9, height: 9, background: '#FEBC2E', borderRadius: '50%' }} />
        <div style={{ width: 9, height: 9, background: '#28C840', borderRadius: '50%' }} />
      </div>
      <div style={{ flex: 1, background: 'rgba(255,255,255,.06)', borderRadius: 6, padding: '4px 14px', fontSize: 11.5, color: 'rgba(255,255,255,.25)', textAlign: 'center' }}>{url}</div>
      <div style={{ width: 60 }} />
    </div>
  )
}

export function BrowserFrame({ url, children, className }: { url: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className} style={{ borderRadius: 16, border: '1px solid rgba(255,255,255,.1)', overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,.5)' }}>
      <Chrome url={url} />
      <div className="mock-scroll">{children}</div>
    </div>
  )
}

function SideLogo() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 10, marginBottom: 12 }}>
      <div style={{ width: 24, height: 24, background: '#fff', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{MARK}</div>
      <span style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>Zavorik AI</span>
    </div>
  )
}
const navItem = (label: string, active = false, muted = false): CSSProperties => ({
  display: 'flex', alignItems: 'center', gap: 7, padding: '7px 9px', borderRadius: 7,
  ...(active ? { background: 'rgba(255,255,255,.1)' } : muted ? { background: 'rgba(255,255,255,.06)' } : {}),
})
const navTxt = (active = false): CSSProperties => ({ fontSize: 12, fontWeight: active ? 600 : 400, color: active ? '#fff' : '#888' })
const sideHead: CSSProperties = { padding: '5px 9px 3px', fontSize: 9, fontWeight: 700, color: '#444', letterSpacing: '.6px', textTransform: 'uppercase' }

/**
 * Shows the agent's actual portrait, falling back to initials.
 *
 * These mock screens are the first look most visitors get at the product, so the
 * people in them are the same people they meet on the roster page and inside the app -
 * initials in coloured squares made the team look like placeholders.
 */
function Avatar({ initials, color, size = 22, slug }: {
  initials: string; color: string; size?: number; slug?: string
}) {
  const radius = size > 20 ? 5 : 4
  if (slug) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- fixed tiny size inside a
      // decorative mock; the optimiser adds nothing at 22px.
      <img
        src={avatarUrl(slug)}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size, borderRadius: radius, objectFit: 'cover', flexShrink: 0 }}
      />
    )
  }
  return (
    <div style={{ width: size, height: size, background: color, borderRadius: radius, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <span style={{ fontSize: size > 20 ? 8 : 7, fontWeight: 800, color: '#fff' }}>{initials}</span>
    </div>
  )
}

/* ── DASHBOARD ── */
export function DashboardMock() {
  const statCards = [
    { bg: '#F3F4F6', pill: '+12', pillC: '#22C55E', pillBg: '#F0FDF4', num: '47', label: 'Tasks done today' },
    { bg: '#EFF6FF', pill: '+3', pillC: '#22C55E', pillBg: '#F0FDF4', num: '3 + 12', label: 'People + AI' },
    { bg: '#FFFBEB', pill: 'review', pillC: '#D97706', pillBg: '#FFFBEB', num: '2', label: 'Needs Approval' },
    { bg: '#F0FDF4', pill: 'on track', pillC: '#22C55E', pillBg: '#F0FDF4', num: '5', label: 'Running Now' },
  ]
  // The human sign-off sits at the top of the same feed, directly above the AI work it
  // released - the loop shown as one stream rather than claimed in a caption.
  const feed = [
    { i: 'YO', c: '#0D0D0D', slug: 'human-founder', t: 'You approved Blake’s Q3 content calendar', m: 'You · just now', s: 'Approved', sc: '#6D28D9', sb: '#F5F3FF' },
    { i: 'BL', c: '#EC4899', slug: 'blake', t: 'Blake published Q3 LinkedIn content calendar', m: 'Marketing · 2 min ago', s: 'Done', sc: '#22C55E', sb: '#F0FDF4' },
    { i: 'JO', c: '#22C55E', slug: 'sales-jordan', t: 'Jordan enriched 48 leads from LinkedIn campaign', m: 'Sales · 5 min ago', s: 'Running', sc: '#2563EB', sb: '#EFF6FF' },
    { i: 'DA', c: '#F59E0B', slug: 'sales-dana', t: 'Dana updated pipeline - 12 demos booked this week', m: 'Sales · 18 min ago', s: 'Approval', sc: '#D97706', sb: '#FFFBEB' },
  ]
  return (
    <div style={{ background: '#F8F8FA', display: 'grid', gridTemplateColumns: '200px 1fr', minHeight: 540 }}>
      <div style={{ background: '#0D0D0D', padding: '16px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <SideLogo />
        <div style={sideHead}>Main</div>
        <div style={navItem('', true)}><div style={{ width: 14, height: 14, background: 'rgba(255,255,255,.2)', borderRadius: 3 }} /><span style={navTxt(true)}>Dashboard</span></div>
        <div style={navItem('')}><div style={{ width: 14, height: 14, background: 'rgba(255,255,255,.06)', borderRadius: 3 }} /><span style={navTxt()}>Orchestrator</span></div>
        <div style={navItem('')}><div style={{ width: 14, height: 14, background: 'rgba(255,255,255,.06)', borderRadius: 3 }} /><span style={navTxt()}>Departments</span></div>
        <div style={{ ...sideHead, marginTop: 8 }}>People &amp; Work</div>
        <div style={navItem('')}><div style={{ width: 14, height: 14, background: 'rgba(255,255,255,.06)', borderRadius: 3 }} /><span style={navTxt()}>Work</span></div>
        <div style={navItem('')}><div style={{ width: 14, height: 14, background: 'rgba(255,255,255,.06)', borderRadius: 3 }} /><span style={navTxt()}>Hiring</span></div>
        <div style={navItem('')}><div style={{ width: 14, height: 14, background: 'rgba(255,255,255,.06)', borderRadius: 3 }} /><span style={navTxt()}>Marketplace</span></div>
        <div style={{ marginTop: 'auto', padding: '12px 9px 4px', borderTop: '1px solid rgba(255,255,255,.08)' }}>
          <p style={{ fontSize: 9, fontWeight: 700, color: '#444', letterSpacing: '.5px', textTransform: 'uppercase', margin: '0 0 8px' }}>Active now</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[['YO', '#0D0D0D', 'You', 'human-founder'], ['SA', '#64748B', 'Sana', 'human-lead'], ['BL', '#EC4899', 'Blake', 'blake'], ['JO', '#22C55E', 'Jordan', 'sales-jordan'], ['HA', '#3B82F6', 'Harper', 'hr-harper']].map(([i, c, n, s]) => (
              <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Avatar initials={i} color={c} slug={s} />
                <span style={{ fontSize: 11, color: '#777' }}>{n}</span>
                <div style={{ marginLeft: 'auto', width: 6, height: 6, background: '#22C55E', borderRadius: '50%' }} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{ padding: '20px 24px', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div><h3 style={{ fontSize: 15, fontWeight: 800, color: '#0D0D0D', margin: '0 0 2px' }}>Good morning, Sana 👋</h3><p style={{ fontSize: 11, color: '#9CA3AF', margin: 0 }}>Tuesday, July 8 · 2 teammates + 5 AI active</p></div>
          <div style={{ padding: '6px 12px', background: '#0D0D0D', borderRadius: 7, fontSize: 11, fontWeight: 600, color: '#fff' }}>+ New Task</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginBottom: 16 }}>
          {statCards.map(s => (
            <div key={s.label} style={{ background: '#fff', border: '1px solid #EBEBED', borderRadius: 11, padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ width: 26, height: 26, background: s.bg, borderRadius: 6 }} />
                <span style={{ fontSize: 9.5, fontWeight: 600, color: s.pillC, background: s.pillBg, borderRadius: 100, padding: '2px 7px' }}>{s.pill}</span>
              </div>
              <p style={{ fontSize: 22, fontWeight: 800, color: '#0D0D0D', letterSpacing: '-1px', margin: '0 0 1px' }}>{s.num}</p>
              <p style={{ fontSize: 10.5, color: '#9CA3AF', margin: 0 }}>{s.label}</p>
            </div>
          ))}
        </div>
        <div style={{ background: '#fff', border: '1px solid #EBEBED', borderRadius: 11, overflow: 'hidden' }}>
          <div style={{ padding: '10px 16px', borderBottom: '1px solid #F5F5F7', display: 'flex', alignItems: 'center', gap: 7 }}>
            <div className="a-pulse" style={{ width: 6, height: 6, background: '#22C55E', borderRadius: '50%' }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#0D0D0D' }}>Live activity</span>
          </div>
          {feed.map((f, idx) => (
            <div key={f.t} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', borderBottom: idx < feed.length - 1 ? '1px solid #F5F5F7' : 'none' }}>
              <Avatar initials={f.i} color={f.c} slug={f.slug} size={28} />
              <div style={{ flex: 1 }}><p style={{ fontSize: 12, fontWeight: 600, color: '#0D0D0D', margin: 0 }}>{f.t}</p><p style={{ fontSize: 10.5, color: '#9CA3AF', margin: 0 }}>{f.m}</p></div>
              <span style={{ fontSize: 10, color: f.sc, fontWeight: 600, background: f.sb, borderRadius: 100, padding: '2px 8px' }}>{f.s}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ── ORCHESTRATOR CHAT ── */
export function OrchestratorMock() {
  return (
    <div style={{ background: '#F8F8FA', display: 'grid', gridTemplateColumns: '200px 1fr', minHeight: 480 }}>
      <div style={{ background: '#0D0D0D', padding: '16px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <SideLogo />
        <div style={navItem('')}><span style={navTxt()}>Dashboard</span></div>
        <div style={navItem('', true)}><span style={navTxt(true)}>Orchestrator</span></div>
        <div style={navItem('')}><span style={navTxt()}>Departments</span></div>
        <div style={{ ...sideHead, marginTop: 8 }}>Threads</div>
        <div style={{ ...navItem('', false, true) }}><div><p style={{ fontSize: 11, fontWeight: 600, color: '#ccc', margin: '0 0 2px' }}>Blake → Jordan handoff</p><p style={{ fontSize: 10, color: '#555', margin: 0 }}>Campaign leads</p></div></div>
        <div style={navItem('')}><div><p style={{ fontSize: 11, color: '#666', margin: '0 0 2px' }}>Q3 Content Plan</p><p style={{ fontSize: 10, color: '#444', margin: 0 }}>Sana, Blake, Reese</p></div></div>
        <div style={navItem('')}><div><p style={{ fontSize: 11, color: '#666', margin: '0 0 2px' }}>Finance Review</p><p style={{ fontSize: 10, color: '#444', margin: 0 }}>Morgan, River</p></div></div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', background: '#fff' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #F0F0F2', display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar initials="AX" color="#8B5CF6" slug="alex" size={30} />
          <div><p style={{ fontSize: 13, fontWeight: 700, color: '#0D0D0D', margin: 0 }}>Orchestrator</p><p style={{ fontSize: 10.5, color: '#9CA3AF', margin: 0 }}>Sana, Maya · Blake, Jordan, Dana · human + AI</p></div>
        </div>
        <div style={{ flex: 1, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ maxWidth: '58%', background: '#0D0D0D', borderRadius: '12px 12px 2px 12px', padding: '10px 14px' }}>
              <p style={{ fontSize: 12.5, color: '#fff', margin: 0, lineHeight: 1.6 }}>Run the full Q3 campaign - Blake writes content, Jordan finds leads, Dana manages pipeline. Keep me posted.</p>
              <p style={{ fontSize: 9.5, color: 'rgba(255,255,255,.3)', margin: '4px 0 0', textAlign: 'right' }}>You · 9:14 AM</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <Avatar initials="AX" color="#8B5CF6" slug="alex" size={26} />
            <div style={{ maxWidth: '68%', background: '#F4F4F6', borderRadius: '2px 12px 12px 12px', padding: '10px 14px' }}>
              <p style={{ fontSize: 12.5, color: '#0D0D0D', margin: '0 0 8px', lineHeight: 1.6 }}>Got it. Campaign kicked off across your team:</p>
              {/* A teammate sits in the same delegation list as the agents: work is assigned
                  by what the job needs, not by whether the assignee is a person. */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 6 }}>
                {([
                  { slug: 'blake', c: '#EC4899', t: 'Blake - 12 LinkedIn posts + email sequence', s: '✓ done', sc: '#22C55E' },
                  { slug: 'human-lead', c: '#64748B', t: 'Sana - brand story + final copy pass', s: '→ in progress', sc: '#6D28D9', human: true },
                  { slug: 'sales-jordan', c: '#22C55E', t: 'Jordan - sourcing 200 leads via Apollo', s: '→ running', sc: '#2563EB' },
                  { slug: 'sales-dana', c: '#F59E0B', t: 'Dana - setting up HubSpot pipeline', s: 'waiting', sc: '#9CA3AF' },
                ] as { slug: string; c: string; t: string; s: string; sc: string; human?: boolean }[]).map(r => (
                  <div key={r.t} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Avatar initials="" color={r.c} slug={r.slug} size={18} />
                    <span style={{ fontSize: 11.5, color: '#374151' }}>{r.t}</span>
                    {r.human && <span style={{ fontSize: 8, fontWeight: 800, color: '#6D28D9', background: '#F5F3FF', border: '1px solid #DDD6FE', borderRadius: 100, padding: '1px 5px', letterSpacing: '.3px' }}>HUMAN</span>}
                    <span style={{ fontSize: 9.5, color: r.sc, fontWeight: 600 }}>{r.s}</span>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: 9.5, color: '#9CA3AF', margin: 0 }}>Orchestrator · 9:14 AM</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <Avatar initials="BL" color="#EC4899" slug="blake" size={26} />
            <div style={{ maxWidth: '65%', background: '#FDF2F8', border: '1px solid rgba(236,72,153,.1)', borderRadius: '2px 12px 12px 12px', padding: '10px 14px' }}>
              <p style={{ fontSize: 12.5, color: '#0D0D0D', margin: '0 0 4px', lineHeight: 1.6 }}>Done! 12 posts published. &quot;AI vs Chatbots&quot; is trending - 340 impressions in 2h. Passing warm leads to Jordan now.</p>
              <p style={{ fontSize: 9.5, color: '#EC4899', margin: 0, fontWeight: 500 }}>Blake · Marketing · 10:48 AM</p>
            </div>
          </div>
          {/* The hand-off runs both ways: the agent drafts, the person sharpens it and
              sends it back. Without this the thread reads as AI-only with a human watching. */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <Avatar initials="SA" color="#64748B" slug="human-lead" size={26} />
            <div style={{ maxWidth: '65%', background: '#F5F3FF', border: '1px solid #DDD6FE', borderRadius: '2px 12px 12px 12px', padding: '10px 14px' }}>
              <p style={{ fontSize: 12.5, color: '#0D0D0D', margin: '0 0 4px', lineHeight: 1.6 }}>Sharpened the hook and locked the brand story - Blake&apos;s draft was solid. Sending it back to schedule.</p>
              <p style={{ fontSize: 9.5, color: '#6D28D9', margin: 0, fontWeight: 500 }}>Sana · Head of Growth · Human · 11:02 AM</p>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 10, padding: '10px 16px', flexWrap: 'wrap' }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1.5L2 3.5V7C2 10 4.5 12.5 7 13.5C9.5 12.5 12 10 12 7V3.5L7 1.5Z" stroke="#F59E0B" strokeWidth="1.3" strokeLinejoin="round" /></svg>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#92400E' }}>Casey wants to send 250 cold emails - waiting on</span>
              {/* The approver is a named person, not an anonymous gate - the sign-off above
                  the work is where "you stay in control" actually lives. */}
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Avatar initials="MA" color="#64748B" slug="human-ops" size={18} />
                <span style={{ fontSize: 12, fontWeight: 700, color: '#92400E' }}>Maya · Ops Lead</span>
              </span>
              <span style={{ background: '#0D0D0D', color: '#fff', borderRadius: 7, padding: '5px 12px', fontSize: 11.5, fontWeight: 700 }}>Approve</span>
              <span style={{ border: '1px solid #E8E8EC', borderRadius: 7, padding: '5px 12px', fontSize: 11.5, fontWeight: 500, color: '#6B7280' }}>Review</span>
            </div>
          </div>
        </div>
        <div style={{ padding: '11px 16px', borderTop: '1px solid #F0F0F2' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#F4F4F6', borderRadius: 10, padding: '8px 14px' }}>
            <span style={{ fontSize: 12.5, color: '#C4C4CC', flex: 1 }}>Message your team…</span>
            <svg width="14" height="14" viewBox="0 0 15 15" fill="none"><path d="M2 7.5h11M8 3.5l4 4-4 4" stroke="#9CA3AF" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── AI TEAM ── */
export function TeamMock() {
  // Humans lead the list on purpose: the product is a mixed team, and a roster that
  // shows only AI reads as "replaces your people" - the opposite of the promise.
  type Member = { i: string; c: string; slug?: string; n: string; r: string; t: string; p: number; human?: boolean }
  // Row 1 is your people, rows 2-3 are the AI. Reading order does the explaining:
  // humans set direction and sign off, AI carries the volume underneath.
  const team: Member[] = [
    { i: 'YO', c: '#0D0D0D', slug: 'human-founder', n: 'You', r: 'Founder · Strategy', t: 'Set Q3 goals · approved 3 campaigns', p: 100, human: true },
    { i: 'SA', c: '#64748B', slug: 'human-lead', n: 'Sana', r: 'Head of Growth', t: 'Reviewing Blake’s Q3 drafts', p: 70, human: true },
    { i: 'MA', c: '#64748B', slug: 'human-ops', n: 'Maya', r: 'Ops Lead', t: 'Cleared 2 escalations from Harper', p: 85, human: true },
    { i: 'BL', c: '#EC4899', slug: 'blake', n: 'Blake', r: 'Content · Marketing', t: 'Writing Q3 posts - 8/12 done', p: 66 },
    { i: 'JO', c: '#22C55E', slug: 'sales-jordan', n: 'Jordan', r: 'SDR · Sales', t: 'Enriching 48 leads from campaign', p: 40 },
    { i: 'HA', c: '#3B82F6', slug: 'hr-harper', n: 'Harper', r: 'HR Director · People', t: '47 tickets resolved · NPS 78', p: 90 },
    { i: 'RE', c: '#EC4899', slug: 'reese', n: 'Reese', r: 'SEO · Marketing', t: 'Competitor keyword audit running', p: 55 },
    { i: 'MO', c: '#8B5CF6', slug: 'morgan', n: 'Morgan', r: 'CFO · Finance', t: 'Weekly P&L sent to Slack', p: 100 },
    { i: 'DA', c: '#22C55E', slug: 'sales-dana', n: 'Dana', r: 'AE · Sales', t: 'Booked 6 demos this week', p: 45 },
  ]
  const dotColor = (i: string) => (i === 'NR' ? '#F59E0B' : '#22C55E')
  return (
    <div style={{ background: '#F8F8FA', display: 'grid', gridTemplateColumns: '200px 1fr', minHeight: 440 }}>
      <div style={{ background: '#0D0D0D', padding: '16px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <SideLogo />
        <div style={navItem('')}><span style={navTxt()}>Dashboard</span></div>
        <div style={navItem('')}><span style={navTxt()}>Orchestrator</span></div>
        <div style={navItem('', true)}><span style={navTxt(true)}>Departments</span></div>
        <div style={{ ...sideHead, marginTop: 8 }}>Active now</div>
        {team.map(m => (
          <div key={m.n} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '6px 9px' }}>
            <Avatar initials={m.i} color={m.c} slug={m.slug} size={18} />
            <span style={{ fontSize: 11, color: '#777' }}>{m.n}</span>
            <div style={{ marginLeft: 'auto', width: 5, height: 5, background: dotColor(m.i), borderRadius: '50%' }} />
          </div>
        ))}
      </div>
      <div style={{ padding: '22px 28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div><h3 style={{ fontSize: 15, fontWeight: 800, color: '#0D0D0D', margin: '0 0 2px' }}>Your Team</h3><p style={{ fontSize: 11, color: '#9CA3AF', margin: 0 }}>3 people + 12 AI employees · working together</p></div>
          <div style={{ padding: '6px 14px', background: '#0D0D0D', borderRadius: 7, fontSize: 11, fontWeight: 600, color: '#fff' }}>+ Hire Department</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
          {team.map(m => (
            <div key={m.n} style={{ background: '#fff', border: `1px solid ${m.human ? '#DDD6FE' : '#EBEBED'}`, borderRadius: 12, padding: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Avatar initials={m.i} color={m.c} slug={m.slug} size={30} />
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontSize: 12, fontWeight: 700, color: '#0D0D0D', margin: 0 }}>
                    {m.n}
                    {m.human && (
                      <span style={{ marginLeft: 5, fontSize: 8, fontWeight: 800, color: '#6D28D9', background: '#F5F3FF', border: '1px solid #DDD6FE', borderRadius: 100, padding: '1px 5px', letterSpacing: '.3px', verticalAlign: 'middle' }}>HUMAN</span>
                    )}
                  </p>
                  <p style={{ fontSize: 10, color: '#9CA3AF', margin: 0 }}>{m.r}</p>
                </div>
                <div style={{ marginLeft: 'auto', width: 6, height: 6, background: dotColor(m.i), borderRadius: '50%' }} />
              </div>
              <p style={{ fontSize: 10.5, color: '#6B7280', margin: '0 0 7px', lineHeight: 1.5 }}>{m.t}</p>
              <div style={{ background: '#F3F4F6', borderRadius: 100, height: 3, overflow: 'hidden' }}><div style={{ width: `${m.p}%`, height: '100%', background: m.c, borderRadius: 100 }} /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ── HIRING PIPELINE ── */
export function HiringMock() {
  return (
    <div style={{ background: '#F8F8FA', display: 'grid', gridTemplateColumns: '200px 1fr', minHeight: 400 }}>
      <div style={{ background: '#0D0D0D', padding: '16px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <SideLogo />
        <div style={navItem('')}><span style={navTxt()}>Dashboard</span></div>
        <div style={navItem('')}><span style={navTxt()}>Orchestrator</span></div>
        <div style={{ ...sideHead, marginTop: 8 }}>People &amp; Work</div>
        <div style={navItem('')}><span style={navTxt()}>Work</span></div>
        <div style={navItem('', true)}><span style={navTxt(true)}>Hiring</span></div>
        <div style={navItem('')}><span style={navTxt()}>Marketplace</span></div>
      </div>
      <div style={{ padding: '20px 24px', overflowX: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div><h3 style={{ fontSize: 15, fontWeight: 800, color: '#0D0D0D', margin: '0 0 2px' }}>Hiring</h3><p style={{ fontSize: 11, color: '#9CA3AF', margin: 0 }}>Source → Screen → Interview → Offer → Deploy</p></div>
          <div style={{ display: 'flex', gap: 8 }}><div style={{ padding: '5px 12px', border: '1px solid #E8E8EC', borderRadius: 7, fontSize: 11, color: '#374151' }}>Refresh</div><div style={{ padding: '5px 12px', background: '#0D0D0D', borderRadius: 7, fontSize: 11, fontWeight: 600, color: '#fff' }}>+ New Requisition</div></div>
        </div>
        <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#0D0D0D', color: '#fff', padding: '5px 11px', borderRadius: 7, fontSize: 11, fontWeight: 600 }}>Data Analyst · Engineering <span style={{ background: 'rgba(255,255,255,.15)', borderRadius: 100, padding: '1px 6px', fontSize: 8.5 }}>open</span></div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#fff', border: '1px solid #E8E8EC', padding: '5px 11px', borderRadius: 7, fontSize: 11, color: '#374151' }}>Marketing Manager <span style={{ background: '#EFF6FF', color: '#2563EB', borderRadius: 100, padding: '1px 6px', fontSize: 8.5, fontWeight: 600 }}>sourcing</span></div>
        </div>
        <div style={{ background: '#fff', border: '1px solid #EBEBED', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ padding: '9px 14px', borderBottom: '1px solid #F0F0F2', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><p style={{ fontSize: 11.5, fontWeight: 700, color: '#0D0D0D', margin: 0 }}>Pipeline · Data Analyst</p><span style={{ fontSize: 10, color: '#9CA3AF' }}>3 candidates</span></div>
          <div style={{ overflowX: 'auto', padding: '12px 14px' }}>
            <div style={{ display: 'flex', gap: 10, minWidth: 740 }}>
              {[
                { h: 'Sourced', n: '2', hc: '#9CA3AF', cards: [{ n: 'James W.', s: 'Human · LinkedIn', c: '#6B7280', ai: false }, { n: 'DataMind', s: 'AI Agent · internal', c: '#8B5CF6', ai: true }], next: 'Next →' },
                { h: 'Screened', n: '1', hc: '#9CA3AF', cards: [{ n: 'Priya M.', s: 'Referral · 8/10', c: '#6B7280', ai: false }], next: 'Interview →' },
              ].map(col => (
                <div key={col.h} style={{ flex: 1, minWidth: 120 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 7 }}><span style={{ fontSize: 9, fontWeight: 700, color: col.hc, textTransform: 'uppercase', letterSpacing: '.5px' }}>{col.h}</span><span style={{ background: '#F4F4F5', color: '#9CA3AF', borderRadius: 100, padding: '1px 5px', fontSize: 8.5, fontWeight: 600 }}>{col.n}</span></div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {col.cards.map(cd => (
                      <div key={cd.n} style={{ background: '#FAFAFA', border: '1px solid #EBEBED', borderRadius: 7, padding: '8px 10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 3 }}><div style={{ width: 14, height: 14, background: cd.c, borderRadius: 3, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{cd.ai && <span style={{ fontSize: 6, fontWeight: 800, color: '#fff' }}>AI</span>}</div><span style={{ fontSize: 11, fontWeight: 600, color: '#0D0D0D' }}>{cd.n}</span></div>
                        <p style={{ fontSize: 9.5, color: '#9CA3AF', margin: '0 0 6px' }}>{cd.s}</p>
                        <div style={{ display: 'flex', gap: 3 }}><div style={{ flex: 1, background: '#0D0D0D', color: '#fff', borderRadius: 4, padding: '3px 0', fontSize: 9, fontWeight: 600, textAlign: 'center' }}>{col.next}</div><div style={{ background: '#fff', border: '1px solid #EBEBED', borderRadius: 4, padding: '3px 5px', fontSize: 9, color: '#9CA3AF' }}>✕</div></div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {['Interviewed', 'Offer'].map(h => (
                <div key={h} style={{ flex: 1, minWidth: 120 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 7 }}><span style={{ fontSize: 9, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '.5px' }}>{h}</span><span style={{ background: '#F4F4F5', color: '#9CA3AF', borderRadius: 100, padding: '1px 5px', fontSize: 8.5, fontWeight: 600 }}>0</span></div>
                  <div style={{ border: '1.5px dashed #EBEBED', borderRadius: 7, padding: 14, textAlign: 'center' }}><p style={{ fontSize: 9.5, color: '#D4D4D8', margin: 0 }}>Empty</p></div>
                </div>
              ))}
              <div style={{ flex: 1, minWidth: 120 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 7 }}><span style={{ fontSize: 9, fontWeight: 700, color: '#22C55E', textTransform: 'uppercase', letterSpacing: '.5px' }}>Deployed</span><span style={{ background: '#F0FDF4', color: '#16A34A', borderRadius: 100, padding: '1px 5px', fontSize: 8.5, fontWeight: 600 }}>1</span></div>
                <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 7, padding: '8px 10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 3 }}><div style={{ width: 14, height: 14, background: '#22C55E', borderRadius: 3, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: 6, fontWeight: 800, color: '#fff' }}>AI</span></div><span style={{ fontSize: 11, fontWeight: 600, color: '#0D0D0D' }}>AnalyticsPro</span></div>
                  <p style={{ fontSize: 9.5, color: '#16A34A', margin: 0, fontWeight: 500 }}>Active · $299/mo</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
