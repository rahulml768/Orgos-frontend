'use client'

import { useState, useEffect, type ReactNode } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useRouter } from 'next/navigation'
import {
  Users, Headphones,
  ChevronRight, Check, Search, TrendingUp, Loader2,
  Megaphone, Wallet, Sparkles, MessageSquare, AlertCircle, type LucideIcon,
} from 'lucide-react'
import { armFirstTask, dropFirstTaskIfSiteDiffers, hasFirstTask, peekFirstCompany, peekFirstWebsite, clearFirstWebsite } from '@/lib/firstTask'
import { onboardingApi } from '@/lib/api/onboarding.api'
import { marketingFoundationApi, type MarketingFoundation } from '@/lib/api/marketing-foundation.api'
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
import { checkLinkedIn, checkXHandle, siteDomain } from '@/lib/onboarding/presence'
import { companyApi } from '@/lib/api/company.api'
import { integrationsApi } from '@/lib/api/integrations.api'
import { normalizeProvider } from '@/lib/integrations/providers'
import { useIntegrationConnect } from '@/hooks/useIntegrationConnect'
import { GoogleAnalyticsMark, SearchConsoleMark } from '@/components/brand/logos'
import { Favicon } from '@/components/ui/Favicon'
import { Dropdown } from '@/components/ui/Dropdown'
import { useAuthStore } from '@/stores/auth.store'
import { ROUTES } from '@/lib/constants'
// One definition of the portrait URL, version stamp included. Copying the `?v=` by hand
// is how a re-rendered portrait keeps serving the old picture from cache.
import { ALL_ROSTERS, avatarUrl } from '@/app/(marketing)/_components/agentRoster'
import { AuthLogo } from '@/components/auth/AuthShell'
import {
  clearOnboardingProgress,
  loadOnboardingProgress,
  resumeStep,
  saveOnboardingProgress,
} from '@/lib/onboarding/progress'
import type { DepartmentTemplate } from '@/types'

// Four short steps: the company (name, website, team size, where it posts), how the founder
// works today, which teams, and Google's data. Saving step 1 creates the company, and that is
// when Alex starts reading the site - so every later step says so, and is true. What he reads
// (facts, rivals, brand, the five playbook documents) is shown inside the app, not on a screen
// to wait through.
const TOTAL_STEPS = 4

const STEP_LABELS = ['Company', 'How you work', 'Your team', 'Connect Google']

/** How they heard of us - ours, for knowing what works. One tap. */
const HEARD_OPTIONS = [
  'Google search', 'ChatGPT or another AI', 'LinkedIn', 'X (Twitter)', 'Reddit', 'YouTube',
  'A friend or colleague', 'Product Hunt', 'Somewhere else',
]

/** What they use for marketing today - Alex plans around it. Any number of taps. */
const TOOL_OPTIONS = [
  'Nothing yet', 'HubSpot', 'Mailchimp', 'Canva', 'Buffer', 'Hootsuite', 'Semrush', 'Ahrefs',
  'Google Ads', 'Meta Ads', 'WordPress', 'Webflow', 'An agency', 'A freelancer',
]

