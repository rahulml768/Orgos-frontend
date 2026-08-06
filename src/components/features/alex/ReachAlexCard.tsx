'use client'

import { useState } from 'react'
import { Check, Loader2, MessageCircle } from 'lucide-react'
import { authApi } from '@/lib/api/auth.api'
import { useAuthStore } from '@/stores/auth.store'

/** Digits only, matching what the server stores - so "saved" and "unchanged" agree. */
function digits(value: string): string {
  return (value || '').replace(/\D/g, '')
}

/**
 * The phone number Alex reaches you on.
 *
 * This had no home anywhere in the app, and WhatsApp cannot work without it: our business
 * number is shared by every workspace, so the SENDER's phone is the only thing that says
 * who is messaging. Without this field the entire WhatsApp path was reachable only by
 * editing the database by hand - a setup step no founder could complete.
 */
export function ReachAlexCard() {
  const { accessToken, userProfile, setUserProfile } = useAuthStore()
  const stored = digits((userProfile?.phone_number as string) || '')

  // What they've typed, or nothing yet. Kept as null rather than seeded with `stored`
  // because the profile arrives AFTER first paint on a cold load - seeding would show an
  // empty box that later has to be corrected, and correcting it in an effect would wipe
  // whatever someone had started typing in the meantime.
  const [draft, setDraft] = useState<string | null>(null)
  const value = draft ?? stored
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const setValue = setDraft
  const changed = digits(value) !== stored
  const linked = stored.length > 0

  async function save() {
    if (!accessToken || !changed) return
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      const updated = await authApi.sync(accessToken, { phone_number: digits(value) })
      setUserProfile(updated)
      // Hand control back to the stored value, so "changed" is false again and the box
      // shows exactly what the server kept (digits), not what they typed.
      setDraft(null)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch {
      setError('Could not save that number. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="rounded-2xl border border-[#e7e3f3] bg-white p-5 shadow-soft sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#F5F3FF] text-[#7C3AED]">
          <MessageCircle size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold tracking-[-0.01em] text-[#111318]">
            Reach Alex on WhatsApp
          </h2>
          <p className="mt-0.5 text-[13px] leading-snug text-[#676879]">
            Message him from your phone, and answer what he asks you after a meeting without
            opening anything. He only recognises numbers saved here.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void save()
            }
          }}
          placeholder="+91 98765 43210"
          className="h-10 w-full rounded-[10px] border border-[#e6e9ef] bg-[#fbfbfd] px-3 text-[13px] text-[#323338] outline-none transition placeholder:text-[#9CA3AF] focus:border-[#8B5CF6] focus:bg-white sm:max-w-[260px]"
        />
        <button
          type="button"
          onClick={() => void save()}
          disabled={!changed || saving}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[10px] bg-[#0D0D0D] px-4 text-[12px] font-bold text-white transition hover:bg-[#262626] disabled:opacity-40"
        >
          {saving && <Loader2 size={13} className="animate-spin" />}
          {saved && !saving && <Check size={13} />}
          {saving ? 'Saving…' : saved ? 'Saved' : 'Save'}
        </button>
      </div>

      {error && <p className="mt-2 text-[12px] text-red-600">{error}</p>}

      <p className="mt-2.5 text-[12px] leading-relaxed text-[#9CA3AF]">
        {linked
          ? 'Alex can reach you here. Message him first — WhatsApp only lets him write back within 24 hours of your last message.'
          : 'Any format works. Once saved, message Alex first so he can reply — that’s a WhatsApp rule, not ours.'}
      </p>
    </section>
  )
}
