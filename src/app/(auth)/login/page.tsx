'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { warmBackend } from '@/lib/warmBackend'
import Link from 'next/link'
import {
  GmailMark, HubSpotMark, LinkedInMark, SalesforceMark, SlackMark, WhatsAppMark,
} from '@/components/brand/logos'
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
        {/* Glow. Violet rather than white: white on near-black is just a lighter patch of
            nothing, and this panel is the only colour a returning user sees on the way in. */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,.16),transparent_65%)]" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,.08),transparent_65%)]" />

        <div className="relative z-10">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-3.5 py-1.5">
            <span className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.8px] text-white/45">AI + Human · Orchestrated</span>
          </div>

          <h2 className="mb-5 text-[52px] font-extrabold leading-[1.12] tracking-[-1.8px]">
            <span className="block text-white">Your whole team.</span>
            {/* The second line carried the sentence and was drawn in #444, which is
                barely above the background - the half of the headline that says what
                this is was the half nobody could read. */}
            {/* pb-[0.12em] because the gradient is painted INTO the glyphs: nothing
                outside the line box gets drawn, so the tail of the "g" and the "y" was
                being sliced off. The white line above needs none of this - "team." has no
                descender to lose. */}
            <span className="block bg-gradient-to-r from-[#A78BFA] to-[#60A5FA] bg-clip-text pb-[0.12em] text-transparent">
              One login away.
            </span>
          </h2>

          {/* THIS IS A LOGIN PAGE, and the person reading it already bought the pitch -
              they are coming back. "AI employees who write your content, run your SEO and
              hire your team" described the product to someone who owns it, in the same
              sentence every competitor uses, and named work three of the five departments
              cannot do yet.
              What is worth saying here is what happened while they were gone. It is also
              the one claim on this page nobody else can make: the mailbox pass runs on the
              heartbeat, so by the time they sign in it is already true. */}
          <p className="mb-11 max-w-90 text-[15px] leading-[1.75] text-white/38">
            She read your inbox while you were away - who wrote in, what they asked, and
            how long they have been waiting. Nothing was sent without you.
          </p>

          {/* Integration pills */}
          <div className="mb-10 flex flex-wrap gap-2">
            {/* The real marks. Coloured squares read as placeholder chips - which is a
                bad thing to look like on the page where someone decides whether the
                product they are signing into is finished. */}
            {[
              { label: 'Slack', mark: <SlackMark size={15} /> },
              { label: 'WhatsApp', mark: <WhatsAppMark size={15} /> },
              { label: 'Gmail', mark: <GmailMark size={15} /> },
              { label: 'LinkedIn', mark: <LinkedInMark size={15} /> },
              { label: 'HubSpot', mark: <HubSpotMark size={15} /> },
              { label: 'Salesforce', mark: <SalesforceMark size={15} /> },
            ].map(({ label, mark }) => (
              <div key={label} className="flex items-center gap-[7px] rounded-full border border-white/8 bg-white/5 px-3.5 py-1.5 transition-colors hover:border-white/16 hover:bg-white/8">
                {mark}
                <span className="text-[12px] font-medium text-white/55">{label}</span>
              </div>
            ))}
            <div className="rounded-full border border-white/7 bg-white/3 px-3.5 py-1.5">
              <span className="text-[12px] font-medium text-white/25">+13 more</span>
            </div>
          </div>

          {/* Feature list */}
          <div className="flex flex-col gap-2.5">
            {/* "Enterprise-grade security and compliance" is gone. Compliance means
                certifications, and naming none of them in front of the exact buyer who
                would ask is a claim that costs more than it earns. What replaced it is
                specific, true, and the thing that actually worries people here. */}
            {[
              'Named specialists, not a chatbot - they do the work and hand it back',
              'You sign off on anything a customer would see',
              'Never invents a number - it says what it could not find',
              'Your data stays yours and never trains our models',
            ].map(text => (
              <div key={text} className="flex items-center gap-2.5">
                <div className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border border-[#8B5CF6]/25 bg-[#8B5CF6]/15">
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                    <path d="M1.5 5l2.5 2.5 5-5" stroke="#A78BFA" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <span className="text-[13px] leading-[1.6] text-white/42">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
