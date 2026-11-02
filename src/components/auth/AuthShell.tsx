import type { ReactNode } from 'react'
import Link from 'next/link'
import { Check, ShieldCheck } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { SITE } from '@/lib/site'
import { AgentraMark } from '@/components/brand/AgentraMark'
import { ALL_ROSTERS, PLANNED_DEPTS, avatarUrl } from '@/app/(marketing)/_components/agentRoster'
import './auth-shell.css'

/**
 * The door into the product, in the public site's palette - cream paper, violet accent,
 * coral highlights - so the step from agentra.live to signing in does not feel like a
 * jump into a different company. Brand panel on the left, the form on the right.
 */
export function AuthShell({
  mode,
  headline,
  em,
  copy,
  visual,
  children,
}: {
  mode: 'login' | 'signup'
  headline: string
  em: string
  copy: string
  visual: ReactNode
  children: ReactNode
}) {
  const faces = ALL_ROSTERS.filter((r) => r.live).flatMap((r) => r.agents).slice(0, 6)
  return (
    <div className="zv-auth">
      <aside className="zv-brand">
        <div className="zv-brand-inner">
          <AuthLogo size="lg" tagline />
          <h2 className="zv-brand-title">
            {headline}
            <br />
            <em>{em}</em>
          </h2>
          <p className="zv-brand-copy">{copy}</p>
          <div className="zv-brand-visual">{visual}</div>
        </div>
        <div className="zv-brand-foot">
          <div className="zv-brand-faces" aria-hidden="true">
            {faces.map((a) => (
              // eslint-disable-next-line @next/next/no-img-element -- fixed 30px decorative avatar
              <img key={a.slug} src={avatarUrl(a.slug)} alt="" width={30} height={30} />
            ))}
          </div>
          <p className="zv-brand-secure">
            <ShieldCheck size={15} aria-hidden="true" /> Your data stays yours - it never trains our models.
          </p>
        </div>
      </aside>

      <main className="zv-auth-form">
        <div className="zv-auth-mobile-logo"><AuthLogo /></div>
        <div className="zv-auth-form-inner">
          <nav className="zv-tabs" aria-label="Account">
            <Link href={ROUTES.LOGIN} aria-current={mode === 'login' ? 'page' : undefined}>Sign in</Link>
            <Link href={ROUTES.SIGNUP} aria-current={mode === 'signup' ? 'page' : undefined}>Create account</Link>
          </nav>
          {children}
        </div>
        <p className="zv-legal">
          By continuing, you agree to our <Link href="/terms">Terms</Link> and{' '}
          <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </main>
    </div>
  )
}

export function AuthLogo({ size = 'md', tagline = false }: { size?: 'md' | 'lg'; tagline?: boolean }) {
  return (
    <Link href="/" className={`zv-logo zv-logo-${size}`} aria-label="Agentra home">
      <AgentraMark size={size === 'lg' ? 64 : 38} />
      <span className="zv-logo-text">
        <strong>Agentra</strong>
        {tagline && <small>{SITE.tagline}</small>}
      </span>
    </Link>
  )
}

/**
 * Login: what the team did while you were away. Illustrative - the real version is
 * built from the workspace's own activity once you are signed in.
 */
export function AuthAwayCard() {
  const rows = [
    { slug: 'blake', name: 'Blake', did: '12 launch posts drafted', state: 'done' },
    { slug: 'sales-jordan', name: 'Jordan', did: '48 new leads enriched', state: 'done' },
    { slug: 'sales-casey', name: 'Casey', did: 'Outreach ready - needs your sign-off', state: 'waiting' },
  ] as const
  return (
    <div className="zv-card">
      <div className="zv-card-head">
        <span><i /> While you were away</span>
        <small>Example</small>
      </div>
      {rows.map((r, i) => (
        <div key={r.name} className={`zv-card-row is-${r.state}`} style={{ animationDelay: `${0.2 + i * 0.12}s` }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- fixed 30px decorative avatar */}
          <img src={avatarUrl(r.slug)} alt="" width={30} height={30} />
          <div>
            <strong>{r.name}</strong>
            <span>{r.did}</span>
          </div>
          {r.state === 'done' ? <em><Check size={13} aria-hidden="true" /></em> : <b>Review</b>}
        </div>
      ))}
    </div>
  )
}

/** Signup: the departments you can start with - status read from the roster. */
export function AuthDeptCards() {
  return (
    <div className="zv-card">
      <div className="zv-card-head">
        <span><i /> Start with</span>
        <small>Next: {PLANNED_DEPTS.join(' · ')}</small>
      </div>
      {ALL_ROSTERS.map((d, i) => (
        <div key={d.dept} className={`zv-card-row${d.live ? '' : ' is-soon'}`} style={{ animationDelay: `${0.2 + i * 0.12}s` }}>
          <div className="zv-card-faces">
            {d.agents.slice(0, 3).map((a) => (
              // eslint-disable-next-line @next/next/no-img-element -- fixed 26px decorative avatar
              <img key={a.slug} src={avatarUrl(a.slug)} alt="" width={26} height={26} />
            ))}
          </div>
          <div>
            <strong>{d.dept}</strong>
            <span>{d.agents.length} specialists</span>
          </div>
          <span className={`zv-status${d.live ? ' is-live' : ''}`}>{d.live ? 'Live' : 'Soon'}</span>
        </div>
      ))}
    </div>
  )
}
