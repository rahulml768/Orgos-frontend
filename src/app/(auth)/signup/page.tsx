'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'
import { authApi } from '@/lib/api/auth.api'
import { warmBackend } from '@/lib/warmBackend'
import { useAuthStore } from '@/stores/auth.store'
import { setAuthSession } from '@/lib/auth/session'
import { authDestination, nextParam } from '@/lib/auth/post-auth'
import { ROUTES } from '@/lib/constants'
import { OrgOsLogo } from '@/components/ui/OrgOsLogo'
import { reportSignupConversion } from '@/lib/analytics/conversions'

function apiErrorMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: { message?: string; detail?: string; code?: string } } })?.response?.data
  if (data?.code === 'EMAIL_EXISTS') return '__EMAIL_EXISTS__'
  if (data?.message) return data.message
  if (data?.detail === 'Not Found') return 'Auth API not ready - restart the backend server.'
  if (typeof data?.detail === 'string') return data.detail
  return fallback
}


const inputBase =
  'h-10 w-full rounded-[10px] border-[1.5px] bg-white px-3.5 text-[13.5px] text-[#0D0D0D] outline-none transition'
const ringOk = 'border-[#E8E8EC] focus:border-[#0D0D0D] focus:shadow-[0_0_0_3px_rgba(13,13,13,.07)]'
const ringError = 'border-[#EF4444] focus:border-[#EF4444] focus:shadow-[0_0_0_3px_rgba(239,68,68,.10)]'

const inputCls = `${inputBase} ${ringOk}`
const fieldCls = (hasError?: boolean) => `${inputBase} ${hasError ? ringError : ringOk}`

export default function SignupPage() {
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
      router.push(authDestination(result, nextParam()))
    } catch (err: unknown) {
      const msg = apiErrorMessage(err, 'Something went wrong.')
      if (msg === '__EMAIL_EXISTS__') setEmailExists(true)
      else setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-hidden lg:flex-row">
      {/* ── Left panel ── */}
      <div className="flex w-full flex-col justify-center bg-white px-6 py-10 sm:px-10 lg:w-130 lg:shrink-0 lg:px-14">
        <div className="mb-12">
          <OrgOsLogo />
        </div>

        <h1 className="mb-2 text-[24px] font-extrabold tracking-[-0.5px] text-[#0D0D0D]">Create your account</h1>
        <p className="mb-7 text-[13.5px] text-[#72727E]">Start building your AI team today</p>

        <form onSubmit={handleSignup} className="flex flex-col gap-4">
          {/* Name row */}
          <div className="flex gap-3">
            <div className="flex flex-1 flex-col gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]">First name</span>
              <input
                type="text"
                placeholder="Alex"
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                required
                className={inputCls}
              />
            </div>
            <div className="flex flex-1 flex-col gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]">Last name</span>
              <input
                type="text"
                placeholder="Smith"
                value={lastName}
                onChange={e => setLastName(e.target.value)}
                required
                className={inputCls}
              />
            </div>
          </div>

          {/* Email - flagged red on the server's EMAIL_EXISTS reply */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]">Work email</span>
            <input
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={e => { setEmail(e.target.value); setEmailExists(false) }}
              required
              suppressHydrationWarning
              aria-invalid={emailExists ? 'true' : 'false'}
              className={fieldCls(emailExists)}
            />
            {emailExists && (
              <p className="text-[11.5px] font-medium text-[#EF4444]">
                This email is already registered.{' '}
                <Link href={ROUTES.LOGIN} className="font-bold text-[#0D0D0D] underline">Sign in instead</Link>
              </p>
            )}
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]">Password</span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Min. 8 characters"
                value={password}
                onChange={e => setPassword(e.target.value)}
                minLength={8}
                required
                suppressHydrationWarning
                className={`${inputCls} pr-10`}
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
            {loading ? 'Creating account…' : (
              <>
                Create account
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                  <path d="M2.5 7.5h10M8.5 3.5l4 4-4 4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-[13px] text-[#72727E]">
          Already have an account?{' '}
          <Link href={ROUTES.LOGIN} className="ml-1 font-bold text-[#0D0D0D] hover:underline">Sign in</Link>
        </p>
      </div>

      {/* ── Right dark panel ── */}
      <div className="relative hidden flex-1 flex-col justify-center overflow-hidden bg-[#0A0A0A] px-8 py-12 lg:flex lg:px-18 lg:py-16">
        <div className="auth-dot-grid pointer-events-none absolute inset-0" />

        <div className="relative z-10">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-3.5 py-1.5">
            <span className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.8px] text-white/45">Grow faster with AI</span>
          </div>

          <h2 className="mb-5 text-[48px] font-extrabold leading-[1.12] tracking-[-1.6px]">
            <span className="block text-white">Hire your first</span>
            {/* Was #444 - the same near-invisible grey the login page already moved off,
                and on the same half of the sentence: the line that says what this IS. */}
            <span className="block bg-gradient-to-r from-[#A78BFA] to-[#60A5FA] bg-clip-text pb-[0.12em] text-transparent">
              AI department today.
            </span>
          </h2>

          {/* Named Sales and Support, which are marked "coming soon" on every other page.
              Promising them at the door is a promise broken on the dashboard thirty
              seconds later - the login page already dropped them for this reason.
              What replaces it is the thing that is true on day one and hard to copy:
              connect the mailbox and she reads it before you have finished setting up. */}
          <p className="mb-12 max-w-90 text-[15px] leading-[1.75] text-white/38">
            Marketing and HR, staffed and working in minutes. Connect your inbox and she
            reads it herself - who your clients are, what is open, who is waiting.
          </p>
          

          <div className="flex flex-col gap-4">
            {[
              { initials: 'MK', color: 'bg-[#EC4899]', label: 'Marketing Department', sub: 'Blake · Content · Reese · SEO · Logan · Ads · 4 AI employees' },
              { initials: 'SL', color: 'bg-[#22C55E]', label: 'Sales Department', sub: 'Dana · Sales Dir. · Casey · AE · Jordan · SDR · 3 AI employees' },
            ].map(({ initials, color, label, sub }) => (
              <div key={label} className="rounded-[14px] border border-white/8 bg-white/4 px-4.5 py-4">
                <div className="mb-1.5 flex items-center gap-2.5">
                  <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white ${color}`}>
                    {initials}
                  </div>
                  <span className="text-[13px] font-bold text-white/70">{label}</span>
                  <div className="ml-auto rounded-full border border-[#22C55E]/25 bg-[#22C55E]/15 px-2 py-0.75">
                    <span className="text-[10px] font-semibold text-[#4ade80]">Active</span>
                  </div>
                </div>
                <p className="text-[12px] text-white/30">{sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
