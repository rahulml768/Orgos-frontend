'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle, Check, Loader2, ShieldCheck, X } from 'lucide-react'
import { mcpApi, type McpConsentRequest } from '@/lib/api/mcp.api'
import { useAuthToken } from '@/hooks/useAuthToken'
import { OrgOsLogo } from '@/components/ui/OrgOsLogo'

/**
 * "Allow Claude to use Agentra?" - the consent step of the connector's OAuth flow.
 *
 * Claude or ChatGPT sends the person here from the backend's /authorize with ?request=.
 * The proxy has already made them sign in (it sends a signed-out visitor to /login and
 * back here with the query intact), so this page only reads the request and answers it.
 *
 * The app's name is whatever its registrant typed, so it is never the only thing shown:
 * the page also says where the sign-in code will be sent, and warns when that is not an
 * address we know.
 */

type ErrorBody = { response?: { status?: number; data?: { message?: string } } }

export default function ConnectMcpPage() {
  const { accessToken, isLoaded } = useAuthToken()
  const [requestId, setRequestId] = useState<string | null>(null)
  const [request, setRequest] = useState<McpConsentRequest | null>(null)
  const [error, setError] = useState('')
  const [deciding, setDeciding] = useState<'allow' | 'deny' | null>(null)

  // Read from the URL after mount: useSearchParams would opt the page out of static
  // prerendering and the build would ask for a Suspense boundary around it.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('request')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the URL once, after mount
    if (id) setRequestId(id)
    else setError('This link is missing its connection request. Start again from Claude or ChatGPT.')
  }, [])

  useEffect(() => {
    if (!isLoaded || !requestId) return
    if (!accessToken) {
      // Signed out in this tab but past the proxy (cookie without a stored session).
      const next = window.location.pathname + window.location.search
      window.location.assign(`/login?next=${encodeURIComponent(next)}`)
      return
    }
    void (async () => {
      try {
        setRequest(await mcpApi.getConsent(accessToken, requestId))
      } catch (e) {
        setError((e as ErrorBody)?.response?.data?.message
          || 'This connection request could not be loaded. Start again from Claude or ChatGPT.')
      }
    })()
  }, [isLoaded, accessToken, requestId])

  const decide = async (allow: boolean) => {
    if (!accessToken || !requestId) return
    setDeciding(allow ? 'allow' : 'deny')
    setError('')
    try {
      const redirect = await mcpApi.decideConsent(accessToken, requestId, allow)
      // Back to the assistant - another site, so a full navigation.
      window.location.assign(redirect)
    } catch (e) {
      setDeciding(null)
      setError((e as ErrorBody)?.response?.data?.message || 'Something went wrong. Please try again.')
    }
  }

  if (!request && !error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F8FA]">
        <Loader2 size={20} className="animate-spin text-[#9CA3AF]" />
      </div>
    )
  }

  const host = request?.redirect_hosts.join(', ') || 'an unknown address'

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F8FA] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E8E8EC] bg-white p-8 shadow-sm">
        <OrgOsLogo />

        {!request ? (
          <>
            <h1 className="mt-6 text-[17px] font-bold text-[#0D0D0D]">Can&apos;t connect</h1>
            <p className="mt-2 text-[13px] text-[#72727E]">{error}</p>
          </>
        ) : (
          <>
            <h1 className="mt-6 text-[17px] font-bold text-[#0D0D0D]">
              Connect {request.client_name} to Agentra?
            </h1>
            <p className="mt-1 text-[13px] text-[#72727E]">
              It will work in <strong className="text-[#0D0D0D]">{request.workspace.name}</strong> as{' '}
              <strong className="text-[#0D0D0D]">{request.account}</strong>, with the same access you have.
            </p>

            {request.verified ? (
              <div className="mt-5 flex items-start gap-2.5 rounded-[10px] border border-[#E8E8EC] bg-[#F8F8FA] px-3.5 py-3">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                <p className="text-[12.5px] text-[#3F3F46]">
                  Sign-in will be sent back to <strong>{host}</strong>.
                </p>
              </div>
            ) : (
              <div className="mt-5 flex items-start gap-2.5 rounded-[10px] border border-amber-200 bg-amber-50 px-3.5 py-3">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
                <p className="text-[12.5px] text-amber-900">
                  This is not an app we recognise. Sign-in will be sent to <strong>{host}</strong> - only
                  continue if you started this yourself from that app.
                </p>
              </div>
            )}

            <div className="mt-5 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]">It can</p>
              {[
                'Ask Alex to get work done - he hands it to your departments',
                'See the approvals waiting on you, your tasks and your documents',
              ].map(line => (
                <div key={line} className="flex items-start gap-2 text-[13px] text-[#0D0D0D]">
                  <Check size={15} className="mt-0.5 shrink-0 text-emerald-600" /> {line}
                </div>
              ))}
              <p className="pt-2 text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]">It can&apos;t</p>
              {[
                'Approve anything - emails, posts and sends still wait for you in Agentra',
                'See more of the workspace than your own role allows',
              ].map(line => (
                <div key={line} className="flex items-start gap-2 text-[13px] text-[#0D0D0D]">
                  <X size={15} className="mt-0.5 shrink-0 text-[#9CA3AF]" /> {line}
                </div>
              ))}
            </div>

            {error && <p className="mt-4 text-[12.5px] text-red-500">{error}</p>}

            <div className="mt-6 flex gap-2.5">
              <button
                type="button"
                disabled={!!deciding}
                onClick={() => void decide(false)}
                className="flex h-11 flex-1 items-center justify-center rounded-[10px] border border-[#E8E8EC] bg-white text-[13.5px] font-semibold text-[#0D0D0D] disabled:opacity-60"
              >
                {deciding === 'deny' ? <Loader2 size={16} className="animate-spin" /> : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={!!deciding}
                onClick={() => void decide(true)}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] bg-[#0D0D0D] text-[13.5px] font-bold text-white disabled:opacity-60"
              >
                {deciding === 'allow' ? <Loader2 size={16} className="animate-spin" /> : 'Allow'}
              </button>
            </div>
            <p className="mt-4 text-[11.5px] text-[#9CA3AF]">
              To connect a different workspace, switch to it in Agentra first. You can disconnect any time
              from Settings.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
