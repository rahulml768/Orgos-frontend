'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, Loader2, Plug } from 'lucide-react'
import { mcpApi, type McpConnection, type McpConnectorInfo } from '@/lib/api/mcp.api'
import { useAuthStore } from '@/stores/auth.store'

/**
 * Agentra inside Claude or ChatGPT: the link to paste as a custom connector, how to add
 * it, and the assistants already connected - each one disconnectable.
 *
 * Renders nothing while the connector is switched off on the server, so nobody copies a
 * link that cannot work yet.
 */
export function McpConnectorCard() {
  const accessToken = useAuthStore(s => s.accessToken)
  const [info, setInfo] = useState<McpConnectorInfo | null>(null)
  const [connections, setConnections] = useState<McpConnection[]>([])
  const [copied, setCopied] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!accessToken) return
    try {
      const i = await mcpApi.info(accessToken)
      setInfo(i)
      if (i.enabled) setConnections(await mcpApi.connections(accessToken))
    } catch {
      setInfo(null)
    }
  }, [accessToken])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a fetch on mount and on sign-in
    void load()
  }, [load])

  if (!info?.enabled) return null

  async function copy() {
    try {
      await navigator.clipboard.writeText(info!.url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Copy failed - select the link and copy it by hand.')
    }
  }

  async function disconnect(id: string) {
    if (!accessToken) return
    setRemoving(id)
    setError('')
    try {
      await mcpApi.disconnect(accessToken, id)
      setConnections(cs => cs.filter(c => c.id !== id))
    } catch {
      setError('Could not disconnect. Try again.')
    } finally {
      setRemoving(null)
    }
  }

  return (
    <section className="rounded-2xl border border-[#e7e3f3] bg-white p-5 shadow-soft sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#F5F3FF] text-[#7C3AED]">
          <Plug size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold tracking-[-0.01em] text-[#111318]">
            Use Agentra from Claude or ChatGPT
          </h2>
          <p className="mt-0.5 text-[13px] leading-snug text-[#676879]">
            Ask Alex for work and check your approvals without leaving the assistant you already use.
            Approving still happens here.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          readOnly
          value={info.url}
          onFocus={e => e.currentTarget.select()}
          // This card sits inside the settings form; Enter here must not submit it.
          onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }}
          aria-label="Connector link"
          className="h-10 w-full rounded-[10px] border border-[#e6e9ef] bg-[#fbfbfd] px-3 font-mono text-[12.5px] text-[#323338] outline-none sm:max-w-[340px]"
        />
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[10px] bg-[#0D0D0D] px-4 text-[12px] font-bold text-white transition hover:bg-[#262626]"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>

      <ol className="mt-3 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-[#676879]">
        <li><strong className="text-[#323338]">Claude:</strong> Settings → Connectors → Add custom connector → paste the link.</li>
        <li><strong className="text-[#323338]">ChatGPT:</strong> Settings → Apps &amp; Connectors → Create → paste the link, choose OAuth.</li>
        <li><strong className="text-[#323338]">Gemini:</strong> Settings → Connected apps → Custom apps → paste the link.</li>
        <li>Sign in to Agentra when asked and press Allow.</li>
      </ol>

      {connections.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]">Connected</p>
          {connections.map(c => (
            <div key={c.id} className="flex items-center justify-between gap-3 rounded-[10px] border border-[#E8E8EC] px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-[#0D0D0D]">{c.client_name}</p>
                <p className="truncate text-[11.5px] text-[#9CA3AF]">
                  {c.redirect_hosts.join(', ')} · since {new Date(c.connected_at).toLocaleDateString()}
                </p>
              </div>
              <button
                type="button"
                disabled={removing === c.id}
                onClick={() => void disconnect(c.id)}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] border border-[#E8E8EC] px-3 text-[12px] font-semibold text-[#0D0D0D] disabled:opacity-50"
              >
                {removing === c.id && <Loader2 size={12} className="animate-spin" />}
                Disconnect
              </button>
            </div>
          ))}
        </div>
      )}

      {error && <p className="mt-2 text-[12px] text-red-600">{error}</p>}
    </section>
  )
}
