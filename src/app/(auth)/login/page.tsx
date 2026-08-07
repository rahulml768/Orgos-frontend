'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { warmBackend } from '@/lib/warmBackend'
import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'
import { authApi } from '@/lib/api/auth.api'
import { useAuthStore } from '@/stores/auth.store'
import { setAuthSession } from '@/lib/auth/session'
import { authDestination, nextParam } from '@/lib/auth/post-auth'
import { ROUTES } from '@/lib/constants'
import { OrgOsLogo } from '@/components/ui/OrgOsLogo'

export default function LoginPage() {
  const router = useRouter()
  const { setUserProfile, setActiveWorkspace, setWorkspaceAccess } = useAuthStore()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Wake the (possibly cold) backend while the user types, so sign-in is fast.
  useEffect(() => { warmBackend() }, [])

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
      router.push(authDestination(result, nextParam()))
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
    <div className="flex min-h-[100dvh] flex-col overflow-x-hidden lg:flex-row">
      {/* ── Left panel ── */}
      <div className="flex w-full flex-col justify-center bg-white px-6 py-10 sm:px-10 lg:w-130 lg:shrink-0 lg:px-14">
        <div className="mb-13">
          <OrgOsLogo />
        </div>

        <h1 className="mb-2 text-[24px] font-extrabold tracking-[-0.5px] text-[#0D0D0D]">Welcome back</h1>
        <p className="mb-7 text-[13.5px] text-[#72727E]">Sign in to your command center</p>

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]">Email address</span>
            <input
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              suppressHydrationWarning
              className="h-10 w-full rounded-[10px] border-[1.5px] border-[#E8E8EC] bg-white px-3.5 text-[13.5px] text-[#0D0D0D] outline-none transition focus:border-[#0D0D0D] focus:shadow-[0_0_0_3px_rgba(13,13,13,.07)]"
            />
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]">Password</span>
              <span className="cursor-pointer text-[12px] text-[#72727E] hover:text-[#0D0D0D]">Forgot password?</span>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                suppressHydrationWarning
                className="h-10 w-full rounded-[10px] border-[1.5px] border-[#E8E8EC] bg-white pl-3.5 pr-10 text-[13.5px] text-[#0D0D0D] outline-none transition focus:border-[#0D0D0D] focus:shadow-[0_0_0_3px_rgba(13,13,13,.07)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[7px] text-[#A1A1AA] transition hover:bg-[#F4F4F5] hover:text-[#0D0D0D]"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {error && <p className="text-[13px] text-red-500">{error}</p>}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#0D0D0D] text-[13.5px] font-bold text-white transition hover:bg-[#262626] disabled:opacity-60"
          >
            {loading ? 'Signing in…' : (
              <>
                Continue
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                  <path d="M2.5 7.5h10M8.5 3.5l4 4-4 4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-[13px] text-[#72727E]">
          Don&apos;t have an account?{' '}
          <Link href={ROUTES.SIGNUP} className="ml-1 font-bold text-[#0D0D0D] hover:underline">
            Sign up
          </Link>
        </p>
      </div>

      {/* ── Right dark panel ── */}
      <div className="relative hidden flex-1 flex-col justify-center overflow-hidden bg-[#0A0A0A] px-8 py-12 lg:flex lg:px-18 lg:py-16">
        {/* Dot grid */}
        <div className="auth-dot-grid pointer-events-none absolute inset-0" />
        {/* Glow */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,.035),transparent_65%)]" />

        <div className="relative z-10">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-3.5 py-1.5">
            <span className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.8px] text-white/45">AI + Human · Orchestrated</span>
          </div>

          <h2 className="mb-5 text-[52px] font-extrabold leading-[1.04] tracking-[-1.8px]">
            <span className="block text-white">Your whole team.</span>
            <span className="block text-[#444]">One login away.</span>
          </h2>

          <p className="mb-11 max-w-90 text-[15px] leading-[1.75] text-white/38">
            Marketing, Sales, Support, HR and Finance - AI employees that work alongside your people, orchestrated end-to-end, with you always in control.
          </p>

          {/* Integration pills */}
          <div className="mb-10 flex flex-wrap gap-2">
            {([
              ['HubSpot', 'bg-brand-hubspot'],
              ['Slack', 'bg-brand-slack'],
              ['Gmail', 'bg-[#EA4335]'],
              ['LinkedIn', 'bg-brand-linkedin'],
              ['Salesforce', 'bg-brand-salesforce'],
            ] as [string, string][]).map(([label, bg]) => (
              <div key={label} className="flex items-center gap-[7px] rounded-full border border-white/8 bg-white/5 px-3.5 py-1.5">
                <div className={`h-3.5 w-3.5 shrink-0 rounded ${bg}`} />
                <span className="text-[12px] font-medium text-white/45">{label}</span>
              </div>
            ))}
            <div className="rounded-full border border-white/7 bg-white/3 px-3.5 py-1.5">
              <span className="text-[12px] font-medium text-white/20">+10 more</span>
            </div>
          </div>

          {/* Feature list */}
          <div className="flex flex-col gap-2.5">
            {[
              'Multi-agent orchestration across every department',
              'Human-in-the-loop control and approvals',
              'Works alongside your existing human team',
              'Enterprise-grade security and compliance',
            ].map(text => (
              <div key={text} className="flex items-center gap-2.5">
                <div className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] bg-white/[.07]">
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                    <path d="M1.5 5l2.5 2.5 5-5" stroke="rgba(255,255,255,.55)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <span className="text-[13px] text-white/30">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
