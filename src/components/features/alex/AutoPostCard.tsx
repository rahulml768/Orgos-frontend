'use client'

import { useEffect, useState } from 'react'
import { Loader2, Megaphone } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { companyApi } from '@/lib/api/company.api'

/**
 * Whether Marketing may post organic social copy without asking.
 *
 * The site promises "you set the rules", and this is the rule that promise is mostly about:
 * the backend posts on its own by default (auto_publish_organic), once a channel has had its
 * first post approved and the copy passes review. Until this card existed that default could
 * not be changed from the product at all. Paid spend and email are not here because they
 * never go out without a person.
 */
export function AutoPostCard() {
  const { getToken } = useAuthToken()
  const [on, setOn] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const token = await getToken()
        if (!token || cancelled) return
        const g = await companyApi.getGuardrails(token)
        // Unset means the backend default, which is on.
        if (!cancelled) setOn(g.auto_publish_organic ?? true)
      } catch {
        if (!cancelled) setError('Could not load this setting.')
      }
    })()
    return () => { cancelled = true }
  }, [getToken])

  async function toggle() {
    if (on === null) return
    setBusy(true)
    setError('')
    try {
      const token = await getToken()
      if (!token) return
      const g = await companyApi.updateGuardrails(token, { auto_publish_organic: !on })
      setOn(g.auto_publish_organic ?? !on)
    } catch {
      setError('Could not change that. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-2xl border border-[#e7e3f3] bg-white p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#F5F3FF] text-[#7C3AED]">
          <Megaphone size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold tracking-[-0.01em] text-[#111318]">
            Social posts
          </h2>
          <p className="mt-0.5 text-[13px] leading-snug text-[#676879]">
            {on === false
              ? 'Every social post waits for your approval.'
              : 'The first post on each channel waits for you. After that, posts that pass review go out on their own.'}
            {' '}Ads, spend and emails always wait for you.
          </p>
        </div>
        {on === null && !error ? (
          <Loader2 size={15} className="mt-2 animate-spin text-[#9CA3AF]" />
        ) : on !== null && (
          <button
            type="button"
            onClick={() => void toggle()}
            disabled={busy}
            className={`h-8 shrink-0 rounded-[9px] px-3 text-[12px] font-semibold transition disabled:opacity-50 ${
              on
                ? 'border border-[#e6e9ef] text-[#374151] hover:bg-[#f5f6f8]'
                : 'bg-[#0D0D0D] text-white hover:bg-[#262626]'
            }`}
          >
            {on ? 'Ask me every time' : 'Let them post'}
          </button>
        )}
      </div>
      {error && <p className="mt-3 text-[12.5px] text-red-600">{error}</p>}
    </section>
  )
}
