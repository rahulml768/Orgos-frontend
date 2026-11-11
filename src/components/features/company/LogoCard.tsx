'use client'

/**
 * The company's own logo: shown in the sidebar instead of Agentra's, so the workspace looks
 * like the company's. Saves itself (a logo should not wait on a half-edited profile form).
 */

import { useRef, useState } from 'react'
import { Globe, ImagePlus, Loader2, Trash2 } from 'lucide-react'

import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { companyApi } from '@/lib/api/company.api'
import { apiErrorMessage } from '@/lib/api/onboarding.api'

/** The longest side the stored logo has. Large enough for a crisp sidebar mark, small enough
 *  to travel with every page load. */
const MAX_SIDE = 320
const MAX_CHARS = 280_000

/** The picked image scaled down to a PNG data URL, transparency kept. */
async function shrink(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('That file could not be read as an image.'))
      el.src = url
    })
    for (let side = MAX_SIDE; side >= 96; side = Math.floor(side * 0.75)) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
      const data = canvas.toDataURL('image/png')
      if (data.length <= MAX_CHARS) return data
    }
    throw new Error('That logo is too detailed to store. Try a simpler or smaller image.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function LogoCard() {
  const { accessToken } = useAuthToken()
  const workspace = useAuthStore(s => s.activeWorkspace)
  const setWorkspace = useAuthStore(s => s.setActiveWorkspace)
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const logo = workspace?.logo_url ?? null

  const save = async (value: string) => {
    if (!accessToken || !workspace) return
    setBusy(true)
    setError('')
    try {
      const updated = await companyApi.updateProfile(accessToken, { logo_url: value })
      setWorkspace({ ...workspace, logo_url: updated.logo_url ?? null })
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not save the logo.'))
    } finally {
      setBusy(false)
    }
  }

  const fromWebsite = async () => {
    if (!accessToken || !workspace) return
    setBusy(true)
    setError('')
    try {
      const out = await companyApi.logoFromWebsite(accessToken, true)
      if (!out.found) setError('We could not find a logo on your website. You can upload one instead.')
      else setWorkspace({ ...workspace, logo_url: out.logo_url })
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not read your website just now.'))
    } finally {
      setBusy(false)
    }
  }

  const pick = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
      setError('Choose a PNG, JPG or WebP image.')
      return
    }
    setError('')
    try { await save(await shrink(file)) } catch (e) { setError(e instanceof Error ? e.message : 'Could not use that image.') }
  }

  return (
    <section className="rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-5" aria-label="Company logo">
      <h2 className="text-[15px] font-semibold text-[var(--orgos-text)]">Logo</h2>
      <p className="mt-0.5 text-[13px] text-[var(--orgos-text-secondary)]">
        Shown at the top of the sidebar in place of Agentra, so the workspace carries your brand.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <span className="flex h-16 min-w-16 items-center justify-center rounded-xl bg-[#14151C] px-3">
          {logo
            // eslint-disable-next-line @next/next/no-img-element -- a stored data URL
            ? <img src={logo} alt={`${workspace?.name ?? 'Company'} logo`} className="max-h-10 max-w-[160px] object-contain" />
            : <span className="text-[11px] font-semibold text-white/50">Agentra</span>}
        </span>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden
          onChange={e => { void pick(e.target.files?.[0]); e.target.value = '' }} />
        <button type="button" disabled={busy} onClick={() => input.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D0D0D] px-3.5 py-2 text-[13px] font-semibold text-white disabled:opacity-60">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
          {logo ? 'Change logo' : 'Upload logo'}
        </button>
        {workspace?.website && (
          <button type="button" disabled={busy} onClick={() => void fromWebsite()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--orgos-border)] px-3.5 py-2 text-[13px] font-semibold text-[var(--orgos-text)] hover:bg-black/5 disabled:opacity-60">
            <Globe size={14} /> Use my website&apos;s logo
          </button>
        )}
        {logo && (
          <button type="button" disabled={busy} onClick={() => void save('')}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#B91C1C] hover:bg-red-50 disabled:opacity-60">
            <Trash2 size={14} /> Remove
          </button>
        )}
      </div>
      <p className="mt-3 text-[12px] text-[var(--orgos-text-muted)]">
        A transparent PNG or a light logo reads best on the dark sidebar. PNG, JPG or WebP.
      </p>
      {error && <p className="mt-2 text-[12.5px] font-semibold text-red-600" role="alert">{error}</p>}
    </section>
  )
}
