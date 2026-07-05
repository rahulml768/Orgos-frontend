'use client'

import { useEffect, useState } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import {
  hiringApi,
  type Requisition,
  type PipelineView,
  type Listing,
  type Entitlement,
  type HireKind,
  type HireType,
} from '@/lib/api/hiring.api'
import { departmentsApi, type DepartmentOverview } from '@/lib/api/departments.api'
import {
  Briefcase, Users, Bot, DollarSign, Plus, RefreshCw, X,
  PauseCircle, PlayCircle, Trash2, ArrowRight, ShieldCheck,
} from 'lucide-react'

// ── Helpers ───────────────────────────────────────────────────────────────────

const STAGES = ['sourced', 'screened', 'interviewed', 'offer', 'hired', 'deployed', 'onboarded'] as const

const KIND_LABEL: Record<HireKind, string> = {
  human: 'Human',
  native_agent: 'AI Agent',
  external_agent: 'External Agent',
}

function kindIcon(kind: HireKind) {
  if (kind === 'human') return <Users size={12} />
  if (kind === 'native_agent') return <Bot size={12} />
  return <DollarSign size={12} />
}

function statusPill(status: string) {
  const map: Record<string, string> = {
    open: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    sourcing: 'bg-sky-50 text-sky-700 border-sky-200',
    screening: 'bg-sky-50 text-sky-700 border-sky-200',
    interviewing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    offer: 'bg-amber-50 text-amber-700 border-amber-200',
    filled: 'bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]',
    rejected: 'bg-red-50 text-red-600 border-red-200',
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    paused: 'bg-amber-50 text-amber-700 border-amber-200',
    cancelled: 'bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]',
  }
  return map[status] || 'bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]'
}

