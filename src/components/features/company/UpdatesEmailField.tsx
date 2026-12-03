'use client'

import { Mail } from 'lucide-react'
import { useAuthStore } from '@/stores/auth.store'

const LOOKS_LIKE_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

// Where Alex's mail goes - briefings, plan and routine reports, alerts. Empty keeps the login email.
export function UpdatesEmailField({ value, onChange }: { value: string; onChange: (address: string) => void }) {
  const loginEmail = useAuthStore(s => s.userProfile?.email) ?? ''
  const typed = value.trim()
  const bad = typed !== '' && !LOOKS_LIKE_EMAIL.test(typed)

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100">
          <Mail size={16} className="text-gray-700" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-gray-900">Send updates to</h3>
          <p className="mt-0.5 text-sm text-gray-500">
            Briefings, plan and routine reports and alerts are emailed here.
            {' '}{typed ? 'Your login email stays the same.' : `Empty means your login email${loginEmail ? ` (${loginEmail})` : ''}.`}
          </p>
          <input
            type="email"
            value={value}
            onChange={e => onChange(e.target.value)}
            placeholder={loginEmail || 'you@yourcompany.com'}
            spellCheck={false}
            aria-invalid={bad}
            aria-label="Send updates to"
            className="mt-3 h-11 w-full max-w-sm rounded-[10px] border-[1.5px] border-[#E8E8EC] bg-white px-3.5 text-[13.5px] text-[#0D0D0D] outline-none transition placeholder:text-[#A1A1AA] focus:border-[#0D0D0D] focus:shadow-[0_0_0_3px_rgba(13,13,13,.06)]"
          />
          {bad && <p className="mt-2 text-[12px] text-red-600">That doesn&apos;t look like an email address.</p>}
          {typed && (
            <button type="button" onClick={() => onChange('')}
              className="mt-2 block text-[13px] font-medium text-gray-900 underline underline-offset-2 hover:text-gray-700">
              Use my login email instead
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
