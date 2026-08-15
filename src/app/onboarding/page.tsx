'use client'

import { useState, useEffect, type ReactNode } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useRouter } from 'next/navigation'
import {
  Bot, Users, Headphones, Building2,
  ChevronRight, Check, Search, Briefcase, TrendingUp, Link2, Loader2,
  Megaphone, Wallet, Sparkles, MessageSquare, AlertCircle, type LucideIcon,
} from 'lucide-react'
import axios from 'axios'
import { startConnect } from '@/lib/integrations/connect'
import { onboardingApi } from '@/lib/api/onboarding.api'
import { authApi } from '@/lib/api/auth.api'
import {
  CompanyProfileFields,
  profileToPayload,
  type CompanyProfileFormValues,
  type ProfileFieldErrors,
} from '@/components/features/company/CompanyProfileFields'
import { integrationsApi } from '@/lib/api/integrations.api'
import { useAuthStore } from '@/stores/auth.store'
import { ROUTES } from '@/lib/constants'
// One definition of the portrait URL, version stamp included. Copying the `?v=` by hand
// is how a re-rendered portrait keeps serving the old picture from cache.
import { avatarUrl } from '@/app/(marketing)/_components/agentRoster'
import { ConnectorIcon } from '@/components/integrations/ConnectorIcon'
import { resolveCompanyId } from '@/lib/integrations/resolve-company'
import type { DepartmentTemplate } from '@/types'

const TOTAL_STEPS = 4

const STEP_LABELS = ['Company', 'Departments', 'Integrations', 'Launch']

const PROVIDER_META: Record<string, { slug: string; color: string }> = {
  gmail: { slug: 'gmail', color: '#EA4335' },
  slack: { slug: 'slack', color: '#4A154B' },
  hubspot: { slug: 'hubspot', color: '#FF7A59' },
  salesforce: { slug: 'salesforce', color: '#00A1E0' },
  linkedin: { slug: 'linkedin', color: '#0A66C2' },
  apollo: { slug: 'apollographql', color: '#311C87' },
  zendesk: { slug: 'zendesk', color: '#03363D' },
  stripe: { slug: 'stripe', color: '#635BFF' },
  intercom: { slug: 'intercom', color: '#286EFA' },
  meta_ads: { slug: 'meta', color: '#0081FB' },
  google_ads: { slug: 'googleads', color: '#4285F4' },
}

// ─── Step 1 options ───────────────────────────────────────────────────────────

const INDUSTRIES = [
  { id: 'marketing',  label: 'Marketing & Advertising', icon: <Megaphone size={14} />,  color: 'bg-[#FDF2F8] text-[#DB2777]' },
  { id: 'sales',      label: 'Sales & Revenue',          icon: <TrendingUp size={14} />, color: 'bg-[#ECFDF5] text-[#059669]' },
  { id: 'technology', label: 'Technology',               icon: <Bot size={14} />,        color: 'bg-[#EFF6FF] text-[#2563EB]' },
  { id: 'ecommerce',  label: 'E-commerce & Retail',      icon: <Building2 size={14} />,  color: 'bg-[#FFF7ED] text-[#EA580C]' },
  { id: 'operations', label: 'Operations',               icon: <Briefcase size={14} />,  color: 'bg-[#F4F4F5] text-[#3F3F46]' },
  { id: 'support',    label: 'Customer Support',         icon: <Headphones size={14} />, color: 'bg-[#ECFEFF] text-[#0891B2]' },
  { id: 'finance',    label: 'Financial Services',       icon: <Wallet size={14} />,     color: 'bg-[#FFFBEB] text-[#D97706]' },
  { id: 'other',      label: 'Other',                    icon: <Sparkles size={14} />,   color: 'bg-[#F5F3FF] text-[#7C3AED]' },
]

const PROVIDER_LABEL: Record<string, string> = {
  hubspot:    'HubSpot',
  linkedin:   'LinkedIn',
  meta_ads:   'Meta Ads',
  google_ads: 'Google Ads',
}

/** snake_case → Title Case. Covers every role/provider without a lookup table. */
function prettyLabel(value: string): string {
  return (value || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
}

const providerLabel = (p: string) => PROVIDER_LABEL[p] ?? prettyLabel(p)

// ─── Dept visual identity ─────────────────────────────────────────────────────
// One tinted look per team - soft surface + a saturated icon, so the cards read as
// a set instead of a row of loud colour blocks.

/**
 * The face of one agent on a department card.
 *
 * The backend has named the portrait all along - `get_department_templates` stamps an
 * `avatar` slug onto every template employee, and its comment says why: "so the install
 * card can preview the team's faces, not initials". This card was still drawing the first
 * letter of the name, so the one screen where somebody decides whether to hire a team
 * showed them sixteen coloured dots.
 *
 * Falls back to the initial when there is no slug or the file 404s, the same way the chat
 * credit does - a missing picture must not leave a hole where a person should be.
 */
function AgentFace({ name, slug, dot }: { name?: string; slug?: string; dot: string }) {
  const [broken, setBroken] = useState(false)

  if (slug && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl(slug)}
        alt=""
        width={16}
        height={16}
        className="h-4 w-4 rounded-full object-cover"
        onError={() => setBroken(true)}
      />
    )
  }
  return (
    <span className={`flex h-4 w-4 items-center justify-center rounded-full ${dot} text-[8px] font-bold text-white`}>
      {name?.[0] ?? '?'}
    </span>
  )
}

