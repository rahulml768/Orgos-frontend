'use client'

import { useEffect, useState, useMemo } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import {
  hiringApi,
  type Requisition,
  type PipelineView,
  type Listing,
  type Entitlement,
  type HireKind,
  type HireType,
  type TalentSummary,
  type TalentHistory,
  type HiringAnalytics,
  type FeedbackPanel,
  type InterviewKit,
  type OfferLetter,
} from '@/lib/api/hiring.api'
import { HiringAnalyticsPanel } from './HiringAnalytics'
import { InterviewFeedbackModal } from './InterviewFeedbackModal'
import { OfferLetterModal } from './OfferLetterModal'
import { departmentsApi, type DepartmentOverview } from '@/lib/api/departments.api'
import { companyApi } from '@/lib/api/company.api'
import { approvalsApi } from '@/lib/api/approvals.api'
import {
  Briefcase, Users, Bot, DollarSign, Plus, RefreshCw, X,
  PauseCircle, PlayCircle, Trash2, ArrowRight, ShieldCheck, Globe, ExternalLink, FileText,
  History, Search, BarChart3, ClipboardList, FileSignature,
} from 'lucide-react'
import { SITE } from '@/lib/site'
import { scrollPage, pageContainer, pagePad, btnSecondary, btnPrimary } from '@/components/layout/responsive'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { matchSearch } from '@/lib/listSearch'

// ── Helpers ───────────────────────────────────────────────────────────────────

const STAGES = ['sourced', 'screened', 'interviewed', 'offer', 'hired', 'deployed', 'onboarded', 'rejected'] as const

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

/** Only a role a person can actually take belongs on a public careers page - the
 *  backend refuses the rest, so the button never offers what would be rejected. */
