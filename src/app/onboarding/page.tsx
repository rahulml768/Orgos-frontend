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
import { armFirstTask, dropFirstTaskIfSiteDiffers, hasFirstTask, peekFirstCompany, peekFirstWebsite, clearFirstWebsite } from '@/lib/firstTask'
import { onboardingApi } from '@/lib/api/onboarding.api'
import { authApi } from '@/lib/api/auth.api'
import {
  CompanyProfileFields,
  profileToPayload,
  profileFromApi,
  parseTagInput,
  type CompanyProfileFormValues,
  type ProfileFieldErrors,
} from '@/components/features/company/CompanyProfileFields'
import { restoreSetup, saveSetupProfile, installSetupDepartments, finishSetup } from '@/lib/onboarding/setup'
import { integrationsApi } from '@/lib/api/integrations.api'
import { useAuthStore } from '@/stores/auth.store'
import { ROUTES } from '@/lib/constants'
// One definition of the portrait URL, version stamp included. Copying the `?v=` by hand
// is how a re-rendered portrait keeps serving the old picture from cache.
import { ALL_ROSTERS, avatarUrl } from '@/app/(marketing)/_components/agentRoster'
import { AuthLogo } from '@/components/auth/AuthShell'
import { FactsReview } from '@/components/features/onboarding/FactsReview'
import { BrandReview } from '@/components/features/onboarding/BrandReview'
import { StrategyReview } from '@/components/features/onboarding/StrategyReview'
import { ConnectorIcon } from '@/components/integrations/ConnectorIcon'
import { resolveCompanyId } from '@/lib/integrations/resolve-company'
import {
  clearOnboardingProgress,
  loadOnboardingProgress,
  resumeStep,
  saveOnboardingProgress,
} from '@/lib/onboarding/progress'
import type { DepartmentTemplate } from '@/types'
import { ModulePicker } from '@/components/features/departments/ModulePicker'
import { DEFAULT_MARKETING_MODULES } from '@/components/features/departments/MarketingModules'

const TOTAL_STEPS = 7

