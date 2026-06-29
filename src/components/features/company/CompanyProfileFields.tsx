'use client'

import type { ReactNode } from 'react'

/** Comma- or newline-separated text → trimmed string array */
export function parseTagInput(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map(s => s.trim())
    .filter(Boolean)
}

/** String array → comma-separated display text */
export function formatTagInput(tags: string[] | undefined): string {
  return (tags ?? []).join(', ')
}

export const inputClass =
  'h-11 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-200'

export const textareaClass =
  'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-200'

export interface CompanyProfileFormValues {
  companyName: string
  website: string
  about: string
  companySize: string
  competitors: string
  targetAudience: string
  targetMarkets: string
  goals: string
  knowledge: string
}

interface CompanyProfileFieldsProps {
  values: CompanyProfileFormValues
  onChange: <K extends keyof CompanyProfileFormValues>(key: K, value: CompanyProfileFormValues[K]) => void
  showName?: boolean
  industries?: string[]
  onToggleIndustry?: (id: string) => void
  industryOptions?: { id: string; label: string; icon: ReactNode; color: string }[]
}

export function CompanyProfileFields({
  values,
  onChange,
  showName = true,
  industries,
  onToggleIndustry,
  industryOptions,
}: CompanyProfileFieldsProps) {
  return (
    <div className="space-y-6">
      {showName && (
        <div className="space-y-2">
          <label className="text-xs font-semibold text-gray-700">Company name</label>
          <input
            type="text"
            placeholder="Acme Inc."
            value={values.companyName}
            onChange={e => onChange('companyName', e.target.value)}
            className={inputClass}
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="text-xs font-semibold text-gray-700">Website</label>
          <input
            type="url"
            placeholder="https://acme.com"
            value={values.website}
            onChange={e => onChange('website', e.target.value)}
            className={inputClass}
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold text-gray-700">Team size</label>
          <input
            type="text"
            placeholder="e.g. 11–50"
            value={values.companySize}
            onChange={e => onChange('companySize', e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-gray-700">What does your company do?</label>
        <textarea
          rows={3}
          placeholder="Brief description of your product, service, and target customers…"
          value={values.about}
          onChange={e => onChange('about', e.target.value)}
          className={textareaClass}
        />
      </div>

      {industryOptions && onToggleIndustry && industries && (
        <div className="space-y-3">
          <label className="text-xs font-semibold text-gray-700">Industry</label>
          <div className="grid grid-cols-2 gap-2.5">
            {industryOptions.map(ind => {
              const selected = industries.includes(ind.id)
              return (
                <button
                  key={ind.id}
                  type="button"
                  onClick={() => onToggleIndustry(ind.id)}
                  className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                    selected
                      ? 'border-gray-400 bg-gray-50/80 ring-1 ring-gray-100'
                      : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${ind.color}`}>
                    {ind.icon}
                  </span>
                  <span className={`text-sm font-medium ${selected ? 'text-gray-900' : 'text-gray-700'}`}>
                    {ind.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="text-xs font-semibold text-gray-700">Target audience</label>
          <input
            type="text"
            placeholder="CTOs, SMB founders, e-commerce brands…"
            value={values.targetAudience}
            onChange={e => onChange('targetAudience', e.target.value)}
            className={inputClass}
          />
          <p className="text-[11px] text-gray-400">Comma-separated</p>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold text-gray-700">Target markets</label>
          <input
            type="text"
            placeholder="US, India, Europe…"
            value={values.targetMarkets}
            onChange={e => onChange('targetMarkets', e.target.value)}
            className={inputClass}
          />
          <p className="text-[11px] text-gray-400">Comma-separated</p>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-gray-700">Competitors</label>
        <input
          type="text"
          placeholder="HubSpot, Salesforce, Notion…"
          value={values.competitors}
          onChange={e => onChange('competitors', e.target.value)}
          className={inputClass}
        />
        <p className="text-[11px] text-gray-400">Comma-separated — helps AI teams research your market</p>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-gray-700">Business goals</label>
        <input
          type="text"
          placeholder="Lead generation, brand awareness, SEO growth…"
          value={values.goals}
          onChange={e => onChange('goals', e.target.value)}
          className={inputClass}
        />
        <p className="text-[11px] text-gray-400">Comma-separated</p>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-gray-700">
          Company documents & notes
        </label>
        <textarea
          rows={5}
          placeholder="Paste pitch deck notes, product docs, brand guidelines, or any context your AI teams should know…"
          value={values.knowledge}
          onChange={e => onChange('knowledge', e.target.value)}
          className={textareaClass}
        />
      </div>
    </div>
  )
}

export function profileToPayload(values: CompanyProfileFormValues, industries?: string[]) {
  return {
    name: values.companyName.trim(),
    website: values.website.trim() || undefined,
    industry: industries?.length ? industries.join(', ') : undefined,
    description: values.about.trim() || undefined,
    company_size: values.companySize.trim() || undefined,
    knowledge: values.knowledge.trim() || undefined,
    target_audience: parseTagInput(values.targetAudience),
    target_markets: parseTagInput(values.targetMarkets),
    competitors: parseTagInput(values.competitors),
    goals: parseTagInput(values.goals),
  }
}

export function profileFromApi(
  profile: {
    name?: string
    website?: string
    industry?: string
    description?: string
    company_size?: string
    knowledge?: string
    target_audience?: string[]
    target_markets?: string[]
    competitors?: string[]
    goals?: string[]
  },
): CompanyProfileFormValues {
  return {
    companyName: profile.name ?? '',
    website: profile.website ?? '',
    about: profile.description ?? '',
    companySize: profile.company_size ?? '',
    competitors: formatTagInput(profile.competitors),
    targetAudience: formatTagInput(profile.target_audience),
    targetMarkets: formatTagInput(profile.target_markets),
    goals: formatTagInput(profile.goals),
    knowledge: profile.knowledge ?? '',
  }
}