function canPublish(r: Requisition) {
  return (r.hire_type === 'human' || r.hire_type === 'either')
    && !['closed', 'cancelled', 'filled'].includes(r.status)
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
  const [publishing, setPublishing] = useState<Requisition | null>(null)
  // This workspace's own public address - every careers link on this page is built from it.
  const [companySlug, setCompanySlug] = useState<string | null>(null)
  // Talent pool: "have we seen this person before?" - searched on the server because it
  // covers everyone ever met, not just the listings currently loaded on this page.
  const [talentQuery, setTalentQuery] = useState('')
  const [talentResults, setTalentResults] = useState<TalentSummary[]>([])
  const [history, setHistory] = useState<TalentHistory | null>(null)
  const [analytics, setAnalytics] = useState<HiringAnalytics | null>(null)
  const [showAnalytics, setShowAnalytics] = useState(false)
  const [feedbackFor, setFeedbackFor] = useState<{ id: string; name: string } | null>(null)
  const [panel, setPanel] = useState<FeedbackPanel | null>(null)
  const [kit, setKit] = useState<InterviewKit>({})
  // Remembered across candidates so a panel member types their name once, and so the
  // anti-anchoring lock knows whose feedback to look for.
  const [meAsInterviewer, setMeAsInterviewer] = useState('')
  const [offerFor, setOfferFor] = useState<{ id: string; name: string } | null>(null)
  const [offers, setOffers] = useState<OfferLetter[]>([])
  const [search, setSearch] = useState('')
  const [kindFilter, setKindFilter] = useState('all')

  const note = (m: string) => { setFlash(m); setTimeout(() => setFlash(''), 4000) }

  const load = async () => {
    const token = await getToken()
    if (!token) return
    setLoading(true)
    try {
      const [r, l, e, d, profile] = await Promise.all([
        hiringApi.listRequisitions(token),
        hiringApi.listListings(token),
        hiringApi.listEntitlements(token),
        departmentsApi.list(token),
        companyApi.getProfile(token).catch(() => null),
      ])
      setReqs(r); setListings(l); setEntitlements(e); setDepartments(d)
      setCompanySlug(profile?.public_slug ?? null)
      // Reporting is a second question from the board's, so it never blocks it.
      hiringApi.analytics(token).then(setAnalytics).catch(() => setAnalytics(null))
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
      else if (stage === 'interviewed') { await hiringApi.makeOffer(token, candidateId); note('Offer made - approve the hire in Approvals, then deploy') }
      else if (stage === 'offer' || stage === 'hired') {
        const r = await hiringApi.deploy(token, candidateId)
        note(r.next || `Deployed (${r.deploy_status})`)
      } else if (stage === 'deployed') { await hiringApi.onboard(token, candidateId); note('Onboarded') }
      if (selected) await loadPipeline(selected)
      await load()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
      note(msg || 'Action failed - is the hire approved yet?')
    } finally {
      setBusy(false)
    }
  }

  const approveHire = async (approvalId: string) => {
    const token = await getToken()
    if (!token || busy) return
    setBusy(true)
    try {
      await approvalsApi.review(token, approvalId, 'approved')
      note('Hire approved - you can deploy now')
      await load()
      if (selected) await loadPipeline(selected)
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
      note(msg || 'Could not approve the hire')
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
      note(`Removed - ${r.memories_purged} memories purged`)
      await load()
    } catch { /* silent */ }
  }

  const unpublish = async (requisitionId: string) => {
    const token = await getToken()
    if (!token) return
    if (!window.confirm('Take this role off the careers page? The link stops working and no new applications can arrive.')) return
    try {
      await hiringApi.unpublishRequisition(token, requisitionId)
      await load()
      note('Role removed from the careers page')
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
      note(msg || 'Could not unpublish the role')
    }
  }

  const runTalentSearch = async (q: string) => {
    setTalentQuery(q)
    const token = await getToken()
    if (!token || !q.trim()) { setTalentResults([]); return }
    try { setTalentResults(await hiringApi.searchTalent(token, q.trim())) } catch { /* silent */ }
  }

  const openHistory = async (listingId: string) => {
    const token = await getToken()
    if (!token) return
    try { setHistory(await hiringApi.talentHistory(token, listingId)) } catch { note('Could not load their history') }
  }

  const openFeedback = async (candidateId: string, candidateName: string) => {
    const token = await getToken()
    if (!token) return
    try {
      const [p, k] = await Promise.all([
        hiringApi.listFeedback(token, candidateId, meAsInterviewer.trim() || undefined),
        selected ? hiringApi.getInterviewKit(token, selected).catch(() => ({})) : Promise.resolve({}),
      ])
      setPanel(p); setKit(k); setFeedbackFor({ id: candidateId, name: candidateName })
    } catch {
      note('Could not load the interview panel')
    }
  }

  const openOffers = async (candidateId: string, candidateName: string) => {
    const token = await getToken()
    if (!token) return
    try {
      setOffers(await hiringApi.listOfferLetters(token, candidateId))
      setOfferFor({ id: candidateId, name: candidateName })
    } catch {
      note('Could not load the offer letters')
    }
  }

  const openResume = async (candidateId: string, candidateName: string) => {
    const token = await getToken()
    if (!token) return
    try {
      const blob = await hiringApi.downloadResume(token, candidateId)
      if (!blob || blob.size === 0) {
        note(`Could not open ${candidateName}'s résumé — file missing. Ask them to re-apply with the PDF.`)
        return
      }
      // Force a real download with a filename. Opening a blob in a new tab used to
      // show a blank page when the API sent application/octet-stream.
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${candidateName.replace(/[^\w.-]+/g, '_') || 'resume'}.pdf`
      a.rel = 'noopener'
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      note(`Downloading ${candidateName}'s résumé`)
    } catch {
      note(`Could not open ${candidateName}'s résumé — file may be missing. Ask them to re-apply with the PDF.`)
    }
  }

  const addFromListing = async (listingId: string) => {
    const token = await getToken()
    if (!token || !selected) return
    try { await hiringApi.addCandidate(token, selected, { listing_id: listingId }); await loadPipeline(selected); note('Added to pipeline') } catch { /* silent */ }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  const selectedReq = reqs.find(r => r.id === selected) ?? null

  const filteredReqs = useMemo(() => {
    return reqs.filter(r => matchSearch(search, r.title, r.status, r.role_slug, r.hire_type))
  }, [reqs, search])

  const filteredListings = useMemo(() => {
    return listings.filter(l => {
      if (kindFilter !== 'all' && l.kind !== kindFilter) return false
      return matchSearch(search, l.title, l.source, l.vendor, KIND_LABEL[l.kind])
    })
  }, [listings, search, kindFilter])

  const filteredEntitlements = useMemo(() => {
    return entitlements.filter(e => {
      if (kindFilter !== 'all' && kindFilter !== 'external_agent') return false
      return matchSearch(search, e.vendor, e.status)
    })
  }, [entitlements, search, kindFilter])

  return (
    <div className={scrollPage}>
      <PageHeader
        icon={<Briefcase size={15} />}
        title="Hiring"
        subtitle="Source → screen → interview → offer → deploy → onboard. Humans, AI agents, and paid externals share one pipeline."
        actions={
          <>
            <button onClick={() => setShowAnalytics(v => !v)} className={btnSecondary}>
              <BarChart3 size={13} /> {showAnalytics ? 'Hide' : 'Reporting'}
            </button>
            <button onClick={load} className={btnSecondary}>
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            <button onClick={() => setShowNewReq(true)} className={btnPrimary}>
              <Plus size={13} /> New requisition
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

      {!loading && (reqs.length > 0 || listings.length > 0 || entitlements.length > 0) && (
        <PageListToolbar
          className="mb-4"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search requisitions, pool, externals…"
          filterValue={kindFilter}
          onFilterChange={setKindFilter}
          filterOptions={[
            { value: 'all', label: 'All types' },
            { value: 'human', label: 'Human' },
            { value: 'native_agent', label: 'AI agent' },
            { value: 'external_agent', label: 'External agent' },
          ]}
          filterAriaLabel="Filter by hire type"
        />
      )}

      {/* Requisition tabs */}
      {filteredReqs.length > 0 && (
        <div className="mb-4 overflow-x-auto">
          <div className="inline-flex min-w-0 gap-1.5 rounded-[10px] border border-[#E8E8EC] bg-white p-1 shadow-[0_1px_3px_rgba(0,0,0,.03)]">
            {filteredReqs.map(r => (
              <button key={r.id} onClick={() => setSelected(r.id)}
                className={`flex shrink-0 items-center gap-2 rounded-[7px] px-3 py-1.5 text-[12px] font-medium transition ${
                  selected === r.id
                    ? 'bg-[#0D0D0D] text-white shadow-sm'
                    : 'text-[#374151] hover:bg-[#F4F4F5]'
                }`}>
                <Briefcase size={11} className="shrink-0" />
                <span className="max-w-[140px] truncate sm:max-w-none">{r.title}</span>
                <span className={`rounded-full px-1.5 py-px text-[9.5px] font-semibold uppercase tracking-wide ${
                  selected === r.id ? 'bg-white/15 text-white/90' : statusPill(r.status)
                }`}>
                  {r.status}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {!loading && reqs.length > 0 && filteredReqs.length === 0 && (
        <div className="mb-5 rounded-[12px] border border-dashed border-[#E8E8EC] bg-white py-8 text-center">
          <p className="text-[13px] font-semibold text-[#0D0D0D]">No requisitions match</p>
        </div>
      )}
      {!loading && reqs.length === 0 && (
        <div className="mb-5 rounded-[12px] border border-dashed border-[#E8E8EC] bg-white py-10 text-center">
          <p className="text-[13px] font-semibold text-[#0D0D0D]">No open requisitions</p>
          <p className="mt-1 text-[12px] text-[#9CA3AF]">Create one, or ask Harper (HR Director) in chat.</p>
        </div>
      )}

      {showAnalytics && analytics && <HiringAnalyticsPanel data={analytics} />}
      {showAnalytics && !analytics && (
        <div className="mb-5 rounded-[12px] border border-dashed border-[#E8E8EC] bg-white py-10 text-center">
          <p className="text-[12px] text-[#9CA3AF]">Reporting could not be loaded.</p>
        </div>
      )}

      {/* Careers page - publishing is its own decision, separate from opening the req */}
      {selectedReq && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#E8E8EC] bg-white px-4 py-3 shadow-[0_1px_3px_rgba(0,0,0,.04)]">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0D0D0D]">
              <Globe size={13} className="text-[#9CA3AF]" /> Your careers page
            </p>
            <p className="mt-0.5 break-all text-[11.5px] text-[#9CA3AF]">
              {selectedReq.published_at
                ? (companySlug && selectedReq.public_slug
                    ? `Live at ${SITE.url}/careers/${companySlug}/${selectedReq.public_slug} - applications land in this pipeline.`
                    : 'Live - applications land in this pipeline.')
                : canPublish(selectedReq)
                  ? 'Not published. Open roles stay private until you put them on your careers page.'
                  : 'Agent-only requisitions have nothing for a person to apply to.'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {selectedReq.published_at && selectedReq.public_slug && companySlug && (
              <a href={`${SITE.url}/careers/${companySlug}/${selectedReq.public_slug}`} target="_blank" rel="noreferrer"
                className="flex items-center gap-1 rounded-[7px] border border-[#E8E8EC] px-2.5 py-1.5 text-[11.5px] font-medium text-[#374151] hover:bg-[#FAFAFA]">
                <ExternalLink size={12} /> View
              </a>
            )}
            {companySlug && (
              <a href={`${SITE.url}/careers/${companySlug}`} target="_blank" rel="noreferrer"
                className="rounded-[7px] border border-[#E8E8EC] px-2.5 py-1.5 text-[11.5px] font-medium text-[#374151] hover:bg-[#FAFAFA]">
                All roles
              </a>
            )}
            {canPublish(selectedReq) && (
              selectedReq.published_at ? (
                <button onClick={() => unpublish(selectedReq.id)}
                  className="rounded-[7px] border border-[#E8E8EC] px-2.5 py-1.5 text-[11.5px] font-medium text-red-500 hover:bg-red-50">
                  Take down
                </button>
              ) : (
                <button onClick={() => setPublishing(selectedReq)}
                  className="rounded-[7px] bg-[#0D0D0D] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#26262B]">
                  Publish role
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Pipeline board */}
      {pipeline && (
        <div className="mb-5 overflow-hidden rounded-[12px] border border-[#E8E8EC] bg-white shadow-[0_1px_3px_rgba(0,0,0,.04)]">
          <div className="border-b border-[#F0F0F2] px-4 py-3">
            <p className="text-[12px] font-semibold text-[#0D0D0D]">
              Pipeline{selectedReq ? ` · ${selectedReq.title}` : ''}
            </p>
          </div>
          <div className="overflow-x-auto p-3 sm:p-4">
          <div className="flex min-w-[840px] gap-2.5">
            {STAGES.map(stage => {
              const cards = pipeline.candidates_by_stage[stage] || []
              return (
                <div key={stage} className="min-w-[110px] flex-1">
                  <p className="mb-2 px-0.5 text-[10px] font-bold uppercase tracking-[0.5px] text-[#9CA3AF]">
                    {stage} <span className="font-medium text-[#C4C4CC]">{cards.length}</span>
                  </p>
                  <div className="space-y-1.5">
                    {cards.map(c => (
                      <div key={c.id} className="rounded-[9px] border border-[#EBEBED] bg-[#FAFAFA] p-2">
                        <div className="mb-0.5 flex items-center gap-1 text-[12px] font-semibold text-[#0D0D0D]">
                          <span className="text-[#9CA3AF]">{kindIcon(c.kind)}</span>
                          <span className="truncate">{c.name}</span>
                        </div>
                        <p className="text-[10px] text-[#9CA3AF]">
                          {KIND_LABEL[c.kind]}
                          {c.screen != null && ` · ${c.screen}/10`}
                          {c.interview != null && ` · iv ${c.interview}`}
                        </p>
                        {c.awaiting_decision && (
                          <p className="mt-0.5 text-[10px] font-medium text-amber-700">
                            Auto-screened — your call (Next or Reject)
                          </p>
                        )}
                        {(c.reject_reason || (stage === 'rejected' && c.screen_notes)) && (
                          <p className="mt-0.5 line-clamp-3 text-[10px] text-red-700" title={c.reject_reason || c.screen_notes || ''}>
                            {c.reject_reason || c.screen_notes}
                          </p>
                        )}
                        {c.awaiting_decision && c.screen_notes && !c.reject_reason && (
                          <p className="mt-0.5 line-clamp-2 text-[10px] text-[#71717A]" title={c.screen_notes}>
                            {c.screen_notes}
                          </p>
                        )}
                        {c.ats && !c.ats.skipped && (
                          <div className="mt-1 space-y-1">
                            {c.ats.must_match_pct != null && (
                              <p className="text-[9px] font-medium text-[#71717A]">
                                Must-haves {Math.round(c.ats.must_match_pct)}%
                                {c.ats.policy && !c.ats.policy.strict
                                  ? ` · min ${Math.round(c.ats.policy.minimum_must_match ?? 100)}%`
                                  : ' · strict'}
                                {c.ats.passed === false ? ' · fail' : c.ats.passed ? ' · pass' : ''}
                              </p>
                            )}
                            {(c.ats.explanation?.matched?.length || c.ats.matched_must?.length) ? (
                              <div className="flex flex-wrap gap-0.5">
                                {(c.ats.explanation?.matched || c.ats.matched_must?.map(s => ({ skill: s, how: 'exact' as const })) || [])
                                  .slice(0, 6)
                                  .map(row => (
                                    <span
                                      key={`mm-${row.skill}`}
                                      title={row.how === 'adjacent' && row.via ? `via ${row.via}` : undefined}
                                      className="rounded-full bg-emerald-50 px-1.5 py-px text-[9px] font-semibold text-emerald-800"
                                    >
                                      ✓ {row.skill}
                                    </span>
                                  ))}
                              </div>
                            ) : null}
                            {(c.ats.explanation?.missing?.length || c.ats.missed_must?.length) ? (
                              <div className="flex flex-wrap gap-0.5">
                                {(c.ats.explanation?.missing || c.ats.missed_must?.map(s => ({ skill: s })) || [])
                                  .slice(0, 6)
                                  .map(row => (
                                    <span
                                      key={`xm-${row.skill}`}
                                      className="rounded-full bg-red-50 px-1.5 py-px text-[9px] font-semibold text-red-700"
                                    >
                                      ✗ {row.skill}
                                    </span>
                                  ))}
                              </div>
                            ) : null}
                            {(c.ats.explanation?.adjacent?.length
                              || Object.keys(c.ats.adjacent_must || {}).length) ? (
                              <div className="flex flex-wrap gap-0.5">
                                {(c.ats.explanation?.adjacent
                                  || Object.entries(c.ats.adjacent_must || {}).map(([skill, via]) => ({ skill, via })))
                                  .slice(0, 4)
                                  .map(row => (
                                    <span
                                      key={`adj-${row.skill}`}
                                      className="rounded-full bg-sky-50 px-1.5 py-px text-[9px] font-medium text-sky-800"
                                    >
                                      ✓ {row.via || '?'} → {row.skill}
                                    </span>
                                  ))}
                              </div>
                            ) : null}
                            {(c.ats.explanation?.nice_missing || c.ats.missed_nice || []).slice(0, 3).map(item => {
                              const skill = typeof item === 'string' ? item : item.skill
                              return (
                                <span
                                  key={`xn-${skill}`}
                                  className="mr-0.5 inline-flex rounded-full bg-[#F4F4F5] px-1.5 py-px text-[9px] font-medium text-[#71717A]"
                                >
                                  {skill}
                                </span>
                              )
                            })}
                          </div>
                        )}
                        {c.email && <p className="truncate text-[10px] text-[#9CA3AF]" title={c.email}>{c.email}</p>}
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          {c.source === 'careers' && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-50 px-1.5 py-px text-[9px] font-semibold text-sky-700">
                              <Globe size={8} /> Applied
                            </span>
                          )}
                          {c.awaiting_decision && (
                            <span className="inline-flex items-center rounded-full bg-amber-50 px-1.5 py-px text-[9px] font-semibold text-amber-800">
                              Needs you
                            </span>
                          )}
                          {/* The panel matters from the moment someone is screened -
                              waiting until "interviewed" would mean the first assessment
                              has nowhere to go. */}
                          {stage !== 'sourced' && (
                            <button type="button" onClick={() => openFeedback(c.id, c.name)}
                              className="inline-flex items-center gap-0.5 rounded-full border border-[#E4E4E7] px-1.5 py-px text-[9px] font-semibold text-[#374151] hover:bg-[#F4F4F5]">
                              <ClipboardList size={8} /> Panel
                            </button>
                          )}
                          {(stage === 'offer' || stage === 'hired') && c.kind === 'human' && (
                            <button type="button" onClick={() => openOffers(c.id, c.name)}
                              className="inline-flex items-center gap-0.5 rounded-full border border-[#E4E4E7] px-1.5 py-px text-[9px] font-semibold text-[#374151] hover:bg-[#F4F4F5]">
                              <FileSignature size={8} /> Offer
                            </button>
                          )}
                          {c.has_resume && (
                            <button type="button" onClick={() => openResume(c.id, c.name)}
                              className="inline-flex items-center gap-0.5 rounded-full border border-[#E4E4E7] px-1.5 py-px text-[9px] font-semibold text-[#374151] hover:bg-[#F4F4F5]">
                              <FileText size={8} /> Résumé
                            </button>
                          )}
                          {/* The whole point of the pool: nobody gets screened twice from
                              scratch because the team forgot they had already met them. */}
                          {c.prior_applications > 0 && c.listing_id && (
                            <button type="button" onClick={() => openHistory(c.listing_id!)}
                              title="Seen before - open their history"
                              className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-px text-[9px] font-semibold text-amber-700 hover:bg-amber-100">
                              <History size={8} /> Applied before · {c.prior_applications}
                            </button>
                          )}
                        </div>
                        {stage !== 'onboarded' && stage !== 'rejected' && (
                          <div className="mt-1.5 flex gap-1">
                            {(stage === 'offer' || stage === 'hired') && selectedReq?.approval_id && (
                              <button type="button" disabled={busy} onClick={() => approveHire(selectedReq!.approval_id!)}
                                className="flex flex-1 items-center justify-center gap-0.5 rounded-[6px] bg-emerald-600 px-1 py-1 text-[10px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                                <ShieldCheck size={9} /> OK
                              </button>
                            )}
                            <button type="button" disabled={busy} onClick={() => advance(c.id, stage)}
                              className="flex flex-1 items-center justify-center gap-0.5 rounded-[6px] bg-[#0D0D0D] px-1 py-1 text-[10px] font-semibold text-white hover:bg-[#26262B] disabled:opacity-50">
                              {stage === 'interviewed' ? 'Offer' : stage === 'offer' || stage === 'hired' ? 'Deploy' : stage === 'deployed' ? 'Onboard' : 'Next'}
                              <ArrowRight size={9} />
                            </button>
                            {(stage === 'sourced' || stage === 'screened' || stage === 'interviewed') && (
                              <button disabled={busy} onClick={() => reject(c.id, stage)}
                                className="rounded-[6px] border border-[#EBEBED] bg-white px-1 py-1 text-red-500 hover:bg-red-50 disabled:opacity-50">
                                <X size={9} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                    {cards.length === 0 && (
                      <div className="rounded-[8px] border border-dashed border-[#EBEBED] py-4 text-center text-[10px] text-[#C4C4CC]">-</div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Candidate pool */}
        <div className="overflow-hidden rounded-[12px] border border-[#E8E8EC] bg-white shadow-[0_1px_3px_rgba(0,0,0,.04)]">
          <div className="flex items-center justify-between border-b border-[#F0F0F2] px-4 py-3">
            <h2 className="text-[13px] font-semibold text-[#0D0D0D]">Candidate pool</h2>
            <button onClick={() => setShowNewListing(true)}
              className="flex items-center gap-1 rounded-[7px] border border-[#E8E8EC] px-2 py-1 text-[11px] font-medium text-[#374151] hover:bg-[#FAFAFA]">
              <Plus size={11} /> Add
            </button>
          </div>

          {/* Searches everyone ever met - including people already hired or passed over,
              who are exactly the ones worth remembering. */}
          <div className="border-b border-[#F0F0F2] px-4 py-2.5">
            <div className="flex items-center gap-2 rounded-[8px] border border-[#EBEBED] px-2.5 py-1.5">
              <Search size={12} className="shrink-0 text-[#9CA3AF]" />
              <input
                value={talentQuery}
                onChange={e => runTalentSearch(e.target.value)}
                placeholder="Have we seen them before? Name, email, skill…"
                className="w-full text-[12px] text-[#0D0D0D] outline-none placeholder:text-[#9CA3AF]"
              />
            </div>
          </div>

          {talentQuery.trim() ? (
            <div className="divide-y divide-[#F5F5F7]">
              {talentResults.map(p => (
                <button key={p.id} type="button" onClick={() => openHistory(p.id)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#FAFAFA]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#9CA3AF]">{kindIcon(p.kind)}</span>
                      <span className="truncate text-[12.5px] font-semibold text-[#0D0D0D]">{p.name}</span>
                      {p.has_resume && <FileText size={10} className="text-[#9CA3AF]" />}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#9CA3AF]">
                      {p.email || p.source || 'no email on file'}
                      {' · '}{p.total_applications} application{p.total_applications === 1 ? '' : 's'}
                      {p.last_stage && ` · last: ${p.last_stage}`}
                    </p>
                  </div>
                  <History size={13} className="shrink-0 text-[#9CA3AF]" />
                </button>
              ))}
              {talentResults.length === 0 && (
                <p className="px-4 py-8 text-center text-[12px] text-[#9CA3AF]">
                  Nobody in the pool matches &ldquo;{talentQuery}&rdquo;.
                </p>
              )}
            </div>
          ) : (
          <div className="divide-y divide-[#F5F5F7]">
            {filteredListings.map(l => (
              <div key={l.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[#9CA3AF]">{kindIcon(l.kind)}</span>
                    <span className="truncate text-[12.5px] font-semibold text-[#0D0D0D]">{l.title}</span>
                    <span className={`rounded-full border px-1.5 py-px text-[9.5px] font-semibold ${statusPill(l.status)}`}>{l.status}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[#9CA3AF]">
                    {KIND_LABEL[l.kind]} · {l.source || 'manual'}
                    {l.kind === 'external_agent' && ` · ${l.vendor ?? 'vendor?'} · ${fmtPrice(l)}`}
                  </p>
                </div>
                {l.status === 'open' && selected && (
                  <button onClick={() => addFromListing(l.id)}
                    className="shrink-0 rounded-[7px] bg-[#0D0D0D] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#26262B]">
                    Add
                  </button>
                )}
              </div>
            ))}
            {!loading && listings.length > 0 && filteredListings.length === 0 && (
              <p className="px-4 py-8 text-center text-[12px] text-[#9CA3AF]">No listings match your search.</p>
            )}
            {!loading && listings.length === 0 && (
              <p className="px-4 py-8 text-center text-[12px] text-[#9CA3AF]">
                Pool is empty. Quinn captures inbound replies, or add a listing.
              </p>
            )}
          </div>
          )}
        </div>

        {/* Paid external agents */}
        <div className="overflow-hidden rounded-[12px] border border-[#E8E8EC] bg-white shadow-[0_1px_3px_rgba(0,0,0,.04)]">
          <div className="border-b border-[#F0F0F2] px-4 py-3">
            <h2 className="text-[13px] font-semibold text-[#0D0D0D]">Paid external agents</h2>
            <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
              Pause stops runs. Remove purges all memory.
            </p>
          </div>
          <div className="divide-y divide-[#F5F5F7]">
            {filteredEntitlements.map(e => (
              <div key={e.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <DollarSign size={12} className="text-[#9CA3AF]" />
                    <span className="truncate text-[12.5px] font-semibold text-[#0D0D0D]">{e.vendor ?? 'Vendor'}</span>
                    <span className={`rounded-full border px-1.5 py-px text-[9.5px] font-semibold ${statusPill(e.status)}`}>{e.status}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#9CA3AF]">{fmtPrice(e)} · since {new Date(e.started_at).toLocaleDateString()}</p>
                </div>
                {e.status !== 'cancelled' && (
                  <div className="flex shrink-0 gap-1">
                    {e.status === 'active' ? (
                      <button title="Pause" onClick={() => pauseResume(e.employee_id, 'paused')}
                        className="rounded-[7px] border border-[#E8E8EC] p-1.5 text-amber-600 hover:bg-amber-50"><PauseCircle size={14} /></button>
                    ) : (
                      <button title="Resume" onClick={() => pauseResume(e.employee_id, 'active')}
                        className="rounded-[7px] border border-[#E8E8EC] p-1.5 text-emerald-600 hover:bg-emerald-50"><PlayCircle size={14} /></button>
                    )}
                    <button title="Remove" onClick={() => removeExternal(e.employee_id)}
                      className="rounded-[7px] border border-[#E8E8EC] p-1.5 text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                  </div>
                )}
              </div>
            ))}
            {!loading && entitlements.length > 0 && filteredEntitlements.length === 0 && (
              <p className="px-4 py-8 text-center text-[12px] text-[#9CA3AF]">No external agents match your search.</p>
            )}
            {!loading && entitlements.length === 0 && (
              <p className="px-4 py-8 text-center text-[12px] text-[#9CA3AF]">No paid external agents yet.</p>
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
            note('Requisition opened - Harper\'s team can now source for it')
          }}
        />
      )}
      {history && (
        <TalentHistoryModal history={history} onClose={() => setHistory(null)} />
      )}
      {feedbackFor && panel && (
        <InterviewFeedbackModal
          key={feedbackFor.id}
          candidateName={feedbackFor.name}
          panel={panel}
          kit={kit}
          interviewer={meAsInterviewer}
          onInterviewerChange={setMeAsInterviewer}
          onClose={() => { setFeedbackFor(null); setPanel(null) }}
          onSubmit={async (body) => {
            const token = await getToken()
            if (!token) return
            try {
              await hiringApi.submitFeedback(token, feedbackFor.id, body)
              // Reload as the same person: filing is exactly what unlocks the panel.
              setPanel(await hiringApi.listFeedback(token, feedbackFor.id, body.interviewer))
              note('Assessment filed')
            } catch (e: unknown) {
              const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
              note(msg || 'Could not file that assessment')
            }
          }}
        />
      )}
      {offerFor && (
        <OfferLetterModal
          candidateName={offerFor.name}
          offers={offers}
          onClose={() => setOfferFor(null)}
          onDraft={async (terms) => {
            const token = await getToken()
            if (!token) return
            try {
              const r = await hiringApi.draftOfferLetter(token, offerFor.id, terms)
              setOffers(await hiringApi.listOfferLetters(token, offerFor.id))
              note(r.note)
            } catch (e: unknown) {
              const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
              note(msg || 'Could not draft the letter')
            }
          }}
          onPreview={async (offerId) => {
            const token = await getToken()
            if (!token) return
            try {
              const html = await hiringApi.previewOfferLetter(token, offerId)
              const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
              window.open(url, '_blank', 'noopener')
              setTimeout(() => URL.revokeObjectURL(url), 60_000)
            } catch { note('Could not open the letter') }
          }}
          onSend={async (offerId) => {
            const token = await getToken()
            if (!token) return
            try {
              await hiringApi.sendOfferLetter(token, offerId)
              setOffers(await hiringApi.listOfferLetters(token, offerFor.id))
              note('Marked as sent - the letter goes out from your own email')
            } catch (e: unknown) {
              const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
              note(msg || 'Could not mark it sent')
            }
          }}
          onRespond={async (offerId, accepted, noteText) => {
            const token = await getToken()
            if (!token) return
            try {
              await hiringApi.recordOfferResponse(token, offerId, accepted, noteText)
              setOffers(await hiringApi.listOfferLetters(token, offerFor.id))
              if (selected) await loadPipeline(selected)
              note(accepted ? 'Acceptance recorded' : 'Decline recorded')
            } catch (e: unknown) {
              const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
              note(msg || 'Could not record that')
            }
          }}
        />
      )}
      {publishing && (
        <PublishRoleModal
          requisition={publishing}
          onClose={() => setPublishing(null)}
          onPublish={async (body) => {
            const token = await getToken()
            if (!token) return
            const r = await hiringApi.publishRequisition(token, publishing.id, body)
            setPublishing(null)
            await load()
            note(r.careers_path ? `Live at ${SITE.url}${r.careers_path}` : 'Role published')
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
            <option value="either">Either - best fit wins</option>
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

function TalentHistoryModal({ history, onClose }: { history: TalentHistory; onClose: () => void }) {
  return (
    <ModalShell title={history.name} onClose={onClose}>
      <div className="space-y-3">
        <div className="rounded-[9px] bg-[#FAFAFA] px-3 py-2.5">
          <p className="break-all text-[12px] text-[#374151]">
            {[history.email, history.phone, history.location].filter(Boolean).join(' · ') || 'No contact details on file'}
          </p>
          <p className="mt-1 text-[11px] text-[#9CA3AF]">
            {history.total_applications} application{history.total_applications === 1 ? '' : 's'}
            {' · '}first seen {new Date(history.first_seen).toLocaleDateString()}
          </p>
          {history.links.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-2">
              {history.links.map(url => (
                <a key={url} href={url} target="_blank" rel="noreferrer"
                  className="truncate text-[11px] text-blue-600 hover:underline">{url}</a>
              ))}
            </div>
          )}
        </div>

        <div className="max-h-[320px] space-y-1.5 overflow-y-auto">
          {history.applications.map(a => (
            <div key={a.candidate_id} className="rounded-[9px] border border-[#EBEBED] px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[12.5px] font-semibold text-[#0D0D0D]">
                  {a.role ?? 'Role removed'}
                </span>
                <span className={`shrink-0 rounded-full border px-1.5 py-px text-[9.5px] font-semibold ${statusPill(a.stage)}`}>
                  {a.stage}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
                Applied {new Date(a.applied_at).toLocaleDateString()}
                {a.screen_score != null && ` · screen ${a.screen_score}`}
                {a.interview_score != null && ` · interview ${a.interview_score}`}
              </p>
              {/* Why they stopped last time is the single most useful thing here - it is
                  what stops the team repeating a decision they already made. */}
              {a.reject_reason && (
                <p className="mt-1 text-[11px] text-red-600">{a.reject_reason}</p>
              )}
            </div>
          ))}
          {history.applications.length === 0 && (
            <p className="py-6 text-center text-[12px] text-[#9CA3AF]">
              In the pool, but never put into a pipeline yet.
            </p>
          )}
        </div>
      </div>
    </ModalShell>
  )
}

function PublishRoleModal({ requisition, onClose, onPublish }: {
  requisition: Requisition
  onClose: () => void
  onPublish: (body: { description?: string; location?: string; employment_type?: string }) => Promise<void>
}) {
  // Pre-filled from the internal record only where the two genuinely say the same thing:
  // the mission is one line written for a person. The rest of role_spec is the screening
  // bar, and publishing that would tell every applicant exactly what to claim.
  const [description, setDescription] = useState(
    requisition.public_description ?? requisition.role_spec?.mission ?? '')
  const [location, setLocation] = useState(requisition.location ?? '')
  const [employmentType, setEmploymentType] = useState(requisition.employment_type ?? 'Full-time')
  const [saving, setSaving] = useState(false)

  return (
    <ModalShell title="Publish to the careers page" onClose={onClose}>
      <div className="space-y-3">
        <div className="rounded-[9px] bg-[#FAFAFA] px-3 py-2.5">
          <p className="text-[12.5px] font-semibold text-[#0D0D0D]">{requisition.title}</p>
          <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
            This text is public the moment you publish. Applications arrive as candidates in this pipeline.
          </p>
        </div>
        <div>
          <label className={labelCls}>What the candidate reads (markdown)</label>
          <textarea
            className={`${inputCls} min-h-[140px] resize-y`}
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder={'What they\'ll own, who they work with, what a good first six months looks like.'}
          />
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className={labelCls}>Location</label>
            <input className={inputCls} value={location} onChange={e => setLocation(e.target.value)} placeholder="Remote / Bengaluru" />
          </div>
          <div className="w-[150px]">
            <label className={labelCls}>Type</label>
            <input className={inputCls} value={employmentType} onChange={e => setEmploymentType(e.target.value)} placeholder="Full-time" />
          </div>
        </div>
        <button
          disabled={!description.trim() || saving}
          onClick={async () => {
            setSaving(true)
            try {
              await onPublish({
                description: description.trim(),
                location: location.trim(),
                employment_type: employmentType.trim(),
              })
            } finally { setSaving(false) }
          }}
          className="w-full rounded-[9px] bg-[#0D0D0D] py-2.5 text-[13px] font-semibold text-white hover:bg-[#26262B] disabled:opacity-50">
          {saving ? 'Publishing…' : 'Publish role'}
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
                <label className={labelCls}>Price (as agreed - never guessed)</label>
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
