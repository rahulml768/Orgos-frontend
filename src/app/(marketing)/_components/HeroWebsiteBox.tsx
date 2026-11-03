'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { AlertTriangle, ArrowRight, Check, Globe, Loader2 } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { isSignedInBrowser, normalizeWebsite, saveFirstWebsite } from '@/lib/firstTask'
import { avatarUrl } from './agentRoster'

/**
 * The first thing a visitor gives us: their website.
 *
 * Before asking them to sign up we show them something for it - what we read they sell, a
 * few checks on the site that are facts, and what four of the team would start on this
 * week - so the signup is to keep a plan they have already seen, not to find out what this
 * is. The address still travels through signup and fills the website field in onboarding
 * (lib/firstTask), so it is never typed twice. Called from the browser, not a server action,
 * so the backend's per-visitor limit sees the visitor and not our server.
 */

type SiteCheck = { id: string; label: string; ok: boolean; note: string }
type PlanItem = { slug: string; name: string; role: string; task: string }
type Preview = {
  domain: string
  name: string
  sells: string
  audience: string
  checks: SiteCheck[]
  plan: PlanItem[]
}

const API = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1').replace(/\/$/, '')

const STEPS = [
  (d: string) => `Opening ${d}`,
  () => 'Reading what you sell',
  () => 'Checking how Google and AI search see it',
  () => "Planning your team's first week",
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

  const goSignUp = (clean: string) => {
    saveFirstWebsite(clean)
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
  const checks = preview ? [...preview.checks].sort((a, b) => Number(a.ok) - Number(b.ok)) : []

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

      <div ref={result} aria-live="polite">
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
          <section className="zx-preview">
            <header>
              <span className="zx-preview-kicker">Alex read {preview.domain}</span>
              <h3>{preview.name}</h3>
              {preview.sells && (
                <p>{preview.sells}{preview.audience ? ` For ${preview.audience}.` : ''}</p>
              )}
            </header>

            <h4>What we checked</h4>
            <ul className="zx-preview-checks">
              {checks.map(c => (
                <li key={c.id} className={c.ok ? 'is-ok' : 'is-fix'}>
                  {c.ok
                    ? <Check size={14} strokeWidth={2.6} aria-label="Fine" />
                    : <AlertTriangle size={14} aria-label="Needs a fix" />}
                  <div><strong>{c.label}</strong><span>{c.note}</span></div>
                </li>
              ))}
            </ul>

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
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <footer>
              <button type="button" className="warm-button" onClick={() => goSignUp(clean)}>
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