/** Google's data, read by the team when it plans. Same provider ids as the integrations page. */
const GOOGLE_SOURCES = [
  {
    provider: 'google_analytics', name: 'Google Analytics',
    about: 'Your visitors, where they come from and which pages they read.',
    reads: ['Visitors', 'Sources', 'Top pages'],
  },
  {
    provider: 'google_search_console', name: 'Search Console',
    about: 'The Google searches that find you, your positions and clicks.',
    reads: ['Queries', 'Clicks', 'Positions'],
  },
] as const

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
  Icon: Sparkles, tile: 'bg-[#fdf3f9]', icon: 'text-[#c04fa8]', dot: 'bg-[#c04fa8]',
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
    linkedinUrl: '',
    xHandle: '',
    updatesEmail: '',
  })
  const [industries, setIndustries] = useState<string[]>([])

  // Step 2 - both optional
  const [heardAbout, setHeardAbout] = useState('')
  const [tools, setTools] = useState<string[]>([])

  // Step 4 - which Google sources are connected
  const [googleConnected, setGoogleConnected] = useState<Set<string>>(new Set())
  const google = useIntegrationConnect(googleConnected, setGoogleConnected)

  // Step 3
  const [templates, setTemplates] = useState<DepartmentTemplate[]>([])
  const [aiRecommended, setAiRecommended] = useState<Set<string>>(new Set())
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  // Which parts of Marketing to install (it comes in parts); core is always there.
  const [installedIds, setInstalledIds] = useState<string[]>([])
  const [templateSearch, setTemplateSearch] = useState('')
  const [loadingTemplates, setLoadingTemplates] = useState(false)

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
          setHeardAbout(saved.profile.heard_about ?? '')
          setTools(saved.profile.marketing_tools ?? [])
          setTemplates(saved.templates)
          setSelectedIds(saved.installedIds)
          setInstalledIds(saved.installedIds)
          // Teams already installed still land on the teams step: launching is one click there.
          setStep(Math.min(saved.step, TOTAL_STEPS))
        }
        if (!cancelled) setGuardReady(true)
      } catch (e) {
        if (!cancelled) setGuardError(e instanceof Error ? e.message : 'Could not load your saved setup. Please retry.')
      }
    })()
    return () => { cancelled = true }
  }, [isLoaded, isSignedIn, getToken, router, setActiveWorkspace, guardRetry])

  // Kept on every move past step 1, so a refresh or an OAuth round trip resumes here with
  // the same teams picked.
  useEffect(() => {
    if (step < 2 || !activeCompanyId) return
    saveOnboardingProgress({
      companyId: activeCompanyId, step, selectedIds, companyName: profile.companyName,
    })
  }, [step, selectedIds, activeCompanyId, profile.companyName])

  // Step 4 shows what is already connected - after an OAuth round trip, or a second visit.
  useEffect(() => {
    if (step !== 4) return
    let cancelled = false
    void (async () => {
      const token = await getToken()
      if (!token) return
      const rows = await integrationsApi.getIntegrations(token).catch(() => [])
      if (cancelled) return
      setGoogleConnected(new Set(rows.filter(r => r.status === 'connected').map(r => normalizeProvider(r.provider))))
    })()
    return () => { cancelled = true }
  }, [step, getToken])

  useEffect(() => {
    if (step !== 3) return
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
    const linkedin = checkLinkedIn(profile.linkedinUrl)
    if (linkedin.error) errs.linkedinUrl = linkedin.error
    const x = checkXHandle(profile.xHandle)
    if (x.error) errs.xHandle = x.error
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

  // Step 2: how they heard of us and what they use today; both optional, nothing picked means nothing sent.
  const handleWork = async () => {
    const picked = tools.filter((t, i, all) => all.findIndex(o => o.toLowerCase() === t.toLowerCase()) === i)
    if (!heardAbout && picked.length === 0) {
      setStep(3)
      return
    }
    setError('')
    setLoading(true)
    try {
      const token = await getToken()
      if (!token) throw new Error('Please sign in again to save your answers.')
      await companyApi.updateProfile(token, {
        ...(heardAbout ? { heard_about: heardAbout } : {}),
        ...(picked.length ? { marketing_tools: picked } : {}),
      })
      setTools(picked)
      setStep(3)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save your answers. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  /** Step 3: install the teams picked. Research for them starts now, while Google is connected. */
  const handleTeams = async () => {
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
      // Marketing installs whole: with twelve people there is nothing to choose between.
      const marketing = templates.find(t => selectedIds.includes(t.id) && t.name === 'Marketing' && t.modules?.length)
      await installSetupDepartments(token, selectedIds, templates, marketing ? (marketing.modules ?? []).map(m => m.key) : undefined)
      setInstalledIds(selectedIds)
      setStep(4)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not install your teams. Please retry.')
    } finally {
      setLoading(false)
    }
  }

  /** The last step: finish - one click, straight into the app. Connecting Google is optional. */
  const handleLaunch = async () => {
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

  const stepHandler = [handleStep1, handleWork, handleTeams, handleLaunch][step - 1] ?? handleLaunch
  // Named from the second step on: saving the first is what starts the reading.
  const reading = step > 1 ? siteDomain(profile.website) : ''

  if (!guardReady) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-[#FDF3EC] px-6">
        {guardError ? <>
          <p className="max-w-md text-center text-sm text-red-700">Could not load your setup. {guardError}</p>
          <button type="button" onClick={() => setGuardRetry(n => n + 1)} className="rounded-lg bg-[#c04fa8] px-4 py-2 text-sm font-semibold text-white">Retry setup</button>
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
          <span className="rounded-full border border-[#eadfcf] bg-[#fbeaf5] px-3 py-1 text-[11px] font-semibold text-[#c04fa8]">
            Step {step} of {TOTAL_STEPS} · {STEP_LABELS[step - 1]}
          </span>
        </div>

        {/* One narrow column in the middle; the teams step needs room for its cards. */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-8">
          <div className={`mx-auto flex min-h-full w-full flex-col justify-center py-8 ${step === 3 ? 'max-w-[760px]' : 'max-w-[560px]'}`}>

          {step === 1 && (
            <Step1
              profile={profile}
              updateProfile={updateProfile}
              errors={fieldErrors}
            />
          )}

          {step === 2 && (
            <StepWork
              reading={reading}
              heardAbout={heardAbout}
              setHeardAbout={setHeardAbout}
              tools={tools}
              setTools={setTools}
            />
          )}

          {step === 4 && (
            <StepGoogle
              reading={reading}
              connected={googleConnected}
              connecting={google.connecting}
              errors={google.errors}
              onConnect={provider => void google.connect(provider)}
            />
          )}

          {step === 3 && (
            <Step2
              reading={reading}
              templates={filteredTemplates}
              selectedIds={selectedIds}
              installedIds={installedIds}
              setSelectedIds={ids => { setSelectedIds(ids); if (ids.length > 0) setDeptError('') }}
              search={templateSearch}
              setSearch={setTemplateSearch}
              loading={loadingTemplates}
              aiRecommended={aiRecommended}
              deptError={deptError}
            />
          )}

          {/* Server/network failures only - missing fields are flagged on the field itself. */}
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-[10px] border-[1.5px] border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5">
              <AlertCircle size={14} className="mt-0.5 shrink-0 text-[#EF4444]" />
              <p className="text-[12.5px] font-medium text-[#B91C1C]">{error}</p>
            </div>
          )}

          {/* Right under the form, not at the bottom of the screen. */}
          <div className="mt-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            {step > 1 ? (
              <button
                type="button"
                disabled={loading}
                onClick={() => { setStep(s => s - 1); setError('') }}
                className="rounded-[10px] px-3 py-2 text-[13px] font-semibold text-[#5e584f] transition hover:bg-[#fbeaf5] hover:text-[#141414]"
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
            className="flex h-11 items-center gap-2 rounded-[10px] bg-[#c04fa8] px-5 text-[13.5px] font-bold text-white transition hover:bg-[#9c3489] disabled:opacity-60"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            {loading
              ? (step === TOTAL_STEPS ? 'Launching…' : step === 3 ? 'Setting up your team…' : 'Saving…')
              : step === TOTAL_STEPS
              ? (googleConnected.size > 0 ? 'Launch my team' : 'Skip for now and launch')
              : 'Continue'}
            {!loading && <ChevronRight size={15} />}
          </button>
          </div>
          </div>
        </div>
      </div>

      {/* ── RIGHT ── */}
      <RightPanel step={step} company={{
        name: profile.companyName,
        website: profile.website,
        size: profile.companySize,
        linkedin: checkLinkedIn(profile.linkedinUrl).error ? '' : profile.linkedinUrl.trim(),
        x: checkXHandle(profile.xHandle).error ? '' : checkXHandle(profile.xHandle).value,
      }} />
    </div>
  )
}

// ─── Shared step header ───────────────────────────────────────────────────────

function StepHeader({ title, subtitle, reading }: { title: string; subtitle: string; reading?: string }) {
  return (
    <div className="mb-6">
      {reading && <ReadingChip domain={reading} />}
      <h1 className="zv-title">{title}</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-[#5e584f]">{subtitle}</p>
    </div>
  )
}

// "Alex is reading agentra.live while you answer" - true from step 2: saving step 1 started it.
function ReadingChip({ domain }: { domain: string }) {
  return (
    <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#eadfcf] bg-white px-3 py-1.5 text-[12.5px] text-[#5e584f]">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#12A150]" aria-hidden="true" />
      Alex is reading
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#ebe3d6] bg-[#f7f2ea] px-1.5 py-0.5 font-semibold text-[#141414]">
        <Favicon key={domain} domain={domain} size={14} />
        {domain}
      </span>
      while you answer
    </p>
  )
}

const fieldLabel = 'mb-2 block text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]'

// ─── Step 2: How you work today ───────────────────────────────────────────────

function StepWork({ reading, heardAbout, setHeardAbout, tools, setTools }: {
  reading: string
  heardAbout: string
  setHeardAbout: (v: string) => void
  tools: string[]
  setTools: (v: string[]) => void
}) {
  // "Nothing yet" stands alone: picking it clears the rest, picking another clears it.
  const pickTools = (next: string[]) => {
    const added = next.find(t => !tools.includes(t))
    setTools(added === 'Nothing yet' ? ['Nothing yet'] : next.filter(t => t !== 'Nothing yet'))
  }
  return (
    <div className="w-full">
      <StepHeader
        reading={reading}
        title="How you work today"
        subtitle="Both optional. Alex plans around what you already use."
      />
      <div className="space-y-5">
        <div>
          <span className={fieldLabel}>How did you hear about us?</span>
          <Dropdown label="How did you hear about us?" options={HEARD_OPTIONS}
            value={heardAbout ? [heardAbout] : []} onChange={v => setHeardAbout(v[0] ?? '')} />
        </div>
        <div>
          <span className={fieldLabel}>What do you use for marketing today?</span>
          <Dropdown label="What do you use for marketing today?" options={TOOL_OPTIONS} multiple allowCustom
            placeholder="Pick any, or add your own" value={tools} onChange={pickTools} />
        </div>
      </div>
    </div>
  )
}

// ─── Step 4: Connect Google ───────────────────────────────────────────────────

function StepGoogle({ reading, connected, connecting, errors, onConnect }: {
  reading: string
  connected: Set<string>
  connecting: string | null
  errors: Record<string, string>
  onConnect: (provider: string) => void
}) {
  return (
    <div className="w-full">
      <StepHeader
        reading={reading}
        title="Just one last thing"
        subtitle="Connect Google, so the team plans from your real traffic and searches, not guesses. It only reads reports. You can also do this later from Integrations."
      />
      <div className="max-w-[640px] space-y-3">
        {GOOGLE_SOURCES.map(source => {
          const isOn = connected.has(source.provider)
          const busy = connecting === source.provider
          return (
            <div key={source.provider} className="rounded-[16px] border border-[#ebe3d6] bg-white p-4 shadow-[0_10px_24px_-20px_rgba(29,26,43,.25)]">
              <div className="flex items-start gap-3.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] border border-[#ebe3d6] bg-[#fffcf8]">
                  {source.provider === 'google_analytics' ? <GoogleAnalyticsMark size={22} /> : <SearchConsoleMark size={24} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-bold text-[#141414]">{source.name}</p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#5e584f]">{source.about}</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {source.reads.map(r => (
                      <span key={r} className="rounded-md bg-[#f7f2ea] px-2 py-0.5 text-[11px] font-medium text-[#5e584f]">{r}</span>
                    ))}
                  </div>
                </div>
                {isOn ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[10px] bg-[#E3F6EA] px-3 py-2 text-[12.5px] font-semibold text-[#0B6B35]">
                    <Check size={14} strokeWidth={2.6} aria-hidden="true" /> Connected
                  </span>
                ) : (
                  <button type="button" disabled={!!connecting} onClick={() => onConnect(source.provider)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-[10px] bg-[#c04fa8] px-3.5 py-2 text-[12.5px] font-bold text-white transition hover:bg-[#9c3489] disabled:opacity-60">
                    {busy ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : null}
                    Connect <ChevronRight size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
              {errors[source.provider] && (
                <p className="mt-3 text-[12px] font-medium text-[#B91C1C]" role="alert">{errors[source.provider]}</p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Step 1: Company Info ─────────────────────────────────────────────────────

interface Step1Props {
  profile: CompanyProfileFormValues
  updateProfile: <K extends keyof CompanyProfileFormValues>(key: K, value: CompanyProfileFormValues[K]) => void
  errors: ProfileFieldErrors
}

/** Name, website and team size - nothing else. The rest is read from the site, and shown
 *  inside the app for the founder to check. */
function Step1({ profile, updateProfile, errors }: Step1Props) {
  return (
    <div className="w-full">
      <StepHeader
        title="Tell us about your company"
        subtitle="Name and website are all we need - Alex reads the rest from your site. You will see what he found inside the app, and can change any of it."
      />
      <CompanyProfileFields
        section="essentials"
        values={profile}
        onChange={updateProfile}
        errors={errors}
        markRequired
      />
    </div>
  )
}

// ─── Step 2: Select Departments ───────────────────────────────────────────────

interface Step2Props {
  reading: string
  templates: DepartmentTemplate[]
  selectedIds: string[]
  installedIds: string[]
  setSelectedIds: (ids: string[]) => void
  search: string
  setSearch: (v: string) => void
  loading: boolean
  aiRecommended: Set<string>
  deptError: string
}

function Step2({
  reading, templates, selectedIds, installedIds, setSelectedIds, search, setSearch, loading, aiRecommended, deptError,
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
    <div className="w-full">
      <StepHeader
        reading={reading}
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
          className="h-11 w-full rounded-[10px] border-[1.5px] border-[#ebe3d6] bg-white pl-10 pr-4 text-[13.5px] text-[#141414] outline-none transition placeholder:text-[#A1A1AA] focus:border-[#c04fa8] focus:shadow-[0_0_0_3px_rgba(192,79,168,.14)]"
        />
      </div>

      {selectedIds.length > 0 && (
        <div className="mt-3 flex items-center gap-2 rounded-[10px] border-[1.5px] border-[#c04fa8]/10 bg-[#f7f2ea] px-3.5 py-2.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#c04fa8]">
            <Check size={11} className="text-white" strokeWidth={3} />
          </span>
          <span className="text-[13px] font-semibold text-[#141414]">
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
            <Loader2 size={22} className="animate-spin text-[#141414]" />
          </div>
        ) : templates.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-[#A1A1AA]">No departments match that search.</p>
        ) : (
          templates.map(t => {
            const selected = selectedIds.includes(t.id)
            const recommended = hasRecommended && isRecommended(t)
            const everyone = t.department_template_employees ?? []
            // Only the people an install actually brings; the template also holds ones it does not.
            // One person per name: the template has a row per ROLE, and one person can hold several
            // (Parker runs campaigns, Meta ads and Google ads) - counted by role, 12 people read as 17.
            const employees = (t.install_roles ? everyone.filter(e => t.install_roles!.includes(e.role)) : everyone)
              .filter((e, i, all) => all.findIndex(o => o.name === e.name) === i)
            const integrations = t.department_template_integrations ?? []
            const { tile, icon, dot } = deptStyle(t.name)

            return (
              <div key={t.id}>
              <button
                type="button"
                onClick={() => toggle(t.id)}
                className={`group flex w-full flex-col rounded-[14px] border-[1.5px] text-left transition-all ${
                  selected
                    ? 'border-[#c04fa8] bg-white shadow-[0_0_0_3px_rgba(192,79,168,.12)]'
                    : 'border-[#ebe3d6] bg-white hover:border-[#edd5c2]'
                }`}
              >
                <div className="flex items-start gap-3.5 p-4">
                  <DeptTile name={t.name} />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[14.5px] font-bold tracking-[-0.2px] text-[#141414]">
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
                    <p className="mt-1 text-[13px] leading-relaxed text-[#5e584f]">{t.description}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {employees.length > 0 && (
                        <span className="rounded-[6px] bg-[#fbeaf5] px-2 py-1 text-[11px] font-semibold text-[#52525B]">
                          {employees.length} AI agent{employees.length > 1 ? 's' : ''}
                        </span>
                      )}
                      {integrations.length > 0 && (
                        <span className="rounded-[6px] bg-[#fbeaf5] px-2 py-1 text-[11px] font-semibold text-[#52525B]">
                          {integrations.length} integration{integrations.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  <span className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition ${
                    selected
                      ? 'border-[#c04fa8] bg-[#c04fa8]'
                      : 'border-[#D4D4D8] group-hover:border-[#c04fa8]'
                  }`}>
                    {selected && <Check size={12} className="text-white" strokeWidth={3} />}
                  </span>
                </div>

                {selected && (employees.length > 0 || integrations.length > 0) && (
                  <div className="border-t border-[#ebe3d6] px-4 py-3">
                    {employees.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {employees.map((emp, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#ebe3d6] bg-white px-2 py-1 text-[11px] font-medium text-[#52525B]"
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
                            className="inline-flex items-center rounded-full bg-[#fbeaf5] px-2 py-1 text-[11px] font-medium text-[#52525B]"
                          >
                            {providerLabel(intg.provider)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </button>
              </div>
            )
          })
        )}
      </div>

      {/* The catalog is deliberately small - anything else is built on demand. */}
      {!loading && (
        <div className="mt-3.5 flex items-start gap-3 rounded-[14px] border-[1.5px] border-dashed border-[#ebe3d6] bg-[#f7f2ea] px-4 py-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#fdf3f9]">
            <MessageSquare size={16} className="text-[#c04fa8]" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-[#141414]">Need a team that isn&apos;t here?</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#5e584f]">
              Just ask Alex - &ldquo;add a legal team&rdquo; or &ldquo;I need a product designer&rdquo; - and
              he builds the department and its agents around how you actually work.
            </p>
          </div>
        </div>
      )}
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
              ? 'w-6 bg-[#c04fa8]'
              : i + 1 < current
              ? 'w-1.5 bg-[#c04fa8]/30'
              : 'w-1.5 bg-[#ebe3d6]'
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
    sub: 'Name and site - Alex reads the rest from your website.',
  },
  {
    eyebrow: '02 · How you work',
    title: 'Start from',
    em: 'what you have.',
    sub: 'The tools you already use are part of the plan, not replaced by it.',
  },
  {
    eyebrow: '03 · Your team',
    title: 'Staff the teams',
    em: 'you need first.',
    sub: 'Each department arrives with agents who already know their craft.',
  },
  {
    eyebrow: '04 · Connect Google',
    title: 'Plan from',
    em: 'real numbers.',
    sub: 'Traffic and searches from your own Google account, read when the team plans.',
  },
] as const

/** What the founder has typed so far on step 1, so the side card can show it instead of bars. */
type PanelCompany = { name: string; website: string; size: string; linkedin: string; x: string }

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
          className="onboard-enter zv-aside-title !text-[36px]"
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
          {(step === 1 || step === 2) && <SceneCompany company={company} />}
          {step === 3 && <SceneDepartments />}
          {step === 4 && <ScenePlaybook />}
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-2 px-12 pb-10">
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i + 1 === step
                ? 'w-8 bg-gradient-to-r from-[#c04fa8] to-[#e58bc6]'
                : i + 1 < step
                ? 'w-4 bg-[#c04fa8]/40'
                : 'w-4 bg-[#141414]/10'
            }`}
          />
        ))}
      </div>
    </aside>
  )
}

function SceneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[18px] border border-[#ebe3d6] bg-white/85 p-5 shadow-[0_30px_70px_-40px_rgba(192,79,168,.55)]">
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
    { label: 'Team', value: company.size.trim(), hint: 'Your team size' },
    {
      label: 'Posts on',
      value: [company.linkedin && 'LinkedIn', company.x && `X @${company.x}`].filter(Boolean).join(' · '),
      hint: 'LinkedIn, X (optional)',
    },
  ]
  const filled = rows.slice(0, 3).filter(r => r.value).length
  return (
    <SceneFrame>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-[#c04fa8]">Profile</p>
          <p className="mt-1 truncate text-[18px] font-bold tracking-[-0.4px] text-[#141414]">
            {rows[0].value || 'Your company'}
          </p>
          <p className="mt-0.5 text-[12px] text-[#5e584f]">
            {filled === 0 ? 'Fill in the form and it appears here' : `${filled} of 3 details added`}
          </p>
        </div>
        <div className={`h-2.5 w-2.5 rounded-full ${filled === 3 ? 'onboard-pulse bg-[#12A150]' : 'bg-[#eadfcf]'}`} />
      </div>
      <div className="mt-5 space-y-2">
        {rows.map((row, i) => (
          <div
            key={row.label}
            className="onboard-row flex items-center justify-between gap-4 rounded-[12px] border border-[#ebe3d6] bg-[#f7f2ea] px-3.5 py-3"
            style={{ animationDelay: `${200 + i * 90}ms` }}
          >
            <p className="shrink-0 text-[11px] font-semibold uppercase tracking-[1px] text-[#5e584f]">{row.label}</p>
            <p
              className={`min-w-0 truncate text-right text-[13.5px] ${row.value ? 'font-semibold text-[#141414]' : 'text-[#9c958a]'}`}
              title={row.value || undefined}
            >
              {row.value || row.hint}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[11.5px] leading-relaxed text-[#5e584f]">
        Agents read this first - so copy, research and outreach stay on-brand for whatever you sell.
      </p>
    </SceneFrame>
  )
}

const PLAYBOOK_DOCUMENTS: [string, string][] = [
  ['product_information', 'Product information'],
  ['marketing_strategy', 'Marketing strategy'],
  ['competitor_analysis', 'Competitor analysis'],
  ['brand_voice', 'Brand voice'],
  ['content_strategy', 'Content plan'],
]

/**
 * The five playbook documents as they are written. They start when the team is installed (step 3),
 * so by the time someone reaches Google they are usually half done; this shows each one arriving
 * and says plainly when the whole playbook is ready. With no Marketing team there is no playbook,
 * and the card for what Google gives the team stands in.
 */
function ScenePlaybook() {
  const { getToken } = useAuthToken()
  const [data, setData] = useState<MarketingFoundation | null>(null)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const tick = async () => {
      try {
        const token = await getToken()
        if (!token || !alive) return
        const result = await marketingFoundationApi.get(token)
        if (!alive) return
        setData(result)
        setChecked(true)
        const status = result.setup?.status
        if (status !== 'ready' && status !== 'failed') timer = setTimeout(tick, 4000)
      } catch {
        if (alive) { setChecked(true); timer = setTimeout(tick, 8000) }
      }
    }
    void tick()
    return () => { alive = false; if (timer) clearTimeout(timer) }
  }, [getToken])

  const status = data?.setup?.status
  if (checked && !data?.setup && (data?.documents.length ?? 0) === 0) return <SceneGoogle />

  const saved = new Set((data?.documents ?? []).map(d => d.document_key))
  const ready = status === 'ready' || saved.size >= PLAYBOOK_DOCUMENTS.length
  const failed = status === 'failed' && !ready
  const current = ready ? null : PLAYBOOK_DOCUMENTS.find(([key]) => !saved.has(key))?.[0]
  return (
    <SceneFrame>
      <div className="flex items-center justify-between gap-3" data-testid="playbook-scene">
        <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-[#5B3DF5]">Your marketing playbook</p>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
          ready ? 'bg-[#E3F6EA] text-[#0B6B35]' : failed ? 'bg-[#FEF2F2] text-[#B91C1C]' : 'bg-[#F1EDFF] text-[#4527D6]'
        }`}>
          {ready ? 'Ready' : failed ? 'Paused' : 'Writing'}
        </span>
      </div>
      <p className="mt-1 text-[15px] font-bold tracking-[-0.3px] text-[#1D1A2B]">
        {ready ? 'Your playbook is ready' : failed ? 'We will pick this up again for you' : 'Writing your playbook from your site'}
      </p>
      <div className="mt-4 space-y-2">
        {PLAYBOOK_DOCUMENTS.map(([key, label], i) => {
          const done = saved.has(key)
          const now = key === current && !failed
          return (
            <div key={key} className="onboard-row flex items-center gap-3 rounded-[12px] border border-[#EFEAF8] bg-white px-3 py-2.5"
              style={{ animationDelay: `${140 + i * 70}ms` }}>
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                done ? 'bg-[#E3F6EA] text-[#0B6B35]' : 'bg-[#F1EDFF] text-[#5B3DF5]'
              }`}>
                {done ? <Check size={13} /> : now ? <Loader2 size={13} className="animate-spin" /> : <span className="h-1.5 w-1.5 rounded-full bg-[#CFC8E8]" />}
              </span>
              <p className={`text-[13px] ${done ? 'font-bold text-[#1D1A2B]' : 'font-medium text-[#5F5A6E]'}`}>{label}</p>
              <span className="ml-auto text-[11px] text-[#9A95A8]">{done ? 'Ready' : now ? 'Writing…' : 'Waiting'}</span>
            </div>
          )
        })}
      </div>
      <p className="mt-4 text-[11.5px] leading-relaxed text-[#5F5A6E]">
        {ready
          ? 'Every writer on your team works from these. You can read and edit them any time after launch.'
          : 'This runs while you finish setup - you do not need to wait here.'}
      </p>
    </SceneFrame>
  )
}

/** What each Google source gives the team - the same reports the step's cards name. */
function SceneGoogle() {
  return (
    <SceneFrame>
      <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-[#c04fa8]">What the team reads</p>
      <div className="mt-4 space-y-2.5">
        {GOOGLE_SOURCES.map((source, i) => (
          <div key={source.provider} className="onboard-row flex items-center gap-3 rounded-[12px] border border-[#ebe3d6] bg-white px-3 py-2.5"
            style={{ animationDelay: `${140 + i * 90}ms` }}>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-[#fffcf8]">
              {source.provider === 'google_analytics' ? <GoogleAnalyticsMark size={17} /> : <SearchConsoleMark size={19} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold text-[#141414]">{source.name}</p>
              <p className="truncate text-[11px] text-[#5e584f]">{source.reads.join(' · ')}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[11.5px] leading-relaxed text-[#5e584f]">
        Without them the plan is built from your site alone. Connect them now or later - nothing else changes.
      </p>
    </SceneFrame>
  )
}

function SceneDepartments() {
  // Live / coming-soon comes from the roster, the one place it is decided.
  return (
    <SceneFrame>
      <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-[#c04fa8]">Org spine</p>
      <div className="mt-4 space-y-2.5">
        {ALL_ROSTERS.map((team, i) => (
          <div
            key={team.dept}
            className={`onboard-row flex items-center gap-3 rounded-[12px] border px-3 py-2.5 ${
              team.live ? 'border-[#ebe3d6] bg-white' : 'border-dashed border-[#ebe3d6] bg-white/50'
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
                  className={`-mr-2 h-7 w-7 rounded-full border-2 border-white bg-[#fbeaf5] object-cover ${team.live ? '' : 'opacity-70 grayscale-[.5]'}`}
                />
              ))}
            </div>
            <div className="ml-2 min-w-0 flex-1">
              <p className="text-[13px] font-bold text-[#141414]">{team.dept}</p>
              <p className="truncate text-[11px] text-[#5e584f]">{team.agents.slice(0, 3).map(a => a.name).join(' · ')}</p>
            </div>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              team.live ? 'bg-[#E3F6EA] text-[#0B6B35]' : 'bg-[#F1EFF4] text-[#5e584f]'
            }`}>
              {team.live ? 'Ready' : 'Soon'}
            </span>
          </div>
        ))}
      </div>
    </SceneFrame>
  )
}