const STEP_LABELS = ['Company', 'Departments', 'Integrations', 'Your facts', 'Your brand', 'Your playbook', 'Launch']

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
  { id: 'operations', label: 'Operations',               icon: <Briefcase size={14} />,  color: 'bg-[#F1EDFF] text-[#3F3F46]' },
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
  const { getToken, isSignedIn, isLoaded } = useAuthToken()
  const router = useRouter()
  const { setActiveWorkspace } = useAuthStore()
  const activeCompanyId = useAuthStore(s => s.activeWorkspace?.id)

  const [step, setStep] = useState(1)
  const [guardReady, setGuardReady] = useState(false)
  const [guardError, setGuardError] = useState('')
  const [guardRetry, setGuardRetry] = useState(0)
  const [companyId, setCompanyId] = useState<string | null>(null)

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
  // Which parts of Marketing to install (it comes in parts); core is always there.
  const [moduleChoice, setModuleChoice] = useState<string[]>(DEFAULT_MARKETING_MODULES)
  const [installedIds, setInstalledIds] = useState<string[]>([])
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

  // The site they typed on the homepage is the first answer on the form. Only filled when the
  // field is still empty, so a founder who comes back to edit it is never overwritten.
  useEffect(() => {
    const saved = peekFirstWebsite()
    if (!saved) return
    const name = peekFirstCompany()
    setProfile(p => ({
      ...p,
      website: p.website.trim() ? p.website : saved,
      companyName: p.companyName.trim() ? p.companyName : name,
    }))
    // Kept until step 1 is saved (see handleStep1): clearing it here lost it on a refresh.
  }, [])

  // Invited team members skip company setup - only founders go through onboarding.
  useEffect(() => {
    let cancelled = false
    if (!isLoaded) return
    // The store as well as `isSignedIn`: on a reload of /onboarding the first render is the
    // hydration render, where the persisted token has not been applied yet - so
    // `isSignedIn` reads false for a signed-in founder, this sent them to /login, and the
    // proxy bounced /login to /dashboard. A founder who refreshed mid-onboarding landed on
    // an empty dashboard with no way back.
    if (!isSignedIn && !useAuthStore.getState().accessToken) {
      router.replace(ROUTES.LOGIN)
      return
    }
    void (async () => {
      const token = await getToken()
      setGuardError('')
      if (!token) {
        router.replace(ROUTES.LOGIN)
        return
      }
      try {
        const me = await authApi.me(token)
        if (cancelled) return
        if (me.pending_invite_token) {
          router.replace(`/invite/${me.pending_invite_token}`)
          return
        }
        const ws = me.active_workspace
        // CREATED BUT NOT FINISHED: back to where they were, not the dashboard. Step 1
        // creates the company, so after a refresh - or the full page load an OAuth
        // connect comes back with - this founder looks exactly like one who is done.
        if (ws?.companies?.id && ws.companies.onboarding_completed === false) {
          setActiveWorkspace(ws.companies as never)
          const saved = loadOnboardingProgress(ws.companies.id)
          setStep(resumeStep(saved, TOTAL_STEPS))
          if (saved?.selectedIds.length) setSelectedIds(saved.selectedIds)
          const name = saved?.companyName || ws.companies.name
          if (name) setProfile(prev => ({ ...prev, companyName: name }))
          setGuardReady(true)
          return
        }
        if (ws?.companies?.id || ws?.active_company_id) {
          if (ws.companies) setActiveWorkspace(ws.companies as never)
          if (ws.companies?.onboarding_completed === true) {
            router.replace(ROUTES.CHAT)
            return
          }
          const savedId = ws.companies?.id || ws.active_company_id
          setCompanyId(savedId)
          const saved = await restoreSetup(token, savedId)
          if (cancelled) return
          if (saved.profile.onboarding_completed === true) {
            router.replace(ROUTES.CHAT)
            return
          }
          setProfile(profileFromApi(saved.profile))
          setIndustries(parseTagInput(saved.profile.industry ?? ''))
          setTemplates(saved.templates)
          setSelectedIds(saved.installedIds)
          setInstalledIds(saved.installedIds)
          setStep(saved.step)
        }
        if (!cancelled) setGuardReady(true)
      } catch (e) {
        if (!cancelled) setGuardError(e instanceof Error ? e.message : 'Could not load your saved setup. Please retry.')
      }
    })()
    return () => { cancelled = true }
  }, [isLoaded, isSignedIn, getToken, router, setActiveWorkspace, guardRetry])

  // Kept on every move past step 1, so a refresh or an OAuth round trip resumes here.
  useEffect(() => {
    if (step < 2 || step >= TOTAL_STEPS || !activeCompanyId) return
    saveOnboardingProgress({
      companyId: activeCompanyId, step, selectedIds, companyName: profile.companyName,
    })
  }, [step, selectedIds, activeCompanyId, profile.companyName])

  // Resumed past step 2, the catalogue was never loaded - and step 3 lists the tools for
  // the teams picked, which it reads from it.
  useEffect(() => {
    if (step < 3 || templates.length > 0) return
    void (async () => {
      try {
        const token = await getToken()
        if (token) setTemplates(await onboardingApi.getTemplates(token))
      } catch {
        /* step 3 then shows no tools; connecting from Integrations still works */
      }
    })()
  }, [step, templates.length, getToken])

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
      if (!token) throw new Error('Please sign in again to save your setup.')
      const company = await saveSetupProfile(token, companyId, profileToPayload(profile, industries))
      setCompanyId(company.id)
      setActiveWorkspace(company as never)
      // Saved now, so the homepage's copy of the site has done its job. A plan made for another
      // website than the one they entered is not theirs and goes.
      dropFirstTaskIfSiteDiffers(profile.website)
      clearFirstWebsite()
      setStep(2)
    } catch (e) {
      const msg = (e as { message?: string }).message ?? ''
      setError(msg || 'Could not save company details. Please try again.')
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
      if (!token) throw new Error('Please sign in again to install your teams.')
      const marketingPicked = templates.some(t => selectedIds.includes(t.id) && t.name === 'Marketing' && t.modules?.length)
      await installSetupDepartments(token, selectedIds, templates, marketingPicked ? moduleChoice : undefined)
      setInstalledIds(selectedIds)
      setStep(3)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not install departments. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Steps 4 and 5 save as the founder works through them (each gap, upload and brand edit
  // has its own button), so Continue only moves on. Both are optional: a founder who
  // skips them gets the same workspace as before, with the gaps still listed later.
  const handleReviewStep = () => {
    setError('')
    setStep(s => s + 1)
  }

  const handleComplete = async () => {
    setError('')
    setLoading(true)
    try {
      const token = await getToken()
      if (!token) throw new Error('Please sign in again to finish setup.')
      const done = await finishSetup(token)
      setActiveWorkspace(done)
      // Finished: a later visit starts from the saved workspace, not from saved steps.
      clearOnboardingProgress()
      armFirstTask()   // only now may the first chat send the plan carried from the homepage
      // Keep the visitor's original task for the first Alex chat after successful setup.
      if (hasFirstTask()) {
        router.push(ROUTES.CHAT)
        return
      }
      router.push(done.plan_session_id ? `/chat/${done.plan_session_id}` : ROUTES.DASHBOARD)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not finish setup. Please retry.')
    } finally {
      setLoading(false)
    }
  }

  // Order comes from the AI ranking when available, else the catalog's own
  // display_order - no local relevance heuristic to keep in sync with the backend.
  const filteredTemplates = templates.filter(t =>
    t.name.toLowerCase().includes(templateSearch.toLowerCase()) ||
    t.description.toLowerCase().includes(templateSearch.toLowerCase())
  )

  const selectedTemplates = templates.filter(t => selectedIds.includes(t.id))
  // The playbook step has something to show only when Marketing is installed.
  // Past the install step, a team that was picked is installed (step 3 is only reachable after
  // it), which holds after a refresh too, before the installed list has been read back.
  const marketingInstalled = templates.some(
    t => t.name === 'Marketing' && (installedIds.includes(t.id) || (step >= 3 && selectedIds.includes(t.id))))

  const stepHandler =
    step === 1 ? handleStep1
    : step === 2 ? handleStep2
    : step < TOTAL_STEPS ? handleReviewStep
    : handleComplete

  if (!guardReady) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-[#FDF3EC] px-6">
        {guardError ? <>
          <p className="max-w-md text-center text-sm text-red-700">Could not load your setup. {guardError}</p>
          <button type="button" onClick={() => setGuardRetry(n => n + 1)} className="rounded-lg bg-[#5B3DF5] px-4 py-2 text-sm font-semibold text-white">Retry setup</button>
        </> : <Loader2 className="animate-spin text-gray-400" size={24} />}
      </div>
    )
  }

  return (
    <div className="zv-onboard flex h-[100dvh] w-full overflow-hidden bg-[#FDF3EC]">

      {/* ── LEFT ── */}
      <div className="flex w-full flex-col bg-[#FDF3EC] lg:w-[60%] xl:w-[62%]">

        {/* Logo + step label */}
        <div className="flex items-center justify-between px-4 pt-6 pb-1 sm:px-8 lg:px-12 lg:pt-7">
          <AuthLogo />
          <span className="rounded-full border border-[#DDD4FB] bg-[#F1EDFF] px-3 py-1 text-[11px] font-semibold text-[#5B3DF5]">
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
              installedIds={installedIds}
              setSelectedIds={ids => { setSelectedIds(ids); if (ids.length > 0) setDeptError('') }}
              search={templateSearch}
              setSearch={setTemplateSearch}
              loading={loadingTemplates}
              aiRecommended={aiRecommended}
              deptError={deptError}
              moduleChoice={moduleChoice}
              setModuleChoice={setModuleChoice}
            />
          )}

          {step === 3 && (
            <Step3Integrations
              selectedTemplates={selectedTemplates}
              connectedProviders={connectedProviders}
              setConnectedProviders={setConnectedProviders}
            />
          )}

          {step === 4 && <FactsReview />}

          {step === 5 && <BrandReview />}
          {step === 6 && <StrategyReview marketingInstalled={marketingInstalled} />}

          {step === TOTAL_STEPS && <Step4Complete companyName={profile.companyName} />}

          {/* Server/network failures only - missing fields are flagged on the field itself. */}
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-[10px] border-[1.5px] border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5">
              <AlertCircle size={14} className="mt-0.5 shrink-0 text-[#EF4444]" />
              <p className="text-[12.5px] font-medium text-[#B91C1C]">{error}</p>
            </div>
          )}
        </div>

        {/* Bottom nav */}
        <div className="flex items-center justify-between border-t border-[#E7E2EF] bg-[#FDF3EC]/90 px-4 py-4 backdrop-blur sm:px-8 lg:px-12">
          <div className="flex items-center gap-4">
            {step > 1 && step < TOTAL_STEPS ? (
              <button
                type="button"
                disabled={loading}
                onClick={() => { setStep(s => s - 1); setError('') }}
                className="rounded-[10px] px-3 py-2 text-[13px] font-semibold text-[#5F5A6E] transition hover:bg-[#F1EDFF] hover:text-[#1D1A2B]"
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
            className="flex h-11 items-center gap-2 rounded-[10px] bg-[#5B3DF5] px-5 text-[13.5px] font-bold text-white transition hover:bg-[#4527D6] disabled:opacity-60"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            {loading
              ? (step === TOTAL_STEPS ? 'Launching…' : 'Saving…')
              : step === TOTAL_STEPS
              ? 'Launch dashboard'
              : 'Continue'}
            {!loading && <ChevronRight size={15} />}
          </button>
        </div>
      </div>

      {/* ── RIGHT ── */}
      <RightPanel step={step} company={{
        name: profile.companyName,
        website: profile.website,
        industries: industries.map(id => INDUSTRIES.find(i => i.id === id)?.label ?? id),
      }} />
    </div>
  )
}

