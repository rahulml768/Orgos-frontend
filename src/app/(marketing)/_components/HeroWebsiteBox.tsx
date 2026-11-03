'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { AlertTriangle, ArrowRight, Check, Copy, Globe, Info, Loader2 } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { isSignedInBrowser, normalizeWebsite, saveFirstTask, saveFirstWebsite } from '@/lib/firstTask'
import { ALL_ROSTERS, avatarUrl } from './agentRoster'

/**
 * The first thing a visitor gives us: their website.
 *
 * Before asking them to sign up we show them something for it - what we read they sell, a
 * few checks on the site that are facts, what four of the team would start on this week,
 * and one post Quinn has already written for them, under their own logo - so the signup is
 * to keep work they have already seen, not to find out what this is. The address still travels through signup and fills the website field in onboarding
 * (lib/firstTask), so it is never typed twice. Called from the browser, not a server action,
 * so the backend's per-visitor limit sees the visitor and not our server.
 */

type SiteCheck = { id: string; label: string; ok: boolean; note: string; optional?: boolean }
type PlanItem = { slug: string; name: string; role: string; task: string; ready?: boolean }
type Preview = {
  domain: string
  name: string
  sells: string
  audience: string
  logo?: string
  color?: string
  checks: SiteCheck[]
  plan: PlanItem[]
  also?: PlanItem[]
  first_post?: { channel: 'LinkedIn' | 'Instagram'; text: string } | null
}

const API = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1').replace(/\/$/, '')

const STEPS = [
  (d: string) => `Opening ${d}`,
  () => 'Reading what you sell',
  () => 'Checking how Google and AI search see it',
  () => "Planning your team's first week",
  () => 'Writing your first post',
]

export function HeroWebsiteBox() {
  const router = useRouter()
  const [site, setSite] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState<string | null>(null)
  const [step, setStep] = useState(0)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [failed, setFailed] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const result = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!loading) return
    const t = setInterval(() => setStep(s => Math.min(s + 1, STEPS.length - 1)), 1600)
    return () => clearInterval(t)
  }, [loading])

  useEffect(() => {
    if (preview || failed) result.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [preview, failed])

  const goSignUp = (clean: string, plan?: Preview) => {
    saveFirstWebsite(clean)
    // "Save this plan" has to mean it: the plan becomes the first thing they ask Alex, so
    // the same people pick up the same work through the normal flow after onboarding.
    if (plan) saveFirstTask(planAsFirstTask(plan))
    router.push(isSignedInBrowser() ? ROUTES.CHAT : ROUTES.SIGNUP)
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
      if (res.ok && body?.data) setPreview(body.data as Preview)
      else setFailed(body?.message || `We could not read ${domain} from here.`)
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

        {preview && clean && (
          <section
            className={`zx-preview${preview.color ? ' has-brand' : ''}`}
            style={preview.color ? ({ '--brand': preview.color } as CSSProperties) : undefined}
          >
            <header className="zx-preview-head">
              <BrandLogo src={preview.logo} name={preview.name} />
              <div>
                <span className="zx-preview-kicker">Your team has started on {preview.domain}</span>
                <h3>{preview.name}</h3>
                {preview.sells && (
                  <p>{preview.sells.replace(/([^.!?])$/, '$1.')}{preview.audience ? ` For ${preview.audience.replace(/[.!?]+$/, '')}.` : ''}</p>
                )}
              </div>
            </header>

            {preview.first_post && (
              <FirstPost
                key={preview.first_post.text}
                post={preview.first_post}
                name={preview.name}
                logo={preview.logo}
              />
            )}

            {preview.plan.length > 0 && (
              <>
                <h4>Your team&apos;s first week</h4>
                <ul className="zx-preview-plan">
                  {preview.plan.map(p => (
                    <li key={p.slug}>
                      <Image src={avatarUrl(p.slug)} alt="" width={36} height={36} />
                      <div>
                        <strong>{p.name} <span>{p.role}</span></strong>
                        <p>{p.task}</p>
                        {p.ready && <span className="zx-plan-ready"><Check size={12} strokeWidth={2.8} aria-hidden="true" /> Draft ready</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {!!preview.also?.length && <AlsoOnIt people={preview.also} shown={preview.plan.length} />}

            <h4>What we checked</h4>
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

            <footer>
              <button type="button" className="warm-button" onClick={() => goSignUp(clean, preview)}>
                Save this plan and start <ArrowRight size={17} aria-hidden="true" />
              </button>
              <span>Free during early access · No card</span>
            </footer>
          </section>
        )}
      </div>
    </div>
  )
}

/** Everyone in the live departments - what the "more ready" count is measured against. */
const TEAM_SIZE = ALL_ROSTERS.filter(r => r.live).reduce((n, r) => n + r.agents.length, 0)

/**
 * The rest of the team, one at a time: the four in the plan are who starts, not everyone
 * who works. Each line is theirs for this business (same model call as the plan); the
 * faces along the top show who is next.
 */
function AlsoOnIt({ people, shown }: { people: PlanItem[]; shown: number }) {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused || people.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setI(n => (n + 1) % people.length), 2600)
    return () => clearInterval(t)
  }, [paused, people.length])

  const p = people[i]
  const more = Math.max(0, TEAM_SIZE - shown - people.length)
  return (
    <div className="zx-also" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="zx-also-head">
        <h4>The rest of your team is on it too</h4>
        <div className="zx-also-faces">
          {people.map((x, n) => (
            <button key={x.slug} type="button" className={n === i ? 'is-on' : undefined}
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
      {more > 0 && <p className="zx-also-more">+{more} more specialists ready when the work calls for them</p>}
    </div>
  )
}

/** The preview's plan, written as the founder asking Alex for it. */
function planAsFirstTask(p: Preview): string {
  const lines = [`Start on the first-week plan from the preview of ${p.domain}:`]
  for (const item of p.plan) {
    if (item.slug === 'quinn' && p.first_post) {
      lines.push(`- ${item.name} (${item.role}): put the ${p.first_post.channel} post you drafted in my approvals:\n"${p.first_post.text}"`)
    } else {
      lines.push(`- ${item.name} (${item.role}): ${item.task}`)
    }
  }
  lines.push('Check with me before anything is published or sent.')
  return lines.join('\n')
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
 * The post Quinn wrote, typed out the way it would be written, in a frame shaped like the
 * channel it is for - and theirs to copy before they have an account.
 */
function FirstPost({ post, name, logo }: {
  post: { channel: 'LinkedIn' | 'Instagram'; text: string }
  name: string
  logo?: string
}) {
  const [shown, setShown] = useState(0)
  const [copied, setCopied] = useState(false)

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
      await navigator.clipboard.writeText(post.text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      // No clipboard access (an embedded browser): the text is on screen to select.
    }
  }

  const done = shown >= post.text.length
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
        <p className="zx-post-text" aria-hidden="true">
          {post.text.slice(0, shown)}
          {!done && <span className="zx-post-caret" aria-hidden="true" />}
        </p>
        <span className="sr-only">{post.text}</span>
      </div>
      <div className={`zx-post-actions${done ? ' is-ready' : ''}`}>
        <button type="button" onClick={() => void copy()} disabled={!done}>
          {copied ? <><Check size={15} strokeWidth={2.6} aria-hidden="true" /> Copied</> : <><Copy size={15} aria-hidden="true" /> Copy post</>}
        </button>
        <span>Written from your homepage. Nothing posts until you approve it.</span>
      </div>
    </div>
  )
}
