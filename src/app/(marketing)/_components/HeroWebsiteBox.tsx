'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle, ArrowRight, Check, ChevronLeft, ChevronRight, Copy, Globe, Info, Loader2, PenLine, ShieldCheck, X,
} from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { isSignedInBrowser, normalizeWebsite, saveFirstTask, saveFirstWebsite } from '@/lib/firstTask'
import { ALL_ROSTERS, avatarUrl } from './agentRoster'

/**
 * The first thing a visitor gives us: their website.
 *
 * Before asking them to sign up we show them something for it - what we read they sell, a
 * few checks on the site that are facts, how the team would split the work (Alex sets the
 * goal, a director plans it, specialists do it, it comes back for approval), and one post
 * Quinn has already written with a picture from their own site - so the signup is to keep
 * work they have already seen, not to find out what this is.
 *
 * Any site can be previewed, so nothing here speaks as if the visitor runs it: it is a
 * preview *for* that company. Acting for it waits for signup and their own connected
 * accounts. The address and the plan travel through signup (lib/firstTask), so nothing is
 * typed twice. Called from the browser, not a server action, so the backend's per-visitor
 * limit sees the visitor and not our server.
 */

type SiteCheck = { id: string; label: string; ok: boolean; note: string; optional?: boolean }
type PlanItem = { slug: string; name: string; role: string; task: string; ready?: boolean }
type Fact = { claim: string; quote: string; source: string }
type Post = { channel: 'LinkedIn' | 'Instagram'; text: string; facts?: Fact[]; headline?: string }
type Preview = {
  domain: string
  name: string
  sells: string
  audience: string
  goal?: string
  why?: { marketing?: string; sales?: string }
  target?: { number: number; unit: string; audience: string[]; basis?: string } | null
  focus?: string
  logo?: string
  color?: string
  checks: SiteCheck[]
  plan: PlanItem[]
  also?: PlanItem[]
  leads?: PlanItem[]
  first_post?: Post | null
  images?: string[]
  image_fits?: boolean
}

const API = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1').replace(/\/$/, '')

const STEPS = [
  (d: string) => `Opening ${d}`,
  () => 'Reading what you sell',
  () => 'Checking how Google and AI search see it',
  () => "Planning your team's first week",
  () => 'Writing your first post',
]

/** The two directors drawn in the flow; their lines come from the same read of the site. */
const DIRECTORS = [
  { dept: 'Marketing', slug: 'taylor', name: 'Taylor', role: 'Marketing Director', fallback: "Turns the goal into this week's marketing plan" },
  { dept: 'Sales', slug: 'sales-dana', name: 'Dana', role: 'Sales Director', fallback: 'Picks which buyers sales goes after first' },
]
const DIRECTOR_SLUGS = new Set(DIRECTORS.map(d => d.slug))

/** Who each specialist's work comes down through. Marketing has no team leads now - Taylor
 *  hands work to the specialists directly - so nobody stands between them. */
const LEAD_OF: Record<string, string> = {}

