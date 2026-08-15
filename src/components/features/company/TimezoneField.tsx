'use client'

import { Clock } from 'lucide-react'
import { browserTimeZone } from '@/lib/api/onboarding.api'

/**
 * When everything Alex sends unprompted arrives.
 *
 * Described by its EFFECT rather than as a setting, because "Timezone" on its own is a
 * field nobody thinks to check. What a founder notices is that their morning briefing turns
 * up in the afternoon, and nothing on this page connects those two facts unless it says so.
 *
 * Sign-up already fills this from the browser, so most people should never open this. It
 * exists for the ones who moved, who signed up from an airport, or whose company was
 * created before the sign-up form sent it - and for them the browser's current zone is
 * offered as one click rather than a list of six hundred names to search.
 */
export function TimezoneField({
  value,
  onChange,
}: {
  value: string
  onChange: (zone: string) => void
}) {
  const local = browserTimeZone()
  const now = (zone: string) => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        timeZone: zone, hour: '2-digit', minute: '2-digit',
      }).format(new Date())
    } catch {
      return ''
    }
  }

  const current = value.trim()
  // Shown as the real consequence: this is the hour a briefing lands, not an abstraction.
  const localTime = current ? now(current) : ''

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100">
          <Clock size={16} className="text-gray-700" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-gray-900">When Alex reaches you</h3>
          <p className="mt-0.5 text-sm text-gray-500">
            Your morning briefing, the weekly review and meeting prep all run on this
            clock. {localTime
              ? `It is ${localTime} there now.`
              : 'Without it they run on UTC, which is the middle of the night for some.'}
          </p>

          <input
            type="text"
            value={value}
            onChange={e => onChange(e.target.value)}
            placeholder="Europe/Berlin"
            spellCheck={false}
            className="mt-3 h-11 w-full max-w-sm rounded-[10px] border-[1.5px] border-[#E8E8EC] bg-white px-3.5 text-[13.5px] text-[#0D0D0D] outline-none transition placeholder:text-[#A1A1AA] focus:border-[#0D0D0D] focus:shadow-[0_0_0_3px_rgba(13,13,13,.06)]"
          />

          {local && local !== current && (
            <button
              type="button"
              onClick={() => onChange(local)}
              className="mt-2 text-[13px] font-medium text-gray-900 underline underline-offset-2 hover:text-gray-700"
            >
              Use this device&apos;s timezone ({local}
              {now(local) ? `, ${now(local)}` : ''})
            </button>
          )}

          <p className="mt-2 text-[11px] text-[#A1A1AA]">
            IANA name, e.g. America/New_York, Asia/Kolkata, Australia/Sydney
          </p>
        </div>
      </div>
    </div>
  )
}
