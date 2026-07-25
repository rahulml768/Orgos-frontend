'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { invitationsApi } from '@/lib/api/invitations.api'
import { authApi } from '@/lib/api/auth.api'
import { useAuthStore } from '@/stores/auth.store'
import { clearAuthSession, setAuthSession } from '@/lib/auth/session'
import { ROUTES } from '@/lib/constants'
import { OrgOsLogo } from '@/components/ui/OrgOsLogo'
import { Loader2, UserCheck } from 'lucide-react'

const inputCls =
  'h-10 w-full rounded-[10px] border-[1.5px] border-[#E8E8EC] bg-white px-3.5 text-[13.5px] text-[#0D0D0D] outline-none focus:border-[#0D0D0D]'

export default function AcceptInvitePage() {
  const params = useParams()
  const router = useRouter()
  const token = params.token as string
  const { accessToken, userProfile, setUserProfile, setActiveWorkspace, setWorkspaceAccess } = useAuthStore()

  const [invite, setInvite] = useState<Awaited<ReturnType<typeof invitationsApi.getPublic>> | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [fatalError, setFatalError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [mode, setMode] = useState<'signup' | 'login'>('signup')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    void (async () => {
      try {
        const data = await invitationsApi.getPublic(token)
        setInvite(data)
        setEmail(data.email)
      } catch {
        setFatalError('This invitation link is invalid or has expired.')
      } finally {
        setLoading(false)
      }
    })()
  }, [token])

  const loggedInEmail = (userProfile?.email ?? '').trim().toLowerCase()
  const inviteEmail = (invite?.email ?? '').trim().toLowerCase()
  const emailMismatch = !!accessToken && !!loggedInEmail && !!inviteEmail && loggedInEmail !== inviteEmail
  const alreadyLoggedInAsInvited = !!accessToken && !!loggedInEmail && loggedInEmail === inviteEmail

  const finishAccept = async () => {
    setSubmitting(true)
    setFieldError('')
    try {
      let authToken = emailMismatch ? undefined : (accessToken ?? undefined)

      if (!authToken) {
        if (!password) {
          setFieldError(mode === 'login' ? 'Enter your password to sign in.' : 'Create a password to continue.')
          return
        }
        if (mode === 'login') {
          const login = await authApi.login(email.trim(), password)
          setAuthSession(login.access_token)
          authToken = login.access_token
        }
      }

      const result = await invitationsApi.accept(
        token,
        mode === 'signup' && !alreadyLoggedInAsInvited && !authToken
          ? { password, email }
          : { email },
        authToken,
      )

      clearAuthSession()
      setAuthSession(result.access_token)
      setUserProfile(result.user as never)
      setActiveWorkspace({
        id: (result.company_id ?? '') as string,
        name: result.company_name ?? invite?.company_name ?? 'Workspace',
        onboarding_completed: true,
      } as never)
      setWorkspaceAccess(result.access ?? null)

      if (!result.access) {
        try {
          const me = await authApi.me(result.access_token)
          setWorkspaceAccess(me.access ?? null)
        } catch { /* RBAC may not be available yet */ }
      }

      router.push(ROUTES.DASHBOARD)
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
      setFieldError(msg ?? 'Could not accept invitation. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F8FA]">
        <Loader2 size={20} className="animate-spin text-[#9CA3AF]" />
      </div>
    )
  }

  const teamLabel = invite?.department_name
    ? `${invite.department_name} team`
    : 'the workspace'

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F8FA] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E8E8EC] bg-white p-8 shadow-sm">
        <OrgOsLogo />

        {fatalError ? (
          <>
            <h1 className="mt-6 text-[17px] font-bold text-[#0D0D0D]">Invitation not found</h1>
            <p className="mt-2 text-[13px] text-[#72727E]">{fatalError}</p>
          </>
        ) : invite && (
          <>
            <h1 className="mt-6 text-[17px] font-bold text-[#0D0D0D]">
              Join {invite.company_name ?? 'Zavorik AI'}
            </h1>
            <p className="mt-1 text-[13px] text-[#72727E]">
              You&apos;ve been invited to join <strong className="text-[#0D0D0D]">{teamLabel}</strong>.
              Set your password below - no company setup needed.
            </p>

            {alreadyLoggedInAsInvited ? (
              <div className="mt-6 space-y-4">
                <div className="rounded-[10px] border border-[#E8E8EC] bg-[#F8F8FA] px-4 py-3">
                  <p className="text-[11.5px] text-[#9CA3AF]">Accepting as</p>
                  <p className="text-[13px] font-semibold text-[#0D0D0D]">{loggedInEmail}</p>
                </div>
                {fieldError && (
                  <p className="text-[12.5px] text-red-500">{fieldError}</p>
                )}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void finishAccept()}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#0D0D0D] text-[13.5px] font-bold text-white disabled:opacity-60"
                >
                  {submitting ? <Loader2 size={16} className="animate-spin" /> : <UserCheck size={16} />}
                  {submitting ? 'Joining…' : 'Join workspace'}
                </button>
              </div>
            ) : (
              <form
                className="mt-6 space-y-3.5"
                onSubmit={e => { e.preventDefault(); void finishAccept() }}
              >
                {emailMismatch && (
                  <div className="rounded-[10px] border border-[#E8E8EC] bg-[#F8F8FA] px-3.5 py-2.5 text-[12.5px] text-[#72727E]">
                    This invite is for <strong className="text-[#0D0D0D]">{invite.email}</strong>.
                    Sign in below with that account to continue.
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]">
                    Email
                  </label>
                  <input
                    aria-label="Email address"
                    className={`${inputCls} cursor-not-allowed bg-[#F4F4F5]`}
                    value={email}
                    readOnly
                    aria-readonly
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]">
                    Password
                  </label>
                  <input
                    aria-label="Password"
                    type="password"
                    className={inputCls}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder={
                      emailMismatch || mode === 'login'
                        ? 'Enter your password'
                        : 'Create a password (min 8 chars)'
                    }
                    minLength={!emailMismatch && mode === 'signup' ? 8 : undefined}
                    required
                  />
                </div>
                {fieldError && (
                  <p className="text-[12.5px] text-red-500">{fieldError}</p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex h-11 w-full items-center justify-center rounded-[10px] bg-[#0D0D0D] text-[13.5px] font-bold text-white disabled:opacity-60"
                >
                  {submitting
                    ? <Loader2 size={16} className="animate-spin" />
                    : emailMismatch || mode === 'login' ? 'Sign in & join' : 'Create password & join'}
                </button>

                {!emailMismatch && (
                  <p className="text-center text-[12px] text-[#9CA3AF]">
                    {mode === 'signup' ? 'Already have an account?' : 'Need a new account?'}{' '}
                    <button
                      type="button"
                      className="font-semibold text-[#0D0D0D]"
                      onClick={() => { setMode(m => m === 'signup' ? 'login' : 'signup'); setPassword('') }}
                    >
                      {mode === 'signup' ? 'Log in instead' : 'Create account'}
                    </button>
                  </p>
                )}
              </form>
            )}
          </>
        )}
      </div>
    </div>
  )
}