interface DeptStyle { Icon: LucideIcon; tile: string; icon: string; dot: string }

const DEPT_STYLES: { match: (n: string) => boolean; style: DeptStyle }[] = [
  {
    match: n => n.includes('market'),
    style: { Icon: Megaphone, tile: 'bg-[#FDF2F8]', icon: 'text-[#DB2777]', dot: 'bg-[#DB2777]' },
  },
  {
    match: n => n.includes('sales') || n.includes('revenue'),
    style: { Icon: TrendingUp, tile: 'bg-[#ECFDF5]', icon: 'text-[#059669]', dot: 'bg-[#059669]' },
  },
  {
    match: n => n.includes('finance') || n.includes('account'),
    style: { Icon: Wallet, tile: 'bg-[#FFFBEB]', icon: 'text-[#D97706]', dot: 'bg-[#D97706]' },
  },
  {
    match: n => n.includes('hr') || n.includes('people') || n.includes('talent'),
    style: { Icon: Users, tile: 'bg-[#EFF6FF]', icon: 'text-[#2563EB]', dot: 'bg-[#2563EB]' },
  },
  {
    match: n => n.includes('support') || n.includes('success'),
    style: { Icon: Headphones, tile: 'bg-[#ECFEFF]', icon: 'text-[#0891B2]', dot: 'bg-[#0891B2]' },
  },
]

const DEFAULT_DEPT_STYLE: DeptStyle = {
  Icon: Sparkles, tile: 'bg-[#F5F3FF]', icon: 'text-[#7C3AED]', dot: 'bg-[#7C3AED]',
}

function deptStyle(name: string): DeptStyle {
  const n = (name || '').toLowerCase()
  return DEPT_STYLES.find(d => d.match(n))?.style ?? DEFAULT_DEPT_STYLE
}

