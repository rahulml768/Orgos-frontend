'use client'

import { useEffect, useState } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { companyApi, type CompanyGuardrails } from '@/lib/api/company.api'
import {
  CompanyProfileFields,
  profileFromApi,
  profileToPayload,
  type CompanyProfileFormValues,
} from '@/components/features/company/CompanyProfileFields'
import { Settings, Loader2, Check, Shield } from 'lucide-react'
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
  const [guardrails, setGuardrails] = useState<CompanyGuardrails>({})
  const [guardrailsSaving, setGuardrailsSaving] = useState(false)
  const [guardrailsSaved, setGuardrailsSaved] = useState(false)
  const [guardrailsError, setGuardrailsError] = useState('')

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
        const [profile, rails] = await Promise.all([
          companyApi.getProfile(accessToken),
          companyApi.getGuardrails(accessToken),
        ])
        if (cancelled) return
        setValues(profileFromApi(profile))
        setGuardrails(rails)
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

  const handleSaveGuardrails = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!accessToken) {
      setGuardrailsError('Not signed in - please refresh the page.')
      return
    }
    setGuardrailsSaving(true)
    setGuardrailsError('')
    setGuardrailsSaved(false)
    try {
      const updated = await companyApi.updateGuardrails(accessToken, guardrails)
      setGuardrails(updated)
      setGuardrailsSaved(true)
    } catch (e) {
      setGuardrailsError(apiErrorMessage(e, 'Could not save guardrails.'))
    } finally {
      setGuardrailsSaving(false)
    }
  }

  const numField = (
    label: string,
    key: Exclude<keyof CompanyGuardrails, 'monitoring_enabled' | 'ats_strict'>,
    hint?: string,
  ) => (
    <label className="block">
      <span className="text-sm font-medium text-gray-700">{label}</span>
      {hint && <span className="mt-0.5 block text-xs text-gray-500">{hint}</span>}
      <input
        type="number"
        min={0}
        value={guardrails[key] ?? ''}
        onChange={e => {
          const v = e.target.value
          setGuardrails(prev => ({
            ...prev,
            [key]: v === '' ? null : Number(v),
          }))
          setGuardrailsSaved(false)
        }}
        className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-400"
      />
    </label>
  )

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

      <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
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

        {!loading && (
          <form onSubmit={handleSaveGuardrails} className="mt-10 space-y-6 border-t border-gray-200 pt-10">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50">
                <Shield size={16} className="text-amber-700" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Agent guardrails</h2>
                <p className="text-sm text-gray-500">
                  Limits on workflow runtime, spend, and failures - enforced automatically
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {numField('Max workflow runtime (minutes)', 'max_workflow_runtime_minutes', 'Default 180')}
              {numField('Max step failures per run', 'max_workflow_step_failures', 'Default 3')}
              {numField('Max single paid spend (₹)', 'max_paid_spend_inr')}
              {numField('Max daily paid spend (₹)', 'max_daily_paid_spend_inr')}
              {numField('Max daily agent failures', 'max_daily_agent_failures', 'Default 25')}
              {numField('Stale approval alert (hours)', 'alert_stale_approval_hours', 'Default 48')}
            </div>

            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={guardrails.monitoring_enabled !== false}
                onChange={e => {
                  setGuardrails(prev => ({ ...prev, monitoring_enabled: e.target.checked }))
                  setGuardrailsSaved(false)
                }}
                className="h-4 w-4 rounded border-gray-300"
              />
              <span className="text-sm text-gray-700">
                Background monitoring (24/7 heartbeat checks runtime & stale approvals)
              </span>
            </label>

            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 space-y-3">
              <p className="text-sm font-semibold text-gray-900">Hiring ATS skills gate</p>
              <p className="text-xs text-gray-500">
                Strict = every must-have required. Turn off and set a minimum % (e.g. 80) for a
                more flexible company.
              </p>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={guardrails.ats_strict !== false}
                  onChange={e => {
                    setGuardrails(prev => ({
                      ...prev,
                      ats_strict: e.target.checked,
                      ats_minimum_must_match: e.target.checked
                        ? 100
                        : (prev.ats_minimum_must_match ?? 80),
                    }))
                    setGuardrailsSaved(false)
                  }}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <span className="text-sm text-gray-700">Strict ATS (all must-haves required)</span>
              </label>
              {guardrails.ats_strict === false && (
                <label className="block text-sm text-gray-700">
                  Minimum must-have match (%)
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={guardrails.ats_minimum_must_match ?? 80}
                    onChange={e => {
                      const n = Number(e.target.value)
                      setGuardrails(prev => ({
                        ...prev,
                        ats_minimum_must_match: Number.isFinite(n) ? n : 80,
                      }))
                      setGuardrailsSaved(false)
                    }}
                    className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
                  />
                </label>
              )}
            </div>

            {guardrailsError && <p className="text-sm text-red-500">{guardrailsError}</p>}
            {guardrailsSaved && (
              <div className="flex items-center gap-2 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">
                <Check size={16} />
                Guardrails saved
              </div>
            )}

            <button
              type="submit"
              disabled={guardrailsSaving || !accessToken}
              className="flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-6 text-sm font-semibold text-gray-900 transition hover:bg-gray-50 disabled:opacity-60"
            >
              {guardrailsSaving ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Saving guardrails…
                </>
              ) : (
                'Save guardrails'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
