'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { LinkedInMark, XMark } from '@/components/brand/logos'
import { checkLinkedIn, checkXHandle } from '@/lib/onboarding/presence'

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

// Split into base + state ring: Tailwind resolves conflicting utilities by stylesheet
// order, not attribute order, so an error border must REPLACE the default one rather
// than be appended after it.
const inputBase =
  'h-11 w-full rounded-[10px] border-[1.5px] bg-white px-3.5 text-[13.5px] text-[#0D0D0D] outline-none transition placeholder:text-[#A1A1AA]'
const textareaBase =
  'w-full resize-none rounded-[10px] border-[1.5px] bg-white px-3.5 py-3 text-[13.5px] leading-relaxed text-[#0D0D0D] outline-none transition placeholder:text-[#A1A1AA]'

const ringOk =
  'border-[#E8E8EC] focus:border-[#0D0D0D] focus:shadow-[0_0_0_3px_rgba(13,13,13,.06)]'
const ringError =
  'border-[#EF4444] focus:border-[#EF4444] focus:shadow-[0_0_0_3px_rgba(239,68,68,.10)]'

export const inputClass = `${inputBase} ${ringOk}`
export const textareaClass = `${textareaBase} ${ringOk}`

const fieldInput = (hasError?: boolean) => `${inputBase} ${hasError ? ringError : ringOk}`
const fieldTextarea = (hasError?: boolean) => `${textareaBase} ${hasError ? ringError : ringOk}`

const labelClass = 'text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]'
const hintClass = 'text-[11px] text-[#A1A1AA]'

/** Red asterisk shown on fields the user must fill before continuing. */
function Required() {
  return <span className="ml-0.5 text-[#EF4444]">*</span>
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-[11.5px] font-medium text-[#EF4444]">{message}</p>
}

/** Which fields a screen requires - keys map to CompanyProfileFormValues. */
export type ProfileFieldErrors = Partial<Record<keyof CompanyProfileFormValues | 'industry', string>>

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
  /** IANA zone. Decides when everything scheduled arrives - see the Alex tab. */
  timezone: string
  /** Optional: the company's LinkedIn page and X handle, as typed. */
  linkedinUrl: string
  xHandle: string
  /** Where updates are mailed; empty means the owner's login email. */
  updatesEmail: string
}

interface CompanyProfileFieldsProps {
  values: CompanyProfileFormValues
  onChange: <K extends keyof CompanyProfileFormValues>(key: K, value: CompanyProfileFormValues[K]) => void
  showName?: boolean
  industries?: string[]
  onToggleIndustry?: (id: string) => void
  industryOptions?: { id: string; label: string; icon: ReactNode; color: string }[]
  /** Per-field messages - a present key paints that field red. */
  errors?: ProfileFieldErrors
  /** Marks name/website/industry with a * (onboarding requires them; settings doesn't). */
  markRequired?: boolean
  /**
   * Which group of fields to render. Omit for all of them.
   *
   * Onboarding wants the whole form in one pass - somebody setting up answers everything
   * once and leaves. Settings wants it split, because the same ten fields on one scrolling
   * page is a wall nobody edits: the founder came to change one thing and has to find it
   * among nine they do not care about today.
   *
   * A prop rather than three components, so the fields keep one definition. Two copies of
   * "Target markets" is two places for the hint text, the placeholder and the payload key
   * to drift, and the drift shows up as a field that silently stops saving.
   *
   * Onboarding uses the two narrower groups. `essentials` is what only the founder can say
   * and the site cannot: name, website, size, industry. `extras` is optional context the site
   * may not state (what the company does, markets, goals). Audience, competitors and notes are
   * not asked at all there: the site is read for them, and whatever it does not say comes back
   * as a question - or an upload - in the facts step.
   */
  section?: 'identity' | 'market' | 'knowledge' | 'essentials' | 'extras'
}

