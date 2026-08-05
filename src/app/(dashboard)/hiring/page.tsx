'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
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
  type BoardStat,
  type BoardStats,
  type ScoreExplanation,
  type BiasAuditReport,
  type RetentionPolicy,
  type DistributionChannels,
  type DistributionStatus,
} from '@/lib/api/hiring.api'
import { CompliancePanel } from './CompliancePanel'
import { HiringAnalyticsPanel } from './HiringAnalytics'
import { InterviewFeedbackModal } from './InterviewFeedbackModal'
import { OfferLetterModal } from './OfferLetterModal'
import { departmentsApi, type DepartmentOverview } from '@/lib/api/departments.api'
import { companyApi } from '@/lib/api/company.api'
import { approvalsApi } from '@/lib/api/approvals.api'
import {
  Briefcase, Users, Bot, DollarSign, Plus, RefreshCw, X,
  PauseCircle, PlayCircle, Trash2, ArrowRight, ShieldCheck, Globe, ExternalLink, FileText,
  History, Search, BarChart3, ClipboardList, FileSignature, Star, Clock, CalendarDays,
  Gift, Sparkles, Store, Check, TrendingUp, TrendingDown, Info, Calculator,
  ShieldAlert, BadgeCheck, Rss,
} from 'lucide-react'
import { SITE } from '@/lib/site'
import { btnSecondary, btnPrimary } from '@/components/layout/responsive'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { matchSearch } from '@/lib/listSearch'
import { useAuthStore } from '@/stores/auth.store'
import { can, HIRING } from '@/lib/auth/permissions'

// ── Helpers ───────────────────────────────────────────────────────────────────

const STAGES = ['sourced', 'screened', 'interviewed', 'offer', 'hired', 'deployed', 'onboarded', 'rejected'] as const

/** Board columns read as a journey, so each one carries its own colour - the same
 *  colour the legend under the board uses. */
const STAGE_META: Record<string, { label: string; dot: string }> = {
  sourced: { label: 'Sourced', dot: '#9aa0b3' },
  screened: { label: 'Screened', dot: '#0073ea' },
  interviewed: { label: 'Interview', dot: '#f0a500' },
  offer: { label: 'Offer', dot: '#6c5ce7' },
  hired: { label: 'Hired', dot: '#00c875' },
  deployed: { label: 'Deployed', dot: '#00a3bf' },
  onboarded: { label: 'Onboarded', dot: '#e879a6' },
  rejected: { label: 'Rejected', dot: '#e2445c' },
}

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
    filled: 'bg-[#f5f6f8] text-[#676879] border-[#e6e9ef]',
    rejected: 'bg-red-50 text-red-600 border-red-200',
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    paused: 'bg-amber-50 text-amber-700 border-amber-200',
    cancelled: 'bg-[#f5f6f8] text-[#676879] border-[#e6e9ef]',
  }
  return map[status] || 'bg-[#f5f6f8] text-[#676879] border-[#e6e9ef]'
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || '?'
}

/** Stable per-person tint so the same face keeps the same colour across the board
 *  and the detail panel. */
const AVATAR_TINTS = [
  'bg-[#e7f1ff] text-[#0060b9]',
  'bg-[#eae6ff] text-[#5a4bd1]',
  'bg-[#e3f7ee] text-[#00875a]',
  'bg-[#fff2dd] text-[#b26a00]',
  'bg-[#fde8f1] text-[#c0407f]',
  'bg-[#e2f6f9] text-[#0f7c8c]',
]
function avatarTint(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 997
  return AVATAR_TINTS[h % AVATAR_TINTS.length]
}

type PipelineCandidate = PipelineView['candidates_by_stage'][string][number]

type DetailTab = 'overview' | 'score' | 'resume' | 'activity' | 'panel'

