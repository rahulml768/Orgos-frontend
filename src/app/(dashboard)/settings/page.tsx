'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { companyApi } from '@/lib/api/company.api'
import {
  CompanyProfileFields,
  profileFromApi,
  profileToPayload,
  type CompanyProfileFormValues,
} from '@/components/features/company/CompanyProfileFields'
import { Settings, Loader2, Check } from 'lucide-react'
import { scrollPage } from '@/components/layout/responsive'
import { ReachAlexCard } from '@/components/features/alex/ReachAlexCard'
import { McpConnectorCard } from '@/components/features/alex/McpConnectorCard'
import { PlaybooksCard } from '@/components/features/alex/PlaybooksCard'
import { AutoPostCard } from '@/components/features/alex/AutoPostCard'
import { TimezoneField } from '@/components/features/company/TimezoneField'
import { UpdatesEmailField } from '@/components/features/company/UpdatesEmailField'
import { AccountSettings } from '@/components/features/settings/AccountSettings'
import { LogoCard } from '@/components/features/company/LogoCard'

const EMPTY: CompanyProfileFormValues = {
  companyName: '',
  website: '',
  about: '',
  companySize: '',
  competitors: '',
  targetAudience: '',
  targetMarkets: '',
  goals: '',
  knowledge: '',
  timezone: '',
  linkedinUrl: '',
  xHandle: '',
  updatesEmail: '',
}

/**
 * Four tabs rather than one scrolling page.
 *
 * Everything here used to sit on one column: a phone number, the unprompted-mail switches,
 * and ten company fields. A founder arriving to change one thing had to scroll past nine
 * they were not thinking about, and the page read as a form to be completed rather than a
 * place to adjust something - which is how a settings screen stops being visited.
 *
 * Grouped by WHOSE question each field answers, not by which table it lives in:
 *   Company / Market / Knowledge  - facts the agents read when they work
 *   Alex                          - what reaches the founder, and when
 */
const TABS = [
  { id: 'account', label: 'Account' },
  { id: 'company', label: 'Company' },
  { id: 'market', label: 'Market' },
  { id: 'knowledge', label: 'Knowledge' },
  { id: 'alex', label: 'Alex' },
] as const

type TabId = (typeof TABS)[number]['id']

// useSearchParams() must sit inside a Suspense boundary during static export.
export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsPageInner />
    </Suspense>
  )
}

function apiErrorMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: { message?: string } } })?.response?.data
  if (data?.message) return data.message
  return fallback
}

function SettingsPageInner() {
  const { accessToken } = useAuthToken()
  const { activeWorkspace, setActiveWorkspace } = useAuthStore()
  const searchParams = useSearchParams()
  const router = useRouter()
  const requested = searchParams.get('tab') as TabId | null
  const tab: TabId = TABS.some(t => t.id === requested) ? (requested as TabId) : 'company'
  const setTab = (id: TabId) => {
    const next = new URLSearchParams(searchParams.toString())
    next.set('tab', id)
    router.replace(`/settings?${next.toString()}`, { scroll: false })
  }
  const [values, setValues] = useState<CompanyProfileFormValues>(EMPTY)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (!accessToken) {
      setLoading(true)
      return
    }

    let cancelled = false

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const profile = await companyApi.getProfile(accessToken)
        if (cancelled) return
        setValues(profileFromApi(profile))
      } catch (e) {
        if (!cancelled) {
          setError(apiErrorMessage(e, 'Could not load company profile.'))
        }
      }
      if (!cancelled) setLoading(false)
    }

    void load()
    return () => { cancelled = true }
  }, [accessToken])

  const onChange = <K extends keyof CompanyProfileFormValues>(key: K, value: CompanyProfileFormValues[K]) => {
    setValues(prev => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  // One save for the whole profile, from whichever tab is open. The alternative - a save
  // per tab - looks tidier and loses edits: a founder who changes the timezone, switches to
  // Market, and saves there would silently discard the timezone, because the payload is
  // built from one state object either way.
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!values.companyName.trim()) {
      setError('Company name is required.')
      setTab('company')
      return
    }
    if (!accessToken) {
      setError('Not signed in - please refresh the page.')
      return
    }
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      const payload = profileToPayload(values)
      const updated = await companyApi.updateProfile(accessToken, payload)
      setValues(profileFromApi(updated))
      if (activeWorkspace) {
        setActiveWorkspace({ ...activeWorkspace, name: updated.name })
      }
      setSaved(true)
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not save changes. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={scrollPage}>
      <div className="border-b border-[var(--orgos-border)] bg-[var(--orgos-surface)] px-4 pt-4 sm:px-6 lg:px-8 lg:pt-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--orgos-accent-soft)]">
            <Settings size={18} className="text-[var(--orgos-accent)]" />
          </div>
          <div>
            <h1 className="font-heading text-[26px] leading-tight text-[var(--orgos-text)]">
              {tab === 'account' ? 'Profile settings' : 'Settings'}
            </h1>
            <p className="mt-0.5 text-sm text-[var(--orgos-text-secondary)]">
              {tab === 'account'
                ? 'Your account, and how you appear in the workspace'
                : 'What your AI team knows, and what reaches you'}
            </p>
          </div>
        </div>

        <div className="mt-4 flex gap-6 overflow-x-auto">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`shrink-0 border-b-2 pb-3 text-sm font-medium transition ${
                tab === id
                  ? 'border-[var(--orgos-accent)] text-[var(--orgos-text)]'
                  : 'border-transparent text-[var(--orgos-text-muted)] hover:text-[var(--orgos-text)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {tab === 'account' && <AccountSettings />}

        {tab !== 'account' && loading && (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Loader2 size={16} className="animate-spin" />
            Loading profile…
          </div>
        )}

        {tab === 'company' && <div className="mb-6"><LogoCard /></div>}

        {tab !== 'account' && !loading && (
          <form onSubmit={handleSave} className="space-y-6">
            {tab === 'company' && (
              <CompanyProfileFields values={values} onChange={onChange} section="identity" />
            )}
            {tab === 'market' && (
              <CompanyProfileFields values={values} onChange={onChange} section="market" />
            )}
            {tab === 'knowledge' && (
              <CompanyProfileFields values={values} onChange={onChange} section="knowledge" />
            )}

            {tab === 'alex' && (
              <div className="space-y-6">
                {/* These save themselves, so they sit above the timezone rather than
                    inside the form's save button - linking a phone must never wait on a
                    company field somebody has half-edited on another tab. */}
                <ReachAlexCard />
                <McpConnectorCard />
                <PlaybooksCard />
                <AutoPostCard />
                <TimezoneField
                  value={values.timezone}
                  onChange={zone => onChange('timezone', zone)}
                />
                <UpdatesEmailField
                  value={values.updatesEmail}
                  onChange={address => onChange('updatesEmail', address)}
                />
              </div>
            )}

            {error && <p className="text-sm text-red-500">{error}</p>}

            {saved && (
              <div className="flex items-center gap-2 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">
                <Check size={16} />
                Saved
              </div>
            )}

            <button
              type="submit"
              disabled={saving || !accessToken}
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gray-900 px-6 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Saving…
                </>
              ) : (
                'Save changes'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