export function HeroWebsiteBox() {
  const router = useRouter()
  const [site, setSite] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState<string | null>(null)
  const [step, setStep] = useState(0)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [postText, setPostText] = useState<string | null>(null)
  // The founder's own number for the target, when they change the proposed one.
  const [targetNumber, setTargetNumber] = useState<number | null>(null)
  const [failed, setFailed] = useState('')
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const result = useRef<HTMLDivElement>(null)
  const reopen = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!loading) return
    const t = setInterval(() => setStep(s => Math.min(s + 1, STEPS.length - 1)), 1600)
    return () => clearInterval(t)
  }, [loading])

  useEffect(() => {
    if (failed) result.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [failed])

  const closePreview = () => {
    setOpen(false)
    // Back to where they were: the chip that reopens it.
    setTimeout(() => reopen.current?.focus(), 0)
  }

  const goSignUp = (clean: string, plan?: Preview) => {
    const signedIn = isSignedInBrowser()
    // Someone already signed in has finished onboarding for their own company, and a plan for
    // a site they previewed must not wait in the browser to be sent later: nothing is kept.
    if (!signedIn) {
      saveFirstWebsite(clean, (plan ?? preview)?.name)
      // "Save this plan" has to mean it: the plan becomes the first thing they ask Alex, so
      // the same people pick up the same work through the normal flow after onboarding.
      if (plan) saveFirstTask(planAsFirstTask(plan, postText, targetNumber), clean)
    }
    router.push(signedIn ? ROUTES.CHAT : ROUTES.SIGNUP)
  }

  // The same site, planned around the goal the visitor picks: the backend reuses its read of
  // the site, so this is one model call and the card updates in place.
  const [replanning, setReplanning] = useState<string | null>(null)
  const [replanError, setReplanError] = useState('')
  const replan = async (focus: string) => {
    if (!preview) return
    setReplanning(focus)
    setReplanError('')
    try {
      const res = await fetch(`${API}/site-preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ website: preview.domain, focus }),
      })
      const body = await res.json().catch(() => null)
      if (res.ok && body?.data) {
        setPreview(body.data as Preview)
        setPostText(null)
      } else {
        setReplanError(body?.message || 'Alex could not re-plan just now. Try again in a minute.')
      }
    } catch {
      setReplanError('Alex could not re-plan just now. Try again in a minute.')
    } finally {
      setReplanning(null)
    }
  }

  const start = async () => {
    const clean = normalizeWebsite(site)
    if (!clean) {
      setError(site.trim() ? 'That does not look like a website address - try yourcompany.com' : 'Type your website first.')
      input.current?.focus()
      return
    }
    // Someone already signed in has a team; the preview is for people deciding whether to.
    if (isSignedInBrowser()) return goSignUp(clean)

    const domain = new URL(clean).hostname.replace(/^www\./, '')
    setPreview(null)
    setOpen(false)
    setPostText(null)
    setFailed('')
    setStep(0)
    setLoading(domain)
    try {
      const res = await fetch(`${API}/site-preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ website: clean }),
      })
      const body = await res.json().catch(() => null)
      if (res.ok && body?.data) {
        setPreview(body.data as Preview)
        setOpen(true)
      } else {
        setFailed(body?.message || `We could not read ${domain} from here.`)
      }
    } catch {
      setFailed(`We could not read ${domain} from here.`)
    } finally {
      setLoading(null)
    }
  }

  const valid = !!normalizeWebsite(site)
  const clean = normalizeWebsite(site)
  // Real fixes first, then what is fine, then optional extras - so a missing nice-to-have
  // never sits among the problems.
  const rank = (c: SiteCheck) => (c.ok ? 1 : c.optional ? 2 : 0)
  const checks = preview ? [...preview.checks].sort((a, b) => rank(a) - rank(b)) : []

  return (
    <div className="zx-taskbox">
      <form className="zx-sitebox" onSubmit={(e) => { e.preventDefault(); void start() }} noValidate>
        <label htmlFor="zx-first-site" className="sr-only">Your website</label>
        <div className={`zx-sitebar${valid ? ' is-valid' : ''}${error ? ' is-error' : ''}`}>
          <span className="zx-sitebar-icon" aria-hidden="true">
            {valid ? <Check size={17} strokeWidth={2.6} /> : <Globe size={17} />}
          </span>
          <input
            id="zx-first-site"
            ref={input}
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="yourcompany.com"
            value={site}
            maxLength={300}
            aria-invalid={!!error}
            aria-describedby={error ? 'zx-first-site-error' : undefined}
            onChange={(e) => { setSite(e.target.value); if (error) setError('') }}
          />
          <button type="submit" className="warm-button" disabled={!!loading}>
            {loading
              ? <>Reading <Loader2 size={17} className="zx-spin" aria-hidden="true" /></>
              : <>Build my team <ArrowRight size={17} aria-hidden="true" /></>}
          </button>
        </div>
        {error && <p id="zx-first-site-error" className="zx-sitebox-error" role="alert">{error}</p>}
        {!preview && !loading && !failed && (
          <ul className="zx-sitebox-proof">
            <li><Check size={13} strokeWidth={2.6} aria-hidden="true" /> Free during early access</li>
            <li><Check size={13} strokeWidth={2.6} aria-hidden="true" /> No card</li>
            <li><Check size={13} strokeWidth={2.6} aria-hidden="true" /> You approve what matters</li>
          </ul>
        )}
      </form>

      <div ref={result} className="zx-preview-anchor" aria-live="polite">
        {loading && (
          <div className="zx-preview zx-preview-loading">
            <Image src={avatarUrl('alex')} alt="" width={34} height={34} />
            <div>
              <strong>Alex is reading {loading}</strong>
              <ol>
                {STEPS.map((s, i) => (
                  <li key={i} className={i < step ? 'is-done' : i === step ? 'is-now' : undefined}>
                    {i < step ? <Check size={13} strokeWidth={2.6} aria-hidden="true" /> : <span aria-hidden="true" />}
                    {s(loading)}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {failed && clean && (
          <div className="zx-preview zx-preview-failed">
            <p>{failed}</p>
            <button type="button" className="warm-text-link" onClick={() => goSignUp(clean)}>
              Continue to sign up <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        {preview && clean && !open && (
          <button ref={reopen} type="button" className="zx-reopen" onClick={() => setOpen(true)}>
            <BrandLogo src={preview.logo} name={preview.name} />
            <span>Your AI team preview for <strong>{preview.name}</strong> is ready</span>
            <em>Open <ArrowRight size={14} aria-hidden="true" /></em>
          </button>
        )}

        {preview && clean && open && (
          <PreviewWindow name={preview.name} onClose={closePreview}>
          {/* A div, not a section: marketing.css pads every <section> 64px on phones (!important). */}
          <div
            className={`zx-preview${preview.color ? ' has-brand' : ''}`}
            style={preview.color ? ({ '--brand': preview.color } as CSSProperties) : undefined}
          >
            <header className="zx-preview-head">
              <BrandLogo src={preview.logo} name={preview.name} />
              <div>
                <span className="zx-preview-kicker">Your AI team preview is ready for {preview.name}</span>
                <h3>{preview.name}</h3>
                {preview.sells && (
                  <p>{preview.sells.replace(/([^.!?])$/, '$1.')}{preview.audience ? ` For ${preview.audience.replace(/[.!?]+$/, '')}.` : ''}</p>
                )}
              </div>
            </header>

            {/* The post, and beside it what we looked at on their site; under both, full width,
                how the team works on it - with the prospects inside Sales, where they belong. */}
            <div className="zx-preview-top">
            <div>
            {preview.first_post ? (
              <FirstPost
                key={preview.first_post.text}
                post={preview.first_post}
                images={preview.images ?? []}
                imageFits={preview.image_fits}
                name={preview.name}
                logo={preview.logo}
                onEdit={setPostText}
                onStart={() => goSignUp(clean, preview)}
              />
            ) : (
              // No post that passed every check - say why rather than leave the space empty.
              <div className="zx-nopost">
                <div className="zx-post-by">
                  <Image src={avatarUrl('quinn')} alt="" width={22} height={22} />
                  <span><strong>Quinn</strong> writes your first post after signup</span>
                </div>
                <p>
                  {preview.checks.some(c => c.id === 'no_js' && !c.ok)
                    ? `${preview.domain} loads most of its words with JavaScript, so there was too little on the page to write a post we could stand behind.`
                    : `There was not enough on the homepage alone to write a post we could stand behind.`}
                  {' '}After signup Quinn reads the whole site and your notes, and drafts it for your approval.
                </p>
                <button type="button" className="warm-button" onClick={() => goSignUp(clean, preview)}>
                  Start with this AI team <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            )}
            </div>

            <div className="zx-checks-block">
            <h4>What we checked on {preview.domain}</h4>
            <ul className="zx-preview-checks">
              {checks.map(c => (
                <li key={c.id} className={c.ok ? 'is-ok' : c.optional ? 'is-info' : 'is-fix'}>
                  {c.ok
                    ? <Check size={14} strokeWidth={2.6} aria-label="Fine" />
                    : c.optional
                      ? <Info size={14} aria-label="Optional" />
                      : <AlertTriangle size={14} aria-label="Needs a fix" />}
                  <div><strong>{c.label}</strong><span>{c.note}</span></div>
                </li>
              ))}
            </ul>
            </div>
            </div>

            {preview.plan.length > 0 && (
              <TeamFlow
                p={preview}
                busy={replanning}
                error={replanError}
                onPick={(g) => { setTargetNumber(null); void replan(g) }}
                targetNumber={targetNumber}
                onTarget={setTargetNumber}
                sales={<Prospects key={`${preview.domain}|${preview.focus || ''}`} domain={preview.domain} focus={preview.focus || ''} />}
              />
            )}
            {!!preview.also?.length && (
              <AlsoOnIt
                people={preview.also.filter(a => !DIRECTOR_SLUGS.has(a.slug) && a.slug !== 'sales-sam')}
                active={preview.plan.length + DIRECTORS.length + (preview.leads?.length ?? 0) + 1}
                leads={preview.leads?.length ?? 0}
              />
            )}

            <p className="zx-preview-own">
              Anyone can preview a public site. Your team only acts for {preview.domain} once you
              sign up, connect its accounts and approve the work.
            </p>

            <footer>
              <button type="button" className="warm-button" onClick={() => goSignUp(clean, preview)}>
                Save this plan and start <ArrowRight size={17} aria-hidden="true" />
              </button>
              <span>Free during early access · No card</span>
            </footer>

          </div>
          </PreviewWindow>
        )}
      </div>
    </div>
  )
}

/**
 * How the work moves, drawn small: Alex sets the goal, each director turns it into the
 * week's work, the specialists do it, and it comes back to the founder. The thing that
 * separates this from a content generator is the chain, so the chain is what is shown.
 */
function TeamFlow({ p, busy, error, onPick, sales, targetNumber, onTarget }: {
  p: Preview
  busy: string | null
  error: string
  onPick: (goal: string) => void
  targetNumber: number | null
  onTarget: (n: number | null) => void
  /** Shown at the foot of the Sales column: Sam's prospects. */
  sales?: ReactNode
}) {
  const line = (slug: string) => p.also?.find(a => a.slug === slug)?.task
  const draft = p.plan.find(x => x.ready)
  const depts = DIRECTORS
    .map(d => ({ ...d, team: p.plan.filter(x => (x.slug.startsWith('sales-') ? 'Sales' : 'Marketing') === d.dept) }))
    .filter(d => d.team.length)

  return (
    <div className={`zx-flow2${busy ? ' is-busy' : ''}`}>
      <h4>How your AI team works on it</h4>
      <GoalPicker current={p.focus || ''} busy={busy} error={error} onPick={onPick} />
      <div className={`zx-node is-alex${p.target ? ' has-target' : ''}`}>
        <Image src={avatarUrl('alex')} alt="" width={40} height={40} />
        <div>
          <strong>Alex <span>Chief of Staff</span></strong>
          <p>Goal: {p.goal || `Grow ${p.name}`}</p>
        </div>
        {/* The goal as an outcome to measure, not just a direction - labelled as a proposal,
            since it is the model's estimate and the founder sets the real one. */}
        {p.target && (
          <div className="zx-target">
            <span className="zx-target-label">{targetNumber ? 'Your monthly target' : 'Proposed monthly target'}</span>
            <div className="zx-target-num">
              {/* The founder's number wins: they can set it here, and that is what Alex gets. */}
              <input type="number" min={1} max={100000} aria-label={`Monthly target, ${p.target.unit}`}
                value={targetNumber ?? p.target.number}
                onChange={(e) => { const n = Math.round(Number(e.target.value)); onTarget(n >= 1 ? Math.min(n, 100000) : null) }} />
              <em>{p.target.unit}</em>
            </div>
            {p.target.audience.length > 0 && (
              <div className="zx-target-aud">
                <span>From</span>
                {p.target.audience.map(a => <i key={a}>{a}</i>)}
              </div>
            )}
            {p.target.basis && !targetNumber && <p className="zx-target-basis">Rough basis: {p.target.basis}</p>}
            <small>{targetNumber ? 'Set by you - Alex plans to this number.' : 'Illustrative estimate - set your own, or confirm it before anything starts.'}</small>
          </div>
        )}
      </div>
      <div className="zx-flow2-line" aria-hidden="true" />
      <div className="zx-flow2-depts">
        {depts.map(d => (
          <div className="zx-flow2-dept" key={d.dept}>
            <span className="zx-flow2-tag">{d.dept}</span>
            <div className="zx-node is-lead">
              <Image src={avatarUrl(d.slug)} alt="" width={36} height={36} />
              <div>
                <strong>{d.name} <span>{d.role}</span></strong>
                <p>{line(d.slug) || d.fallback}</p>
                {p.why?.[d.dept === 'Sales' ? 'sales' : 'marketing'] && (
                  <p className="zx-why">Why it serves the goal: {p.why[d.dept === 'Sales' ? 'sales' : 'marketing']}</p>
                )}
              </div>
            </div>
            <ul className="zx-preview-plan">
              {d.team.map(x => {
                const lead = p.leads?.find(l => l.slug === LEAD_OF[x.slug])
                const card = (
                  <>
                    <Image src={avatarUrl(x.slug)} alt="" width={32} height={32} />
                    <div>
                      <strong>{x.name} <span>{x.role}</span></strong>
                      <p>{x.task}</p>
                      {x.ready && <span className="zx-plan-ready"><Check size={12} strokeWidth={2.8} aria-hidden="true" /> Draft ready</span>}
                    </div>
                  </>
                )
                // Marketing runs director -> lead -> specialist: the lead's decision sits above
                // the task it turned into, the way the work actually gets handed down.
                return lead ? (
                  <li key={x.slug} className="zx-lead-group">
                    <div className="zx-lead-row">
                      <Image src={avatarUrl(lead.slug)} alt="" width={28} height={28} />
                      <div>
                        <strong>{lead.name} <span>{lead.role}</span></strong>
                        <p>{lead.task}</p>
                      </div>
                    </div>
                    <div className="zx-lead-hands">{card}</div>
                  </li>
                ) : (
                  <li key={x.slug}>{card}</li>
                )
              })}
            </ul>
            {d.dept === 'Sales' && sales}
          </div>
        ))}
      </div>
      <div className="zx-flow2-line" aria-hidden="true" />
      <div className="zx-flow2-end">
        <Check size={14} strokeWidth={2.8} aria-hidden="true" />
        {draft ? '1 draft ready for your approval' : 'Work comes back to you for approval'}
      </div>
    </div>
  )
}

const GOALS = ['Increase sales and conversions', 'Generate qualified leads', 'Grow organic traffic']

/**
 * The founder's say in the plan: pick what the team should focus on - or write it - and see
 * Alex, the directors and the specialists re-plan around it.
 */
function GoalPicker({ current, busy, error, onPick }: {
  current: string
  busy: string | null
  error: string
  onPick: (goal: string) => void
}) {
  const [own, setOwn] = useState(false)
  const [text, setText] = useState('')
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
  const custom = !!current && !GOALS.some(g => same(g, current))
  return (
    <div className="zx-goals">
      <p className="zx-goals-q">What should your team focus on?</p>
      <div className="zx-goals-chips">
        {GOALS.map(g => (
          <button key={g} type="button" className={same(g, current) ? 'is-on' : undefined}
            aria-pressed={same(g, current)} disabled={!!busy} onClick={() => onPick(g)}>
            {g}
          </button>
        ))}
        <button type="button" className={own || custom ? 'is-on' : undefined} aria-expanded={own}
          disabled={!!busy} onClick={() => setOwn(o => !o)}>
          Set my own goal
        </button>
      </div>
      {own && (
        <form className="zx-goals-own" onSubmit={(e) => { e.preventDefault(); if (text.trim()) onPick(text.trim()) }}>
          <input value={text} maxLength={80} placeholder="e.g. More corporate gifting orders"
            aria-label="Your goal" onChange={(e) => setText(e.target.value)} />
          <button type="submit" disabled={!!busy || !text.trim()}>Re-plan</button>
        </form>
      )}
      {busy && (
        <p className="zx-goals-busy" role="status">
          <Loader2 size={14} className="zx-spin" aria-hidden="true" /> Alex is re-planning for “{busy}”
        </p>
      )}
      {error && <p className="zx-goals-error" role="alert">{error}</p>}
    </div>
  )
}

type Prospect = { name: string; website: string; why: string; source: string; fit?: 'high' | 'medium'; evidence?: string }

/**
 * A few real companies that look like the visitor's buyers, found by Sam for the plan on
 * screen - companies only, nobody's name or email - shown at the foot of the Sales column,
 * under the director and the specialist who would go after them. Loaded after the window
 * opens so it never slows it down. Fewer than three clear buyers and it says so in a line:
 * weak leads would cost more trust than none.
 */
function Prospects({ domain, focus }: { domain: string; focus: string }) {
  const [list, setList] = useState<Prospect[] | null>(null)
  useEffect(() => {
    let gone = false
    void (async () => {
      try {
        const res = await fetch(`${API}/site-preview/prospects`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ website: domain, focus }),
        })
        const body = await res.json().catch(() => null)
        if (!gone) setList(res.ok ? (body?.data?.prospects ?? []) : [])
      } catch {
        if (!gone) setList([])
      }
    })()
    return () => { gone = true }
  }, [domain, focus])

  // Fewer than three clear buyers: a line saying so - Dana's and Casey's targets are right
  // above it already - and never weaker companies to fill the space.
  if (list && !list.length) {
    return (
      <div className="zx-leads is-empty">
        <div className="zx-leads-head">
          <Image src={avatarUrl('sales-sam')} alt="" width={26} height={26} />
          <h4>Sam <span>Sales Analyst</span></h4>
        </div>
        <p className="zx-leads-note">
          A quick search did not turn up three clear matches yet. After signup Sam builds the
          named list for Dana and Casey, and nobody is contacted until you approve.
        </p>
      </div>
    )
  }
  return (
    <div className="zx-leads">
      <div className="zx-leads-head">
        <Image src={avatarUrl('sales-sam')} alt="" width={26} height={26} />
        <h4>{list ? `Sam found ${list.length} companies that look like your buyers` : 'Sam is looking for companies like your buyers'}</h4>
      </div>
      {list && <p className="zx-leads-status">Initial research complete · contact enrichment pending</p>}
      {!list ? (
        <ul className="zx-leads-list is-loading" aria-hidden="true">
          {[0, 1, 2].map(i => <li key={i}><span /><span /></li>)}
        </ul>
      ) : (
        <ul className="zx-leads-list">
          {list.map(p => (
            <li key={p.website}>
              <div>
                <strong>{p.name}</strong>
                <a href={`https://${p.website}`} target="_blank" rel="noopener noreferrer nofollow">{p.website}</a>
                {p.fit && <b className={`zx-fit is-${p.fit}`}>{p.fit === 'high' ? 'High fit' : 'Medium fit'}</b>}
              </div>
              <p>{p.why}</p>
              {p.evidence && (
                <p className="zx-evidence">
                  <ShieldCheck size={12} aria-hidden="true" /> From their site: “{p.evidence}”
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="zx-leads-note">
        From one quick web search, not contacted. After signup Sam builds the full list with the
        right people, and Casey writes to them only once you approve.
      </p>
    </div>
  )
}

/** Everyone in the live departments - what "available" is counted against. */
const TEAM_SIZE = ALL_ROSTERS.filter(r => r.live).reduce((n, r) => n + r.agents.length, 0)

/**
 * The next people in line, one at a time, with a line each for this business; above them,
 * how many are on this plan, how many are next and how many more can be switched on - so
 * "available" is never mistaken for "working".
 */
function AlsoOnIt({ people, active, leads }: { people: PlanItem[]; active: number; leads: number }) {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused || people.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setI(n => (n + 1) % people.length), 2600)
    return () => clearInterval(t)
  }, [paused, people.length])

  if (!people.length) return null
  const p = people[i % people.length]
  const available = Math.max(0, TEAM_SIZE - active - people.length)
  return (
    <div className="zx-also" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <ul className="zx-also-counts" aria-label="Your team, in three separate groups">
        <li className="is-active">
          <i /> <strong>{active + 1} assigned</strong>
          <span>working on this plan: Alex, {DIRECTORS.length} directors, {leads ? `${leads} leads, ` : ''}{active - DIRECTORS.length - leads} specialists</span>
        </li>
        <li className="is-next">
          <i /> <strong>{people.length} up next</strong>
          <span>join once the first week&apos;s work is out</span>
        </li>
        {available > 0 && (
          <li>
            <i /> <strong>{available} available</strong>
            <span>more specialists you can switch on</span>
          </li>
        )}
      </ul>
      <p className="zx-also-note">Three separate groups - nobody is counted twice.</p>
      <div className="zx-also-head">
        <h4>Next up</h4>
        <div className="zx-also-faces">
          {people.map((x, n) => (
            <button key={x.slug} type="button" className={n === i % people.length ? 'is-on' : undefined}
              onClick={() => { setI(n); setPaused(true) }} aria-label={`${x.name}, ${x.role}`}>
              <Image src={avatarUrl(x.slug)} alt="" width={28} height={28} />
            </button>
          ))}
        </div>
      </div>
      <div className="zx-also-row" key={p.slug} aria-live="polite">
        <Image src={avatarUrl(p.slug)} alt="" width={36} height={36} />
        <div>
          <strong>{p.name} <span>{p.role}</span></strong>
          <p>{p.task}</p>
        </div>
      </div>
    </div>
  )
}

/** The preview's plan, written as the founder asking Alex for it. */
function planAsFirstTask(p: Preview, editedPost: string | null, targetNumber: number | null): string {
  const from = p.target?.audience.length ? ` from ${p.target.audience.join(', ')}` : ''
  const target = !p.target ? '' : targetNumber
    ? `; my target: ${targetNumber} ${p.target.unit} a month${from}`
    : `; proposed target ${p.target.number} ${p.target.unit} a month${from} - confirm it with me first`
  const lines = [`Start on the first-week plan from the preview of ${p.domain}${p.goal ? ` (goal: ${p.goal}${target})` : ''}:`]
  for (const item of p.plan) {
    if (item.slug === 'quinn' && p.first_post) {
      lines.push(`- ${item.name} (${item.role}): put the ${p.first_post.channel} post you drafted in my approvals:\n"${editedPost ?? p.first_post.text}"`)
    } else {
      lines.push(`- ${item.name} (${item.role}): ${item.task}`)
    }
  }
  lines.push(`Check with me before anything is published or sent, and nothing goes out for ${p.domain} until I have connected its accounts.`)
  return lines.join('\n')
}

/**
 * The preview opens over the page rather than inside it, so the hero keeps its shape and the
 * result has the whole window: two columns on a wide screen, a full-screen sheet on a phone.
 * Closed with the cross, Escape or a click outside; the page behind does not scroll while it
 * is open, and the "save" button stays pinned at its foot.
 */
function PreviewWindow({ name, onClose, children }: { name: string; onClose: () => void; children: ReactNode }) {
  const close = useRef<HTMLButtonElement>(null)
  // Latest handler in a ref, so the set-up below runs once per opening - re-running it on
  // every render would pull focus back to the close button while someone edits the caption.
  const onCloseRef = useRef(onClose)
  useEffect(() => { onCloseRef.current = onClose }, [onClose])
  useEffect(() => {
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    close.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = before
      window.removeEventListener('keydown', onKey)
    }
  }, [])
  if (typeof document === 'undefined') return null
  return createPortal(
    <div className="zx-modal" role="dialog" aria-modal="true" aria-label={`AI team preview for ${name}`}>
      <div className="zx-modal-backdrop" onClick={onClose} />
      <div className="zx-modal-panel">
        <button ref={close} type="button" className="zx-modal-close" onClick={onClose} aria-label="Close the preview">
          <X size={18} aria-hidden="true" />
        </button>
        <div className="zx-modal-scroll">{children}</div>
      </div>
    </div>,
    document.querySelector('.orgos-site') ?? document.body,
  )
}

/** The post's opening line, short enough to sit on a picture - fourteen words at most. */
function headline(text: string): string {
  const first = text.split(/(?<=[.!?])\s|\n/)[0].trim()
  const words = first.split(/\s+/)
  return words.length > 14 ? `${words.slice(0, 14).join(' ').replace(/[,;:]$/, '')}…` : first
}

/** Their own logo, read off their site; their initial if the picture will not load. */
function BrandLogo({ src, name }: { src?: string; name: string }) {
  const [broken, setBroken] = useState(false)
  if (!src || broken) {
    return <span className="zx-preview-logo is-letter" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
  }
  // eslint-disable-next-line @next/next/no-img-element -- their logo, on their own domain
  return <img className="zx-preview-logo" src={src} alt="" width={48} height={48} onError={() => setBroken(true)} />
}

/**
 * The post Quinn wrote, in a frame shaped like the channel: a picture from their own site
 * to flick through, the caption typed out and then editable, and every price or offer in it
 * shown with the words on their page it came from. Theirs to copy before they have an
 * account; nothing is posted from here.
 */
/** The design-card slide, ahead of their photos when none shows what the post is about. */
const DESIGN = '__design__'

function FirstPost({ post, images, imageFits, name, logo, onEdit, onStart }: {
  post: Post
  images: string[]
  imageFits?: boolean
  name: string
  logo?: string
  onEdit: (text: string) => void
  onStart: () => void
}) {
  const [shown, setShown] = useState(0)
  const [copied, setCopied] = useState(false)
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(post.text)
  const [pic, setPic] = useState(0)
  const [broken, setBroken] = useState<string[]>([])

  useEffect(() => {
    const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const step = still ? post.text.length : 3
    const t = setInterval(() => {
      setShown(n => {
        const next = Math.min(n + step, post.text.length)
        if (next >= post.text.length) clearInterval(t)
        return next
      })
    }, 16)
    return () => clearInterval(t)
  }, [post.text])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      // No clipboard access (an embedded browser): the text is on screen to select.
    }
  }

  const pics = images.filter(u => !broken.includes(u))
  // The design card leads when no photo shows what the post is about (or there is none): a
  // photo of a different product under the post reads as a mistake. Their photos stay one
  // arrow away.
  const slides = pics.length && imageFits !== false ? pics : [DESIGN, ...pics]
  const current = slides[pic % slides.length]
  const done = shown >= post.text.length
  const facts = post.facts ?? []
  const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }

  return (
    <div className="zx-post">
      <div className="zx-post-by">
        <Image src={avatarUrl('quinn')} alt="" width={22} height={22} />
        <span><strong>Quinn</strong> already wrote your first {post.channel} post</span>
      </div>
      <div className="zx-post-card">
        <div className="zx-post-head">
          <BrandLogo src={logo} name={name} />
          <div><strong>{name}</strong><span>{post.channel} · Draft</span></div>
        </div>

        <div className={`zx-post-media${current === DESIGN ? ' is-design' : ''} ${post.channel === 'Instagram' ? 'is-square' : 'is-wide'}`}>
          {current === DESIGN ? (
            // A designed card in their colour carrying the post's opening line.
            <>
              <span className="zx-post-media-tag">Design draft</span>
              <p>{post.headline || headline(post.text)}</p>
              <BrandLogo src={logo} name={name} />
            </>
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- their own picture, on their own site */}
              <img src={current} alt={`Picture from ${name}'s website`} onError={() => setBroken(b => [...b, current])} />
              <span className="zx-post-media-tag">From your website</span>
            </>
          )}
          {slides.length > 1 && (
            <>
              <button type="button" className="is-prev" onClick={() => setPic(n => (n - 1 + slides.length) % slides.length)} aria-label="Previous picture">
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button type="button" className="is-next" onClick={() => setPic(n => (n + 1) % slides.length)} aria-label="Next picture">
                <ChevronRight size={18} aria-hidden="true" />
              </button>
              <span className="zx-post-media-count">{(pic % slides.length) + 1} / {slides.length}</span>
            </>
          )}
        </div>

        {editing ? (
          <textarea
            className="zx-post-edit"
            value={text}
            rows={6}
            aria-label="Edit the caption"
            onChange={(e) => { setText(e.target.value); onEdit(e.target.value) }}
          />
        ) : (
          <>
            <p className="zx-post-text" aria-hidden="true">
              {done ? text : post.text.slice(0, shown)}
              {!done && <span className="zx-post-caret" aria-hidden="true" />}
            </p>
            <span className="sr-only">{text}</span>
          </>
        )}

        {/* One quiet line: every offer was matched to their page's own words (backend), and
            the quotes themselves listed under the post read like a legal footnote. */}
        {facts.length > 0 && (
          <p className="zx-facts-line" title={facts.map(f => `“${f.quote}”`).join('\n')}>
            <ShieldCheck size={13} aria-hidden="true" />
            Offers in this post are checked against{' '}
            <a href={facts[0].source} target="_blank" rel="noopener noreferrer">{host(facts[0].source)}</a>
          </p>
        )}
      </div>
      <div className={`zx-post-actions${done ? ' is-ready' : ''}`}>
        <button type="button" onClick={() => void copy()} disabled={!done}>
          {copied ? <><Check size={15} strokeWidth={2.6} aria-hidden="true" /> Copied</> : <><Copy size={15} aria-hidden="true" /> Copy</>}
        </button>
        <button type="button" onClick={() => setEditing(e => !e)} disabled={!done}>
          {editing ? <><Check size={15} strokeWidth={2.6} aria-hidden="true" /> Done</> : <><PenLine size={15} aria-hidden="true" /> Edit</>}
        </button>
        <button type="button" className="is-start" onClick={onStart}>
          Start with this AI team <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
      <p className="zx-post-note">Written from your homepage. Nothing is posted until you connect your accounts and approve it.</p>
    </div>
  )
}
