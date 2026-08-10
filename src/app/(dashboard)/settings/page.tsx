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
}

function apiErrorMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: { message?: string } } })?.response?.data
  if (data?.message) return data.message
  return fallback
}

export default function SettingsPage() {
  const { accessToken } = useAuthToken()
  const { activeWorkspace, setActiveWorkspace } = useAuthStore()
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!values.companyName.trim()) {
      setError('Company name is required.')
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
      <div className="border-b border-gray-100 bg-white px-4 py-4 sm:px-6 lg:px-8 lg:py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100">
            <Settings size={18} className="text-gray-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Settings</h1>
            <p className="mt-0.5 text-sm text-gray-500">
              Update your company profile - AI teams use this for research, content, and strategy
            </p>
          </div>
        </div>
      </div>

      {/* Full width, matching Dashboard and Hiring. This was max-w-2xl (672px), which on a
          normal monitor left the page as a narrow column in a sea of grey while every other
          dashboard page ran wide - it read as an unfinished screen rather than a deliberate
          form. Capped rather than truly 100%: at 2560px an unbounded form stretches its
          inputs across the whole display, which is worse than too narrow. */}
      <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Above the company form on purpose: this is about YOU, and it is the one setting
            without which a whole channel silently does nothing. It saves on its own, so a
            half-filled company form never blocks linking a phone. */}
        <div className="mb-6">
          <ReachAlexCard />
        </div>

        {/* What Alex sends without asking, and the switch to stop it. Above the company
            form for the same reason as the phone number: it is about the founder's own
            control, and it is the one page that answers "what goes out without me?". */}
        <div className="mb-6">
          <PlaybooksCard />
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Loader2 size={16} className="animate-spin" />
            Loading profile…
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            <CompanyProfileFields values={values} onChange={onChange} />

            {error && <p className="text-sm text-red-500">{error}</p>}

            {saved && (
              <div className="flex items-center gap-2 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">
                <Check size={16} />
                Profile saved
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

        {/* The Agent guardrails form lived here and was removed from the UI on request:
            eight numeric limits and two toggles that no user had touched, on a page whose
            job is the company profile. Every field still exists and is still enforced -
            DEFAULT_GUARDRAILS in guardrail_service.py holds the values, and
            PATCH /company/guardrails still sets them - so nothing changed about behaviour,
            only about what a founder is asked to reason about on first sign-up. Restore this
            block from git history if the settings ever need a power-user section. */}
      </div>
    </div>
  )
}
