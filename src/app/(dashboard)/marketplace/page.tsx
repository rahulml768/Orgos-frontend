'use client'

import { useEffect, useState, useMemo } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import {
  marketplaceApi,
  type MarketplaceAgent,
  type RegisterResult,
} from '@/lib/api/marketplace.api'
import {
  Store, Plus, RefreshCw, X, ShieldCheck, DollarSign, Bot,
  CheckCircle2, AlertTriangle, Sparkles,
} from 'lucide-react'
import { scrollPage, pageContainer, pagePad, btnSecondary, btnPrimary } from '@/components/layout/responsive'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { matchSearch } from '@/lib/listSearch'

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtPrice(a: { price_amount: number | null; price_currency: string | null; price_period: string | null }) {
  if (a.price_amount == null) return 'price not set'
  const cur = a.price_currency === 'USD' ? '$' : `${a.price_currency ?? ''} `
  return `${cur}${a.price_amount.toLocaleString()}/${a.price_period ?? 'month'}`
}

const errMsg = (e: unknown, fallback: string) =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback

// ── Page ──────────────────────────────────────────────────────────────────────

export default function MarketplacePage() {
  const { getToken } = useAuthToken()

  const [agents, setAgents] = useState<MarketplaceAgent[]>([])
  const [loading, setLoading] = useState(true)
  const [hiring, setHiring] = useState<string | null>(null)
  const [flash, setFlash] = useState('')
  const [showPublish, setShowPublish] = useState(false)
  const [search, setSearch] = useState('')
  const [vendorFilter, setVendorFilter] = useState('all')

  const vendorOptions = useMemo(() => {
    const vendors = [...new Set(agents.map(a => a.vendor).filter(Boolean))].sort()
    return [
      { value: 'all', label: 'All vendors' },
      ...vendors.map(v => ({ value: v, label: v })),
    ]
  }, [agents])

  const filteredAgents = useMemo(() => {
    return agents.filter(a => {
      if (vendorFilter !== 'all' && a.vendor !== vendorFilter) return false
      return matchSearch(search, a.name, a.vendor, a.description, ...a.capabilities)
    })
  }, [agents, search, vendorFilter])

  const note = (m: string) => { setFlash(m); setTimeout(() => setFlash(''), 5000) }

  const load = async () => {
    const token = await getToken()
    if (!token) return
    setLoading(true)
    try {
      setAgents(await marketplaceApi.listCatalog(token))
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }

  // Initial catalog fetch on mount. load() only setState()s after awaiting the token +
  // network, so this is the standard data-fetch-on-mount effect (not a sync cascade).
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { load() }, [])

  const hire = async (agent: MarketplaceAgent) => {
    const token = await getToken()
    if (!token || hiring) return
    setHiring(agent.id)
    try {
      const r = await marketplaceApi.hire(token, agent.id)
      note(r.next || `${agent.name} added to your hiring pool`)
    } catch (e) {
      note(errMsg(e, 'Could not hire this agent'))
    } finally {
      setHiring(null)
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className={scrollPage}>
      <PageHeader
        icon={<Store size={15} />}
        title="Agent Marketplace"
        subtitle="Verified third-party agents. Every listing is tested against a real task before it goes live."
        actions={
          <>
            <button onClick={load} className={btnSecondary}>
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            <button onClick={() => setShowPublish(true)} className={btnPrimary}>
              <Plus size={13} /> Publish
            </button>
          </>
        }
      />

      <div className={`${pageContainer} ${pagePad}`}>

      {flash && (
        <div className="mb-4 flex items-center gap-2 rounded-[10px] border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[12.5px] text-emerald-800">
          <ShieldCheck size={14} className="shrink-0" /> {flash}
        </div>
      )}

      {!loading && agents.length > 0 && (
        <PageListToolbar
          className="mb-4"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search agents…"
          filterValue={vendorFilter}
          onFilterChange={setVendorFilter}
          filterOptions={vendorOptions}
          filterAriaLabel="Filter by vendor"
        />
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <RefreshCw size={22} className="animate-spin text-[#9CA3AF]" />
        </div>
      ) : agents.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-[#E8E8EC] bg-white py-14 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-[11px] bg-[#F4F4F5]">
            <Store size={18} className="text-[#9CA3AF]" />
          </div>
          <p className="text-[13px] font-semibold text-[#0D0D0D]">No verified agents yet</p>
          <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-[#9CA3AF]">
            Publish one to test the flow - verified agents appear here for any company to hire.
          </p>
          <button
            onClick={() => setShowPublish(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-[9px] bg-[#0D0D0D] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#26262B]"
          >
            <Plus size={13} /> Publish agent
          </button>
        </div>
      ) : filteredAgents.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-[#E8E8EC] bg-white py-14 text-center">
          <p className="text-[13px] font-semibold text-[#0D0D0D]">No matches</p>
          <p className="mt-1 text-[12px] text-[#9CA3AF]">Try a different search or filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filteredAgents.map(a => (
            <div key={a.id} className="flex flex-col rounded-[12px] border border-[#E8E8EC] bg-white shadow-[0_1px_3px_rgba(0,0,0,.04)]">
              <div className="flex items-start gap-3 border-b border-[#F5F5F7] p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F4F4F5] text-[#374151]">
                  <Bot size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-[13px] font-semibold text-[#0D0D0D]">{a.name}</h3>
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-px text-[9.5px] font-semibold text-emerald-700">
                      <CheckCircle2 size={9} /> verified
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#9CA3AF]">by {a.vendor}</p>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-4 pt-3">
                {a.description && (
                  <p className="line-clamp-2 text-[12px] leading-relaxed text-[#52525B]">{a.description}</p>
                )}
                {a.capabilities.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {a.capabilities.slice(0, 3).map((c, i) => (
                      <span key={i} className="rounded-full bg-[#F4F4F5] px-2 py-0.5 text-[10px] font-medium text-[#6B7280]">
                        {c}
                      </span>
                    ))}
                    {a.capabilities.length > 3 && (
                      <span className="rounded-full bg-[#F4F4F5] px-2 py-0.5 text-[10px] font-medium text-[#9CA3AF]">
                        +{a.capabilities.length - 3}
                      </span>
                    )}
                  </div>
                )}
                <div className="mt-auto flex items-center justify-between border-t border-[#F5F5F7] pt-3">
                  <span className="flex items-center gap-1 text-[12px] font-semibold text-[#0D0D0D]">
                    <DollarSign size={12} className="text-[#9CA3AF]" />
                    {fmtPrice(a)}
                  </span>
                  <button
                    disabled={hiring === a.id}
                    onClick={() => hire(a)}
                    className="rounded-[8px] bg-[#0D0D0D] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#26262B] disabled:opacity-50">
                    {hiring === a.id ? 'Hiring…' : 'Hire'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showPublish && (
        <PublishModal
          onClose={() => setShowPublish(false)}
          onPublished={() => { setShowPublish(false); load(); note('Agent published & verified - now live in the catalog') }}
        />
      )}
      </div>
    </div>
  )
}

// ── Publish modal ───────────────────────────────────────────────────────────────

const inputCls = 'w-full rounded-[9px] border border-[#EBEBED] px-3 py-2 text-[13px] text-[#0D0D0D] outline-none focus:border-[#0D0D0D]'
const labelCls = 'mb-1 block text-[11.5px] font-semibold text-[#374151]'

function PublishModal({ onClose, onPublished }: {
  onClose: () => void
  onPublished: () => void
}) {
  const { getToken } = useAuthToken()

  const [vendor, setVendor] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [capabilities, setCapabilities] = useState('')
  const [url, setUrl] = useState('')
  const [authHeader, setAuthHeader] = useState('')
  const [price, setPrice] = useState('')
  const [currency, setCurrency] = useState('USD')
  const [period, setPeriod] = useState('month')

  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<RegisterResult | null>(null)
  const [error, setError] = useState('')

  const submit = async () => {
    const token = await getToken()
    if (!token) return
    setSubmitting(true)
    setError('')
    try {
      const r = await marketplaceApi.register(token, {
        vendor: vendor.trim(),
        name: name.trim(),
        endpoint: {
          url: url.trim(),
          ...(authHeader.trim() ? { auth_header: authHeader.trim() } : {}),
        },
        description: description.trim() || undefined,
        capabilities: capabilities.split(',').map(s => s.trim()).filter(Boolean),
        price_amount: price !== '' ? Number(price) : undefined,
        price_currency: currency,
        price_period: period,
      })
      setResult(r)
    } catch (e) {
      setError(errMsg(e, 'Registration failed - check the fields and try again'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-[480px] overflow-y-auto rounded-[14px] bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-[#0D0D0D]">Publish an agent</h3>
          <button type="button" aria-label="Close" onClick={onClose} className="text-[#9CA3AF] hover:text-[#0D0D0D]"><X size={16} /></button>
        </div>

        {/* Result panel - shown after submit */}
        {result ? (
          <div className="space-y-3">
            {result.verified ? (
              <div className="rounded-[10px] border border-emerald-200 bg-emerald-50 p-3">
                <div className="flex items-center gap-1.5 text-[13px] font-bold text-emerald-800">
                  <CheckCircle2 size={15} /> Verified & live
                  {typeof result.score === 'number' && (
                    <span className="ml-1 rounded-full bg-emerald-100 px-1.5 py-px text-[11px] font-semibold">
                      score {result.score.toFixed(0)}/10
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11.5px] text-emerald-700">{result.detail}</p>
              </div>
            ) : (
              <div className="rounded-[10px] border border-amber-200 bg-amber-50 p-3">
                <div className="flex items-center gap-1.5 text-[13px] font-bold text-amber-800">
                  <AlertTriangle size={15} /> Not verified
                </div>
                <p className="mt-1 text-[11.5px] text-amber-700">{result.detail}</p>
                <p className="mt-1 text-[11px] text-amber-600">Fix the endpoint and publish again.</p>
              </div>
            )}

            {result.sample_output && (
              <div>
                <p className={labelCls}><Sparkles size={11} className="mr-1 inline" />Sample output from your endpoint</p>
                <div className="max-h-[160px] overflow-y-auto rounded-[9px] border border-[#EBEBED] bg-[#FAFAFA] p-2.5 text-[12px] text-[#374151] whitespace-pre-wrap">
                  {result.sample_output}
                </div>
              </div>
            )}

            {result.signing_secret && (
              <div className="rounded-[10px] border border-[#E4E4E7] bg-[#F9FAFB] p-3">
                <p className="flex items-center gap-1.5 text-[12px] font-bold text-[#0D0D0D]">
                  <ShieldCheck size={13} /> Your signing secret - save it now
                </p>
                <p className="mt-1 text-[11px] text-[#6B7280]">
                  Every request Zavorik AI sends your endpoint is signed with this secret
                  (header <code className="text-[#0D0D0D]">X-OrgOS-Signature</code>). Verify it so you know
                  the call is really from us. Shown only once.
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <code className="flex-1 overflow-x-auto rounded-[7px] border border-[#EBEBED] bg-white px-2 py-1.5 text-[11.5px] text-[#0D0D0D]">
                    {result.signing_secret}
                  </code>
                  <button type="button" onClick={() => navigator.clipboard?.writeText(result.signing_secret!)}
                    className="shrink-0 rounded-[7px] border border-[#EBEBED] bg-white px-2 py-1.5 text-[11px] font-semibold text-[#374151] hover:bg-[#FAFAFA]">
                    Copy
                  </button>
                </div>
              </div>
            )}

            <button type="button" onClick={result.verified ? onPublished : onClose}
              className="w-full rounded-[9px] bg-[#0D0D0D] py-2.5 text-[13px] font-semibold text-white hover:bg-[#26262B]">
              {result.verified ? 'Done - view in catalog' : 'Close'}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="rounded-[9px] bg-[#F4F4F5] px-3 py-2 text-[11.5px] text-[#52525B]">
              Your endpoint must accept <code className="text-[#0D0D0D]">POST {'{task, context, memory}'}</code> and
              reply <code className="text-[#0D0D0D]">{'{output}'}</code>. We send a real test task and an
              evaluator scores the reply - only capable agents get listed.
            </p>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className={labelCls}>Vendor</label>
                <input className={inputCls} value={vendor} onChange={e => setVendor(e.target.value)} placeholder="Acme AI Labs" />
              </div>
              <div className="flex-1">
                <label className={labelCls}>Agent name</label>
                <input className={inputCls} value={name} onChange={e => setName(e.target.value)} placeholder="CopyCraft" />
              </div>
            </div>
            <div>
              <label className={labelCls}>Description</label>
              <input className={inputCls} value={description} onChange={e => setDescription(e.target.value)} placeholder="Writes marketing copy, emails and summaries." />
            </div>
            <div>
              <label className={labelCls}>Capabilities (comma-separated)</label>
              <input className={inputCls} value={capabilities} onChange={e => setCapabilities(e.target.value)} placeholder="writes marketing copy, drafts cold emails, summarizes text" />
            </div>
            <div>
              <label className={labelCls}>Endpoint URL</label>
              <input className={inputCls} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://your-agent.com/run" />
            </div>
            <div>
              <label className={labelCls}>Auth header (optional)</label>
              <input className={inputCls} value={authHeader} onChange={e => setAuthHeader(e.target.value)} placeholder="Bearer sk-…" />
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className={labelCls}>Price</label>
                <input type="number" className={inputCls} value={price} onChange={e => setPrice(e.target.value)} placeholder="49" />
              </div>
              <div className="w-[90px]">
                <label className={labelCls}>Currency</label>
                <input aria-label="Currency" placeholder="USD" className={inputCls} value={currency} onChange={e => setCurrency(e.target.value)} />
              </div>
              <div className="w-[110px]">
                <label className={labelCls}>Per</label>
                <select aria-label="Billing period" className={inputCls} value={period} onChange={e => setPeriod(e.target.value)}>
                  <option value="month">month</option>
                  <option value="year">year</option>
                  <option value="usage">usage</option>
                  <option value="once">once</option>
                </select>
              </div>
            </div>

            {error && (
              <p className="rounded-[9px] border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] text-red-600">{error}</p>
            )}

            <button
              disabled={!vendor.trim() || !name.trim() || !url.trim() || submitting}
              onClick={submit}
              className="w-full rounded-[9px] bg-[#0D0D0D] py-2.5 text-[13px] font-semibold text-white hover:bg-[#26262B] disabled:opacity-50">
              {submitting ? 'Publishing & verifying…' : 'Publish & verify'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
