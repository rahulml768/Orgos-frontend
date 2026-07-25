'use client'

import { useState, useEffect } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useRouter } from 'next/navigation'
import {
  Bot, Users, Headphones, Building2,
  ChevronRight, Check, Search, Briefcase, TrendingUp, Link2, Loader2,
  Megaphone, Wallet, Sparkles, MessageSquare, AlertCircle, type LucideIcon,
} from 'lucide-react'
import axios from 'axios'
import { createFrontendClient } from '@pipedream/sdk/browser'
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
                            <span className={`flex h-4 w-4 items-center justify-center rounded-full ${dot} text-[8px] font-bold text-white`}>
                              {emp.name?.[0] ?? '?'}
                            </span>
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

      const pd = createFrontendClient({
        externalUserId: companyId,
        tokenCallback: async () => {
          const { token, connect_link_url } = await integrationsApi.getConnectToken(authToken, provider)
          return {
            token,
            expiresAt: new Date(Date.now() + 3_600_000),
            connectLinkUrl: connect_link_url,
          }
        },
      })

      await pd.connectAccount({
        app: provider,
        onSuccess: ({ id: accountId }) => {
          void (async () => {
            try {
              await integrationsApi.saveConnection(authToken, {
                provider,
                account_id: accountId,
              })
              const next = new Set(connectedProviders)
              next.add(provider)
              setConnectedProviders(next)
            } catch {
              setErrors(prev => ({
                ...prev,
                [provider]: 'Connected but failed to save - try again.',
              }))
            }
          })()
        },
        onError: (err) => {
          setErrors(prev => ({ ...prev, [provider]: err.message ?? 'Connection failed' }))
        },
      })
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

// ─── Right Decorative Panel ───────────────────────────────────────────────────

function GmailIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20">
      <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.364l-6.545-4.636v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.273l6.545-4.636 1.528-1.145C21.69 2.28 24 3.434 24 5.457z" fill="#EA4335"/>
    </svg>
  )
}

function SlackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20">
      <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zm1.271 0a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zm0 1.271a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zm10.122 2.521a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zm-1.268 0a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zm-2.523 10.122a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zm0-1.268a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z" fill="white"/>
    </svg>
  )
}

function HubSpotIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20">
      <path d="M18.164 7.93V5.084a1.56 1.56 0 0 0 .898-1.408V3.63a1.561 1.561 0 0 0-1.56-1.56h-.046a1.561 1.561 0 0 0-1.56 1.56v.046a1.56 1.56 0 0 0 .898 1.408V7.93a4.434 4.434 0 0 0-2.107.921L6.24 3.647a1.73 1.73 0 1 0-.72.86l8.227 5.106a4.46 4.46 0 0 0-.573 2.2 4.464 4.464 0 0 0 4.464 4.464 4.464 4.464 0 0 0 4.464-4.464 4.465 4.465 0 0 0-3.938-4.383zm-.208 6.498a2.115 2.115 0 1 1 0-4.23 2.115 2.115 0 0 1 0 4.23z" fill="white"/>
    </svg>
  )
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 23.2 23.227 23.2 22.271V1.729C23.2.774 23.2 0 22.222 0h.003z" fill="white"/>
    </svg>
  )
}

function NotionIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20">
      <path d="M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.747 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.14c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z" fill="#000"/>
    </svg>
  )
}

function SalesforceIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20">
      <path d="M9.617 4.293A4.7 4.7 0 0 1 12.466 3.4a4.72 4.72 0 0 1 3.78 1.908 5.88 5.88 0 0 1 2.196-.427 5.92 5.92 0 0 1 5.92 5.92 5.92 5.92 0 0 1-5.92 5.919 5.84 5.84 0 0 1-1.18-.12 4.18 4.18 0 0 1-3.594 2.07 4.14 4.14 0 0 1-1.84-.43 4.98 4.98 0 0 1-4.604 3.09A4.97 4.97 0 0 1 2.26 16.9a4.77 4.77 0 0 1-.62-9.496 4.5 4.5 0 0 1-.04-.593 4.63 4.63 0 0 1 4.63-4.63 4.62 4.62 0 0 1 3.387 1.112z" fill="white"/>
    </svg>
  )
}

function ApolloIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16">
      <path d="M12 2L2 19.5h20L12 2zm0 3.5l7.5 12.5h-15L12 5.5z" fill="white"/>
      <circle cx="12" cy="14" r="2" fill="white"/>
    </svg>
  )
}

function ZendeskIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20">
      <path d="M11.5 6.5C11.5 9.538 9.038 12 6 12S.5 9.538.5 6.5 2.962 1 6 1s5.5 2.462 5.5 5.5zm1 11L6 11v12l6.5-5.5zM12.5 6.5C12.5 3.462 14.962 1 18 1s5.5 2.462 5.5 5.5S21.038 12 18 12s-5.5-2.462-5.5-5.5zm-1 11L18 23V11l-6.5 6.5z" fill="white"/>
    </svg>
  )
}

function StripeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20">
      <path d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.591-7.305z" fill="white"/>
    </svg>
  )
}

const FLOATING_ICONS = [
  { label: 'Gmail',      icon: <GmailIcon />,      bg: 'bg-brand-white', pos: 'top-[10%] left-[10%]',  size: 'h-11 w-11' },
  { label: 'Slack',      icon: <SlackIcon />,       bg: 'bg-brand-slack',                        pos: 'top-[7%] left-[62%]',   size: 'h-10 w-10' },
  { label: 'HubSpot',    icon: <HubSpotIcon />,     bg: 'bg-brand-hubspot',                      pos: 'top-[26%] left-[80%]',  size: 'h-11 w-11' },
  { label: 'LinkedIn',   icon: <LinkedInIcon />,    bg: 'bg-brand-linkedin',                     pos: 'top-[58%] left-[8%]',   size: 'h-11 w-11' },
  { label: 'Notion',     icon: <NotionIcon />,      bg: 'bg-brand-white', pos: 'top-[78%] left-[28%]',  size: 'h-10 w-10' },
  { label: 'Salesforce', icon: <SalesforceIcon />,  bg: 'bg-brand-salesforce',                   pos: 'top-[44%] left-[83%]',  size: 'h-10 w-10' },
  { label: 'Apollo',     icon: <ApolloIcon />,      bg: 'bg-brand-apollo',                       pos: 'top-[71%] left-[73%]',  size: 'h-10 w-10' },
  { label: 'Zendesk',    icon: <ZendeskIcon />,     bg: 'bg-brand-zendesk',                      pos: 'top-[20%] left-[38%]',  size: 'h-9 w-9'   },
  { label: 'Stripe',     icon: <StripeIcon />,      bg: 'bg-brand-stripe',                       pos: 'top-[86%] left-[55%]',  size: 'h-9 w-9'   },
]

const PANEL_COPY = [
  { title: 'Your AI organization\nstarts here',    sub: 'The more your teams know about the business, the better they work.' },
  { title: 'Hire fully staffed\nAI teams',         sub: 'Each department arrives with trained agents. Need another? Alex builds it on request.' },
  { title: 'Connect the tools\nyou already use',   sub: 'Your teams draft without them - they publish, send and sync with them.' },
  { title: "You're ready\nto launch",              sub: 'Your AI organization is live.' },
]

function RightPanel({ step }: { step: number }) {
  const { title, sub } = PANEL_COPY[step - 1]

  return (
    <div className="relative hidden flex-1 flex-col items-center justify-center overflow-hidden bg-[#0A0A0A] lg:flex">

      {/* Same dot grid the auth pages use, so signup → onboarding feels like one flow. */}
      <div className="auth-dot-grid pointer-events-none absolute inset-0" />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.06] blur-[100px]" />

      {FLOATING_ICONS.map(logo => (
        <div
          key={logo.label}
          className={`absolute flex items-center justify-center rounded-2xl shadow-lg shadow-black/40 ring-1 ring-white/10 transition-transform duration-700 hover:scale-105 ${logo.bg} ${logo.pos} ${logo.size}`}
        >
          {logo.icon}
        </div>
      ))}

      <div className="relative z-10 flex h-24 w-24 items-center justify-center rounded-full bg-white/[0.06] ring-1 ring-white/10">
        <div className="flex h-16 w-16 items-center justify-center rounded-[18px] bg-white">
          <Bot size={28} className="text-[#0A0A0A]" />
        </div>
      </div>

      <div className="relative z-10 mt-8 max-w-sm px-8 text-center">
        <h2 className="whitespace-pre-line text-[26px] font-extrabold leading-[1.2] tracking-[-0.8px] text-white">
          {title}
        </h2>
        <p className="mt-2.5 text-[14px] leading-relaxed text-white/40">{sub}</p>
      </div>

      <div className="absolute bottom-10 flex gap-2">
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i + 1 === step ? 'w-7 bg-white' : i + 1 < step ? 'w-1.5 bg-white/35' : 'w-1.5 bg-white/12'
            }`}
          />
        ))}
      </div>
    </div>
  )
}