// ─── Shared step header ───────────────────────────────────────────────────────

function StepHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-6 max-w-[1100px]">
      <h1 className="zv-title">{title}</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-[#5F5A6E]">{subtitle}</p>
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
    <div className="max-w-[1100px]">
      <StepHeader
        title="Tell us about your company"
        subtitle="Add your website and we read the rest from it - your audience, competitors and brand. Anything we cannot find, we ask you in step 4."
      />
      <CompanyProfileFields
        section="essentials"
        values={profile}
        onChange={updateProfile}
        industries={industries}
        onToggleIndustry={toggleIndustry}
        industryOptions={INDUSTRIES}
        errors={errors}
        markRequired
      />
      {/* Closed by default: none of this is needed to continue, and a site often says it already. */}
      <details className="group mt-6 rounded-[12px] border-[1.5px] border-[#E7E2EF] bg-white/60 px-4 py-3" data-testid="onboarding-extras">
        <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] font-semibold text-[#1D1A2B]">
          <span>
            Add context your site may not say <span className="font-normal text-[#5F5A6E]">- optional</span>
          </span>
          <span className="text-[#5B3DF5] transition group-open:rotate-45" aria-hidden="true">+</span>
        </summary>
        <div className="mt-4">
          <CompanyProfileFields section="extras" values={profile} onChange={updateProfile} />
        </div>
      </details>
    </div>
  )
}

