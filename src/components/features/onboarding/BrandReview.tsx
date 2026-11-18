'use client'

/**
 * Onboarding step: the brand signup set from the site, shown so the founder can say
 * "looks right" or fix it.
 *
 * Strategy, colours and voice are all decided without asking anyone - read off the site -
 * and every writer and the designer follow them on every piece of work. A miscategorised
 * company used to find out from its first week of copy. Edits here are written into the
 * same records the agents read, and the backend keeps them through later re-reads.
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AlertCircle, Check, ImageUp, Loader2, Pencil, Plus, X } from 'lucide-react'

import { useAuthToken } from '@/hooks/useAuthToken'
import {
  apiErrorMessage,
  onboardingApi,
  type BrandColor,
  type BrandReview as BrandReviewData,
  type BrandReviewChanges,
  type BrandVoiceRule,
  type BrandVoiceSample,
} from '@/lib/api/onboarding.api'
import { inputClass, textareaClass } from '@/components/features/company/CompanyProfileFields'

const HEX = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

interface Draft {
  category: string
  positioning: string
  primary_message: string
  audience: string
  colors: BrandColor[]
  voice: BrandVoiceRule[]
}

function toDraft(b: BrandReviewData): Draft {
  return {
    category: b.strategy.category,
    positioning: b.strategy.positioning,
    primary_message: b.strategy.primary_message,
    audience: b.strategy.audience.join(', '),
    colors: b.visuals.colors.map(c => ({ ...c })),
    voice: b.voice.map(v => ({ ...v })),
  }
}

/** Only what actually changed - an untouched palette is not re-sent as a founder edit. */
export function diffDraft(b: BrandReviewData, d: Draft): BrandReviewChanges {
  const changes: BrandReviewChanges = {}
  const strategy: NonNullable<BrandReviewChanges['strategy']> = {}
  if (b.has.strategy) {
    for (const key of ['category', 'positioning', 'primary_message'] as const) {
      if (d[key].trim() !== b.strategy[key]) strategy[key] = d[key].trim()
    }
    const audience = d.audience.split(',').map(a => a.trim()).filter(Boolean)
    if (audience.join('|') !== b.strategy.audience.join('|')) strategy.audience = audience
  }
  if (Object.keys(strategy).length) changes.strategy = strategy
  const colors = d.colors.filter(c => c.hex.trim())
  if (JSON.stringify(colors) !== JSON.stringify(b.visuals.colors)) changes.colors = colors
  const voice = d.voice.filter(v => v.dimension.trim() && v.guideline.trim())
  if (b.has.voice && JSON.stringify(voice) !== JSON.stringify(b.voice)) changes.voice = voice
  return changes
}