function DeptTile({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const { Icon, tile, icon } = deptStyle(name)
  const box = size === 'sm' ? 'h-8 w-8 rounded-[8px]' : 'h-10 w-10 rounded-[10px]'
  return (
    <span className={`flex shrink-0 items-center justify-center ${box} ${tile}`}>
      <Icon size={size === 'sm' ? 15 : 18} className={icon} strokeWidth={2.2} />
    </span>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function OnboardingPage() {
  const { getToken, isSignedIn } = useAuthToken()
  const router = useRouter()
  const { setActiveWorkspace } = useAuthStore()

  const [step, setStep] = useState(1)
  const [guardReady, setGuardReady] = useState(false)

  // Step 1
  const [profile, setProfile] = useState<CompanyProfileFormValues>({
    companyName: '',
    website: '',
    about: '',
    companySize: '',
    competitors: '',
    targetAudience: '',
    targetMarkets: '',
    goals: '',
    knowledge: '',
    // Left blank here and filled by `createCompany` from the browser. Not a field on this
    // form on purpose: somebody signing up has no reason to know a timezone is needed, and
    // asking would trade a certain answer for one more thing to skip.
    timezone: '',
  })
  const [industries, setIndustries] = useState<string[]>([])

  // Step 2
  const [templates, setTemplates] = useState<DepartmentTemplate[]>([])
  const [aiRecommended, setAiRecommended] = useState<Set<string>>(new Set())
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [templateSearch, setTemplateSearch] = useState('')
  const [loadingTemplates, setLoadingTemplates] = useState(false)

  // Step 3 - track which integrations the user clicked "Connect" on (local only)
  const [connectedProviders, setConnectedProviders] = useState<Set<string>>(new Set())

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  // Per-field validation shown inline (red border + message) instead of one
  // anonymous line at the bottom that doesn't say WHICH field is missing.
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({})
  const [deptError, setDeptError] = useState('')

  // Invited team members skip company setup - only founders go through onboarding.
  useEffect(() => {
    if (!isSignedIn) {
      router.replace(ROUTES.LOGIN)
      return
    }
    void (async () => {
      const token = await getToken()
      if (!token) {
        setGuardReady(true)
        return
      }
      try {
        const me = await authApi.me(token)
        if (me.pending_invite_token) {
          router.replace(`/invite/${me.pending_invite_token}`)
          return
        }
        const ws = me.active_workspace
        if (ws?.companies?.id || ws?.active_company_id) {
          if (ws.companies) setActiveWorkspace(ws.companies as never)
          router.replace(ROUTES.DASHBOARD)
          return
        }
      } catch {
        // New user - stay on onboarding
      }
      setGuardReady(true)
    })()
  }, [isSignedIn, getToken, router, setActiveWorkspace])

  useEffect(() => {
    if (step !== 2) return
    const load = async () => {
      setLoadingTemplates(true)
      try {
        const token = await getToken()
        if (!token) return

        const [aiResult] = await Promise.allSettled([
          onboardingApi.getRecommendations(token, {
            company_name: profile.companyName,
            industries: industries.join(', '),
            company_size: profile.companySize,
          }),
        ])

        if (aiResult.status === 'fulfilled' && aiResult.value.length > 0) {
          const recommended = new Set(
            aiResult.value.filter(t => t.ai_recommended).map(t => t.id)
          )
          setTemplates(aiResult.value)
          setAiRecommended(recommended)
        } else {
          const data = await onboardingApi.getTemplates(token)
          setTemplates(data)
        }
      } catch {
        setError('Could not load department options.')
      } finally {
        setLoadingTemplates(false)
      }
    }
    load()
  }, [step, getToken, profile.companyName, industries, profile.companySize])

  const toggleIndustry = (id: string) => {
    setFieldErrors(prev => ({ ...prev, industry: undefined }))
    setIndustries(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  /** Editing a flagged field clears its error immediately - no need to re-submit to see it go. */
  const updateProfile = <K extends keyof CompanyProfileFormValues>(
    key: K, value: CompanyProfileFormValues[K],
  ) => {
    setProfile(prev => ({ ...prev, [key]: value }))
    setFieldErrors(prev => (prev[key] ? { ...prev, [key]: undefined } : prev))
  }

  const validateStep1 = (): ProfileFieldErrors => {
    const errs: ProfileFieldErrors = {}
    if (!profile.companyName.trim()) errs.companyName = 'Company name is required'
    if (!profile.website.trim()) errs.website = 'Website is required'
    if (industries.length === 0) errs.industry = 'Pick at least one industry'
    return errs
  }

  const handleStep1 = async () => {
    const errs = validateStep1()
    setFieldErrors(errs)
    if (Object.keys(errs).length > 0) {
      setError('')
      // Bring the first offending field into view - the form scrolls.
      document
        .querySelector('[aria-invalid="true"]')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setError('')
    setLoading(true)
    try {
      const token = await getToken()
      if (!token) return
      const company = await onboardingApi.createCompany(token, profileToPayload(profile, industries))
      setActiveWorkspace(company)
      setStep(2)
    } catch (e) {
      const msg = (e as { message?: string }).message ?? ''
      setError(msg || 'Could not create company. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleStep2 = async () => {
    if (selectedIds.length === 0) {
      setDeptError('Pick at least one team to get started')
      setError('')
      return
    }
    setDeptError('')
    setError('')
    setLoading(true)
    try {
      const token = await getToken()
      if (!token) return
      await onboardingApi.installDepartments(token, selectedIds)
      setStep(3)
    } catch {
      setError('Could not install departments. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleStep3 = () => {
    setStep(4)
  }

  const handleComplete = async () => {
    setLoading(true)
    try {
      const token = await getToken()
      if (!token) return
      await onboardingApi.complete(token)
    } catch {
      // proceed regardless
    }
    router.push(ROUTES.DASHBOARD)
  }

  // Order comes from the AI ranking when available, else the catalog's own
  // display_order - no local relevance heuristic to keep in sync with the backend.
  const filteredTemplates = templates.filter(t =>
    t.name.toLowerCase().includes(templateSearch.toLowerCase()) ||
    t.description.toLowerCase().includes(templateSearch.toLowerCase())
  )

  const selectedTemplates = templates.filter(t => selectedIds.includes(t.id))

  const stepHandler =
    step === 1 ? handleStep1
    : step === 2 ? handleStep2
    : step === 3 ? handleStep3
    : handleComplete

  if (!guardReady) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#fafafa]">
        <Loader2 className="animate-spin text-gray-400" size={24} />
      </div>
    )
  }

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-white">

      {/* ── LEFT ── */}
      <div className="flex w-full flex-col bg-white lg:w-[52%] xl:w-[50%]">

        {/* Logo + step label */}
        <div className="flex items-center justify-between px-4 pt-6 pb-1 sm:px-8 lg:px-12 lg:pt-7">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#0D0D0D]">
              <Bot size={17} className="text-white" />
            </div>
            <span className="text-[16px] font-extrabold tracking-[-0.5px] text-[#0D0D0D]">Zavorik AI</span>
          </div>
          <span className="rounded-full bg-[#F4F4F5] px-2.5 py-1 text-[11px] font-semibold text-[#52525B]">
            Step {step} of {TOTAL_STEPS} · {STEP_LABELS[step - 1]}
          </span>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 pt-5 pb-6 sm:px-8 lg:px-12">

          {step === 1 && (
            <Step1
              profile={profile}
              updateProfile={updateProfile}
              industries={industries}
              toggleIndustry={toggleIndustry}
              errors={fieldErrors}
            />
          )}

          {step === 2 && (
            <Step2
              templates={filteredTemplates}
              selectedIds={selectedIds}
              setSelectedIds={ids => { setSelectedIds(ids); if (ids.length > 0) setDeptError('') }}
              search={templateSearch}
              setSearch={setTemplateSearch}
              loading={loadingTemplates}
              aiRecommended={aiRecommended}
              deptError={deptError}
            />
          )}

          {step === 3 && (
            <Step3Integrations
              selectedTemplates={selectedTemplates}
              connectedProviders={connectedProviders}
              setConnectedProviders={setConnectedProviders}
            />
          )}

          {step === 4 && <Step4Complete companyName={profile.companyName} />}

          {/* Server/network failures only - missing fields are flagged on the field itself. */}
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-[10px] border-[1.5px] border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5">
              <AlertCircle size={14} className="mt-0.5 shrink-0 text-[#EF4444]" />
              <p className="text-[12.5px] font-medium text-[#B91C1C]">{error}</p>
            </div>
          )}
        </div>

        {/* Bottom nav */}
        <div className="flex items-center justify-between border-t border-[#EBEBED] bg-white/90 px-4 py-4 backdrop-blur sm:px-8 lg:px-12">
          <div className="flex items-center gap-4">
            {step > 1 && step < 4 ? (
              <button
                type="button"
                onClick={() => { setStep(s => s - 1); setError('') }}
                className="rounded-[10px] px-3 py-2 text-[13px] font-semibold text-[#72727E] transition hover:bg-[#F4F4F5] hover:text-[#0D0D0D]"
              >
                Back
              </button>
            ) : (
              <div className="w-[52px]" />
            )}
            <ProgressDots total={TOTAL_STEPS} current={step} />
          </div>

          <button
            type="button"
            onClick={stepHandler}
            disabled={loading}
            className="flex h-11 items-center gap-2 rounded-[10px] bg-[#0D0D0D] px-5 text-[13.5px] font-bold text-white transition hover:bg-[#262626] disabled:opacity-60"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            {loading
              ? (step === 4 ? 'Launching…' : 'Saving…')
              : step === 4
              ? 'Launch dashboard'
              : 'Continue'}
            {!loading && <ChevronRight size={15} />}
          </button>
        </div>
      </div>

      {/* ── RIGHT ── */}
      <RightPanel step={step} />
    </div>
  )
}

// ─── Shared step header ───────────────────────────────────────────────────────

function StepHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-6 max-w-xl">
      <h1 className="text-[26px] font-extrabold leading-[1.15] tracking-[-0.7px] text-[#0D0D0D]">{title}</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-[#72727E]">{subtitle}</p>
    </div>
  )
}

// ─── Step 1: Company Info ─────────────────────────────────────────────────────

interface Step1Props {
  profile: CompanyProfileFormValues
  updateProfile: <K extends keyof CompanyProfileFormValues>(key: K, value: CompanyProfileFormValues[K]) => void
  industries: string[]
  toggleIndustry: (id: string) => void
  errors: ProfileFieldErrors
}

function Step1({ profile, updateProfile, industries, toggleIndustry, errors }: Step1Props) {
  return (
    <div className="max-w-xl">
      <StepHeader
        title="Tell us about your company"
        subtitle="This helps your AI teams understand your business, competitors, and goals from day one."
      />
      <CompanyProfileFields
        values={profile}
        onChange={updateProfile}
        industries={industries}
        onToggleIndustry={toggleIndustry}
        industryOptions={INDUSTRIES}
        errors={errors}
        markRequired
      />
    </div>
  )
}

// ─── Step 2: Select Departments ───────────────────────────────────────────────

interface Step2Props {
  templates: DepartmentTemplate[]
  selectedIds: string[]
  setSelectedIds: (ids: string[]) => void
  search: string
  setSearch: (v: string) => void
  loading: boolean
  aiRecommended: Set<string>
  deptError: string
}

function Step2({
  templates, selectedIds, setSelectedIds, search, setSearch, loading, aiRecommended, deptError,
}: Step2Props) {
  const toggle = (id: string) => {
    setSelectedIds(
      selectedIds.includes(id)
        ? selectedIds.filter(s => s !== id)
        : [...selectedIds, id]
    )
  }

  const isRecommended = (t: DepartmentTemplate) => aiRecommended.has(t.id)
  const hasRecommended = aiRecommended.size > 0

  return (
    <div className="max-w-xl">
      <StepHeader
        title="Choose your AI departments"
        subtitle="These are the teams Zavorik AI ships fully staffed - each one arrives with trained agents and its tool integrations."
      />

      <div className="relative">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A1A1AA]" />
        <input
          type="text"
          placeholder="Search departments…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="h-11 w-full rounded-[10px] border-[1.5px] border-[#E8E8EC] bg-white pl-10 pr-4 text-[13.5px] text-[#0D0D0D] outline-none transition placeholder:text-[#A1A1AA] focus:border-[#0D0D0D] focus:shadow-[0_0_0_3px_rgba(13,13,13,.06)]"
        />
      </div>

      {selectedIds.length > 0 && (
        <div className="mt-3 flex items-center gap-2 rounded-[10px] border-[1.5px] border-[#0D0D0D]/10 bg-[#FAFAFA] px-3.5 py-2.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0D0D0D]">
            <Check size={11} className="text-white" strokeWidth={3} />
          </span>
          <span className="text-[13px] font-semibold text-[#0D0D0D]">
            {selectedIds.length} team{selectedIds.length > 1 ? 's' : ''} selected
          </span>
        </div>
      )}

      {deptError && (
        <p className="mt-3 flex items-center gap-1.5 text-[12px] font-semibold text-[#EF4444]">
          <AlertCircle size={13} />
          {deptError}
        </p>
      )}

      <div className={`mt-3.5 space-y-2.5 ${
        deptError ? 'rounded-[16px] p-2 ring-[1.5px] ring-[#EF4444]/45' : ''
      }`}>
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={22} className="animate-spin text-[#0D0D0D]" />
          </div>
        ) : templates.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-[#A1A1AA]">No departments match that search.</p>
        ) : (
          templates.map(t => {
            const selected = selectedIds.includes(t.id)
            const recommended = hasRecommended && isRecommended(t)
            const employees = t.department_template_employees ?? []
            const integrations = t.department_template_integrations ?? []
            const { tile, icon, dot } = deptStyle(t.name)

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => toggle(t.id)}
                className={`group flex w-full flex-col rounded-[14px] border-[1.5px] text-left transition-all ${
                  selected
                    ? 'border-[#0D0D0D] bg-white shadow-[0_0_0_3px_rgba(13,13,13,.05)]'
                    : 'border-[#E8E8EC] bg-white hover:border-[#C4C4CC]'
                }`}
              >
                <div className="flex items-start gap-3.5 p-4">
                  <DeptTile name={t.name} />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[14.5px] font-bold tracking-[-0.2px] text-[#0D0D0D]">
                        {t.name}
                      </p>
                      {recommended && (
                        <span className={`inline-flex items-center gap-1 rounded-full ${tile} px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.4px] ${icon}`}>
                          <span className={`h-1 w-1 rounded-full ${dot}`} />
                          Best fit
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#72727E]">{t.description}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {employees.length > 0 && (
                        <span className="rounded-[6px] bg-[#F4F4F5] px-2 py-1 text-[11px] font-semibold text-[#52525B]">
                          {employees.length} AI agent{employees.length > 1 ? 's' : ''}
                        </span>
                      )}
                      {integrations.length > 0 && (
                        <span className="rounded-[6px] bg-[#F4F4F5] px-2 py-1 text-[11px] font-semibold text-[#52525B]">
                          {integrations.length} integration{integrations.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  <span className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition ${
                    selected
                      ? 'border-[#0D0D0D] bg-[#0D0D0D]'
                      : 'border-[#D4D4D8] group-hover:border-[#0D0D0D]'
                  }`}>
                    {selected && <Check size={12} className="text-white" strokeWidth={3} />}
                  </span>
                </div>

                {selected && (employees.length > 0 || integrations.length > 0) && (
                  <div className="border-t border-[#F1F1F3] px-4 py-3">
                    {employees.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {employees.map((emp, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEBED] bg-white px-2 py-1 text-[11px] font-medium text-[#52525B]"
                          >
                            <AgentFace name={emp.name} slug={emp.avatar} dot={dot} />
                            {prettyLabel(emp.role)}
                          </span>
                        ))}
                      </div>
                    )}
                    {integrations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {integrations.map(intg => (
                          <span
                            key={intg.id}
                            className="inline-flex items-center rounded-full bg-[#F4F4F5] px-2 py-1 text-[11px] font-medium text-[#52525B]"
                          >
                            {providerLabel(intg.provider)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </button>
            )
          })
        )}
      </div>

      {/* The catalog is deliberately small - anything else is built on demand. */}
      {!loading && (
        <div className="mt-3.5 flex items-start gap-3 rounded-[14px] border-[1.5px] border-dashed border-[#E8E8EC] bg-[#FAFAFA] px-4 py-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#F5F3FF]">
            <MessageSquare size={16} className="text-[#7C3AED]" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-[#0D0D0D]">Need a team that isn&apos;t here?</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#72727E]">
              Just ask Alex - &ldquo;add a legal team&rdquo; or &ldquo;I need a product designer&rdquo; - and
              he builds the department and its agents around how you actually work.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Step 3: Integration Tools ────────────────────────────────────────────────

interface Step3Props {
  selectedTemplates: DepartmentTemplate[]
  connectedProviders: Set<string>
  setConnectedProviders: (s: Set<string>) => void
}

function Step3Integrations({ selectedTemplates, connectedProviders, setConnectedProviders }: Step3Props) {
  const { getToken } = useAuthToken()
  const [connecting, setConnecting] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    const load = async () => {
      try {
        const authToken = await getToken()
        if (!authToken) return
        const integrations = await integrationsApi.getIntegrations(authToken)
        const connected = new Set(
          integrations.filter(i => i.status === 'connected').map(i => i.provider),
        )
        if (connected.size > 0) setConnectedProviders(connected)
      } catch {
        // keep local state
      }
    }
    load()
  }, [getToken, setConnectedProviders])

  const handleConnect = async (provider: string) => {
    if (connecting) return
    setConnecting(provider)
    setErrors(prev => ({ ...prev, [provider]: '' }))
    try {
      const authToken = await getToken()
      if (!authToken) throw new Error('Not authenticated')

      const companyId = await resolveCompanyId(authToken)

      const outcome = await startConnect({ authToken, provider, companyId })

      if (outcome.status === 'connected') {
        const next = new Set(connectedProviders)
        next.add(provider)
        setConnectedProviders(next)
      } else if (outcome.status === 'failed') {
        setErrors(prev => ({ ...prev, [provider]: outcome.error }))
      }
      // 'redirecting' - onboarding is being left for the hosted sign-in page. Composio
      // sends them back to /integrations rather than here, which is a real gap: see the
      // note in startConnect. It is better than the modal that never opened.
    } catch (e) {
      let msg = 'Could not connect'
      if (axios.isAxiosError(e)) {
        msg = (e.response?.data as { message?: string })?.message ?? e.message
      } else if (e instanceof Error) {
        msg = e.message
      }
      setErrors(prev => ({ ...prev, [provider]: msg }))
    } finally {
      setConnecting(null)
    }
  }

  const handleDisconnect = async (provider: string) => {
    try {
      const authToken = await getToken()
      if (authToken) await integrationsApi.disconnect(authToken, provider)
    } catch {
      // still update UI
    }
    const next = new Set(connectedProviders)
    next.delete(provider)
    setConnectedProviders(next)
  }

  const deptIntegrations = selectedTemplates
    .map(t => ({
      dept: t,
      integrations: t.department_template_integrations ?? [],
    }))
    .filter(d => d.integrations.length > 0)

  const totalTools = deptIntegrations.reduce((n, d) => n + d.integrations.length, 0)
  const connectedCount = deptIntegrations.reduce(
    (n, d) => n + d.integrations.filter(i => connectedProviders.has(i.provider)).length,
    0,
  )

  return (
    <div className="max-w-xl">
      <StepHeader
        title="Connect your tools"
        subtitle="Link the apps your AI teams need. Everything here is optional - you can connect more later."
      />

      {totalTools > 0 && (
        <div className="mb-5 flex items-center gap-3 rounded-[12px] border-[1.5px] border-[#E8E8EC] bg-[#FAFAFA] px-4 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white">
            <Link2 size={16} className="text-[#0D0D0D]" />
          </span>
          <div>
            <p className="text-[13.5px] font-bold text-[#0D0D0D]">
              {connectedCount} of {totalTools} connected
            </p>
            <p className="text-[12px] text-[#72727E]">Skip any tool - you can connect it later from Integrations</p>
          </div>
        </div>
      )}

      {totalTools === 0 ? (
        <div className="rounded-[14px] border-[1.5px] border-dashed border-[#E8E8EC] bg-[#FAFAFA] px-6 py-10 text-center">
          <p className="text-[13px] text-[#72727E]">No integrations needed for the teams you picked.</p>
          <p className="mt-1 text-[12px] text-[#A1A1AA]">You can add tools anytime from the Integrations page.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {deptIntegrations.map(({ dept, integrations }) => (
            <div key={dept.id} className="overflow-hidden rounded-[14px] border-[1.5px] border-[#E8E8EC] bg-white">
              <div className="flex items-center gap-2.5 border-b border-[#F1F1F3] bg-[#FAFAFA] px-4 py-3">
                <DeptTile name={dept.name} size="sm" />
                <p className="text-[13.5px] font-bold tracking-[-0.2px] text-[#0D0D0D]">{dept.name}</p>
              </div>

              <div className="divide-y divide-[#F1F1F3]">
                {integrations.map(intg => {
                  const label = providerLabel(intg.provider)
                  const meta = PROVIDER_META[intg.provider] ?? { slug: intg.provider, color: '#374151' }
                  const connected = connectedProviders.has(intg.provider)
                  const isConnecting = connecting === intg.provider
                  const errMsg = errors[intg.provider]

                  return (
                    <div key={intg.id} className="flex items-center gap-3 px-4 py-3.5">
                      <ConnectorIcon
                        iconSlug={meta.slug}
                        brandColor={meta.color}
                        brandLabel={label.slice(0, 2)}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900">{label}</span>
                          {intg.is_required && (
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200">
                              Required
                            </span>
                          )}
                        </div>
                        {errMsg ? (
                          <p className="mt-0.5 truncate text-xs text-red-500">{errMsg}</p>
                        ) : (
                          <p className="mt-0.5 text-xs text-gray-400">
                            {connected ? 'Ready for your AI team' : 'Not connected yet'}
                          </p>
                        )}
                      </div>
                      {connected ? (
                        <button
                          type="button"
                          onClick={() => handleDisconnect(intg.provider)}
                          className="group/btn shrink-0 rounded-[8px] bg-[#F0FDF4] px-3 py-1.5 text-[11.5px] font-bold text-[#15803D] ring-1 ring-[#BBF7D0] transition hover:bg-[#FEF2F2] hover:text-[#B91C1C] hover:ring-[#FECACA]"
                        >
                          <span className="group-hover/btn:hidden">Connected</span>
                          <span className="hidden group-hover/btn:inline">Disconnect</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConnect(intg.provider)}
                          disabled={isConnecting}
                          className="flex shrink-0 items-center gap-1.5 rounded-[8px] bg-[#0D0D0D] px-3.5 py-1.5 text-[11.5px] font-bold text-white transition hover:bg-[#262626] disabled:opacity-60"
                        >
                          {isConnecting && <Loader2 size={12} className="animate-spin" />}
                          {isConnecting ? 'Connecting…' : 'Connect'}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Step 4: Complete ─────────────────────────────────────────────────────────

function Step4Complete({ companyName }: { companyName: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10 text-center">
      <div className="relative">
        <div className="absolute inset-0 rounded-3xl bg-[#22C55E]/20 blur-2xl" />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-[20px] bg-[#0D0D0D]">
          <Check size={32} className="text-white" strokeWidth={2.5} />
        </div>
      </div>
      <h1 className="mt-6 text-[26px] font-extrabold tracking-[-0.7px] text-[#0D0D0D]">You&apos;re all set</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-[#72727E]">
        <span className="font-bold text-[#0D0D0D]">{companyName || 'Your company'}</span> is ready -
        your AI teams are coming online now.
      </p>

      <div className="mt-8 w-full space-y-2 text-left">
        {[
          'Workspace created',
          'Departments installed',
          'AI agents configured',
        ].map(item => (
          <div key={item} className="flex items-center gap-3 rounded-[12px] border-[1.5px] border-[#E8E8EC] bg-white px-4 py-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#22C55E]">
              <Check size={11} className="text-white" strokeWidth={3} />
            </span>
            <span className="text-[13px] font-semibold text-[#3F3F46]">{item}</span>
          </div>
        ))}
      </div>

      <p className="mt-6 text-[12.5px] leading-relaxed text-[#A1A1AA]">
        Need another team later? Ask Alex and he&apos;ll build it for you.
      </p>
    </div>
  )
}

// ─── Progress Dots ────────────────────────────────────────────────────────────

function ProgressDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`h-1.5 rounded-full transition-all duration-300 ${
            i + 1 === current
              ? 'w-6 bg-[#0D0D0D]'
              : i + 1 < current
              ? 'w-1.5 bg-[#0D0D0D]/30'
              : 'w-1.5 bg-[#E8E8EC]'
          }`}
        />
      ))}
    </div>
  )
}

// ─── Right panel (step-aware org canvas) ──────────────────────────────────────

const PANEL_COPY = [
  {
    eyebrow: '01 · Company',
    title: 'Ground the org\nin your business',
    sub: 'Name, site, industry - so every agent writes and acts as your company, not a generic AI.',
  },
  {
    eyebrow: '02 · Departments',
    title: 'Staff the teams\nyou need first',
    sub: 'Marketing, Sales, HR - each arrives with agents who already know their craft.',
  },
  {
    eyebrow: '03 · Integrations',
    title: 'Plug into tools\nyou already run',
    sub: 'Drafts work without them. Publishing, CRM sync and ads need the real connections.',
  },
  {
    eyebrow: '04 · Launch',
    title: 'Your AI org\nis ready',
    sub: 'Open the dashboard. Alex and your teams pick up from what you just told them.',
  },
] as const

const PANEL_TEAMS = [
  { name: 'Marketing', tone: '#F472B6', roles: 'Taylor · Blake · Jordan' },
  { name: 'Sales', tone: '#34D399', roles: 'SDR · AE · Analyst' },
  { name: 'People', tone: '#60A5FA', roles: 'Hiring · Ops' },
] as const

const PANEL_TOOLS = [
  { label: 'Gmail', slug: 'gmail', color: '#EA4335' },
  { label: 'Slack', slug: 'slack', color: '#4A154B' },
  { label: 'LinkedIn', slug: 'linkedin', color: '#0A66C2' },
  { label: 'HubSpot', slug: 'hubspot', color: '#FF7A59' },
  { label: 'Stripe', slug: 'stripe', color: '#635BFF' },
] as const

function RightPanel({ step }: { step: number }) {
  const copy = PANEL_COPY[Math.min(Math.max(step, 1), TOTAL_STEPS) - 1]

  return (
    <aside className="relative hidden flex-1 overflow-hidden bg-[#09090B] lg:flex lg:flex-col">
      {/* Atmosphere - ink floor, warm rim light, cool depth. Not purple-on-black. */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_12%_0%,rgba(251,191,36,0.11),transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_100%_100%,rgba(45,212,191,0.10),transparent_50%)]" />
        <div className="onboard-grid absolute inset-0 opacity-[0.35]" />
        <div className="onboard-sheen absolute -left-1/4 top-1/4 h-[420px] w-[420px] rounded-full bg-white/[0.03] blur-3xl" />
      </div>

      {/* Brand as a real plane, not a floating sticker */}
      <div className="relative z-10 flex items-center justify-between px-10 pt-10">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-white">
            <Bot size={16} className="text-[#09090B]" strokeWidth={2.25} />
          </span>
          <span className="text-[15px] font-extrabold tracking-[-0.4px] text-white">Zavorik</span>
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-[1.4px] text-white/35">
          Setup
        </span>
      </div>

      <div className="relative z-10 flex flex-1 flex-col justify-center px-10 pb-8 pt-6">
        <p
          key={`eye-${step}`}
          className="onboard-enter text-[11px] font-semibold uppercase tracking-[1.6px] text-[#FBBF24]/80"
        >
          {copy.eyebrow}
        </p>
        <h2
          key={`title-${step}`}
          className="onboard-enter mt-3 whitespace-pre-line text-[34px] font-extrabold leading-[1.08] tracking-[-1.2px] text-white"
          style={{ animationDelay: '60ms' }}
        >
          {copy.title}
        </h2>
        <p
          key={`sub-${step}`}
          className="onboard-enter mt-3 max-w-[340px] text-[14px] leading-relaxed text-white/45"
          style={{ animationDelay: '110ms' }}
        >
          {copy.sub}
        </p>

        {/* Grounded scene - changes with step; never a robot orbiting in empty space */}
        <div
          key={`scene-${step}`}
          className="onboard-enter relative mt-10"
          style={{ animationDelay: '160ms' }}
        >
          {step === 1 && <SceneCompany />}
          {step === 2 && <SceneDepartments />}
          {step === 3 && <SceneIntegrations />}
          {step === 4 && <SceneLaunch />}
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-2 px-10 pb-10">
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <div
            key={i}
            className={`h-1 rounded-full transition-all duration-500 ${
              i + 1 === step
                ? 'w-8 bg-[#FBBF24]'
                : i + 1 < step
                ? 'w-4 bg-white/40'
                : 'w-4 bg-white/12'
            }`}
          />
        ))}
      </div>
    </aside>
  )
}

function SceneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[18px] border border-white/[0.08] bg-gradient-to-b from-white/[0.07] to-white/[0.02] p-5 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      {children}
    </div>
  )
}

function SceneCompany() {
  return (
    <SceneFrame>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-white/30">Profile</p>
          <p className="mt-1 text-[18px] font-bold tracking-[-0.4px] text-white">Your company</p>
          <p className="mt-0.5 text-[12px] text-white/40">Website · Industry · Size</p>
        </div>
        <div className="onboard-pulse h-2.5 w-2.5 rounded-full bg-[#34D399]" />
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {['Name', 'Site', 'Market'].map((label, i) => (
          <div
            key={label}
            className="rounded-[12px] border border-white/[0.06] bg-black/25 px-3 py-3"
            style={{ animationDelay: `${180 + i * 70}ms` }}
          >
            <div className="h-1.5 w-8 rounded-full bg-white/15" />
            <p className="mt-3 text-[11px] font-medium text-white/50">{label}</p>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="onboard-fill h-full rounded-full bg-[#FBBF24]/70"
                style={{ animationDelay: `${220 + i * 90}ms` }}
              />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[11px] leading-relaxed text-white/35">
        Agents read this first - so copy, research and hiring stay on-brand for whatever you sell.
      </p>
    </SceneFrame>
  )
}

function SceneDepartments() {
  return (
    <SceneFrame>
      <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-white/30">Org spine</p>
      <div className="mt-4 space-y-2.5">
        {PANEL_TEAMS.map((team, i) => (
          <div
            key={team.name}
            className="onboard-row flex items-center gap-3 rounded-[12px] border border-white/[0.06] bg-black/20 px-3 py-2.5"
            style={{ animationDelay: `${140 + i * 90}ms` }}
          >
            <span
              className="h-9 w-1.5 rounded-full"
              style={{ backgroundColor: team.tone }}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold text-white">{team.name}</p>
              <p className="truncate text-[11px] text-white/40">{team.roles}</p>
            </div>
            <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-white/45">
              Ready
            </span>
          </div>
        ))}
      </div>
    </SceneFrame>
  )
}

function SceneIntegrations() {
  return (
    <SceneFrame>
      <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-white/30">Tool rail</p>
      <p className="mt-1 text-[13px] font-semibold text-white/70">Dock what you already use</p>
      <div className="mt-5 flex flex-wrap gap-2.5">
        {PANEL_TOOLS.map((tool, i) => (
          <div
            key={tool.slug}
            className="onboard-row flex items-center gap-2.5 rounded-[12px] border border-white/[0.08] bg-black/30 py-1.5 pl-1.5 pr-3"
            style={{ animationDelay: `${120 + i * 60}ms` }}
          >
            <ConnectorIcon
              iconSlug={tool.slug}
              brandColor={tool.color}
              brandLabel={tool.label}
              className="!h-7 !w-7 !rounded-[8px] !p-1"
            />
            <span className="text-[12px] font-semibold text-white/75">{tool.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-5 h-px w-full bg-gradient-to-r from-transparent via-white/15 to-transparent" />
      <p className="mt-3 text-[11px] text-white/35">
        Connected tools sit on the rail - no icons floating in empty space.
      </p>
    </SceneFrame>
  )
}

function SceneLaunch() {
  return (
    <SceneFrame>
      <div className="flex items-center gap-4">
        <div className="relative flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#FBBF24]">
          <Check size={26} className="text-[#09090B]" strokeWidth={2.75} />
          <span className="onboard-ring absolute inset-0 rounded-[16px] border border-[#FBBF24]/50" />
        </div>
        <div>
          <p className="text-[16px] font-extrabold tracking-[-0.3px] text-white">Org is live</p>
          <p className="mt-0.5 text-[12px] text-white/45">Alex is online · teams standing by</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {['Chat', 'Work', 'Approvals'].map(label => (
          <div
            key={label}
            className="rounded-[12px] border border-white/[0.06] bg-black/25 px-3 py-3 text-center"
          >
            <p className="text-[12px] font-semibold text-white/70">{label}</p>
          </div>
        ))}
      </div>
    </SceneFrame>
  )
}
