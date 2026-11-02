'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { warmBackend } from '@/lib/warmBackend'
import Link from 'next/link'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { authApi } from '@/lib/api/auth.api'
import { useAuthStore } from '@/stores/auth.store'
import { useAuthToken } from '@/hooks/useAuthToken'
import { setAuthSession } from '@/lib/auth/session'
import { authDestination, nextParam } from '@/lib/auth/post-auth'
import { resolveLanding } from '@/lib/auth/landing'
import { ROUTES } from '@/lib/constants'
import { AuthAwayCard, AuthShell } from '@/components/auth/AuthShell'
import { GoogleButton, googleErrorMessage } from '@/components/auth/GoogleButton'

export default function LoginPage() {
  const { isLoaded } = useAuthToken()
  const router = useRouter()
  const { setUserProfile, setActiveWorkspace, setWorkspaceAccess } = useAuthStore()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Wake the (possibly cold) backend while the user types, so sign-in is fast.
  useEffect(() => { warmBackend() }, [])
  // A Google attempt that did not work lands back here with ?error=... - say what happened.
  useEffect(() => {
    const message = googleErrorMessage(new URLSearchParams(window.location.search).get('error'))
    if (message) setError(message)
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const result = await authApi.login(email.trim(), password)
      setAuthSession(result.access_token)
      setUserProfile(result.user)
      const ws = result.active_workspace
      if (ws?.companies) {
        setActiveWorkspace(ws.companies as never)
      } else if (ws?.active_company_id) {
        setActiveWorkspace({
          id: ws.active_company_id,
          name: 'Workspace',
          onboarding_completed: true,
        } as never)
      }
      if (result.access) setWorkspaceAccess(result.access)
      router.push(await resolveLanding(authDestination(result, nextParam()), result.access_token))
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { message?: string; detail?: string } } })?.response?.data
      setError(
        data?.message
          || (data?.detail === 'Not Found' ? 'Auth API not ready - restart the backend server.' : data?.detail)
          || 'Invalid email or password.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      mode="login"
      headline="Your whole team."
      em="One login away."
      // A login page: the reader already bought the pitch and is coming back. What is worth
      // saying is what happened while they were gone - the mailbox pass runs on the
      // heartbeat, so by the time they sign in it is already true.
      copy="Alex read your inbox while you were away - who wrote in, what they asked, and how long they have been waiting. Nothing was sent without you."
      visual={<AuthAwayCard />}
    >
      <h1>
        Welcome <em>back</em>
      </h1>
      <p className="zv-sub">Sign in to your command center.</p>

      <GoogleButton label="Sign in with Google" next={nextParam()} />

      <form onSubmit={handleLogin} className="zv-form">
        <label className="zv-field">
          <span className="zv-label">Email address</span>
          <input
            type="email"
            disabled={!isLoaded}
            placeholder="name@company.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            autoComplete="email"
            suppressHydrationWarning
            className="zv-input"
          />
        </label>

        <div className="zv-field">
          <div className="zv-label-row">
            <label className="zv-label" htmlFor="login-password">Password</label>
            <span className="zv-hint">Forgot password?</span>
          </div>
          <div className="zv-input-wrap">
            <input
              id="login-password"
              disabled={!isLoaded}
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              autoComplete="current-password"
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
          {loading ? 'Signing in…' : (
            <>
              Continue <ArrowRight size={16} aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <p className="zv-switch">
        Don&apos;t have an account?
        <Link href={ROUTES.SIGNUP}>Sign up</Link>
      </p>
    </AuthShell>
  )
}
