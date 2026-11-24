'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { AlertTriangle, Check, Loader2, Plug, ShieldCheck, X } from 'lucide-react'
import { mcpApi, type McpConsentRequest } from '@/lib/api/mcp.api'
import { useAuthToken } from '@/hooks/useAuthToken'
import { AgentraMark } from '@/components/brand/AgentraMark'
import { ChatGPTMark, ClaudeMark } from '@/components/brand/logos'
import { AVATAR_VERSION } from '@/lib/avatarVersion'

/**
 * "Connect Claude to Agentra?" - the consent step of the connector's OAuth flow.
 *
 * Claude or ChatGPT sends the person here from the backend's /authorize with ?request=.
 * The proxy has already made them sign in (it sends a signed-out visitor to /login and
 * back here with the query intact), so this page only reads the request and answers it.
 *
 * The app's name is whatever its registrant typed, so it is never the only thing shown:
 * the page also says where the sign-in code will be sent, and warns when that is not an
 * address we know. A known client is shown by its own mark and canonical name, decided by
 * where the code goes - never by the name it registered with.
 */

type ErrorBody = { response?: { status?: number; data?: { message?: string } } }

const INK = '#141414'
const MUTED = '#5e584f'
const LINE = '#ebe3d6'

function knownClient(request: McpConsentRequest): 'claude' | 'chatgpt' | null {
  if (!request.verified) return null
  const hosts = request.redirect_hosts
  if (hosts.every(h => h === 'claude.ai' || h === 'claude.com')) return 'claude'
  if (hosts.every(h => h === 'chatgpt.com' || h === 'chat.openai.com')) return 'chatgpt'
  return null
}