/** The notes box grows with what is written in it, so nothing hides behind a scrollbar. */
function KnowledgeField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight + 2, Math.round(window.innerHeight * 0.7))}px`
  }, [value])
  return (
    <div className="space-y-2">
      <label className={labelClass}>Company documents &amp; notes</label>
      <p className={hintClass}>
        What your AI team reads about the business before it works. Facts pulled from your website
        land here too - fix anything out of date, such as an offer that has ended.
      </p>
      <textarea
        ref={ref}
        rows={14}
        placeholder="Paste pitch deck notes, product docs, brand guidelines, or any context your AI teams should know…"
        value={value}
        onChange={e => onChange(e.target.value)}
        className={`${textareaClass} min-h-[320px] overflow-y-auto`}
      />
      <p className={`${hintClass} text-right`}>{value.length.toLocaleString()} characters</p>
    </div>
  )
}


export function CompanyProfileFields({
  values,
  onChange,
  showName = true,
  industries,
  onToggleIndustry,
  industryOptions,
  errors,
  markRequired = false,
  section,
}: CompanyProfileFieldsProps) {
  const err = (key: keyof ProfileFieldErrors) => errors?.[key]
  const show = (which: 'identity' | 'market' | 'knowledge') => !section || section === which
  const showEssentials = show('identity') || section === 'essentials'
  const showAbout = show('identity') || section === 'extras'
  const showMarketsAndGoals = show('market') || section === 'extras'

  return (
    <div className="space-y-6">
      {showEssentials && showName && (
        <div className="space-y-2">
          <label className={labelClass}>
            Company name{markRequired && <Required />}
          </label>
          <input
            type="text"
            placeholder="Acme Inc."
            value={values.companyName}
            onChange={e => onChange('companyName', e.target.value)}
            aria-invalid={err('companyName') ? 'true' : 'false'}
            className={fieldInput(!!err('companyName'))}
          />
          <FieldError message={err('companyName')} />
        </div>
      )}

      {showEssentials && (
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label className={labelClass}>
            Website{markRequired && <Required />}
          </label>
          <input
            type="url"
            placeholder="https://acme.com"
            value={values.website}
            onChange={e => onChange('website', e.target.value)}
            aria-invalid={err('website') ? 'true' : 'false'}
            className={fieldInput(!!err('website'))}
          />
          <FieldError message={err('website')} />
        </div>
        <div className="space-y-2">
          <label className={labelClass}>Team size</label>
          <input
            type="text"
            placeholder="e.g. 11-50"
            value={values.companySize}
            onChange={e => onChange('companySize', e.target.value)}
            className={fieldInput(!!err('companySize'))}
          />
          <FieldError message={err('companySize')} />
        </div>
      </div>
      )}

      {showEssentials && (
      <div className="space-y-2">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="company-linkedin" className={labelClass}>LinkedIn page</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"><LinkedInMark size={16} /></span>
              <input
                id="company-linkedin"
                type="text"
                inputMode="url"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="linkedin.com/company/acme"
                value={values.linkedinUrl}
                onChange={e => onChange('linkedinUrl', e.target.value)}
                aria-invalid={err('linkedinUrl') ? 'true' : 'false'}
                className={`${fieldInput(!!err('linkedinUrl'))} pl-10`}
              />
            </div>
            <FieldError message={err('linkedinUrl')} />
          </div>
          <div className="space-y-2">
            <label htmlFor="company-x" className={labelClass}>X account</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0D0D0D]"><XMark size={14} /></span>
              <input
                id="company-x"
                type="text"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="@acme"
                value={values.xHandle}
                onChange={e => onChange('xHandle', e.target.value)}
                aria-invalid={err('xHandle') ? 'true' : 'false'}
                className={`${fieldInput(!!err('xHandle'))} pl-10`}
              />
            </div>
            <FieldError message={err('xHandle')} />
          </div>
        </div>
        <p className={hintClass}>Optional. Alex keeps these on file, so the team knows where you already post.</p>
      </div>
      )}

      {showAbout && (
      <div className="space-y-2">
        <label className={labelClass}>What does your company do?</label>
        <textarea
          rows={3}
          placeholder="Brief description of your product, service, and target customers…"
          value={values.about}
          onChange={e => onChange('about', e.target.value)}
          aria-invalid={err('about') ? 'true' : 'false'}
          className={fieldTextarea(!!err('about'))}
        />
        <FieldError message={err('about')} />
      </div>
      )}

      {showEssentials && industryOptions && onToggleIndustry && industries && (
        <div className="space-y-3">
          <label className={labelClass}>
            Industry{markRequired && <Required />}
          </label>
          <div
            className={`zv-industry-grid grid grid-cols-2 gap-2.5 ${
              err('industry') ? 'rounded-[12px] p-2 ring-[1.5px] ring-[#EF4444]/45' : ''
            }`}
          >
            {industryOptions.map(ind => {
              const selected = industries.includes(ind.id)
              return (
                <button
                  key={ind.id}
                  type="button"
                  onClick={() => onToggleIndustry(ind.id)}
                  className={`flex items-center gap-2.5 rounded-[10px] border-[1.5px] px-3 py-2.5 text-left transition ${
                    selected
                      ? 'border-[#0D0D0D] bg-[#FAFAFA] shadow-[0_0_0_3px_rgba(13,13,13,.05)]'
                      : 'border-[#E8E8EC] bg-white hover:border-[#C4C4CC] hover:bg-[#FCFCFD]'
                  }`}
                >
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] ${ind.color}`}>
                    {ind.icon}
                  </span>
                  <span className={`text-[13px] font-semibold ${selected ? 'text-[#0D0D0D]' : 'text-[#52525B]'}`}>
                    {ind.label}
                  </span>
                </button>
              )
            })}
          </div>
          <FieldError message={err('industry')} />
        </div>
      )}

      {showMarketsAndGoals && (
      <div className="grid gap-4 sm:grid-cols-2">
        {show('market') && (
        <div className="space-y-2">
          <label className={labelClass}>Target audience</label>
          <input
            type="text"
            placeholder="CTOs, SMB founders, e-commerce brands…"
            value={values.targetAudience}
            onChange={e => onChange('targetAudience', e.target.value)}
            className={inputClass}
          />
          <p className={hintClass}>Comma-separated</p>
        </div>
        )}
        <div className="space-y-2">
          <label className={labelClass}>Target markets</label>
          <input
            type="text"
            placeholder="US, India, Europe…"
            value={values.targetMarkets}
            onChange={e => onChange('targetMarkets', e.target.value)}
            className={inputClass}
          />
          <p className={hintClass}>Comma-separated</p>
        </div>
      </div>
      )}

      {show('market') && (
      <div className="space-y-2">
        <label className={labelClass}>Competitors</label>
        <input
          type="text"
          placeholder="HubSpot, Salesforce, Notion…"
          value={values.competitors}
          onChange={e => onChange('competitors', e.target.value)}
          className={inputClass}
        />
        <p className={hintClass}>Comma-separated - helps AI teams research your market</p>
      </div>
      )}

      {showMarketsAndGoals && (
      <div className="space-y-2">
        <label className={labelClass}>Business goals</label>
        <input
          type="text"
          placeholder="Lead generation, brand awareness, SEO growth…"
          value={values.goals}
          onChange={e => onChange('goals', e.target.value)}
          className={inputClass}
        />
        <p className={hintClass}>Comma-separated</p>
      </div>
      )}

      {show('knowledge') && <KnowledgeField value={values.knowledge} onChange={v => onChange('knowledge', v)} />}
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
    timezone: values.timezone.trim() || undefined,
    updates_email: values.updatesEmail.trim(),          // sent even when empty: empty goes back to the login email
    // Sent even when empty: an empty value clears what was saved before.
    linkedin_url: checkLinkedIn(values.linkedinUrl).value,
    x_handle: checkXHandle(values.xHandle).value,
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
    timezone?: string
    updates_email?: string | null
    linkedin_url?: string | null
    x_handle?: string | null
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
    timezone: profile.timezone ?? '',
    updatesEmail: profile.updates_email ?? '',
    linkedinUrl: profile.linkedin_url ?? '',
    xHandle: profile.x_handle ? `@${profile.x_handle}` : '',
  }
}