// ─── Step 2: Select Departments ───────────────────────────────────────────────

interface Step2Props {
  templates: DepartmentTemplate[]
  selectedIds: string[]
  installedIds: string[]
  setSelectedIds: (ids: string[]) => void
  search: string
  setSearch: (v: string) => void
  loading: boolean
  aiRecommended: Set<string>
  deptError: string
  moduleChoice: string[]
  setModuleChoice: (keys: string[]) => void
}

function Step2({
  templates, selectedIds, installedIds, setSelectedIds, search, setSearch, loading, aiRecommended, deptError,
  moduleChoice, setModuleChoice,
}: Step2Props) {
  const toggle = (id: string) => {
    if (installedIds.includes(id)) return
    setSelectedIds(
      selectedIds.includes(id)
        ? selectedIds.filter(s => s !== id)
        : [...selectedIds, id]
    )
  }

  const isRecommended = (t: DepartmentTemplate) => aiRecommended.has(t.id)
  const hasRecommended = aiRecommended.size > 0

  return (
    <div className="max-w-[1100px]">
      <StepHeader
        title="Choose your AI departments"
        subtitle="These are the teams Agentra ships fully staffed - each one arrives with trained agents and its tool integrations."
      />

      <div className="relative">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A1A1AA]" />
        <input
          type="text"
          placeholder="Search departments…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="h-11 w-full rounded-[10px] border-[1.5px] border-[#E7E2EF] bg-white pl-10 pr-4 text-[13.5px] text-[#1D1A2B] outline-none transition placeholder:text-[#A1A1AA] focus:border-[#5B3DF5] focus:shadow-[0_0_0_3px_rgba(91,61,245,.14)]"
        />
      </div>

      {selectedIds.length > 0 && (
        <div className="mt-3 flex items-center gap-2 rounded-[10px] border-[1.5px] border-[#5B3DF5]/10 bg-[#F7F4FC] px-3.5 py-2.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#5B3DF5]">
            <Check size={11} className="text-white" strokeWidth={3} />
          </span>
          <span className="text-[13px] font-semibold text-[#1D1A2B]">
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
            <Loader2 size={22} className="animate-spin text-[#1D1A2B]" />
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
              <div key={t.id}>
              <button
                type="button"
                onClick={() => toggle(t.id)}
                className={`group flex w-full flex-col rounded-[14px] border-[1.5px] text-left transition-all ${
                  selected
                    ? 'border-[#5B3DF5] bg-white shadow-[0_0_0_3px_rgba(91,61,245,.12)]'
                    : 'border-[#E7E2EF] bg-white hover:border-[#CBBFF0]'
                }`}
              >
                <div className="flex items-start gap-3.5 p-4">
                  <DeptTile name={t.name} />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[14.5px] font-bold tracking-[-0.2px] text-[#1D1A2B]">
                        {t.name}
                      </p>
                      {installedIds.includes(t.id) && <span className="text-[10px] font-semibold text-green-700">Installed</span>}
                      {recommended && (
                        <span className={`inline-flex items-center gap-1 rounded-full ${tile} px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.4px] ${icon}`}>
                          <span className={`h-1 w-1 rounded-full ${dot}`} />
                          Best fit
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#5F5A6E]">{t.description}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {employees.length > 0 && (
                        <span className="rounded-[6px] bg-[#F1EDFF] px-2 py-1 text-[11px] font-semibold text-[#52525B]">
                          {employees.length} AI agent{employees.length > 1 ? 's' : ''}
                        </span>
                      )}
                      {integrations.length > 0 && (
                        <span className="rounded-[6px] bg-[#F1EDFF] px-2 py-1 text-[11px] font-semibold text-[#52525B]">
                          {integrations.length} integration{integrations.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  <span className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition ${
                    selected
                      ? 'border-[#5B3DF5] bg-[#5B3DF5]'
                      : 'border-[#D4D4D8] group-hover:border-[#5B3DF5]'
                  }`}>
                    {selected && <Check size={12} className="text-white" strokeWidth={3} />}
                  </span>
                </div>

                {selected && (employees.length > 0 || integrations.length > 0) && (
                  <div className="border-t border-[#EFEAF8] px-4 py-3">
                    {employees.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {employees.map((emp, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2EF] bg-white px-2 py-1 text-[11px] font-medium text-[#52525B]"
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
                            className="inline-flex items-center rounded-full bg-[#F1EDFF] px-2 py-1 text-[11px] font-medium text-[#52525B]"
                          >
                            {providerLabel(intg.provider)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </button>
              {/* A department that comes in parts: say which parts, before anything installs. */}
              {selected && !installedIds.includes(t.id) && (t.modules?.length ?? 0) > 0 && (
                <div className="mt-2 rounded-[14px] border-[1.5px] border-[#EFEAF8] bg-white p-3.5">
                  <ModulePicker modules={t.modules ?? []} value={moduleChoice} onChange={setModuleChoice} />
                </div>
              )}
              </div>
            )
          })
        )}
      </div>

      {/* The catalog is deliberately small - anything else is built on demand. */}
      {!loading && (
        <div className="mt-3.5 flex items-start gap-3 rounded-[14px] border-[1.5px] border-dashed border-[#E7E2EF] bg-[#F7F4FC] px-4 py-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#F5F3FF]">
            <MessageSquare size={16} className="text-[#7C3AED]" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-[#1D1A2B]">Need a team that isn&apos;t here?</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#5F5A6E]">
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
      // 'redirecting' - onboarding is being left for the sign-in page. The way back is
      // /integrations, which sends them on here (lib/integrations/oauth-return), and the
      // guard above resumes this step from the saved progress.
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
    <div className="max-w-[1100px]">
      <StepHeader
        title="Connect your tools"
        subtitle="Link the apps your AI teams need. Everything here is optional - you can connect more later."
      />

      {totalTools > 0 && (
        <div className="mb-5 flex items-center gap-3 rounded-[12px] border-[1.5px] border-[#E7E2EF] bg-[#F7F4FC] px-4 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white">
            <Link2 size={16} className="text-[#1D1A2B]" />
          </span>
          <div>
            <p className="text-[13.5px] font-bold text-[#1D1A2B]">
              {connectedCount} of {totalTools} connected
            </p>
            <p className="text-[12px] text-[#5F5A6E]">Skip any tool - you can connect it later from Integrations</p>
          </div>
        </div>
      )}

      {totalTools === 0 ? (
        <div className="rounded-[14px] border-[1.5px] border-dashed border-[#E7E2EF] bg-[#F7F4FC] px-6 py-10 text-center">
          <p className="text-[13px] text-[#5F5A6E]">No integrations needed for the teams you picked.</p>
          <p className="mt-1 text-[12px] text-[#A1A1AA]">You can add tools anytime from the Integrations page.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {deptIntegrations.map(({ dept, integrations }) => (
            <div key={dept.id} className="overflow-hidden rounded-[14px] border-[1.5px] border-[#E7E2EF] bg-white">
              <div className="flex items-center gap-2.5 border-b border-[#EFEAF8] bg-[#F7F4FC] px-4 py-3">
                <DeptTile name={dept.name} size="sm" />
                <p className="text-[13.5px] font-bold tracking-[-0.2px] text-[#1D1A2B]">{dept.name}</p>
              </div>

              <div className="divide-y divide-[#EFEAF8]">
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
                          className="flex shrink-0 items-center gap-1.5 rounded-[8px] bg-[#5B3DF5] px-3.5 py-1.5 text-[11.5px] font-bold text-white transition hover:bg-[#4527D6] disabled:opacity-60"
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
        <div className="absolute inset-0 rounded-3xl bg-[#5B3DF5]/25 blur-2xl" />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-[20px] bg-gradient-to-br from-[#5B3DF5] to-[#B03FF0]">
          <Check size={32} className="text-white" strokeWidth={2.5} />
        </div>
      </div>
      <h1 className="zv-title mt-6">You&apos;re all <em>set</em></h1>
      <p className="mt-2 text-[14px] leading-relaxed text-[#5F5A6E]">
        <span className="font-bold text-[#1D1A2B]">{companyName || 'Your company'}</span> is ready -
        your AI teams are coming online now.
      </p>

      <div className="mt-8 w-full space-y-2 text-left">
        {[
          'Workspace created',
          'Departments installed',
          'AI agents configured',
        ].map(item => (
          <div key={item} className="flex items-center gap-3 rounded-[12px] border-[1.5px] border-[#E7E2EF] bg-white px-4 py-3">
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
              ? 'w-6 bg-[#5B3DF5]'
              : i + 1 < current
              ? 'w-1.5 bg-[#5B3DF5]/30'
              : 'w-1.5 bg-[#E7E2EF]'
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
    title: 'Ground the org',
    em: 'in your business.',
    sub: 'Name, site, industry - so every agent writes and acts as your company, not a generic AI.',
  },
  {
    eyebrow: '02 · Departments',
    title: 'Staff the teams',
    em: 'you need first.',
    sub: 'Each department arrives with agents who already know their craft.',
  },
  {
    eyebrow: '03 · Integrations',
    title: 'Plug into tools',
    em: 'you already run.',
    sub: 'Drafts work without them. Publishing, CRM sync and ads need the real connections.',
  },
  {
    eyebrow: '04 · Your facts',
    title: 'Fill the gaps',
    em: 'your site left.',
    sub: 'Pricing, plans, who it is for - answered once, quoted correctly by every agent after.',
  },
  {
    eyebrow: '05 · Your brand',
    title: 'Check how',
    em: 'you will sound.',
    sub: 'Positioning, colours and voice read off your site. Fix anything that is off before your team starts writing.',
  },
  {
    eyebrow: '06 · Your playbook',
    title: 'Read what your',
    em: 'team works from.',
    sub: 'Product, audience, rivals, voice and content plan - written from your site, ready to correct.',
  },
  {
    eyebrow: '07 · Launch',
    title: 'Your AI org',
    em: 'is ready.',
    sub: 'Open the dashboard. Alex and your teams pick up from what you just told them.',
  },
] as const

const PANEL_TOOLS = [
  { label: 'Gmail', slug: 'gmail', color: '#EA4335' },
  { label: 'Slack', slug: 'slack', color: '#4A154B' },
  { label: 'LinkedIn', slug: 'linkedin', color: '#0A66C2' },
  { label: 'HubSpot', slug: 'hubspot', color: '#FF7A59' },
  { label: 'Stripe', slug: 'stripe', color: '#635BFF' },
] as const

/** What the founder has typed so far on step 1, so the side card can show it instead of bars. */
type PanelCompany = { name: string; website: string; industries: string[] }

function RightPanel({ step, company }: { step: number; company: PanelCompany }) {
  const copy = PANEL_COPY[Math.min(Math.max(step, 1), TOTAL_STEPS) - 1]

  return (
    <aside className="zv-auth-aside relative hidden flex-1 overflow-hidden lg:flex lg:flex-col">
      <span className="zv-auth-orb zv-auth-orb-1" aria-hidden="true" />
      <span className="zv-auth-orb zv-auth-orb-2" aria-hidden="true" />

      <div className="relative z-10 flex flex-1 flex-col justify-center px-12 pb-8 pt-12">
        <p key={`eye-${step}`} className="onboard-enter zv-pill self-start">
          <i /> {copy.eyebrow}
        </p>
        <h2
          key={`title-${step}`}
          className="onboard-enter zv-aside-title !text-[42px]"
          style={{ animationDelay: '60ms' }}
        >
          {copy.title}
          <br />
          <em>{copy.em}</em>
        </h2>
        <p
          key={`sub-${step}`}
          className="onboard-enter zv-aside-copy"
          style={{ animationDelay: '110ms' }}
        >
          {copy.sub}
        </p>

        <div key={`scene-${step}`} className="onboard-enter relative" style={{ animationDelay: '160ms' }}>
          {step === 1 && <SceneCompany company={company} />}
          {step === 2 && <SceneDepartments />}
          {step === 3 && <SceneIntegrations />}
          {step === 4 && <SceneFacts />}
          {step === 5 && <SceneBrand />}
          {step === 6 && <ScenePlaybook />}
          {step === TOTAL_STEPS && <SceneLaunch />}
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-2 px-12 pb-10">
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i + 1 === step
                ? 'w-8 bg-gradient-to-r from-[#5B3DF5] to-[#FF6A3D]'
                : i + 1 < step
                ? 'w-4 bg-[#5B3DF5]/40'
                : 'w-4 bg-[#1D1A2B]/10'
            }`}
          />
        ))}
      </div>
    </aside>
  )
}

function SceneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[18px] border border-[#E7E2EF] bg-white/85 p-5 shadow-[0_30px_70px_-40px_rgba(91,61,245,.55)]">
      {children}
    </div>
  )
}

/** "https://www.acme.com/about" -> "acme.com"; anything unparseable is shown as typed. */
function siteHost(raw: string): string {
  const value = raw.trim()
  if (!value) return ''
  try {
    return new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`).hostname.replace(/^www\./, '')
  } catch {
    return value
  }
}

function SceneCompany({ company }: { company: PanelCompany }) {
  // The card shows what the founder has typed, as they type it. Until a field is filled it
  // says what goes there, in the muted colour, so nothing on it ever reads as a loading bar.
  const rows = [
    { label: 'Name', value: company.name.trim(), hint: 'Your company name' },
    { label: 'Site', value: siteHost(company.website), hint: 'yourcompany.com' },
    { label: 'Market', value: company.industries.join(' · '), hint: 'Pick your industry' },
  ]
  const filled = rows.filter(r => r.value).length
  return (
    <SceneFrame>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-[#5B3DF5]">Profile</p>
          <p className="mt-1 truncate text-[18px] font-bold tracking-[-0.4px] text-[#1D1A2B]">
            {rows[0].value || 'Your company'}
          </p>
          <p className="mt-0.5 text-[12px] text-[#5F5A6E]">
            {filled === 0 ? 'Fill in the form and it appears here' : `${filled} of 3 details added`}
          </p>
        </div>
        <div className={`h-2.5 w-2.5 rounded-full ${filled === 3 ? 'onboard-pulse bg-[#12A150]' : 'bg-[#DDD4FB]'}`} />
      </div>
      <div className="mt-5 space-y-2">
        {rows.map((row, i) => (
          <div
            key={row.label}
            className="onboard-row flex items-center justify-between gap-4 rounded-[12px] border border-[#EFEAF8] bg-[#F7F4FC] px-3.5 py-3"
            style={{ animationDelay: `${200 + i * 90}ms` }}
          >
            <p className="shrink-0 text-[11px] font-semibold uppercase tracking-[1px] text-[#5F5A6E]">{row.label}</p>
            <p
              className={`min-w-0 truncate text-right text-[13.5px] ${row.value ? 'font-semibold text-[#1D1A2B]' : 'text-[#9A95A8]'}`}
              title={row.value || undefined}
            >
              {row.value || row.hint}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[11.5px] leading-relaxed text-[#5F5A6E]">
        Agents read this first - so copy, research and outreach stay on-brand for whatever you sell.
      </p>
    </SceneFrame>
  )
}

function SceneDepartments() {
  // Live / coming-soon comes from the roster, the one place it is decided.
  return (
    <SceneFrame>
      <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-[#5B3DF5]">Org spine</p>
      <div className="mt-4 space-y-2.5">
        {ALL_ROSTERS.map((team, i) => (
          <div
            key={team.dept}
            className={`onboard-row flex items-center gap-3 rounded-[12px] border px-3 py-2.5 ${
              team.live ? 'border-[#EFEAF8] bg-white' : 'border-dashed border-[#E7E2EF] bg-white/50'
            }`}
            style={{ animationDelay: `${140 + i * 90}ms` }}
          >
            <div className="flex shrink-0">
              {team.agents.slice(0, 3).map(a => (
                // eslint-disable-next-line @next/next/no-img-element -- fixed 28px decorative avatar
                <img
                  key={a.slug}
                  src={avatarUrl(a.slug)}
                  alt=""
                  width={28}
                  height={28}
                  className={`-mr-2 h-7 w-7 rounded-full border-2 border-white bg-[#F1EDFF] object-cover ${team.live ? '' : 'opacity-70 grayscale-[.5]'}`}
                />
              ))}
            </div>
            <div className="ml-2 min-w-0 flex-1">
              <p className="text-[13px] font-bold text-[#1D1A2B]">{team.dept}</p>
              <p className="truncate text-[11px] text-[#5F5A6E]">{team.agents.slice(0, 3).map(a => a.name).join(' · ')}</p>
            </div>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              team.live ? 'bg-[#E3F6EA] text-[#0B6B35]' : 'bg-[#F1EFF4] text-[#5F5A6E]'
            }`}>
              {team.live ? 'Ready' : 'Soon'}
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
      <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-[#5B3DF5]">Tool rail</p>
      <p className="mt-1 text-[13px] font-semibold text-[#1D1A2B]">Dock what you already use</p>
      <div className="mt-5 flex flex-wrap gap-2.5">
        {PANEL_TOOLS.map((tool, i) => (
          <div
            key={tool.slug}
            className="onboard-row flex items-center gap-2.5 rounded-[12px] border border-[#E7E2EF] bg-white py-1.5 pl-1.5 pr-3"
            style={{ animationDelay: `${120 + i * 60}ms` }}
          >
            <ConnectorIcon
              iconSlug={tool.slug}
              brandColor={tool.color}
              brandLabel={tool.label}
              className="!h-7 !w-7 !rounded-[8px] !p-1"
            />
            <span className="text-[12px] font-semibold text-[#1D1A2B]">{tool.label}</span>
          </div>
        ))}
      </div>
      <p className="mt-5 border-t border-[#EFEAF8] pt-3 text-[11.5px] text-[#5F5A6E]">
        Connect now or later - your team starts drafting either way.
      </p>
    </SceneFrame>
  )
}

function SceneFacts() {
  return (
    <SceneFrame>
      <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-[#5B3DF5]">Fact sheet</p>
      <div className="mt-4 space-y-2">
        {[
          { label: 'Product', value: 'Read from your site', ok: true },
          { label: 'Pricing', value: 'You tell us', ok: false },
          { label: 'Plans', value: 'From your pricing sheet', ok: true },
        ].map((row, i) => (
          <div
            key={row.label}
            className="onboard-row flex items-center gap-3 rounded-[12px] border border-[#EFEAF8] bg-white px-3 py-2.5"
            style={{ animationDelay: `${140 + i * 90}ms` }}
          >
            <span className={`h-2 w-2 rounded-full ${row.ok ? 'bg-[#12A150]' : 'bg-[#F5B83D]'}`} />
            <p className="w-20 text-[12px] font-bold text-[#1D1A2B]">{row.label}</p>
            <p className="text-[12px] text-[#5F5A6E]">{row.value}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[11.5px] leading-relaxed text-[#5F5A6E]">
        Replies to customers are only written from facts you or your site actually state.
      </p>
    </SceneFrame>
  )
}

function SceneBrand() {
  return (
    <SceneFrame>
      <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-[#5B3DF5]">Brand kit</p>
      <div className="mt-4 flex gap-2">
        {['#5B3DF5', '#FF6A3D', '#1D1A2B', '#F7F4FC'].map((hex, i) => (
          <div
            key={hex}
            className="onboard-row h-12 flex-1 rounded-[10px] border border-[#EFEAF8]"
            style={{ background: hex, animationDelay: `${120 + i * 70}ms` }}
          />
        ))}
      </div>
      <div className="mt-4 rounded-[12px] border border-[#EFEAF8] bg-[#F7F4FC] px-3 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-[1px] text-[#5F5A6E]">Voice</p>
        <p className="mt-1 text-[12.5px] text-[#1D1A2B]">Plain, specific, no buzzwords.</p>
      </div>
    </SceneFrame>
  )
}

function ScenePlaybook() {
  const docs = ['Product', 'Strategy', 'Rivals', 'Voice', 'Content plan']
  return (
    <SceneFrame>
      <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-[#5B3DF5]">Marketing playbook</p>
      <div className="mt-4 space-y-2">
        {docs.map((d, i) => (
          <div
            key={d}
            className="onboard-row flex items-center gap-3 rounded-[10px] border border-[#EFEAF8] bg-[#F7F4FC] px-3 py-2.5"
            style={{ animationDelay: `${120 + i * 70}ms` }}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#5B3DF5]">
              <Check size={11} className="text-white" strokeWidth={3} />
            </span>
            <span className="text-[12.5px] font-semibold text-[#1D1A2B]">{d}</span>
          </div>
        ))}
      </div>
    </SceneFrame>
  )
}

function SceneLaunch() {
  return (
    <SceneFrame>
      <div className="flex items-center gap-4">
        <div className="relative flex h-14 w-14 items-center justify-center rounded-[16px] bg-gradient-to-br from-[#5B3DF5] to-[#B03FF0]">
          <Check size={26} className="text-white" strokeWidth={2.75} />
          <span className="onboard-ring absolute inset-0 rounded-[16px] border border-[#5B3DF5]/50" />
        </div>
        <div>
          <p className="text-[16px] font-extrabold tracking-[-0.3px] text-[#1D1A2B]">Org is live</p>
          <p className="mt-0.5 text-[12px] text-[#5F5A6E]">Alex is online · teams standing by</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {['Chat', 'Work', 'Approvals'].map(label => (
          <div key={label} className="rounded-[12px] border border-[#EFEAF8] bg-[#F7F4FC] px-3 py-3 text-center">
            <p className="text-[12px] font-semibold text-[#1D1A2B]">{label}</p>
          </div>
        ))}
      </div>
    </SceneFrame>
  )
}