function ClientBadge({ kind }: { kind: 'claude' | 'chatgpt' | null }) {
  return (
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border bg-white shadow-sm" style={{ borderColor: LINE }}>
      {kind === 'claude' ? <ClaudeMark size={30} />
        : kind === 'chatgpt' ? <span style={{ color: INK }}><ChatGPTMark size={28} /></span>
          : <Plug size={24} style={{ color: MUTED }} />}
    </div>
  )
}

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
      <div className="flex min-h-screen items-center justify-center" style={{ background: '#faf6ef' }}>
        <Loader2 size={20} className="animate-spin" style={{ color: MUTED }} />
      </div>
    )
  }

  const kind = request ? knownClient(request) : null
  const appName = kind === 'claude' ? 'Claude' : kind === 'chatgpt' ? 'ChatGPT' : (request?.client_name || 'This app')
  const host = request?.redirect_hosts.join(', ') || 'an unknown address'

  return (
    <div
      className="flex min-h-screen items-center justify-center px-4 py-10"
      style={{ background: 'radial-gradient(900px 500px at 50% -10%, #fbe7f3 0%, #faf6ef 60%)' }}
    >
      <div className="w-full max-w-[440px] rounded-[24px] border bg-white p-7 shadow-[0_30px_70px_-45px_rgba(20,20,20,.45)] sm:p-8" style={{ borderColor: LINE }}>
        {!request ? (
          <>
            <AgentraMark size={30} />
            <h1 className="mt-5 text-[19px] font-semibold" style={{ color: INK }}>Can&apos;t connect</h1>
            <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: MUTED }}>{error}</p>
          </>
        ) : (
          <>
            {/* The two sides being connected. */}
            <div className="flex items-center justify-center gap-3">
              <ClientBadge kind={kind} />
              <div className="flex items-center gap-1" aria-hidden="true">
                <span className="h-px w-5" style={{ background: LINE }} />
                <span className="flex h-6 w-6 items-center justify-center rounded-full" style={{ background: '#e3f6ea' }}>
                  <Check size={13} style={{ color: '#12a150' }} />
                </span>
                <span className="h-px w-5" style={{ background: LINE }} />
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border bg-white shadow-sm" style={{ borderColor: LINE }}>
                <AgentraMark size={30} />
              </div>
            </div>

            <h1 className="mt-6 text-center text-[21px] font-semibold tracking-[-0.3px]" style={{ color: INK }}>
              Connect {appName} to Agentra
            </h1>
            <p className="mt-1.5 text-center text-[13.5px] leading-relaxed" style={{ color: MUTED }}>
              Ask for work from {appName}. Your team in Agentra does it.
            </p>

            {/* Who and where. */}
            <div className="mt-6 flex items-center gap-3 rounded-2xl border px-4 py-3" style={{ borderColor: LINE, background: '#faf6ef' }}>
              <Image src={`/agents/alex.webp?v=${AVATAR_VERSION}`} alt="" width={36} height={36} className="rounded-full" />
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-semibold" style={{ color: INK }}>{request.workspace.name}</p>
                <p className="truncate text-[12.5px]" style={{ color: MUTED }}>{request.account}</p>
              </div>
              <span className="ml-auto shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold" style={{ color: MUTED, border: `1px solid ${LINE}` }}>
                Your access
              </span>
            </div>

            <ul className="mt-5 space-y-2.5">
              {[
                [true, 'Ask Alex for work - he hands it to your departments'],
                [true, 'See your approvals, tasks and documents'],
                [false, 'Approve anything, or change how Agentra sends - emails, posts and sends wait for you in Agentra'],
              ].map(([can, line]) => (
                <li key={String(line)} className="flex items-start gap-2.5 text-[13.5px] leading-snug" style={{ color: INK }}>
                  <span
                    className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full"
                    style={{ background: can ? '#e3f6ea' : '#f4f1ec' }}
                  >
                    {can ? <Check size={11} style={{ color: '#12a150' }} /> : <X size={11} style={{ color: MUTED }} />}
                  </span>
                  {can ? line : <span>Can&apos;t {String(line).charAt(0).toLowerCase() + String(line).slice(1)}</span>}
                </li>
              ))}
            </ul>
            {request.sales_replies_send_directly && (
              <p className="mt-3 rounded-xl px-3.5 py-2.5 text-[12px] leading-relaxed" style={{ background: '#faf6ef', color: MUTED }}>
                One exception you set yourself: your Sales team replies to leads without a per-email
                approval. That stays as it is - connecting {appName} does not change it.
              </p>
            )}

            {kind ? (
              <p className="mt-5 flex items-center gap-1.5 text-[12px]" style={{ color: MUTED }}>
                <ShieldCheck size={14} style={{ color: '#12a150' }} /> Sign-in goes back to <strong style={{ color: INK }}>{host}</strong>
              </p>
            ) : (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
                <p className="text-[12.5px] text-amber-900">
                  We don&apos;t recognise this app. Sign-in will be sent to <strong>{host}</strong> - only continue if
                  you started this yourself from that app.
                </p>
              </div>
            )}

            {error && <p className="mt-4 text-[12.5px] text-red-600">{error}</p>}

            <div className="mt-6 flex gap-2.5">
              <button
                type="button"
                disabled={!!deciding}
                onClick={() => void decide(false)}
                className="flex h-11 flex-1 items-center justify-center rounded-xl border bg-white text-[13.5px] font-semibold disabled:opacity-60"
                style={{ borderColor: LINE, color: INK }}
              >
                {deciding === 'deny' ? <Loader2 size={16} className="animate-spin" /> : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={!!deciding}
                onClick={() => void decide(true)}
                className="flex h-11 flex-[1.4] items-center justify-center gap-2 rounded-xl text-[13.5px] font-semibold text-white transition hover:opacity-90 disabled:opacity-70"
                style={{ background: INK }}
              >
                {deciding === 'allow' ? <><Loader2 size={15} className="animate-spin" /> Connecting…</> : 'Allow'}
              </button>
            </div>
            <p className="mt-4 text-center text-[11.5px] leading-relaxed" style={{ color: '#9a9389' }}>
              Connecting another workspace? Switch to it in Agentra first.
              <br />
              Disconnect any time in Settings.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
