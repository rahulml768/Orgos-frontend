'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { authApi } from '@/lib/api/auth.api'
import { warmBackend } from '@/lib/warmBackend'
import { useAuthStore } from '@/stores/auth.store'
import { useAuthToken } from '@/hooks/useAuthToken'
import { setAuthSession } from '@/lib/auth/session'
import { authDestination, nextParam } from '@/lib/auth/post-auth'
import { resolveLanding } from '@/lib/auth/landing'
import { ROUTES } from '@/lib/constants'
import { AuthDeptCards, AuthShell } from '@/components/auth/AuthShell'
import { GoogleButton } from '@/components/auth/GoogleButton'
import { peekFirstWebsite } from '@/lib/firstTask'
import { reportSignupConversion } from '@/lib/analytics/conversions'

function apiErrorMessage(err: unknown, fallback: string): string {
  const res = (err as { response?: { status?: number; data?: { message?: string; detail?: string; code?: string } } })?.response
  // No response at all: the server was never reached - usually the free-tier backend
  // still waking up, or mid-deploy. Saying so tells the user that retrying will work.
  if (!res) return 'We could not reach our server - it may be waking up. Please try again in 30 seconds.'
  const data = typeof res.data === 'object' ? res.data : undefined
  if (data?.code === 'EMAIL_EXISTS') return '__EMAIL_EXISTS__'
  if (data?.message) return data.message
  if (data?.detail === 'Not Found') return 'Auth API not ready - restart the backend server.'
  if (typeof data?.detail === 'string') return data.detail
  if ((res.status ?? 0) >= 500) return 'Our server hit an error creating your account. Please try again in a minute.'
  return fallback
}



export default function SignupPage() {
  const { isLoaded } = useAuthToken()
  const router = useRouter()
  const { setUserProfile, setActiveWorkspace, setWorkspaceAccess } = useAuthStore()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [emailExists, setEmailExists] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Wake the (possibly cold) backend while the user fills the form.
  useEffect(() => { warmBackend() }, [])
  // Someone who typed their website on the homepage is told what this step is for.
  const [site, setSite] = useState('')
  useEffect(() => {
    try { setSite(new URL(peekFirstWebsite()).hostname.replace(/^www\./, '')) } catch { setSite('') }
  }, [])

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setEmailExists(false)
    try {
      const result = await authApi.signup({ email: email.trim(), password, first_name: firstName, last_name: lastName })
      setAuthSession(result.access_token)
      setUserProfile(result.user)
      const ws = result.active_workspace
      if (ws?.companies) {
        setActiveWorkspace(ws.companies as never)
      } else if (ws?.active_company_id) {
        setActiveWorkspace({
          id: ws.active_company_id,
          name: ws.companies?.name ?? 'Workspace',
          onboarding_completed: true,
        } as never)
      }
      if (result.access) setWorkspaceAccess(result.access)
      // The account exists by this point. Fired here rather than on submit so a failed
      // attempt is never counted as a signup - bidding steers by this number.
      reportSignupConversion()
      router.push(await resolveLanding(authDestination(result, nextParam()), result.access_token))
    } catch (err: unknown) {
      const msg = apiErrorMessage(err, 'Something went wrong.')
      if (msg === '__EMAIL_EXISTS__') setEmailExists(true)
      else setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      mode="signup"
      headline="Hire your first"
      em="department today."
      // Names only what is live on day one (see ALL_ROSTERS) - promising a department at
      // the door that the dashboard marks "coming soon" is a promise broken on arrival.
      copy="Marketing and Sales, staffed and working in minutes. Connect your inbox and Alex reads it - who your clients are, what is open, who is waiting."
      visual={<AuthDeptCards />}
    >
      <h1>
        Create your <em>account</em>
      </h1>
      <p className="zv-sub">
        {site
          ? <>Next: a quick setup. Create your account and your team starts on <strong>{site}</strong>.</>
          : 'Start building your team today - free during early access.'}
      </p>

      <GoogleButton label="Sign up with Google" next={null} />

      <form onSubmit={handleSignup} className="zv-form">
        <div className="zv-row">
          <label className="zv-field">
            <span className="zv-label">First name</span>
            <input
              type="text"
              placeholder="Alex"
              disabled={!isLoaded}
              value={firstName}
              onChange={e => setFirstName(e.target.value)}
              required
              autoComplete="given-name"
              className="zv-input"
            />
          </label>
          <label className="zv-field">
            <span className="zv-label">Last name</span>
            <input
              type="text"
              placeholder="Smith"
              disabled={!isLoaded}
              value={lastName}
              onChange={e => setLastName(e.target.value)}
              required
              autoComplete="family-name"
              className="zv-input"
            />
          </label>
        </div>

        {/* Email - flagged red on the server's EMAIL_EXISTS reply */}
        <label className="zv-field">
          <span className="zv-label">Work email</span>
          <input
            type="email"
            disabled={!isLoaded}
            placeholder="name@company.com"
            value={email}
            onChange={e => { setEmail(e.target.value); setEmailExists(false) }}
            required
            autoComplete="email"
            suppressHydrationWarning
            aria-invalid={emailExists ? 'true' : 'false'}
            className={`zv-input${emailExists ? ' is-error' : ''}`}
          />
          {emailExists && (
            <p className="zv-error">
              This email is already registered.{' '}
              <Link href={ROUTES.LOGIN}>Sign in instead</Link>
            </p>
          )}
        </label>

        <div className="zv-field">
          <label className="zv-label" htmlFor="signup-password">Password</label>
          <div className="zv-input-wrap">
            <input
              id="signup-password"
              disabled={!isLoaded}
              type={showPassword ? 'text' : 'password'}
              placeholder="Min. 8 characters"
              value={password}
              onChange={e => setPassword(e.target.value)}
              minLength={8}
              required
              autoComplete="new-password"
              suppressHydrationWarning
              className="zv-input"
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="zv-eye"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {error && <p className="zv-error">{error}</p>}

        <button type="submit" disabled={loading || !isLoaded} className="zv-btn">
          {loading ? 'Creating account…' : (
            <>
              Create account <ArrowRight size={16} aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <p className="zv-switch">
        Already have an account?
        <Link href={ROUTES.LOGIN}>Sign in</Link>
      </p>
      <p className="zv-fine">No credit card. Nothing to cancel.</p>
    </AuthShell>
  )
}