function fmtPrice(l: { price_amount: number | null; price_currency: string | null; price_period: string | null }) {
  if (l.price_amount == null) return 'price not set'
  return `${l.price_currency === 'USD' ? '$' : `${l.price_currency ?? ''} `}${l.price_amount.toLocaleString()}/${l.price_period ?? 'month'}`
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function HiringPage() {
  const { getToken } = useAuthToken()

  const [reqs, setReqs] = useState<Requisition[]>([])
  const [listings, setListings] = useState<Listing[]>([])
  const [entitlements, setEntitlements] = useState<Entitlement[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [pipeline, setPipeline] = useState<PipelineView | null>(null)
  const [departments, setDepartments] = useState<DepartmentOverview[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [flash, setFlash] = useState('')
  const [showNewReq, setShowNewReq] = useState(false)
  const [showNewListing, setShowNewListing] = useState(false)

  const note = (m: string) => { setFlash(m); setTimeout(() => setFlash(''), 4000) }

  const load = async () => {
    const token = await getToken()
    if (!token) return
    setLoading(true)
    try {
      const [r, l, e, d] = await Promise.all([
        hiringApi.listRequisitions(token),
        hiringApi.listListings(token),
        hiringApi.listEntitlements(token),
        departmentsApi.list(token),
      ])
      setReqs(r); setListings(l); setEntitlements(e); setDepartments(d)
      if (!selected && r.length) setSelected(r[0].id)
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }

  const loadPipeline = async (id: string) => {
    const token = await getToken()
    if (!token) return
    try { setPipeline(await hiringApi.getPipeline(token, id)) } catch { /* silent */ }
  }

  useEffect(() => { load() }, [])
  useEffect(() => { if (selected) loadPipeline(selected) }, [selected])

  // ── Stage actions ──────────────────────────────────────────────────────────

  const advance = async (candidateId: string, stage: string) => {
    const token = await getToken()
    if (!token || busy) return
    setBusy(true)
    try {
      if (stage === 'sourced') await hiringApi.screen(token, candidateId, 7, true, 'advanced from the hiring board')
      else if (stage === 'screened') await hiringApi.interview(token, candidateId, 7, true, 'advanced from the hiring board')
      else if (stage === 'interviewed') { await hiringApi.makeOffer(token, candidateId); note('Offer made — approve the hire in Approvals, then deploy') }
      else if (stage === 'offer' || stage === 'hired') {
        const r = await hiringApi.deploy(token, candidateId)
        note(r.next || `Deployed (${r.deploy_status})`)
      } else if (stage === 'deployed') { await hiringApi.onboard(token, candidateId); note('Onboarded') }
      if (selected) await loadPipeline(selected)
      await load()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
      note(msg || 'Action failed — is the hire approved yet?')
    } finally {
      setBusy(false)
    }
  }

  const reject = async (candidateId: string, stage: string) => {
    const token = await getToken()
    if (!token || busy) return
    setBusy(true)
    try {
      if (stage === 'sourced') await hiringApi.screen(token, candidateId, 3, false, 'rejected from the hiring board')
      else await hiringApi.interview(token, candidateId, 3, false, 'rejected from the hiring board')
      if (selected) await loadPipeline(selected)
    } catch { /* silent */ } finally { setBusy(false) }
  }

  const pauseResume = async (employeeId: string, to: 'active' | 'paused') => {
    const token = await getToken()
    if (!token) return
    try { await hiringApi.setExternalStatus(token, employeeId, to); await load(); note(to === 'paused' ? 'Subscription paused' : 'Subscription resumed') } catch { /* silent */ }
  }

  const removeExternal = async (employeeId: string) => {
    const token = await getToken()
    if (!token) return
    if (!window.confirm('Remove this external agent? Its subscription is cancelled and every memory it wrote is permanently deleted.')) return
    try {
      const r = await hiringApi.removeExternalAgent(token, employeeId)
      note(`Removed — ${r.memories_purged} memories purged`)
      await load()
    } catch { /* silent */ }
  }

  const addFromListing = async (listingId: string) => {
    const token = await getToken()
    if (!token || !selected) return
    try { await hiringApi.addCandidate(token, selected, { listing_id: listingId }); await loadPipeline(selected); note('Added to pipeline') } catch { /* silent */ }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-bold text-[#0D0D0D]">Hiring</h1>
          <p className="text-[12.5px] text-[#9CA3AF]">
            Requisitions → sourcing → screening → interview → offer (your approval) → deploy → onboard.
            Humans, AI agents and paid external agents run through the same pipeline.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load}
            className="flex items-center gap-1.5 rounded-[9px] border border-[#EBEBED] bg-white px-3 py-2 text-[12.5px] font-medium text-[#374151] hover:bg-[#FAFAFA]">
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button onClick={() => setShowNewReq(true)}
            className="flex items-center gap-1.5 rounded-[9px] bg-[#0D0D0D] px-3 py-2 text-[12.5px] font-semibold text-white hover:bg-[#26262B]">
            <Plus size={13} /> New requisition
          </button>
        </div>
      </div>

      {flash && (
        <div className="mb-4 flex items-center gap-2 rounded-[9px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12.5px] text-emerald-800">
          <ShieldCheck size={14} /> {flash}
        </div>
      )}

      {/* Requisition tabs */}
      <div className="mb-4 flex flex-wrap gap-2">
        {reqs.map(r => (
          <button key={r.id} onClick={() => setSelected(r.id)}
            className={`flex items-center gap-2 rounded-[9px] border px-3 py-1.5 text-[12.5px] font-medium
              ${selected === r.id ? 'border-[#0D0D0D] bg-[#0D0D0D] text-white' : 'border-[#EBEBED] bg-white text-[#374151] hover:bg-[#FAFAFA]'}`}>
            <Briefcase size={12} /> {r.title}
            <span className={`rounded-full border px-1.5 py-[1px] text-[10px] font-semibold ${selected === r.id ? 'border-white/30 bg-white/10 text-white' : statusPill(r.status)}`}>
              {r.status}
            </span>
          </button>
        ))}
        {!loading && reqs.length === 0 && (
          <p className="text-[12.5px] text-[#9CA3AF]">No requisitions yet — open one, or ask Harper (HR Director) in chat.</p>
        )}
      </div>

      {/* Pipeline board */}
      {pipeline && (
        <div className="mb-6 overflow-x-auto rounded-[12px] border border-[#EBEBED] bg-white p-4">
          <div className="flex min-w-[900px] gap-3">
            {STAGES.map(stage => {
              const cards = pipeline.candidates_by_stage[stage] || []
              return (
                <div key={stage} className="w-[150px] flex-1">
                  <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.6px] text-[#9CA3AF]">
                    {stage} <span className="text-[#C4C4CC]">({cards.length})</span>
                  </p>
                  <div className="space-y-2">
                    {cards.map(c => (
                      <div key={c.id} className="rounded-[9px] border border-[#EBEBED] bg-[#FAFAFA] p-2.5">
                        <div className="mb-1 flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0D0D0D]">
                          {kindIcon(c.kind)} {c.name}
                        </div>
                        <p className="text-[10.5px] text-[#9CA3AF]">
                          {KIND_LABEL[c.kind]}
                          {c.screen != null && ` · screen ${c.screen}`}
                          {c.interview != null && ` · interview ${c.interview}`}
                        </p>
                        {stage !== 'onboarded' && (
                          <div className="mt-2 flex gap-1">
                            <button disabled={busy} onClick={() => advance(c.id, stage)}
                              className="flex flex-1 items-center justify-center gap-1 rounded-[7px] bg-[#0D0D0D] px-1.5 py-1 text-[10.5px] font-semibold text-white hover:bg-[#26262B] disabled:opacity-50">
                              {stage === 'interviewed' ? 'Offer' : stage === 'offer' || stage === 'hired' ? 'Deploy' : stage === 'deployed' ? 'Onboard' : 'Advance'}
                              <ArrowRight size={10} />
                            </button>
                            {(stage === 'sourced' || stage === 'screened' || stage === 'interviewed') && (
                              <button disabled={busy} onClick={() => reject(c.id, stage)}
                                className="rounded-[7px] border border-[#EBEBED] bg-white px-1.5 py-1 text-[10.5px] text-red-500 hover:bg-red-50 disabled:opacity-50">
                                <X size={10} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                    {cards.length === 0 && <div className="rounded-[9px] border border-dashed border-[#EBEBED] p-3 text-center text-[10.5px] text-[#C4C4CC]">—</div>}
                  </div>
                </div>
              )
            })}
          </div>
          {(pipeline.candidates_by_stage['rejected']?.length ?? 0) > 0 && (
            <p className="mt-3 text-[11px] text-[#9CA3AF]">
              Rejected: {pipeline.candidates_by_stage['rejected'].map(c => c.name).join(', ')}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Candidate pool / marketplace */}
        <div className="rounded-[12px] border border-[#EBEBED] bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[14px] font-bold text-[#0D0D0D]">Candidate pool</h2>
            <button onClick={() => setShowNewListing(true)}
              className="flex items-center gap-1 rounded-[8px] border border-[#EBEBED] px-2.5 py-1.5 text-[11.5px] font-medium text-[#374151] hover:bg-[#FAFAFA]">
              <Plus size={12} /> Add listing
            </button>
          </div>
          <div className="space-y-2">
            {listings.map(l => (
              <div key={l.id} className="flex items-center justify-between rounded-[9px] border border-[#EBEBED] p-2.5">
                <div>
                  <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0D0D0D]">
                    {kindIcon(l.kind)} {l.title}
                    <span className={`rounded-full border px-1.5 py-[1px] text-[10px] font-semibold ${statusPill(l.status)}`}>{l.status}</span>
                  </div>
                  <p className="text-[10.5px] text-[#9CA3AF]">
                    {KIND_LABEL[l.kind]} · {l.source || 'manual'}
                    {l.kind === 'external_agent' && ` · ${l.vendor ?? 'vendor?'} · ${fmtPrice(l)}`}
                  </p>
                </div>
                {l.status === 'open' && selected && (
                  <button onClick={() => addFromListing(l.id)}
                    className="rounded-[8px] bg-[#0D0D0D] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#26262B]">
                    Add to pipeline
                  </button>
                )}
              </div>
            ))}
            {!loading && listings.length === 0 && (
              <p className="py-4 text-center text-[12px] text-[#9CA3AF]">
                Pool is empty. Quinn captures inbound replies here, or add a listing yourself.
              </p>
            )}
          </div>
        </div>

        {/* Paid external agents */}
        <div className="rounded-[12px] border border-[#EBEBED] bg-white p-4">
          <h2 className="mb-1 text-[14px] font-bold text-[#0D0D0D]">Paid external agents</h2>
          <p className="mb-3 text-[11px] text-[#9CA3AF]">
            Subscriptions you control. Paused agents refuse to run. Removing one deletes everything it learned.
          </p>
          <div className="space-y-2">
            {entitlements.map(e => (
              <div key={e.id} className="flex items-center justify-between rounded-[9px] border border-[#EBEBED] p-2.5">
                <div>
                  <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0D0D0D]">
                    <DollarSign size={12} /> {e.vendor ?? 'Vendor'}
                    <span className={`rounded-full border px-1.5 py-[1px] text-[10px] font-semibold ${statusPill(e.status)}`}>{e.status}</span>
                  </div>
                  <p className="text-[10.5px] text-[#9CA3AF]">{fmtPrice(e)} · since {new Date(e.started_at).toLocaleDateString()}</p>
                </div>
                {e.status !== 'cancelled' && (
                  <div className="flex gap-1">
                    {e.status === 'active' ? (
                      <button title="Pause subscription" onClick={() => pauseResume(e.employee_id, 'paused')}
                        className="rounded-[8px] border border-[#EBEBED] p-1.5 text-amber-600 hover:bg-amber-50"><PauseCircle size={14} /></button>
                    ) : (
                      <button title="Resume subscription" onClick={() => pauseResume(e.employee_id, 'active')}
                        className="rounded-[8px] border border-[#EBEBED] p-1.5 text-emerald-600 hover:bg-emerald-50"><PlayCircle size={14} /></button>
                    )}
                    <button title="Remove agent + purge its memory" onClick={() => removeExternal(e.employee_id)}
                      className="rounded-[8px] border border-[#EBEBED] p-1.5 text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                  </div>
                )}
              </div>
            ))}
            {!loading && entitlements.length === 0 && (
              <p className="py-4 text-center text-[12px] text-[#9CA3AF]">No paid external agents hired yet.</p>
            )}
          </div>
        </div>
      </div>

      {showNewReq && (
        <NewRequisitionModal
          departments={departments}
          onClose={() => setShowNewReq(false)}
          onCreate={async (body) => {
            const token = await getToken()
            if (!token) return
            const r = await hiringApi.createRequisition(token, body)
            setShowNewReq(false)
            await load()
            setSelected(r.id)
            note('Requisition opened — Harper\'s team can now source for it')
          }}
        />
      )}
      {showNewListing && (
        <NewListingModal
          onClose={() => setShowNewListing(false)}
          onCreate={async (body) => {
            const token = await getToken()
            if (!token) return
            await hiringApi.createListing(token, body)
            setShowNewListing(false)
            await load()
            note('Listing added to the pool')
          }}
        />
      )}
    </div>
  )
}

// ── Modals ────────────────────────────────────────────────────────────────────

function ModalShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div className="w-full max-w-[440px] rounded-[14px] bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-[#0D0D0D]">{title}</h3>
          <button onClick={onClose} className="text-[#9CA3AF] hover:text-[#0D0D0D]"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

const inputCls = 'w-full rounded-[9px] border border-[#EBEBED] px-3 py-2 text-[13px] text-[#0D0D0D] outline-none focus:border-[#0D0D0D]'
const labelCls = 'mb-1 block text-[11.5px] font-semibold text-[#374151]'

function NewRequisitionModal({ departments, onClose, onCreate }: {
  departments: DepartmentOverview[]
  onClose: () => void
  onCreate: (body: { title: string; target_department_id?: string; hire_type?: HireType; role_slug?: string; mission?: string; headcount?: number }) => Promise<void>
}) {
  const [title, setTitle] = useState('')
  const [dept, setDept] = useState('')
  const [hireType, setHireType] = useState<HireType>('either')
  const [mission, setMission] = useState('')
  const [headcount, setHeadcount] = useState(1)
  const [saving, setSaving] = useState(false)

  return (
    <ModalShell title="New requisition" onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className={labelCls}>Role title</label>
          <input className={inputCls} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Data Analyst for Engineering" />
        </div>
        <div>
          <label className={labelCls}>Team the hire joins</label>
          <select className={inputCls} value={dept} onChange={e => setDept(e.target.value)}>
            <option value="">Select department…</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Hire type</label>
          <select className={inputCls} value={hireType} onChange={e => setHireType(e.target.value as HireType)}>
            <option value="either">Either — best fit wins</option>
            <option value="agent">AI agent</option>
            <option value="human">Human</option>
            <option value="paid_external_agent">Paid external agent</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Mission (one line)</label>
          <input className={inputCls} value={mission} onChange={e => setMission(e.target.value)} placeholder="What this role owns" />
        </div>
        <div>
          <label className={labelCls}>Headcount</label>
          <input type="number" min={1} className={inputCls} value={headcount} onChange={e => setHeadcount(Math.max(1, Number(e.target.value) || 1))} />
        </div>
        <button
          disabled={!title.trim() || saving}
          onClick={async () => {
            setSaving(true)
            try {
              await onCreate({
                title: title.trim(),
                target_department_id: dept || undefined,
                hire_type: hireType,
                mission: mission.trim() || undefined,
                headcount,
              })
            } finally { setSaving(false) }
          }}
          className="w-full rounded-[9px] bg-[#0D0D0D] py-2.5 text-[13px] font-semibold text-white hover:bg-[#26262B] disabled:opacity-50">
          {saving ? 'Opening…' : 'Open requisition'}
        </button>
      </div>
    </ModalShell>
  )
}

function NewListingModal({ onClose, onCreate }: {
  onClose: () => void
  onCreate: (body: { title: string; kind: HireKind; source?: string; vendor?: string; price_amount?: number; price_period?: string; endpoint?: { url?: string } }) => Promise<void>
}) {
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<HireKind>('human')
  const [vendor, setVendor] = useState('')
  const [price, setPrice] = useState('')
  const [period, setPeriod] = useState('month')
  const [endpointUrl, setEndpointUrl] = useState('')
  const [saving, setSaving] = useState(false)

  return (
    <ModalShell title="Add listing to the pool" onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className={labelCls}>Name / title</label>
          <input className={inputCls} value={title} onChange={e => setTitle(e.target.value)} placeholder="Candidate or agent name" />
        </div>
        <div>
          <label className={labelCls}>Kind</label>
          <select className={inputCls} value={kind} onChange={e => setKind(e.target.value as HireKind)}>
            <option value="human">Human</option>
            <option value="native_agent">AI agent (ours, free)</option>
            <option value="external_agent">External agent (paid)</option>
          </select>
        </div>
        {kind === 'external_agent' && (
          <>
            <div>
              <label className={labelCls}>Vendor</label>
              <input className={inputCls} value={vendor} onChange={e => setVendor(e.target.value)} placeholder="e.g. AcmeAI" />
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className={labelCls}>Price (as agreed — never guessed)</label>
                <input type="number" className={inputCls} value={price} onChange={e => setPrice(e.target.value)} placeholder="e.g. 5000" />
              </div>
              <div className="w-[120px]">
                <label className={labelCls}>Per</label>
                <select className={inputCls} value={period} onChange={e => setPeriod(e.target.value)}>
                  <option value="month">month</option>
                  <option value="year">year</option>
                  <option value="usage">usage</option>
                  <option value="once">once</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>Vendor endpoint URL (optional, activates it on deploy)</label>
              <input className={inputCls} value={endpointUrl} onChange={e => setEndpointUrl(e.target.value)} placeholder="https://…" />
            </div>
          </>
        )}
        <button
          disabled={!title.trim() || saving}
          onClick={async () => {
            setSaving(true)
            try {
              await onCreate({
                title: title.trim(),
                kind,
                source: 'manual',
                vendor: kind === 'external_agent' ? vendor.trim() || undefined : undefined,
                price_amount: kind === 'external_agent' && price !== '' ? Number(price) : undefined,
                price_period: kind === 'external_agent' ? period : undefined,
                endpoint: kind === 'external_agent' && endpointUrl.trim() ? { url: endpointUrl.trim() } : undefined,
              })
            } finally { setSaving(false) }
          }}
          className="w-full rounded-[9px] bg-[#0D0D0D] py-2.5 text-[13px] font-semibold text-white hover:bg-[#26262B] disabled:opacity-50">
          {saving ? 'Adding…' : 'Add to pool'}
        </button>
      </div>
    </ModalShell>
  )
}