/** "2h ago" reads as a queue being worked; a raw timestamp reads as a database. */
function fmtAgo(iso: string | null | undefined): string {
  if (!iso) return 'not recorded'
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return 'not recorded'
  const mins = Math.round((Date.now() - then) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Date(iso).toLocaleDateString()
}

/** The board's headline number for a person. Null when the role has no skill bar
 *  set - an empty checklist is not a zero score. */
function atsPct(c: PipelineCandidate): number | null {
  if (!c.ats || c.ats.skipped) return null
  return c.ats.must_match_pct == null ? null : Math.round(c.ats.must_match_pct)
}

/** What the system thinks should happen next - never a decision, only a reading of
 *  the checks that already ran. */
function recommendation(c: PipelineCandidate): { label: string; cls: string } {
  if (c.reject_reason) return { label: 'Rejected', cls: 'bg-red-50 text-red-600 border-red-200' }
  if (c.ats?.passed === false) return { label: 'Review', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
  if (c.ats?.passed) return { label: 'Proceed', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
  if (c.awaiting_decision) return { label: 'Your call', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
  return { label: 'Not screened', cls: 'bg-[#f5f6f8] text-[#676879] border-[#e6e9ef]' }
}

function matchedSkills(c: PipelineCandidate) {
  return c.ats?.explanation?.matched?.map(r => r.skill)
    ?? c.ats?.matched_must
    ?? []
}
function missingSkills(c: PipelineCandidate) {
  return c.ats?.explanation?.missing?.map(r => r.skill)
    ?? c.ats?.missed_must
    ?? []
}
function adjacentSkills(c: PipelineCandidate): { skill: string; via?: string }[] {
  return c.ats?.explanation?.adjacent
    ?? Object.entries(c.ats?.adjacent_must || {}).map(([skill, via]) => ({ skill, via }))
}

/** Whether a published role can appear in Google's job search.
 *
 *  Google reads the JobPosting data on the careers page, and a role with no location
 *  states neither a place nor "remote" - which is a hard eligibility failure. The role
 *  then looks published and gets no traffic, and nothing anywhere says why. Mirrors
 *  `jobPostingEligibility` on the public side. */
function googleJobsBlocker(r: Requisition): string | null {
  if (!r.published_at) return null
  if (!(r.location || '').trim()) return 'a location (or “Remote”)'
  if (!(r.public_description || '').trim()) return 'a description'
  return null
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

const CARD = 'rounded-[12px] border border-[#e6e9ef] bg-white shadow-soft'

// ── Page ──────────────────────────────────────────────────────────────────────

export default function HiringPage() {
  const { getToken } = useAuthToken()

  // What this person is allowed to do. Buttons they cannot use are not shown rather
  // than shown-and-refused: an action that 403s on click is a worse answer than an
  // action that was never offered, and the server refuses either way.
  const workspaceAccess = useAuthStore(s => s.workspaceAccess)
  const may = {
    manage: can(workspaceAccess, HIRING.manage),
    publish: can(workspaceAccess, HIRING.publish),
    deploy: can(workspaceAccess, HIRING.deploy),
    audit: can(workspaceAccess, HIRING.audit),
    erase: can(workspaceAccess, HIRING.erase),
  }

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
  // The board card that the right-hand detail panel is currently reading.
  const [detailId, setDetailId] = useState<string | null>(null)
  const [detailTab, setDetailTab] = useState<DetailTab>('overview')
  const [boardStats, setBoardStats] = useState<BoardStats | null>(null)
  // "Why does this person have this score?" - fetched per candidate, only when asked.
  const [scoreFor, setScoreFor] = useState<ScoreExplanation | null>(null)
  const [scoreLoading, setScoreLoading] = useState(false)
  // Which work area fills the space under the fixed header. One at a time, because the
  // page is not allowed to grow taller than the screen.
  const [workTab, setWorkTab] = useState<'pipeline' | 'pool' | 'agents'>('pipeline')
  const [showCompliance, setShowCompliance] = useState(false)
  const [audit, setAudit] = useState<BiasAuditReport | null>(null)
  const [retention, setRetention] = useState<RetentionPolicy | null>(null)
  const [complianceLoading, setComplianceLoading] = useState(false)
  const [sweeping, setSweeping] = useState(false)
  // Where roles go beyond this company's own careers page.
  const [channels, setChannels] = useState<DistributionChannels | null>(null)
  const [distribution, setDistribution] = useState<DistributionStatus[]>([])
  const [copiedFeed, setCopiedFeed] = useState(false)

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
      hiringApi.boardStats(token).then(setBoardStats).catch(() => setBoardStats(null))
      hiringApi.distributionChannels(token).then(setChannels).catch(() => setChannels(null))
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
    // Where this role went. A separate question from the pipeline, so it never delays it.
    hiringApi.distributionStatus(token, id).then(setDistribution).catch(() => setDistribution([]))
  }

  const retryDistribution = async () => {
    const token = await getToken()
    if (!token || !selected) return
    try {
      await hiringApi.distributionRetry(token, selected)
      setDistribution(await hiringApi.distributionStatus(token, selected))
      note('Sent to the job boards again')
    } catch {
      note('Could not re-run distribution')
    }
  }

  const copyFeedUrl = async () => {
    const url = channels?.feed_urls.xml
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setCopiedFeed(true)
      setTimeout(() => setCopiedFeed(false), 2500)
    } catch {
      note('Could not copy - the feed URL is in the box next to the button')
    }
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

  /** "Why does this person have this score?" - asked per candidate, so a board of forty
   *  cards never carries forty explanations nobody opened. */
  const openScore = async (candidateId: string) => {
    setDetailTab('score')
    if (scoreFor?.candidate_id === candidateId) return
    const token = await getToken()
    if (!token) return
    setScoreLoading(true)
    setScoreFor(null)
    try {
      setScoreFor(await hiringApi.candidateScore(token, candidateId))
    } catch {
      note('Could not load how that score was worked out')
    } finally {
      setScoreLoading(false)
    }
  }

  /** The fairness report and the retention clock. Loaded only when asked for - it reads
   *  every candidate in the workspace, which is not work to do on every board render. */
  const loadCompliance = async () => {
    const token = await getToken()
    if (!token) return
    setComplianceLoading(true)
    try {
      const [a, r] = await Promise.all([
        hiringApi.biasAudit(token),
        hiringApi.retention(token).catch(() => null),
      ])
      setAudit(a)
      setRetention(r)
    } catch {
      setAudit(null)
      note('Could not load the compliance report')
    } finally {
      setComplianceLoading(false)
    }
  }

  const toggleCompliance = () => {
    const next = !showCompliance
    setShowCompliance(next)
    if (next && !audit) loadCompliance()
  }

  const runSweep = async () => {
    const token = await getToken()
    if (!token || sweeping) return
    if (!window.confirm(
      'Erase every application past the retention period? Names, contact details and '
      + 'résumés are destroyed permanently. Stage history is kept as an anonymous record.'
    )) return
    setSweeping(true)
    try {
      const r = await hiringApi.retentionSweep(token)
      note(`${r.erased} application${r.erased === 1 ? '' : 's'} erased`)
      await loadCompliance()
      await load()
    } catch {
      note('The retention sweep could not be completed')
    } finally {
      setSweeping(false)
    }
  }

  /** A data-erasure request from the person themselves. Irreversible, so it says so and
   *  asks once, in the words the confirmation has to survive being read in a hurry. */
  const eraseCandidate = async (candidateId: string, candidateName: string) => {
    const token = await getToken()
    if (!token) return
    if (!window.confirm(
      `Erase ${candidateName}'s personal data? Their name, contact details and résumé are `
      + 'destroyed permanently. The stage they reached and their scores stay as an '
      + 'anonymous record so fairness reporting stays accurate. This cannot be undone.'
    )) return
    try {
      await hiringApi.eraseCandidate(token, candidateId)
      note('Personal data erased')
      setDetailId(null)
      if (selected) await loadPipeline(selected)
    } catch {
      note('Could not erase that candidate')
    }
  }

  const liftHold = async (candidateId: string) => {
    const token = await getToken()
    if (!token) return
    try {
      await hiringApi.liftHold(token, candidateId)
      // Deliberately no advance: the hold is lifted, the round still has to be decided.
      note('Hold lifted — they are back in the pipeline at the same step')
      if (selected) await loadPipeline(selected)
    } catch {
      note('Could not lift the hold')
    }
  }

  const addFromListing = async (listingId: string) => {
    const token = await getToken()
    if (!token || !selected) return
    try { await hiringApi.addCandidate(token, selected, { listing_id: listingId }); await loadPipeline(selected); note('Added to pipeline') } catch { /* silent */ }
  }

  // ── Derived ────────────────────────────────────────────────────────────────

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

  /** Headline numbers. The server counts them across the whole workspace and returns the
   *  week-on-week movement with them; until that lands, the open board is counted locally
   *  so the row is never blank - and a locally counted card carries no delta, because
   *  one pipeline cannot tell you what last week did. */
  const stats = useMemo(() => {
    if (boardStats) return boardStats
    const cards = pipeline ? Object.values(pipeline.candidates_by_stage).flat() : []
    const local = (value: number): BoardStat => ({
      value, this_period: 0, previous_period: 0, change: 0, change_pct: null, label: '',
    })
    return {
      period_days: 7,
      open_requisitions: local(reqs.filter(r => !['closed', 'cancelled', 'filled'].includes(r.status)).length),
      applications: local(pipeline?.total ?? 0),
      waiting_review: local(cards.filter(c => c.awaiting_decision).length),
      interviews: local(pipeline?.candidates_by_stage['interviewed']?.length ?? 0),
      offers: local(pipeline?.candidates_by_stage['offer']?.length ?? 0),
    } satisfies BoardStats
  }, [boardStats, reqs, pipeline])

  /** The open card, found by id. Switching requisitions therefore closes the panel on
   *  its own - the person is simply no longer on this board. */
  const detail = (() => {
    if (!pipeline || !detailId) return null
    for (const stage of STAGES) {
      const found = (pipeline.candidates_by_stage[stage] || []).find(c => c.id === detailId)
      if (found) return { stage: stage as string, c: found }
    }
    return null
  })()

  /** What the board's own automation has done, counted off the loaded pipeline. */
  const assistant = useMemo(() => {
    const cards = pipeline ? Object.values(pipeline.candidates_by_stage).flat() : []
    return {
      screened: cards.filter(c => c.ats && !c.ats.skipped).length,
      awaiting: cards.filter(c => c.awaiting_decision).length,
      inInterview: pipeline?.candidates_by_stage['interviewed']?.length ?? 0,
      applied: cards.filter(c => c.source === 'careers').length,
    }
  }, [pipeline])

  const visibleStages = STAGES.filter(s => s !== 'rejected' || (pipeline?.candidates_by_stage['rejected']?.length ?? 0) > 0)

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    // App-shell layout: the page itself never scrolls. Header, headline numbers and the
    // requisition strip are fixed; only the work area below them owns any overflow, the
    // way a board is expected to behave. A page-level scrollbar here also meant the
    // candidate rail scrolled away from the board it describes.
    <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden bg-[#f6f7f9]">
      <PageHeader
        icon={<Briefcase size={15} />}
        title="Hiring"
        subtitle="Source → screen → interview → offer → deploy → onboard. Humans, AI agents, and paid externals share one pipeline."
        actions={
          <>
            <button onClick={() => setShowAnalytics(v => !v)} className={btnSecondary}>
              <BarChart3 size={13} /> {showAnalytics ? 'Hide' : 'Reporting'}
            </button>
            {may.audit && (
              <button onClick={toggleCompliance} className={btnSecondary}>
                <ShieldCheck size={13} /> {showCompliance ? 'Hide' : 'Fairness'}
              </button>
            )}
            <button onClick={load} className={btnSecondary}>
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            {/* Gated on manage, not view: the page it opens is an editor. Reaching the
                hiring board at all already requires hiring.view, so there is no separate
                flag for it here. */}
            {may.manage && (
              <Link href="/hiring/process"
                className="flex items-center gap-1.5 rounded-[9px] border border-[#e6e9ef] px-3 py-2 text-[12px] font-medium text-[#323338] transition hover:border-[#0073ea] hover:text-[#0073ea]">
                How you hire
              </Link>
            )}
            {may.manage && (
              <button onClick={() => setShowNewReq(true)} className={btnPrimary}>
                <Plus size={13} /> New requisition
              </button>
            )}
          </>
        }
      />

      <div className="mx-auto flex w-full min-h-0 max-w-[1480px] flex-1 flex-col px-4 py-3 sm:px-6 lg:px-8">

        {flash && (
          <div className="mb-3 flex shrink-0 items-center gap-2 rounded-[10px] border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[12.5px] text-emerald-800">
            <ShieldCheck size={14} className="shrink-0" /> {flash}
          </div>
        )}

        <div className="flex min-h-0 flex-1">
          {/* ── Main column ───────────────────────────────────────────────── */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">

            {/* Headline numbers - fixed height, never scrolls out of the way */}
            <div className="mb-3 grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
              <StatCard label="Open requisitions" stat={stats.open_requisitions} unit="opened"
                fallback={`${reqs.length} total`} icon={<Briefcase size={16} />} tint="bg-[#e7f1ff] text-[#0060b9]" />
              <StatCard label="Applications" stat={stats.applications} unit="applied"
                fallback="in this pipeline" icon={<Users size={16} />} tint="bg-[#eae6ff] text-[#5a4bd1]" />
              <StatCard label="Waiting review" stat={stats.waiting_review} unit="held"
                fallback="auto-screened, your call" icon={<Clock size={16} />} tint="bg-[#fff2dd] text-[#b26a00]" />
              <StatCard label="Interviews" stat={stats.interviews} unit="interviewed"
                fallback="in the interview stage" icon={<CalendarDays size={16} />} tint="bg-[#e3f7ee] text-[#00875a]" />
              <StatCard label="Offers" stat={stats.offers} unit="offered"
                fallback="awaiting a decision" icon={<Gift size={16} />} tint="bg-[#fde8f1] text-[#c0407f]" />
            </div>

            {!loading && (reqs.length > 0 || listings.length > 0 || entitlements.length > 0) && (
              <PageListToolbar
                className="mb-3 shrink-0"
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

            {/* Requisitions as pills, not cards. Fourteen open roles as cards was four
                rows of vertical space before the board even started - on a screen that
                is not allowed to scroll, that is the whole board. */}
            {filteredReqs.length > 0 && (
              <div className="mb-3 flex shrink-0 flex-wrap gap-1.5">
                {filteredReqs.map(r => {
                  const active = selected === r.id
                  // The open board is the freshest count there is; every other pill uses
                  // the count the server sent with the requisition.
                  const count = active && pipeline ? pipeline.total : r.candidate_count
                  return (
                    <button key={r.id} onClick={() => setSelected(r.id)}
                      title={`${r.title} · ${r.status}`}
                      className={`flex max-w-[240px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-left transition ${
                        active
                          ? 'border-[#0073ea] bg-[#e7f1ff] text-[#0060b9]'
                          : 'border-[#e6e9ef] bg-white text-[#323338] hover:border-[#c5c7d0]'
                      }`}>
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ background: active ? '#0073ea' : '#c5c7d0' }} />
                      <span className="truncate text-[11.5px] font-medium">{r.title}</span>
                      {count != null && (
                        <span className={`shrink-0 rounded-full px-1.5 text-[10px] font-semibold ${
                          active ? 'bg-white/70 text-[#0060b9]' : 'bg-[#f5f6f8] text-[#676879]'
                        }`}>
                          {count}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
            {!loading && reqs.length > 0 && filteredReqs.length === 0 && (
              <div className="mb-4 rounded-[12px] border border-dashed border-[#e6e9ef] bg-white py-8 text-center">
                <p className="text-[13px] font-semibold text-[#323338]">No requisitions match</p>
              </div>
            )}
            {!loading && reqs.length === 0 && (
              <div className="mb-4 rounded-[12px] border border-dashed border-[#e6e9ef] bg-white py-10 text-center">
                <p className="text-[13px] font-semibold text-[#323338]">No open requisitions</p>
                <p className="mt-1 text-[12px] text-[#9aa0b3]">Create one, or ask Harper (HR Director) in chat.</p>
              </div>
            )}

            {/* One work area at a time. Stacking the board, the pool, the assistant and
                the externals down one column is what made the page taller than any
                screen; as tabs they each get the full remaining height instead. */}
            <div className="mb-2.5 flex shrink-0 items-center gap-1 border-b border-[#e6e9ef]">
              {([
                { id: 'pipeline', label: 'Pipeline', count: pipeline?.total },
                { id: 'pool', label: 'Candidate pool', count: listings.length },
                { id: 'agents', label: 'AI & externals', count: entitlements.length },
              ] as const).map(t => (
                <button key={t.id} onClick={() => setWorkTab(t.id)}
                  className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 pb-2 text-[12px] font-medium transition ${
                    workTab === t.id
                      ? 'border-[#0073ea] text-[#0073ea]'
                      : 'border-transparent text-[#676879] hover:text-[#323338]'
                  }`}>
                  {t.label}
                  {t.count != null && t.count > 0 && (
                    <span className={`rounded-full px-1.5 text-[10px] font-semibold ${
                      workTab === t.id ? 'bg-[#e7f1ff] text-[#0060b9]' : 'bg-[#f5f6f8] text-[#676879]'
                    }`}>
                      {t.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* The only element on the page that owns overflow. */}
            <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto pb-1">

            {showCompliance && (
              <CompliancePanel
                audit={audit}
                retention={retention}
                loading={complianceLoading}
                onSweep={runSweep}
                sweeping={sweeping}
              />
            )}

            {showAnalytics && analytics && <HiringAnalyticsPanel data={analytics} />}
            {showAnalytics && !analytics && (
              <div className="mb-4 rounded-[12px] border border-dashed border-[#e6e9ef] bg-white py-10 text-center">
                <p className="text-[12px] text-[#9aa0b3]">Reporting could not be loaded.</p>
              </div>
            )}

            {/* Careers page - publishing is its own decision, separate from opening the req */}
            {workTab === 'pipeline' && selectedReq && (
              <div className={`mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${CARD}`}>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#323338]">
                    <Globe size={13} className="text-[#9aa0b3]" /> Your careers page
                  </p>
                  <p className="mt-0.5 break-all text-[11.5px] text-[#9aa0b3]">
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
                      className="flex items-center gap-1 rounded-[7px] border border-[#e6e9ef] px-2.5 py-1.5 text-[11.5px] font-medium text-[#323338] hover:bg-[#f5f6f8]">
                      <ExternalLink size={12} /> View
                    </a>
                  )}
                  {companySlug && (
                    <a href={`${SITE.url}/careers/${companySlug}`} target="_blank" rel="noreferrer"
                      className="rounded-[7px] border border-[#e6e9ef] px-2.5 py-1.5 text-[11.5px] font-medium text-[#323338] hover:bg-[#f5f6f8]">
                      All roles
                    </a>
                  )}
                  {may.publish && canPublish(selectedReq) && (
                    selectedReq.published_at ? (
                      <button onClick={() => unpublish(selectedReq.id)}
                        className="rounded-[7px] border border-[#e6e9ef] px-2.5 py-1.5 text-[11.5px] font-medium text-red-500 hover:bg-red-50">
                        Take down
                      </button>
                    ) : (
                      <button onClick={() => setPublishing(selectedReq)}
                        className="rounded-[7px] bg-[#0073ea] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#0060b9]">
                        Publish role
                      </button>
                    )
                  )}
                </div>

                {/* Beyond the company's own site. A feed is pulled, so this says where
                    the role is LISTED and never claims a board has picked it up. */}
                {selectedReq.published_at && (
                  <div className="w-full border-t border-[#f0f1f4] pt-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#323338]">
                        <Rss size={12} className="text-[#9aa0b3]" /> Job boards
                      </p>
                      {distribution.map(d => (
                        <span key={d.channel} title={d.detail || undefined}
                          className={`rounded-full border px-2 py-px text-[10px] font-semibold ${
                            d.state === 'failed' || d.state === 'not_configured'
                              ? 'border-amber-200 bg-amber-50 text-amber-700'
                              : d.state === 'withdrawn'
                                ? 'border-[#e6e9ef] bg-[#f5f6f8] text-[#676879]'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          }`}>
                          {d.channel} · {d.state}
                        </span>
                      ))}
                      {distribution.length === 0 && (
                        <span className="text-[11px] text-[#9aa0b3]">not sent anywhere yet</span>
                      )}
                      {may.publish && (
                        <button onClick={retryDistribution}
                          className="ml-auto rounded-[7px] border border-[#e6e9ef] px-2.5 py-1 text-[11px] font-medium text-[#323338] hover:bg-[#f5f6f8]">
                          Re-send
                        </button>
                      )}
                    </div>

                    {/* The one thing that reaches a job board with no account and no
                        approval - and the one field that silently disqualifies it. */}
                    {googleJobsBlocker(selectedReq) && (
                      <p className="mt-2 flex items-start gap-1.5 rounded-[8px] border border-[#f5d9a8] bg-[#fff8ec] px-2.5 py-1.5 text-[10.5px] leading-snug text-[#8a5a10]">
                        <ShieldAlert size={11} className="mt-px shrink-0" />
                        Google job search will not list this role until it has{' '}
                        {googleJobsBlocker(selectedReq)}. It is still reachable from a
                        direct link.
                      </p>
                    )}

                    {channels?.feed_urls.xml && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <code className="min-w-0 flex-1 truncate rounded-[7px] bg-[#f5f6f8] px-2.5 py-1.5 text-[10.5px] text-[#676879]">
                          {channels.feed_urls.xml}
                        </code>
                        <button onClick={copyFeedUrl}
                          className="rounded-[7px] border border-[#e6e9ef] px-2.5 py-1.5 text-[11px] font-medium text-[#323338] hover:bg-[#f5f6f8]">
                          {copiedFeed ? 'Copied' : 'Copy feed URL'}
                        </button>
                        <p className="w-full text-[10.5px] leading-snug text-[#9aa0b3]">
                          {channels.note}
                        </p>
                        {companySlug && (
                          <p className="w-full text-[10.5px] leading-snug text-[#9aa0b3]">
                            Sitemap for search engines:{' '}
                            <code className="text-[#676879]">
                              {SITE.url}/careers/{companySlug}/sitemap.xml
                            </code>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Pipeline board */}
            {workTab === 'pipeline' && pipeline && (
              <div className={`mb-1 overflow-hidden ${CARD}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0f1f4] px-4 py-3">
                  <p className="text-[12.5px] font-semibold text-[#323338]">
                    Pipeline{selectedReq ? ` · ${selectedReq.title}` : ''}
                  </p>
                  <div className="flex items-center gap-3 text-[11px] text-[#676879]">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles size={12} className="text-[#0073ea]" /> Auto-screening
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e3f7ee] px-2 py-0.5 font-semibold text-[#00875a]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#00c875]" /> On
                    </span>
                    <span className="text-[#9aa0b3]">{pipeline.total} in pipeline</span>
                  </div>
                </div>

                {/* The company's own steps, in the order they run. The columns below are
                    our fixed stages - useful for counting, useless for answering "what is
                    this person waiting on", which is what a recruiter actually opens the
                    board to find out. */}
                {pipeline.process?.steps?.length ? (
                  <div className="flex flex-wrap items-center gap-1 border-b border-[#f0f1f4] px-4 py-2">
                    <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#9aa0b3]">
                      Your steps
                    </span>
                    {pipeline.process.steps.map((st, i) => (
                      <span key={st.key} className="flex items-center gap-1">
                        {i > 0 && <span className="text-[10px] text-[#c5c7d0]">→</span>}
                        <span
                          title={st.interview?.focus || undefined}
                          className="rounded-[6px] bg-[#f5f6f8] px-2 py-0.5 text-[10.5px] font-medium text-[#323338]">
                          {st.name}
                          {st.required === false && (
                            <span className="ml-1 text-[9px] text-[#9aa0b3]">optional</span>
                          )}
                        </span>
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="p-3 sm:p-4">
                  {/* Auto-fitting columns rather than a fixed-width row that scrolls.
                      Scrollbars are hidden app-wide, so a board wider than its container
                      does not read as "scroll me" - it reads as a card sliced in half at
                      the right edge. Columns wrap to a second row when the width runs
                      out, which still reads left-to-right as the pipeline order does. */}
                  <div className="grid gap-2.5"
                    style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))' }}>
                    {visibleStages.map(stage => {
                      const cards = pipeline.candidates_by_stage[stage] || []
                      const meta = STAGE_META[stage]
                      return (
                        <div key={stage} className="min-w-0">
                          <div className="mb-2 flex items-center gap-1.5 px-0.5">
                            <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.dot }} />
                            <p className="text-[11px] font-semibold text-[#323338]">{meta.label}</p>
                            <span className="text-[11px] font-medium text-[#9aa0b3]">{cards.length}</span>
                          </div>

                          {stage === 'sourced' && may.manage && (
                            <button onClick={() => setShowNewListing(true)}
                              className="mb-1.5 flex w-full items-center justify-center gap-1 rounded-[9px] border border-dashed border-[#d7dae2] bg-white py-2 text-[11px] font-medium text-[#676879] transition hover:border-[#0073ea] hover:text-[#0073ea]">
                              <Plus size={11} /> Add candidate
                            </button>
                          )}

                          <div className="space-y-1.5">
                            {cards.map(c => {
                              const pct = atsPct(c)
                              const rec = recommendation(c)
                              const matched = matchedSkills(c)
                              const missing = missingSkills(c)
                              const active = detailId === c.id
                              return (
                                <div key={c.id}
                                  role="button"
                                  tabIndex={0}
                                  onClick={() => { setDetailId(c.id); setDetailTab('overview') }}
                                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDetailId(c.id); setDetailTab('overview') } }}
                                  className={`cursor-pointer rounded-[10px] border bg-white p-2 transition ${
                                    active
                                      ? 'border-[#0073ea] shadow-[0_0_0_3px_rgba(0,115,234,.10)]'
                                      : 'border-[#e6e9ef] shadow-soft hover:border-[#c5c7d0]'
                                  }`}>
                                  <div className="flex items-start gap-1.5">
                                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9.5px] font-bold ${avatarTint(c.name)}`}>
                                      {initials(c.name)}
                                    </span>
                                    <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-[#323338]">{c.name}</span>
                                    {c.ats?.passed && <Star size={11} className="shrink-0 fill-[#f0a500] text-[#f0a500]" />}
                                  </div>
                                  {(c.experience_years != null || c.location) && (
                                    <p className="mt-0.5 truncate text-[9.5px] text-[#9aa0b3]">
                                      {[c.experience_years == null ? null : `${c.experience_years} yrs`, c.location]
                                        .filter(Boolean).join(' · ')}
                                    </p>
                                  )}

                                  {c.step?.configured && c.step.step && (
                                    <p className={`mt-1 truncate rounded-[5px] px-1.5 py-px text-[9.5px] font-semibold ${
                                      c.step.on_hold
                                        ? 'bg-[#fff4e4] text-[#b35c00]'
                                        : 'bg-[#eef3ff] text-[#0073ea]'
                                    }`}
                                      title={c.step.on_hold
                                        ? 'On hold at this step - nothing advances until the hold is lifted'
                                        : c.step.next ? `Next: ${c.step.next}` : 'Last step'}>
                                      {c.step.on_hold ? 'On hold · ' : ''}{c.step.step}
                                      {c.step.step_number ? ` · ${c.step.step_number}/${c.step.total_steps}` : ''}
                                    </p>
                                  )}

                                  {pct != null && (
                                    <div className="mt-1.5 flex items-center gap-1.5"
                                      title={c.score_reason?.text || undefined}>
                                      <span className="text-[13px] font-bold tracking-[-0.02em] text-[#323338]">{pct}%</span>
                                      <span className="text-[9.5px] font-medium text-[#9aa0b3]">match</span>
                                      {c.ats?.passed != null && (
                                        <span className={`ml-auto rounded-[5px] px-1.5 py-px text-[9px] font-bold ${
                                          c.ats.passed ? 'bg-[#e3f7ee] text-[#00875a]' : 'bg-red-50 text-red-600'
                                        }`}>
                                          {c.ats.passed ? 'PASS' : 'FAIL'}
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  {matched.length > 0 && (
                                    <div className="mt-1.5">
                                      <p className="text-[9px] font-semibold uppercase tracking-[0.04em] text-[#9aa0b3]">Matched</p>
                                      <div className="mt-0.5 flex flex-wrap gap-0.5">
                                        {matched.slice(0, 3).map(s => (
                                          <span key={`m-${s}`} className="rounded-[5px] bg-[#e3f7ee] px-1.5 py-px text-[9px] font-semibold text-[#00875a]">{s}</span>
                                        ))}
                                        {matched.length > 3 && (
                                          <span className="rounded-[5px] bg-[#f5f6f8] px-1.5 py-px text-[9px] font-semibold text-[#676879]">+{matched.length - 3}</span>
                                        )}
                                      </div>
                                    </div>
                                  )}

                                  {missing.length > 0 && (
                                    <div className="mt-1.5">
                                      <p className="text-[9px] font-semibold uppercase tracking-[0.04em] text-[#9aa0b3]">Missing</p>
                                      <div className="mt-0.5 flex flex-wrap gap-0.5">
                                        {missing.slice(0, 3).map(s => (
                                          <span key={`x-${s}`} className="rounded-[5px] bg-red-50 px-1.5 py-px text-[9px] font-semibold text-red-600">{s}</span>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  <div className="mt-1.5">
                                    <p className="text-[9px] font-semibold uppercase tracking-[0.04em] text-[#9aa0b3]">Recommendation</p>
                                    <span className={`mt-0.5 inline-flex rounded-[5px] border px-1.5 py-px text-[9px] font-semibold ${rec.cls}`}>
                                      {rec.label}
                                    </span>
                                  </div>

                                  {c.identity?.needs_human && (
                                    <p className="mt-1.5 flex items-start gap-1 rounded-[6px] bg-[#fff2dd] px-1.5 py-1 text-[9px] font-semibold leading-snug text-[#b26a00]"
                                      title={c.identity.detail}>
                                      <ShieldAlert size={9} className="mt-px shrink-0" />
                                      Résumé may not be theirs
                                    </p>
                                  )}

                                  {(c.reject_reason || (stage === 'rejected' && c.screen_notes)) && (
                                    <p className="mt-1 line-clamp-2 text-[9.5px] text-red-600" title={c.reject_reason || c.screen_notes || ''}>
                                      {c.reject_reason || c.screen_notes}
                                    </p>
                                  )}

                                  <div className="mt-1.5 flex flex-wrap items-center gap-1 border-t border-[#f0f1f4] pt-1.5"
                                    onClick={e => e.stopPropagation()}>
                                    {c.has_resume && (
                                      <IconAction title="Résumé" onClick={() => openResume(c.id, c.name)}><FileText size={11} /></IconAction>
                                    )}
                                    {stage !== 'sourced' && (
                                      <IconAction title="Interview panel" onClick={() => openFeedback(c.id, c.name)}><ClipboardList size={11} /></IconAction>
                                    )}
                                    {(stage === 'offer' || stage === 'hired') && c.kind === 'human' && (
                                      <IconAction title="Offer letter" onClick={() => openOffers(c.id, c.name)}><FileSignature size={11} /></IconAction>
                                    )}
                                    {c.prior_applications > 0 && c.listing_id && (
                                      <IconAction title={`Applied before · ${c.prior_applications}`} onClick={() => openHistory(c.listing_id!)}>
                                        <History size={11} />
                                      </IconAction>
                                    )}
                                    {c.source === 'careers' && (
                                      <span className="ml-auto inline-flex items-center gap-0.5 rounded-full bg-[#e7f1ff] px-1.5 py-px text-[9px] font-semibold text-[#0060b9]">
                                        <Globe size={8} /> Applied
                                      </span>
                                    )}
                                  </div>

                                  {stage !== 'onboarded' && stage !== 'rejected' && may.manage && (
                                    <div className="mt-1.5 flex gap-1" onClick={e => e.stopPropagation()}>
                                      {(stage === 'offer' || stage === 'hired') && selectedReq?.approval_id && (
                                        <button type="button" disabled={busy} onClick={() => approveHire(selectedReq!.approval_id!)}
                                          className="flex flex-1 items-center justify-center gap-0.5 rounded-[6px] bg-[#00875a] px-1 py-1 text-[10px] font-semibold text-white hover:bg-[#00714b] disabled:opacity-50">
                                          <ShieldCheck size={9} /> OK
                                        </button>
                                      )}
                                      <button type="button" disabled={busy} onClick={() => advance(c.id, stage)}
                                        className="flex flex-1 items-center justify-center gap-0.5 rounded-[6px] bg-[#0073ea] px-1 py-1 text-[10px] font-semibold text-white hover:bg-[#0060b9] disabled:opacity-50">
                                        {stage === 'interviewed' ? 'Offer' : stage === 'offer' || stage === 'hired' ? 'Deploy' : stage === 'deployed' ? 'Onboard' : 'Next'}
                                        <ArrowRight size={9} />
                                      </button>
                                      {(stage === 'sourced' || stage === 'screened' || stage === 'interviewed') && (
                                        <button disabled={busy} onClick={() => reject(c.id, stage)}
                                          className="rounded-[6px] border border-[#e6e9ef] bg-white px-1 py-1 text-red-500 hover:bg-red-50 disabled:opacity-50">
                                          <X size={9} />
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )
                            })}

                            {cards.length === 0 && (
                              <div className="flex h-[64px] items-center justify-center rounded-[10px] border border-dashed border-[#e6e9ef] bg-[#fbfbfc] text-[#c5c7d0]">
                                <Plus size={14} />
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Legend - the same colours the columns carry */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#f0f1f4] px-4 py-2.5">
                  {visibleStages.map(s => (
                    <span key={s} className="inline-flex items-center gap-1.5 text-[10.5px] text-[#676879]">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: STAGE_META[s].dot }} />
                      {STAGE_META[s].label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Candidate pool */}
            {workTab === 'pool' && (
              <div className={`overflow-hidden ${CARD}`}>
                <div className="flex items-center justify-between gap-2 border-b border-[#f0f1f4] px-4 py-3">
                  <h2 className="text-[13px] font-semibold text-[#323338]">Candidate pool</h2>
                  <button onClick={() => setShowNewListing(true)}
                    className="flex items-center gap-1 rounded-[7px] border border-[#e6e9ef] px-2 py-1 text-[11px] font-medium text-[#323338] hover:bg-[#f5f6f8]">
                    <Plus size={11} /> Add candidate
                  </button>
                </div>

                {/* Searches everyone ever met - including people already hired or passed over,
                    who are exactly the ones worth remembering. */}
                <div className="border-b border-[#f0f1f4] px-4 py-2.5">
                  <div className="flex items-center gap-2 rounded-[8px] border border-[#e6e9ef] bg-[#fbfbfc] px-2.5 py-1.5 focus-within:border-[#0073ea] focus-within:bg-white">
                    <Search size={12} className="shrink-0 text-[#9aa0b3]" />
                    <input
                      value={talentQuery}
                      onChange={e => runTalentSearch(e.target.value)}
                      placeholder="Have we seen them before? Name, email, skill…"
                      className="w-full bg-transparent text-[12px] text-[#323338] outline-none placeholder:text-[#9aa0b3]"
                    />
                  </div>
                </div>

                {talentQuery.trim() ? (
                  <div className="divide-y divide-[#f0f1f4]">
                    {talentResults.map(p => (
                      <button key={p.id} type="button" onClick={() => openHistory(p.id)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#f5f6f8]">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${avatarTint(p.name)}`}>
                            {initials(p.name)}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-[12.5px] font-semibold text-[#323338]">{p.name}</span>
                              {p.has_resume && <FileText size={10} className="text-[#9aa0b3]" />}
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-[#9aa0b3]">
                              {p.email || p.source || 'no email on file'}
                              {p.experience_years != null && ` · ${p.experience_years} yrs`}
                              {' · '}{p.total_applications} application{p.total_applications === 1 ? '' : 's'}
                              {p.last_stage && ` · last: ${p.last_stage}`}
                            </p>
                            {(p.skills?.length ?? 0) > 0 && (
                              <div className="mt-1 flex flex-wrap gap-1">
                                {p.skills!.slice(0, 5).map(s => (
                                  <span key={`ts-${p.id}-${s}`} className="rounded-[5px] bg-[#f5f6f8] px-1.5 py-px text-[9.5px] font-medium text-[#676879]">
                                    {s}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                        <History size={13} className="shrink-0 text-[#9aa0b3]" />
                      </button>
                    ))}
                    {talentResults.length === 0 && (
                      <p className="px-4 py-8 text-center text-[12px] text-[#9aa0b3]">
                        Nobody in the pool matches &ldquo;{talentQuery}&rdquo;.
                      </p>
                    )}
                  </div>
                ) : (
                  // Columns drop out as the width does, rather than the table
                  // overflowing into a scrollbar nobody can see.
                  <div>
                    <table className="w-full table-fixed border-collapse">
                      <thead>
                        <tr className="border-b border-[#f0f1f4] text-left">
                          <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#9aa0b3]">Candidate</th>
                          <th className="hidden px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#9aa0b3] lg:table-cell">Type</th>
                          <th className="w-[90px] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#9aa0b3]">Status</th>
                          <th className="hidden px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#9aa0b3] sm:table-cell">Source</th>
                          <th className="w-[70px] px-4 py-2" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0f1f4]">
                        {filteredListings.map(l => (
                          <tr key={l.id} className="hover:bg-[#f5f6f8]">
                            <td className="px-4 py-2.5">
                              <div className="flex min-w-0 items-center gap-2">
                                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${avatarTint(l.title)}`}>
                                  {initials(l.title)}
                                </span>
                                <span className="truncate text-[12.5px] font-semibold text-[#323338]">{l.title}</span>
                              </div>
                            </td>
                            <td className="hidden px-4 py-2.5 lg:table-cell">
                              <span className="inline-flex items-center gap-1 text-[11.5px] text-[#676879]">
                                <span className="text-[#9aa0b3]">{kindIcon(l.kind)}</span>
                                {KIND_LABEL[l.kind]}
                              </span>
                            </td>
                            <td className="px-4 py-2.5">
                              <span className={`rounded-full border px-1.5 py-px text-[9.5px] font-semibold ${statusPill(l.status)}`}>{l.status}</span>
                            </td>
                            <td className="hidden px-4 py-2.5 text-[11.5px] text-[#9aa0b3] sm:table-cell">
                              <span className="block truncate">
                                {l.source || 'manual'}
                                {l.kind === 'external_agent' && ` · ${l.vendor ?? 'vendor?'} · ${fmtPrice(l)}`}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              {l.status === 'open' && selected && (
                                <button onClick={() => addFromListing(l.id)}
                                  className="rounded-[7px] border border-[#e6e9ef] px-2.5 py-1 text-[11px] font-semibold text-[#0073ea] hover:bg-[#e7f1ff]">
                                  Add
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!loading && listings.length > 0 && filteredListings.length === 0 && (
                      <p className="px-4 py-8 text-center text-[12px] text-[#9aa0b3]">No listings match your search.</p>
                    )}
                    {!loading && listings.length === 0 && (
                      <p className="px-4 py-8 text-center text-[12px] text-[#9aa0b3]">
                        Pool is empty. Quinn captures inbound replies, or add a listing.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {workTab === 'agents' && (
              <div className="grid gap-4 lg:grid-cols-2">
                {/* What the automation has already done on this board */}
                <div className={`overflow-hidden ${CARD}`}>
                  <div className="border-b border-[#f0f1f4] px-4 py-3">
                    <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-[#323338]">
                      <Sparkles size={13} className="text-[#0073ea]" /> AI hiring assistant
                    </h2>
                    <p className="mt-0.5 text-[11px] text-[#9aa0b3]">On this pipeline</p>
                  </div>
                  <div className="space-y-1.5 p-3">
                    <AssistRow tint="bg-[#e3f7ee] text-[#00875a]" icon={<Check size={13} />}
                      value={assistant.screened} label="candidates auto-screened" />
                    <AssistRow tint="bg-[#fff2dd] text-[#b26a00]" icon={<Clock size={13} />}
                      value={assistant.awaiting} label="waiting on your decision" />
                    <AssistRow tint="bg-[#e7f1ff] text-[#0060b9]" icon={<CalendarDays size={13} />}
                      value={assistant.inInterview} label="in the interview stage" />
                    <AssistRow tint="bg-[#eae6ff] text-[#5a4bd1]" icon={<Globe size={13} />}
                      value={assistant.applied} label="arrived from the careers page" />
                  </div>
                </div>

                {/* Paid external agents */}
                <div className={`overflow-hidden ${CARD}`}>
                  <div className="border-b border-[#f0f1f4] px-4 py-3">
                    <h2 className="text-[13px] font-semibold text-[#323338]">Paid external agents</h2>
                    <p className="mt-0.5 text-[11px] text-[#9aa0b3]">Pause stops runs. Remove purges all memory.</p>
                  </div>
                  <div className="divide-y divide-[#f0f1f4]">
                    {filteredEntitlements.map(e => (
                      <div key={e.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <DollarSign size={12} className="text-[#9aa0b3]" />
                            <span className="truncate text-[12.5px] font-semibold text-[#323338]">{e.vendor ?? 'Vendor'}</span>
                            <span className={`rounded-full border px-1.5 py-px text-[9.5px] font-semibold ${statusPill(e.status)}`}>{e.status}</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#9aa0b3]">{fmtPrice(e)} · since {new Date(e.started_at).toLocaleDateString()}</p>
                        </div>
                        {e.status !== 'cancelled' && (
                          <div className="flex shrink-0 gap-1">
                            {e.status === 'active' ? (
                              <button title="Pause" onClick={() => pauseResume(e.employee_id, 'paused')}
                                className="rounded-[7px] border border-[#e6e9ef] p-1.5 text-amber-600 hover:bg-amber-50"><PauseCircle size={14} /></button>
                            ) : (
                              <button title="Resume" onClick={() => pauseResume(e.employee_id, 'active')}
                                className="rounded-[7px] border border-[#e6e9ef] p-1.5 text-emerald-600 hover:bg-emerald-50"><PlayCircle size={14} /></button>
                            )}
                            <button title="Remove" onClick={() => removeExternal(e.employee_id)}
                              className="rounded-[7px] border border-[#e6e9ef] p-1.5 text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                          </div>
                        )}
                      </div>
                    ))}
                    {!loading && entitlements.length > 0 && filteredEntitlements.length === 0 && (
                      <p className="px-4 py-8 text-center text-[12px] text-[#9aa0b3]">No external agents match your search.</p>
                    )}
                    {!loading && entitlements.length === 0 && (
                      <div className="px-4 py-7 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#eae6ff] text-[#5a4bd1]">
                          <Bot size={20} />
                        </div>
                        <p className="mt-2.5 text-[12.5px] font-semibold text-[#323338]">No external agents yet</p>
                        <p className="mt-0.5 text-[11.5px] text-[#9aa0b3]">Hire AI employees to automate work.</p>
                        <a href="/marketplace"
                          className="mt-3 inline-flex items-center gap-1.5 rounded-[8px] border border-[#0073ea] px-3 py-1.5 text-[11.5px] font-semibold text-[#0073ea] hover:bg-[#e7f1ff]">
                          <Store size={12} /> Browse marketplace
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            </div>{/* /work area scroll */}
          </div>

        </div>
      </div>

      {/* Candidate detail, as a drawer over the board at every width.
          It used to be a 300px rail that was there whether or not anything was selected -
          so the board ran narrow all day to hold an empty panel saying nothing was open.
          A drawer costs that space only while somebody is actually reading a candidate. */}
      {detail && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/25" onClick={() => setDetailId(null)}>
          <div className="h-full w-[380px] max-w-[92vw] overflow-y-auto border-l border-[#e6e9ef] bg-[#f6f7f9] p-3 shadow-[-8px_0_24px_rgba(0,0,0,.08)]" onClick={e => e.stopPropagation()}>
            <CandidateDetail
              stage={detail.stage}
              c={detail.c}
              tab={detailTab}
              onTab={setDetailTab}
              busy={busy}
              onClose={() => setDetailId(null)}
              onAdvance={() => advance(detail.c.id, detail.stage)}
              onReject={() => reject(detail.c.id, detail.stage)}
              onResume={() => openResume(detail.c.id, detail.c.name)}
              onPanel={() => openFeedback(detail.c.id, detail.c.name)}
              onOffer={() => openOffers(detail.c.id, detail.c.name)}
              onHistory={detail.c.listing_id ? () => openHistory(detail.c.listing_id!) : undefined}
              onScore={() => openScore(detail.c.id)}
                  onErase={() => eraseCandidate(detail.c.id, detail.c.name)}
                  onLiftHold={detail.c.step?.on_hold ? () => liftHold(detail.c.id) : undefined}
              score={scoreFor?.candidate_id === detail.c.id ? scoreFor : null}
              scoreLoading={scoreLoading}
              may={may}
            />
          </div>
        </div>
      )}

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
  )
}

// ── Small pieces ──────────────────────────────────────────────────────────────

/** A headline number and, where the server actually measured one, its movement.
 *  No movement measured means no arrow - an unmeasured week must not read as a flat one. */
function StatCard({ label, stat, unit, fallback, icon, tint }: {
  label: string; stat: BoardStat; unit: string; fallback: string
  icon: React.ReactNode; tint: string
}) {
  const measured = stat.this_period > 0 || stat.previous_period > 0
  const up = stat.change > 0
  const flat = stat.change === 0
  return (
    <div className={`hover-lift flex items-start justify-between gap-2 p-3 ${CARD}`}>
      <div className="min-w-0">
        <p className="truncate text-[11.5px] font-medium text-[#676879]">{label}</p>
        <p className="mt-1 text-[21px] font-bold leading-none tracking-[-0.03em] text-[#323338]">{stat.value}</p>
        {measured ? (
          <p className={`mt-1 flex items-center gap-1 truncate text-[10.5px] font-medium ${
            flat ? 'text-[#9aa0b3]' : up ? 'text-[#00875a]' : 'text-[#d83a52]'
          }`}
            title={stat.change_pct == null
              ? `${stat.this_period} ${unit} this week, nothing to compare with last week`
              : `${stat.this_period} ${unit} this week vs ${stat.previous_period} last week`}>
            {!flat && (up ? <TrendingUp size={11} /> : <TrendingDown size={11} />)}
            {stat.change_pct == null
              ? `${stat.this_period} ${unit} this week`
              : `${up ? '+' : ''}${stat.change_pct}% vs last week`}
          </p>
        ) : (
          <p className="mt-1 truncate text-[10.5px] text-[#9aa0b3]">{fallback}</p>
        )}
      </div>
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] ${tint}`}>{icon}</span>
    </div>
  )
}

function AssistRow({ tint, icon, value, label }: {
  tint: string; icon: React.ReactNode; value: number; label: string
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-[9px] bg-[#fbfbfc] px-2.5 py-2">
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${tint}`}>{icon}</span>
      <div className="min-w-0">
        <p className="text-[12.5px] font-semibold text-[#323338]">{value}</p>
        <p className="truncate text-[11px] text-[#9aa0b3]">{label}</p>
      </div>
    </div>
  )
}

function IconAction({ title, onClick, children }: { title: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" title={title} onClick={onClick}
      className="rounded-[6px] border border-[#e6e9ef] bg-white p-1 text-[#676879] transition hover:border-[#0073ea] hover:text-[#0073ea]">
      {children}
    </button>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <span className="shrink-0 text-[11.5px] text-[#9aa0b3]">{label}</span>
      <span className="truncate text-right text-[11.5px] font-medium text-[#323338]" title={value}>{value}</span>
    </div>
  )
}

// ── How the score was worked out ──────────────────────────────────────────────

/** The two numbers are produced by two different things, so they are shown as two
 *  different things. Collapsing them into one "AI score" is exactly the misreading
 *  this panel exists to prevent. */
function ScoreBreakdown({ score, loading }: { score: ScoreExplanation | null; loading: boolean }) {
  if (loading) {
    return <p className="py-8 text-center text-[11.5px] text-[#9aa0b3]">Working it out…</p>
  }
  if (!score) {
    return <p className="py-8 text-center text-[11.5px] text-[#9aa0b3]">No breakdown available.</p>
  }

  const { ats, screen, interview } = score

  return (
    <div className="space-y-3">
      {/* Checklist half - arithmetic */}
      {ats && (
        <div className="rounded-[10px] border border-[#e6e9ef] p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#323338]">
                <Calculator size={12} className="text-[#0073ea]" /> Skills match
              </p>
              <p className="mt-0.5 text-[10.5px] text-[#9aa0b3]">{ats.headline}</p>
            </div>
            {ats.value_pct != null && (
              <span className="shrink-0 text-[18px] font-bold leading-none tracking-[-0.02em] text-[#323338]">
                {Math.round(ats.value_pct)}%
              </span>
            )}
          </div>

          {ats.ran ? (
            <>
              {ats.formula && (
                <p className="mt-2 rounded-[8px] bg-[#f5f6f8] px-2.5 py-1.5 text-[11px] font-medium text-[#323338]">
                  {ats.formula}
                </p>
              )}
              <ol className="mt-2 space-y-2">
                {ats.steps.map(s => (
                  <li key={s.n} className="flex gap-2">
                    <span className="mt-px flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#e7f1ff] text-[9.5px] font-bold text-[#0060b9]">
                      {s.n}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11.5px] font-semibold text-[#323338]">{s.title}</span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-[#676879]">{s.detail}</span>
                    </span>
                  </li>
                ))}
              </ol>
              {ats.adjacent.length > 0 && (
                <div className="mt-2.5 rounded-[8px] border border-[#e7f1ff] bg-[#f5f9ff] p-2.5">
                  <p className="text-[10.5px] font-semibold text-[#0060b9]">Credited by AI, overrule if wrong</p>
                  <div className="mt-1 space-y-0.5">
                    {ats.adjacent.map(a => (
                      <p key={`sa-${a.skill}`} className="text-[11px] text-[#323338]">
                        {a.via || 'related experience'} → <span className="font-medium">{a.skill}</span>
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="mt-2 text-[11px] leading-snug text-[#676879]">{ats.why}</p>
          )}
        </div>
      )}

      {/* Screen half - judgement */}
      {screen && (
        <div className="rounded-[10px] border border-[#e6e9ef] p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#323338]">
                <Sparkles size={12} className="text-[#5a4bd1]" /> Screen score
              </p>
              <p className="mt-0.5 text-[10.5px] text-[#9aa0b3]">{screen.by_label}</p>
            </div>
            {screen.value != null && (
              <span className="shrink-0 text-[18px] font-bold leading-none tracking-[-0.02em] text-[#323338]">
                {screen.value}<span className="text-[11px] font-medium text-[#9aa0b3]">/{screen.scale}</span>
              </span>
            )}
          </div>

          {screen.evidence_used.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {screen.evidence_used.map(e => (
                <span key={e} className="rounded-[5px] bg-[#f5f6f8] px-1.5 py-px text-[10px] font-medium text-[#676879]">
                  {e}
                </span>
              ))}
            </div>
          )}

          <ol className="mt-2 space-y-2">
            {screen.steps.map(s => (
              <li key={s.n} className="flex gap-2">
                <span className="mt-px flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#eae6ff] text-[9.5px] font-bold text-[#5a4bd1]">
                  {s.n}
                </span>
                <span className="min-w-0">
                  <span className="block text-[11.5px] font-semibold text-[#323338]">{s.title}</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-[#676879]">{s.detail}</span>
                </span>
              </li>
            ))}
          </ol>

          {screen.notes && (
            <div className="mt-2.5 rounded-[8px] bg-[#fbfbfc] p-2.5">
              <p className="text-[10.5px] font-semibold text-[#9aa0b3]">What it said</p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#323338]">{screen.notes}</p>
            </div>
          )}
          {screen.at && (
            <p className="mt-1.5 text-[10.5px] text-[#9aa0b3]">Screened {fmtAgo(screen.at)}</p>
          )}
        </div>
      )}

      {interview && (
        <div className="rounded-[10px] border border-[#e6e9ef] p-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11.5px] font-semibold text-[#323338]">
              {interview.live_test ? 'Live test' : 'Interview'}
            </p>
            {interview.value != null && (
              <span className="text-[15px] font-bold leading-none text-[#323338]">
                {interview.value}<span className="text-[11px] font-medium text-[#9aa0b3]">/{interview.scale}</span>
              </span>
            )}
          </div>
          {interview.test_task && (
            <p className="mt-1.5 rounded-[8px] bg-[#fbfbfc] p-2 text-[11px] leading-snug text-[#676879]">
              Task set: {interview.test_task}
            </p>
          )}
          {interview.test_error && (
            <p className="mt-1.5 text-[11px] text-red-600">Failed: {interview.test_error}</p>
          )}
          {interview.notes && (
            <p className="mt-1.5 text-[11px] leading-snug text-[#323338]">{interview.notes}</p>
          )}
        </div>
      )}

      {!ats && !screen && !interview && (
        <p className="py-8 text-center text-[11.5px] text-[#9aa0b3]">
          Nobody and nothing has scored this candidate yet.
        </p>
      )}

      <p className="flex gap-1.5 rounded-[8px] bg-[#f5f6f8] p-2.5 text-[10.5px] leading-snug text-[#676879]">
        <Info size={12} className="mt-px shrink-0 text-[#9aa0b3]" /> {score.note}
      </p>
    </div>
  )
}

// ── Candidate detail panel ────────────────────────────────────────────────────

function CandidateDetail({ stage, c, tab, onTab, busy, onClose, onAdvance, onReject, onResume,
  onPanel, onOffer, onHistory, onScore, onErase, onLiftHold, score, scoreLoading, may }: {
  stage: string
  c: PipelineCandidate
  tab: DetailTab
  onTab: (t: DetailTab) => void
  busy: boolean
  onClose: () => void
  onAdvance: () => void
  onReject: () => void
  onResume: () => void
  onPanel: () => void
  onOffer: () => void
  onHistory?: () => void
  onScore: () => void
  onErase: () => void
  /** Only passed when they are actually on hold - a button that does nothing is worse
   *  than no button, and "lift hold" on somebody moving normally reads as a bug. */
  onLiftHold?: () => void
  score: ScoreExplanation | null
  scoreLoading: boolean
  may: { manage: boolean; erase: boolean }
}) {
  const pct = atsPct(c)
  const rec = recommendation(c)
  const matched = matchedSkills(c)
  const missing = missingSkills(c)
  const adjacent = adjacentSkills(c)
  const nextLabel = stage === 'interviewed' ? 'Make offer'
    : stage === 'offer' || stage === 'hired' ? 'Deploy'
    : stage === 'deployed' ? 'Onboard'
    : stage === 'sourced' ? 'Move to screening'
    : 'Move to interview'

  const TABS: { id: DetailTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'score', label: 'Score' },
    { id: 'resume', label: 'Résumé' },
    { id: 'activity', label: 'Activity' },
    { id: 'panel', label: 'Panel' },
  ]

  return (
    <div className={`overflow-hidden ${CARD}`}>
      {/* Who */}
      <div className="flex items-start gap-2.5 px-4 pb-3 pt-3.5">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${avatarTint(c.name)}`}>
          {initials(c.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold text-[#323338]">{c.name}</p>
          <p className="mt-0.5 truncate text-[11px] text-[#9aa0b3]">
            {KIND_LABEL[c.kind]} · {STAGE_META[stage]?.label ?? stage}
            {c.source ? ` · ${c.source}` : ''}
          </p>
        </div>
        <button onClick={onClose} className="shrink-0 text-[#9aa0b3] transition hover:text-[#323338]"><X size={15} /></button>
      </div>

      {/* Tabs */}
      <div className="scrollbar-none flex gap-1 overflow-x-auto border-b border-[#f0f1f4] px-3">
        {TABS.map(t => (
          <button key={t.id} onClick={() => (t.id === 'score' ? onScore() : onTab(t.id))}
            className={`-mb-px shrink-0 border-b-2 px-2 pb-2 text-[11.5px] font-medium transition ${
              tab === t.id ? 'border-[#0073ea] text-[#0073ea]' : 'border-transparent text-[#676879] hover:text-[#323338]'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-3.5">
        {/* Sits above every tab: whoever is about to act on a score should see in the
            same glance that the document it came from is disputed. */}
        {c.identity?.needs_human && (
          <div className="mb-3 rounded-[10px] border border-[#f5d9a8] bg-[#fff8ec] p-3">
            <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#b26a00]">
              <ShieldAlert size={13} /> {c.identity.headline}
            </p>
            <p className="mt-1 text-[11px] leading-snug text-[#8a5a10]">{c.identity.detail}</p>
            {c.identity.other_emails.length > 0 && (
              <p className="mt-1 break-all text-[10.5px] font-medium text-[#8a5a10]">
                On the document: {c.identity.other_emails.join(', ')}
              </p>
            )}
          </div>
        )}

        {tab === 'overview' && (
          <>
            {/* Score + recommendation */}
            <div className="rounded-[10px] border border-[#e6e9ef] bg-[#fbfbfc] p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10.5px] font-medium text-[#9aa0b3]">ATS score</p>
                  <p className="mt-1 text-[26px] font-bold leading-none tracking-[-0.03em] text-[#323338]">
                    {pct == null ? '—' : `${pct}%`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10.5px] font-medium text-[#9aa0b3]">Recommendation</p>
                  <span className={`mt-1 inline-flex rounded-[6px] border px-2 py-0.5 text-[11px] font-semibold ${rec.cls}`}>
                    {rec.label}
                  </span>
                </div>
              </div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#e6e9ef]">
                <div className="h-full rounded-full transition-all"
                  style={{ width: `${pct ?? 0}%`, background: c.ats?.passed === false ? '#e2445c' : '#00c875' }} />
              </div>
              {c.ats?.policy && (
                <p className="mt-1.5 text-[10.5px] text-[#9aa0b3]">
                  {c.ats.policy.strict
                    ? 'Every must-have skill is required'
                    : `Bar for this role: ${Math.round(c.ats.policy.minimum_must_match ?? 100)}% of must-haves`}
                </p>
              )}
            </div>

            {/* Skills match */}
            {(matched.length > 0 || missing.length > 0 || adjacent.length > 0) && (
              <div className="mt-3 rounded-[10px] border border-[#e6e9ef] p-3">
                <p className="text-[11.5px] font-semibold text-[#323338]">Skills match</p>
                {matched.length > 0 && (
                  <div className="mt-2">
                    <p className="text-[10.5px] font-semibold text-[#00875a]">Matched ({matched.length})</p>
                    <div className="mt-1 space-y-1">
                      {matched.map(s => (
                        <p key={`dm-${s}`} className="flex items-center gap-1.5 text-[11.5px] text-[#323338]">
                          <Check size={11} className="shrink-0 text-[#00875a]" /> {s}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
                {missing.length > 0 && (
                  <div className="mt-2.5">
                    <p className="text-[10.5px] font-semibold text-red-600">Missing ({missing.length})</p>
                    <div className="mt-1 space-y-1">
                      {missing.map(s => (
                        <p key={`dx-${s}`} className="flex items-center gap-1.5 text-[11.5px] text-[#323338]">
                          <X size={11} className="shrink-0 text-red-500" /> {s}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
                {adjacent.length > 0 && (
                  <div className="mt-2.5">
                    <p className="text-[10.5px] font-semibold text-[#0060b9]">Adjacent ({adjacent.length})</p>
                    <div className="mt-1 space-y-1">
                      {adjacent.map(a => (
                        <p key={`da-${a.skill}`} className="flex items-center gap-1.5 text-[11.5px] text-[#323338]">
                          <ArrowRight size={11} className="shrink-0 text-[#0073ea]" /> {a.via || '?'} → {a.skill}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* What produced the number, in one line, with the way in to the rest */}
            {c.score_reason && (
              <button onClick={onScore}
                className="mt-3 flex w-full items-start gap-2 rounded-[10px] border border-[#e6e9ef] bg-[#fbfbfc] p-3 text-left transition hover:border-[#0073ea]">
                <Calculator size={13} className="mt-px shrink-0 text-[#0073ea]" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11.5px] text-[#323338]">{c.score_reason.text}</span>
                  <span className="mt-0.5 block text-[10.5px] font-medium text-[#0073ea]">
                    See how this score was worked out →
                  </span>
                </span>
              </button>
            )}

            {/* Parsed off the résumé, so it can be read at a glance and filtered on */}
            {(c.skills.length > 0 || c.current_title || c.education.length > 0) && (
              <div className="mt-3 rounded-[10px] border border-[#e6e9ef] p-3">
                <p className="text-[11.5px] font-semibold text-[#323338]">From the résumé</p>
                {c.current_title && (
                  <p className="mt-1 text-[11.5px] text-[#676879]">{c.current_title}</p>
                )}
                {c.skills.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {c.skills.map(s => (
                      <span key={`ps-${s}`} className="rounded-[5px] bg-[#f5f6f8] px-1.5 py-px text-[10px] font-medium text-[#676879]">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
                {c.education.length > 0 && (
                  <div className="mt-1.5 space-y-0.5">
                    {c.education.map((e, i) => (
                      <p key={`ed-${i}`} className="text-[11px] text-[#9aa0b3]">
                        {[e.qualification, e.institution, e.year].filter(Boolean).join(' · ')}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Application info */}
            <div className="mt-3 rounded-[10px] border border-[#e6e9ef] p-3">
              <p className="text-[11.5px] font-semibold text-[#323338]">Application info</p>
              <div className="mt-1 divide-y divide-[#f0f1f4]">
                <InfoRow label="Source" value={c.source || 'manual'} />
                <InfoRow label="Applied" value={fmtAgo(c.applied_at)} />
                <InfoRow label="Email" value={c.email || 'not on file'} />
                <InfoRow label="Phone" value={c.phone || 'not on file'} />
                <InfoRow label="Location" value={c.location || 'not on file'} />
                <InfoRow label="Experience"
                  value={c.experience_years == null
                    ? 'not stated'
                    : `${c.experience_years} year${c.experience_years === 1 ? '' : 's'}`} />
                <InfoRow label="Screen" value={c.screen == null ? 'not screened' : `${c.screen}/10`} />
                <InfoRow label="Interview" value={c.interview == null ? 'not interviewed' : `${c.interview}/10`} />
                <InfoRow label="Résumé" value={c.has_resume ? 'on file' : 'none'} />
                <InfoRow label="Prior applications" value={String(c.prior_applications)} />
              </div>
              {c.links.length > 0 && (
                <div className="mt-2 border-t border-[#f0f1f4] pt-2">
                  <p className="text-[10.5px] font-medium text-[#9aa0b3]">Links</p>
                  <div className="mt-1 space-y-0.5">
                    {c.links.map(url => (
                      <a key={url} href={url} target="_blank" rel="noreferrer"
                        className="block truncate text-[11px] text-[#0073ea] hover:underline">{url}</a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'score' && (
          <ScoreBreakdown score={score} loading={scoreLoading} />
        )}

        {tab === 'resume' && (
          <>
            <div className="rounded-[10px] border border-[#e6e9ef] p-4 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#f5f6f8] text-[#9aa0b3]">
                <FileText size={17} />
              </div>
              <p className="mt-2 text-[12px] font-semibold text-[#323338]">
                {c.has_resume ? 'Résumé on file' : 'No résumé on file'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#9aa0b3]">
                {c.has_resume ? 'Downloads as a PDF.' : 'Ask them to re-apply with the PDF attached.'}
              </p>
              {c.has_resume && (
                <button onClick={onResume}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-[8px] border border-[#0073ea] px-3 py-1.5 text-[11.5px] font-semibold text-[#0073ea] hover:bg-[#e7f1ff]">
                  <FileText size={12} /> Download résumé
                </button>
              )}
            </div>

            {/* The quiet pass matters as much as the flag - a recruiter should be able to
                see that the check ran and found nothing, not just wonder whether it did. */}
            {c.identity && !c.identity.needs_human && c.identity.status !== 'no_resume' && (
              <div className="mt-3 rounded-[10px] border border-[#e6e9ef] p-3">
                <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#323338]">
                  {c.identity.status === 'confirmed'
                    ? <BadgeCheck size={13} className="text-[#00875a]" />
                    : <Info size={13} className="text-[#9aa0b3]" />}
                  {c.identity.headline}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-[#676879]">{c.identity.detail}</p>
              </div>
            )}
          </>
        )}

        {tab === 'activity' && (
          <div className="space-y-2">
            {c.ats?.explanation?.summary && (
              <p className="rounded-[10px] border border-[#e6e9ef] bg-[#fbfbfc] p-3 text-[11.5px] text-[#323338]">
                {c.ats.explanation.summary}
              </p>
            )}
            {c.screen_notes && (
              <div className="rounded-[10px] border border-[#e6e9ef] p-3">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#9aa0b3]">Screening notes</p>
                <p className="mt-1 text-[11.5px] text-[#323338]">{c.screen_notes}</p>
              </div>
            )}
            {c.reject_reason && (
              <div className="rounded-[10px] border border-red-200 bg-red-50 p-3">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-red-500">Why they stopped</p>
                <p className="mt-1 text-[11.5px] text-red-700">{c.reject_reason}</p>
              </div>
            )}
            {c.prior_applications > 0 && onHistory && (
              <button onClick={onHistory}
                className="flex w-full items-center justify-between rounded-[10px] border border-[#e6e9ef] p-3 text-left hover:bg-[#f5f6f8]">
                <span className="text-[11.5px] font-medium text-[#323338]">
                  Seen before · {c.prior_applications} other application{c.prior_applications === 1 ? '' : 's'}
                </span>
                <History size={13} className="text-[#9aa0b3]" />
              </button>
            )}
            {!c.ats?.explanation?.summary && !c.screen_notes && !c.reject_reason && c.prior_applications === 0 && (
              <p className="py-6 text-center text-[11.5px] text-[#9aa0b3]">Nothing recorded on this application yet.</p>
            )}
          </div>
        )}

        {tab === 'panel' && (
          <div className="rounded-[10px] border border-[#e6e9ef] p-4 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#f5f6f8] text-[#9aa0b3]">
              <ClipboardList size={17} />
            </div>
            <p className="mt-2 text-[12px] font-semibold text-[#323338]">Interview panel</p>
            <p className="mt-0.5 text-[11px] text-[#9aa0b3]">
              {stage === 'sourced'
                ? 'Opens once they are screened.'
                : 'Assessments stay hidden until you file yours.'}
            </p>
            {stage !== 'sourced' && (
              <button onClick={onPanel}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-[8px] border border-[#0073ea] px-3 py-1.5 text-[11.5px] font-semibold text-[#0073ea] hover:bg-[#e7f1ff]">
                <ClipboardList size={12} /> Open panel
              </button>
            )}
          </div>
        )}
      </div>

      {/* Decisions */}
      <div className="space-y-1.5 border-t border-[#f0f1f4] p-3.5">
        {stage !== 'sourced' && (
          <button onClick={onPanel}
            className="flex w-full items-center justify-center gap-1.5 rounded-[9px] bg-[#323338] py-2.5 text-[12.5px] font-semibold text-white transition hover:bg-[#1f1f23]">
            Review candidate <ArrowRight size={13} />
          </button>
        )}
        {onLiftHold && may.manage && (
          <button onClick={onLiftHold}
            className="flex w-full items-center justify-center gap-1.5 rounded-[9px] border border-[#f0d9b5] bg-[#fff8ec] py-2.5 text-[12.5px] font-semibold text-[#b35c00] transition hover:bg-[#fff3df]">
            Lift hold
          </button>
        )}
        {stage !== 'onboarded' && stage !== 'rejected' && may.manage && (
          <button disabled={busy} onClick={onAdvance}
            className="flex w-full items-center justify-center gap-1.5 rounded-[9px] border border-[#e6e9ef] py-2.5 text-[12.5px] font-semibold text-[#323338] transition hover:bg-[#f5f6f8] disabled:opacity-50">
            {nextLabel}
          </button>
        )}
        <div className="flex gap-1.5">
          {may.manage && (stage === 'offer' || stage === 'hired') && c.kind === 'human' && (
            <button onClick={onOffer}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-[9px] border border-[#e6e9ef] py-2 text-[11.5px] font-medium text-[#323338] hover:bg-[#f5f6f8]">
              <FileSignature size={12} /> Offer letter
            </button>
          )}
          {may.manage && (stage === 'sourced' || stage === 'screened' || stage === 'interviewed') && (
            <button disabled={busy} onClick={onReject}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-[9px] border border-[#e6e9ef] py-2 text-[11.5px] font-medium text-red-500 transition hover:bg-red-50 disabled:opacity-50">
              <X size={12} /> Reject
            </button>
          )}
        </div>
        {/* Their right, not a housekeeping action - kept quiet but always reachable to
            whoever is trusted with it, so a request never waits on someone finding the
            right screen. */}
        {may.erase && (
          <button onClick={onErase}
            className="mt-1 w-full text-center text-[10.5px] font-medium text-[#9aa0b3] underline-offset-2 transition hover:text-red-500 hover:underline">
            Erase personal data on request
          </button>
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
          <h3 className="text-[15px] font-bold text-[#323338]">{title}</h3>
          <button onClick={onClose} className="text-[#9aa0b3] hover:text-[#323338]"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

const inputCls = 'w-full rounded-[9px] border border-[#e6e9ef] px-3 py-2 text-[13px] text-[#323338] outline-none focus:border-[#0073ea]'
const labelCls = 'mb-1 block text-[11.5px] font-semibold text-[#676879]'
const modalPrimary = 'w-full rounded-[9px] bg-[#0073ea] py-2.5 text-[13px] font-semibold text-white hover:bg-[#0060b9] disabled:opacity-50'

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
          className={modalPrimary}>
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
        <div className="rounded-[9px] bg-[#f5f6f8] px-3 py-2.5">
          <p className="break-all text-[12px] text-[#323338]">
            {[
              history.email,
              history.phone,
              history.location,
              history.experience_years == null ? null : `${history.experience_years} yrs experience`,
            ].filter(Boolean).join(' · ') || 'No contact details on file'}
          </p>
          <p className="mt-1 text-[11px] text-[#9aa0b3]">
            {history.total_applications} application{history.total_applications === 1 ? '' : 's'}
            {' · '}first seen {new Date(history.first_seen).toLocaleDateString()}
          </p>
          {history.links.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-2">
              {history.links.map(url => (
                <a key={url} href={url} target="_blank" rel="noreferrer"
                  className="truncate text-[11px] text-[#0073ea] hover:underline">{url}</a>
              ))}
            </div>
          )}
        </div>

        <div className="max-h-[320px] space-y-1.5 overflow-y-auto">
          {history.applications.map(a => (
            <div key={a.candidate_id} className="rounded-[9px] border border-[#e6e9ef] px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[12.5px] font-semibold text-[#323338]">
                  {a.role ?? 'Role removed'}
                </span>
                <span className={`shrink-0 rounded-full border px-1.5 py-px text-[9.5px] font-semibold ${statusPill(a.stage)}`}>
                  {a.stage}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#9aa0b3]">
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
            <p className="py-6 text-center text-[12px] text-[#9aa0b3]">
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
        <div className="rounded-[9px] bg-[#f5f6f8] px-3 py-2.5">
          <p className="text-[12.5px] font-semibold text-[#323338]">{requisition.title}</p>
          <p className="mt-0.5 text-[11px] text-[#9aa0b3]">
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
          className={modalPrimary}>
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
          className={modalPrimary}>
          {saving ? 'Adding…' : 'Add to pool'}
        </button>
      </div>
    </ModalShell>
  )
}