export function BrandReview() {
  const { getToken } = useAuthToken()
  const [brand, setBrand] = useState<BrandReviewData | null>(null)
  const [logo, setLogo] = useState<string | null>(null)
  // Bumped after an upload: the logo URL does not change, the picture behind it does.
  const [logoVersion, setLogoVersion] = useState(0)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const logoInput = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const read = async () => {
      try {
        const token = await getToken()
        if (!token || !alive) return
        const data = await onboardingApi.getBrand(token)
        if (!alive) return
        setBrand(data)
        // Strategy is what the screen is about; keep polling until it has landed.
        if (!data.has.strategy) timer = setTimeout(read, 6000)
      } catch (e) {
        if (alive) setError(apiErrorMessage(e, 'Could not load your brand.'))
      }
    }
    void read()
    return () => { alive = false; if (timer) clearTimeout(timer) }
  }, [getToken])

  const logoUrl = brand?.visuals.logo_url
  useEffect(() => {
    if (!logoUrl) return
    let url: string | null = null
    let alive = true
    void (async () => {
      const token = await getToken()
      if (!token) return
      url = await onboardingApi.brandLogo(token)
      if (alive) setLogo(url)
      else if (url) URL.revokeObjectURL(url)
    })()
    return () => { alive = false; if (url) URL.revokeObjectURL(url) }
  }, [logoUrl, logoVersion, getToken])

  const uploadLogo = async (file: File | undefined) => {
    if (!file || uploadingLogo) return
    setUploadingLogo(true)
    setError('')
    try {
      const token = await getToken()
      if (!token) return
      const { logo_persisted: persisted, ...next } = await onboardingApi.uploadLogo(token, file)
      if (persisted === false) {
        // Not something a founder can act on - the storage bucket is missing on the server.
        console.warn('Logo saved to disk only; it will reset on the next deploy until the brand-assets bucket exists.')
      }
      setBrand(next)
      setLogoVersion(v => v + 1)
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not upload that logo. Try again.'))
    } finally {
      setUploadingLogo(false)
      if (logoInput.current) logoInput.current.value = ''
    }
  }

  const submit = useCallback(async (changes: BrandReviewChanges) => {
    setSaving(true)
    setError('')
    try {
      const token = await getToken()
      if (!token) return
      setBrand(await onboardingApi.reviewBrand(token, changes))
      setEditing(false)
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not save that. Try again.'))
    } finally {
      setSaving(false)
    }
  }, [getToken])

  const startEdit = () => {
    if (!brand) return
    setDraft(toDraft(brand))
    setEditing(true)
    setError('')
  }

  const saveEdit = () => {
    if (!brand || !draft) return
    const bad = draft.colors.find(c => c.hex.trim() && !HEX.test(c.hex.trim()))
    if (bad) {
      setError(`"${bad.hex}" is not a colour - use a hex code like #4F46E5.`)
      return
    }
    void submit({ ...diffDraft(brand, draft), confirm: brand.has.strategy })
  }

  const ready = !!brand?.has.strategy

  return (
    <div className="max-w-[1100px]" data-testid="brand-review">
      <div className="mb-6">
        <h1 className="zv-title">Does this sound like <em>you</em>?</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[#5F5A6E]">
          We set your positioning, colours and voice from your website. Every post, email and
          image your team makes follows this - so fix anything that is off.
        </p>
      </div>

      {!brand && !error && (
        <div className="flex items-center gap-2 text-[13px] text-[#5F5A6E]">
          <Loader2 size={14} className="animate-spin" /> Loading your brand…
        </div>
      )}

      {brand && !ready && (
        <div className="mb-4 flex items-center gap-2 rounded-[12px] border-[1.5px] border-[#E7E2EF] bg-white px-4 py-3" data-testid="brand-working">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#5B3DF5]" />
          <p className="text-[13px] font-semibold text-[#1D1A2B]">
            Still working out your positioning from your site…
          </p>
        </div>
      )}

      {brand?.confirmed && !editing && (
        <div className="mb-4 flex items-center gap-2 rounded-[12px] border-[1.5px] border-[#CDEBD8] bg-[#F1FAF4] px-4 py-3" data-testid="brand-confirmed">
          <Check size={15} className="text-[#0B6B35]" />
          <p className="text-[13px] font-semibold text-[#0B6B35]">Confirmed - your team follows this</p>
        </div>
      )}

      {brand && !editing && (
        <>
          <Card title="Look">
            <div className="flex items-center gap-4">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- object URL from an authed fetch
                <img src={logo} alt="Your logo" className="h-12 max-w-[120px] rounded-md object-contain" />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-md bg-[#F1EFF4] text-[10px] text-[#9CA3AF]">
                  No logo
                </div>
              )}
              <div className="flex shrink-0 flex-col items-start gap-1">
                <button
                  type="button"
                  onClick={() => logoInput.current?.click()}
                  disabled={uploadingLogo}
                  className="flex items-center gap-1 text-[11.5px] font-semibold text-[#5B3DF5] disabled:opacity-50"
                >
                  {uploadingLogo ? <Loader2 size={12} className="animate-spin" /> : <ImageUp size={12} />}
                  {logo ? 'Change logo' : 'Upload logo'}
                </button>
                {brand.visuals.logo_source === 'founder' && (
                  <span className="text-[11px] text-[#9CA3AF]" data-testid="logo-founder">Uploaded by you</span>
                )}
                <input
                  ref={logoInput}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  data-testid="logo-input"
                  onChange={e => void uploadLogo(e.target.files?.[0])}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {brand.visuals.colors.length === 0 && (
                  <p className="text-[12.5px] text-[#9CA3AF]">No colours read yet</p>
                )}
                {brand.visuals.colors.map((c, i) => (
                  <div key={`${c.hex}-${i}`} className="flex items-center gap-1.5 rounded-full border border-[#E7E2EF] bg-white py-1 pl-1 pr-2.5">
                    <span className="h-5 w-5 rounded-full border border-black/10" style={{ background: c.hex }} />
                    <span className="text-[11.5px] font-semibold text-[#1D1A2B]">{c.hex}</span>
                    {c.use && <span className="text-[11px] text-[#9CA3AF]">{c.use}</span>}
                  </div>
                ))}
              </div>
            </div>
            {brand.visuals.typography.length > 0 && (
              <p className="mt-3 text-[12.5px] text-[#5F5A6E]">Type: {brand.visuals.typography.join(', ')}</p>
            )}
          </Card>

          {ready && (
            <Card title="Positioning">
              <Field label="Category" value={brand.strategy.category} />
              {brand.strategy.category_is_not.length > 0 && (
                <p className="-mt-1 mb-3 text-[12px] text-[#9CA3AF]">Not: {brand.strategy.category_is_not.join(' · ')}</p>
              )}
              <Field label="Positioning" value={brand.strategy.positioning} />
              <Field label="Main message" value={brand.strategy.primary_message} quote />
              {brand.strategy.audience.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9CA3AF]">Who it is for</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {brand.strategy.audience.map(a => (
                      <span key={a} className="rounded-full bg-[#F1EDFF] px-2.5 py-0.5 text-[12px] font-semibold text-[#5B3DF5]">{a}</span>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}

          <Card title="Voice">
            {brand.has.voice && (
              <VoicePick brand={brand} getToken={getToken} onChange={setBrand} onError={setError} />
            )}
            {brand.voice.length === 0 ? (
              <p className="text-[12.5px] text-[#9CA3AF]">
                Your voice guide is written when Marketing is set up.
              </p>
            ) : (
              <div className="space-y-3">
                {brand.voice.map((v, i) => (
                  <div key={`${v.dimension}-${i}`}>
                    <p className="text-[13px] font-semibold text-[#1D1A2B]">
                      <span className="capitalize">{v.dimension}</span>: <span className="font-normal">{v.guideline}</span>
                    </p>
                    {(v.say || v.never) && (
                      <p className="mt-0.5 text-[12px] text-[#5F5A6E]">
                        {v.say && <>Say: <span className="text-[#0B6B35]">{v.say}</span></>}
                        {v.say && v.never && ' · '}
                        {v.never && <>Never: <span className="text-[#B91C1C]">{v.never}</span></>}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {error && <ErrorLine message={error} />}

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => void submit({ confirm: true })}
              disabled={!ready || saving}
              className="flex h-10 items-center gap-2 rounded-[10px] bg-[#1D1A2B] px-4 text-[13px] font-bold text-white transition hover:bg-black disabled:opacity-40"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              {brand.confirmed ? 'Confirmed' : 'Looks right'}
            </button>
            <button
              type="button"
              onClick={startEdit}
              disabled={saving}
              className="flex h-10 items-center gap-2 rounded-[10px] border-[1.5px] border-[#E7E2EF] bg-white px-4 text-[13px] font-semibold text-[#1D1A2B] transition hover:border-[#5B3DF5]"
            >
              <Pencil size={13} /> Edit
            </button>
          </div>
        </>
      )}

      {brand && editing && draft && (
        <BrandEditor
          brand={brand}
          draft={draft}
          setDraft={setDraft}
          saving={saving}
          error={error}
          onCancel={() => { setEditing(false); setError('') }}
          onSave={saveEdit}
        />
      )}

      {!brand && error && <ErrorLine message={error} />}
    </div>
  )
}

// Optional: one line in three voices; the pick becomes the guide's first rule and the rest is rewritten around it.
function VoicePick({ brand, getToken, onChange, onError }: {
  brand: BrandReviewData
  getToken: () => Promise<string | null>
  onChange: (b: BrandReviewData) => void
  onError: (message: string) => void
}) {
  const [busy, setBusy] = useState<'samples' | string | null>(null)
  const [picked, setPicked] = useState(false)
  const samples = brand.voice_samples ?? []
  const pick = brand.voice_pick ?? null

  // The rules are rewritten in the background after a pick; read them again once that has had time.
  useEffect(() => {
    if (!picked) return
    const timer = setTimeout(async () => {
      try {
        const token = await getToken()
        if (token) onChange(await onboardingApi.getBrand(token))
      } catch { /* the next visit shows them */ }
    }, 30000)
    return () => clearTimeout(timer)
  }, [picked, getToken, onChange])

  const run = async (key: string, call: (token: string) => Promise<BrandReviewData>, fallback: string) => {
    if (busy) return
    setBusy(key)
    onError('')
    try {
      const token = await getToken()
      if (!token) return
      onChange(await call(token))
      return true
    } catch (e) {
      onError(apiErrorMessage(e, fallback))
    } finally {
      setBusy(null)
    }
  }

  const choose = async (sample: BrandVoiceSample | null) => {
    const ok = await run(sample?.line ?? 'clear', t => onboardingApi.reviewBrand(t, { voice_pick: sample }),
      'Could not save your pick. Try again.')
    if (ok) setPicked(!!sample)
  }

  if (samples.length === 0) {
    return (
      <div className="mb-4 rounded-[10px] bg-[#F7F5FB] px-3 py-2.5" data-testid="voice-pick-offer">
        <p className="text-[12.5px] text-[#5F5A6E]">
          Not sure these rules sound like you? See one line written three ways and pick yours (optional).
        </p>
        <button type="button" onClick={() => void run('samples', onboardingApi.brandVoiceSamples,
          'Could not write the sample lines. Try again.')} disabled={!!busy}
          className="mt-1.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-[#5B3DF5] disabled:opacity-50">
          {busy === 'samples' && <Loader2 size={12} className="animate-spin" />}
          {busy === 'samples' ? 'Writing three ways to say it…' : 'Show three ways'}
        </button>
      </div>
    )
  }

  return (
    <div className="mb-4" data-testid="voice-pick">
      <p className="mb-2 text-[12.5px] font-semibold text-[#1D1A2B]">
        Which sounds most like you? <span className="font-normal text-[#9CA3AF]">Optional</span>
      </p>
      <div className="grid gap-2 sm:grid-cols-3">
        {samples.map(s => {
          const chosen = pick?.line === s.line
          return (
            <button key={s.line} type="button" onClick={() => void choose(s)} disabled={!!busy || chosen}
              aria-pressed={chosen}
              className={`rounded-[10px] border-[1.5px] p-3 text-left transition disabled:cursor-default ${
                chosen ? 'border-[#5B3DF5] bg-[#F1EDFF]' : 'border-[#E7E2EF] bg-white hover:border-[#5B3DF5]'}`}>
              <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9CA3AF]">
                {busy === s.line ? <Loader2 size={11} className="animate-spin" /> : chosen && <Check size={11} className="text-[#5B3DF5]" />}
                {chosen ? 'Your pick' : s.label}
              </span>
              <span className="mt-1 block text-[13px] leading-relaxed text-[#1D1A2B]">&ldquo;{s.line}&rdquo;</span>
            </button>
          )
        })}
      </div>
      {pick && (
        <p className="mt-2 text-[12px] text-[#5F5A6E]">
          {picked ? 'Your guide now follows this line; the rules below are being rewritten around it.'
            : 'Your guide follows this line.'}{' '}
          <button type="button" onClick={() => void choose(null)} disabled={!!busy}
            className="font-semibold text-[#5B3DF5] disabled:opacity-50">Take it back</button>
        </p>
      )}
    </div>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-4 rounded-[12px] border-[1.5px] border-[#E7E2EF] bg-white p-4">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]">{title}</p>
      {children}
    </section>
  )
}

function Field({ label, value, quote }: { label: string; value: string; quote?: boolean }) {
  if (!value) return null
  return (
    <div className="mb-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9CA3AF]">{label}</p>
      <p className="mt-0.5 text-[13.5px] leading-relaxed text-[#1D1A2B]">
        {quote ? <>&ldquo;{value}&rdquo;</> : value}
      </p>
    </div>
  )
}

function ErrorLine({ message }: { message: string }) {
  return (
    <div className="mt-2 flex items-start gap-2 rounded-[10px] border-[1.5px] border-[#FECACA] bg-[#FEF2F2] px-3 py-2" role="alert">
      <AlertCircle size={14} className="mt-0.5 shrink-0 text-[#EF4444]" />
      <p className="text-[12.5px] font-medium text-[#B91C1C]">{message}</p>
    </div>
  )
}

// ─── Editor ───────────────────────────────────────────────────────────────────

function BrandEditor({ brand, draft, setDraft, saving, error, onCancel, onSave }: {
  brand: BrandReviewData
  draft: Draft
  setDraft: (d: Draft) => void
  saving: boolean
  error: string
  onCancel: () => void
  onSave: () => void
}) {
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft({ ...draft, [key]: value })
  const label = 'mb-1 block text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]'

  return (
    <div data-testid="brand-editor">
      {brand.has.strategy && (
        <Card title="Positioning">
          <div className="space-y-3">
            <label className="block">
              <span className={label}>Category</span>
              <input className={inputClass} value={draft.category} maxLength={600}
                onChange={e => set('category', e.target.value)} />
            </label>
            <label className="block">
              <span className={label}>Positioning</span>
              <textarea className={textareaClass} rows={2} value={draft.positioning} maxLength={600}
                onChange={e => set('positioning', e.target.value)} />
            </label>
            <label className="block">
              <span className={label}>Main message</span>
              <textarea className={textareaClass} rows={2} value={draft.primary_message} maxLength={600}
                onChange={e => set('primary_message', e.target.value)} />
            </label>
            <label className="block">
              <span className={label}>Who it is for (comma separated)</span>
              <input className={inputClass} value={draft.audience}
                onChange={e => set('audience', e.target.value)} />
            </label>
          </div>
        </Card>
      )}

      <Card title="Colours">
        <div className="space-y-2">
          {draft.colors.map((c, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="color"
                aria-label={`Colour ${i + 1}`}
                value={HEX.test(c.hex) && c.hex.replace('#', '').length === 6 ? (c.hex.startsWith('#') ? c.hex : `#${c.hex}`) : '#000000'}
                onChange={e => set('colors', draft.colors.map((x, j) => j === i ? { ...x, hex: e.target.value.toUpperCase() } : x))}
                className="h-10 w-10 shrink-0 cursor-pointer rounded-md border border-[#E8E8EC] bg-white p-0.5"
              />
              <input className={`${inputClass} !w-32`} value={c.hex} placeholder="#4F46E5"
                aria-label={`Hex ${i + 1}`}
                onChange={e => set('colors', draft.colors.map((x, j) => j === i ? { ...x, hex: e.target.value } : x))} />
              <input className={inputClass} value={c.use ?? ''} placeholder="What it is for (background, text, accent)"
                onChange={e => set('colors', draft.colors.map((x, j) => j === i ? { ...x, use: e.target.value } : x))} />
              <button type="button" aria-label={`Remove colour ${i + 1}`}
                onClick={() => set('colors', draft.colors.filter((_, j) => j !== i))}
                className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-[#FEF2F2] hover:text-[#EF4444]">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
        {draft.colors.length < 8 && (
          <button type="button"
            onClick={() => set('colors', [...draft.colors, { hex: '', use: '', name: '' }])}
            className="mt-2 flex items-center gap-1 text-[12.5px] font-semibold text-[#5B3DF5]">
            <Plus size={13} /> Add colour
          </button>
        )}
      </Card>

      {brand.has.voice && (
        <Card title="Voice">
          <div className="space-y-4">
            {draft.voice.map((v, i) => {
              const update = (patch: Partial<BrandVoiceRule>) =>
                set('voice', draft.voice.map((x, j) => j === i ? { ...x, ...patch } : x))
              return (
                <div key={i} className="space-y-2 rounded-[10px] border border-[#F1EFF4] p-3">
                  <div className="flex items-center gap-2">
                    <input className={`${inputClass} !w-40`} value={v.dimension} placeholder="e.g. tone"
                      onChange={e => update({ dimension: e.target.value })} />
                    <input className={inputClass} value={v.guideline} placeholder="The rule"
                      onChange={e => update({ guideline: e.target.value })} />
                    <button type="button" aria-label={`Remove voice rule ${i + 1}`}
                      onClick={() => set('voice', draft.voice.filter((_, j) => j !== i))}
                      className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-[#FEF2F2] hover:text-[#EF4444]">
                      <X size={14} />
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input className={inputClass} value={v.say ?? ''} placeholder="Say…"
                      onChange={e => update({ say: e.target.value })} />
                    <input className={inputClass} value={v.never ?? ''} placeholder="Never…"
                      onChange={e => update({ never: e.target.value })} />
                  </div>
                </div>
              )
            })}
          </div>
          {draft.voice.length < 12 && (
            <button type="button"
              onClick={() => set('voice', [...draft.voice, { dimension: '', guideline: '', say: '', never: '' }])}
              className="mt-2 flex items-center gap-1 text-[12.5px] font-semibold text-[#5B3DF5]">
              <Plus size={13} /> Add rule
            </button>
          )}
        </Card>
      )}

      {error && <ErrorLine message={error} />}

      <div className="mt-4 flex items-center gap-2">
        <button type="button" onClick={onSave} disabled={saving}
          className="flex h-10 items-center gap-2 rounded-[10px] bg-[#1D1A2B] px-4 text-[13px] font-bold text-white transition hover:bg-black disabled:opacity-40">
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
          {brand.has.strategy ? 'Save & confirm' : 'Save'}
        </button>
        <button type="button" onClick={onCancel} disabled={saving}
          className="h-10 rounded-[10px] px-4 text-[13px] font-semibold text-[#5F5A6E] hover:bg-[#F1EDFF]">
          Cancel
        </button>
      </div>
    </div>
  )
}
