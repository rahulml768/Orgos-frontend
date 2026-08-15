'use client'

import { useEffect, useState } from 'react'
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
import { PlaybooksCard } from '@/components/features/alex/PlaybooksCard'
import { TimezoneField } from '@/components/features/company/TimezoneField'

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
  { id: 'company', label: 'Company' },
  { id: 'market', label: 'Market' },
  { id: 'knowledge', label: 'Knowledge' },
  { id: 'alex', label: 'Alex' },
] as const

type TabId = (typeof TABS)[number]['id']

function apiErrorMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: { message?: string } } })?.response?.data
  if (data?.message) return data.message
  return fallback
}

export default function SettingsPage() {
  const { accessToken } = useAuthToken()
  const { activeWorkspace, setActiveWorkspace } = useAuthStore()
  const [tab, setTab] = useState<TabId>('company')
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
    <div className={`${scrollPage} bg-gray-50/40`}>
      <div className="border-b border-gray-100 bg-white px-4 pt-4 sm:px-6 lg:px-8 lg:pt-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100">
            <Settings size={18} className="text-gray-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Settings</h1>
            <p className="mt-0.5 text-sm text-gray-500">
              What your AI team knows, and what reaches you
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
                  ? 'border-gray-900 text-gray-900'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Loader2 size={16} className="animate-spin" />
            Loading profile…
          </div>
        ) : (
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
                {/* These two save themselves, so they sit above the timezone rather than
                    inside the form's save button - linking a phone must never wait on a
                    company field somebody has half-edited on another tab. */}
                <ReachAlexCard />
                <PlaybooksCard />
                <TimezoneField
                  value={values.timezone}
                  onChange={zone => onChange('timezone', zone)}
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
