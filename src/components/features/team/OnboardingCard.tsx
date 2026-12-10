'use client'

import { useState } from 'react'
import { CheckCircle2, ChevronDown, CircleHelp, Loader2, PencilLine } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useEmployeeOnboarding } from '@/hooks/useHome'
import { employeesApi } from '@/lib/api/employees.api'

function shortDay(day?: string) {
  if (!day) return ''
  const d = new Date(`${day}T00:00:00`)
  return Number.isNaN(d.getTime())
    ? day
    : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}

function label(provider: string) {
  return provider.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function errorText(e: unknown, fallback: string) {
  const detail = (e as { response?: { data?: { message?: string; detail?: string } } })?.response?.data
  return detail?.message || detail?.detail || fallback
}

function Skeleton() {
  return (
    <div className="grid gap-4 p-4 md:grid-cols-2" aria-hidden>
      {[0, 1].map(col => (
        <div key={col} className="space-y-2.5">
          <div className="h-3 w-24 animate-pulse rounded bg-[#EEF0F4]" />
          <div className="h-3 w-full animate-pulse rounded bg-[#F3F4F7]" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-[#F3F4F7]" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-[#F3F4F7]" />
        </div>
      ))}
    </div>
  )
}

/**
 * What an agent was given, what it says it understood, and the founder's word on it.
 * A correction becomes a standing direction the agent reads on every run.
 * Keyed by employee where it is used, so switching agents starts it fresh.
 */
export function OnboardingCard({
  employeeId,
  name,
  initials,
  colorClass,
  canEdit,
}: {
  employeeId: string
  name: string
  initials: string
  colorClass: string
  canEdit: boolean
}) {
  const { getToken } = useAuthToken()
  const query = useEmployeeOnboarding(employeeId)
  const card = query.data ?? null
  const loading = query.isLoading
  // Open until confirmed, unless the founder has opened or closed it themselves.
  const [openChoice, setOpenChoice] = useState<boolean | null>(null)
  const open = openChoice ?? (!loading && !card?.confirmed_at)
  const [busy, setBusy] = useState<'' | 'confirm' | 'correct'>('')
  const [correcting, setCorrecting] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const loadError = query.isError ? errorText(query.error, `Could not load ${name}'s onboarding.`) : ''

  const confirm = async () => {
    setBusy('confirm')
    setError('')
    try {
      const token = await getToken()
      if (!token) return
      const data = await employeesApi.confirmOnboarding(token, employeeId)
      query.setCard(data)
      setOpenChoice(false)
    } catch (e) {
      setError(errorText(e, 'Could not confirm.'))
    } finally {
      setBusy('')
    }
  }

  const correct = async () => {
    if (!note.trim()) return
    setBusy('correct')
    setError('')
    try {
      const token = await getToken()
      if (!token) return
      const data = await employeesApi.correctOnboarding(token, employeeId, note.trim())
      query.setCard(data)
      setNote('')
      setCorrecting(false)
    } catch (e) {
      setError(errorText(e, 'Could not save the correction.'))
    } finally {
      setBusy('')
    }
  }

  const confirmed = Boolean(card?.confirmed_at)

  return (
    <section className="overflow-hidden rounded-[14px] border border-[#E8E8EC] bg-white">
      <button
        type="button"
        onClick={() => setOpenChoice(!open)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[#FAFAFB]"
        aria-expanded={open}
      >
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-[11px] font-bold text-white ${colorClass}`}>
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold text-[#323338]">{name}&apos;s onboarding</p>
          <p className="truncate text-[12px] text-[#676879]">What {name} was given, and what {name} understood</p>
        </div>
        {!loading && card && (
          confirmed ? (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#F0FDF4] px-2.5 py-1 text-[11px] font-semibold text-[#16A34A]">
              <CheckCircle2 size={12} /> Confirmed
            </span>
          ) : (
            <span className="shrink-0 rounded-full bg-[#FFF7ED] px-2.5 py-1 text-[11px] font-semibold text-[#C2410C]">
              Needs your check
            </span>
          )
        )}
        <ChevronDown size={16} className={`shrink-0 text-[#9CA3AF] transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="border-t border-[#F0F1F4]">
          {loading ? (
            <Skeleton />
          ) : !card ? (
            <p className="px-4 py-3 text-[12.5px] text-red-500">{loadError || error}</p>
          ) : (
            <>
              <div className="grid gap-5 p-4 md:grid-cols-2">
                <div className="min-w-0 space-y-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.6px] text-[#9CA3AF]">What {name} was given</p>
                  {card.company.what && (
                    <div>
                      <p className="text-[11.5px] font-semibold text-[#323338]">{card.company.name || 'The company'}</p>
                      <p className="mt-0.5 line-clamp-3 whitespace-pre-line text-[12.5px] leading-[1.55] text-[#676879]">{card.company.what}</p>
                    </div>
                  )}
                  {card.job && (
                    <div>
                      <p className="text-[11.5px] font-semibold text-[#323338]">
                        The job{card.director ? ` · reports to ${card.director}` : ''}
                      </p>
                      <p className="mt-0.5 text-[12.5px] leading-[1.55] text-[#676879]">{card.job}</p>
                    </div>
                  )}
                  {card.tools.length > 0 && (
                    <div>
                      <p className="text-[11.5px] font-semibold text-[#323338]">Tools</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {card.tools.map(t => (
                          <span
                            key={t.provider}
                            className={`flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] ${t.connected ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]' : 'border-[#E8E8EC] bg-[#FAFAFA] text-[#9CA3AF]'}`}
                            title={t.connected ? 'Connected' : 'Not connected'}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${t.connected ? 'bg-[#22C55E]' : 'bg-[#D4D4D8]'}`} />
                            {label(t.provider)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {card.week.items.length > 0 && (
                    <div>
                      <p className="text-[11.5px] font-semibold text-[#323338]">This week</p>
                      <ul className="mt-1 space-y-1.5">
                        {card.week.items.map((w, i) => (
                          <li key={i} className="flex gap-2 text-[12.5px] leading-[1.5]">
                            <span className="w-[74px] shrink-0 text-[#9CA3AF]">{shortDay(w.day)}</span>
                            <span className="min-w-0 text-[#3F3F46]">{w.what}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {card.directions.length > 0 && (
                    <div>
                      <p className="text-[11.5px] font-semibold text-[#323338]">What you told {name}</p>
                      <ul className="mt-1 space-y-1">
                        {card.directions.map((d, i) => (
                          <li key={d.id ?? i} className="text-[12.5px] leading-[1.5] text-[#3F3F46]">“{d.text}”</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="min-w-0 space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.6px] text-[#9CA3AF]">What {name} understood</p>
                  {card.readback.understood.length > 0 ? (
                    <ul className="space-y-2 rounded-[12px] bg-[#F7F5FF] p-3.5">
                      {card.readback.understood.map((line, i) => (
                        <li key={i} className="flex gap-2 text-[12.5px] leading-[1.55] text-[#2E2A47]">
                          <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[#7C5CFC]" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[12.5px] text-[#9CA3AF]">{name} could not put it into words just now - open this again in a moment.</p>
                  )}
                  {card.readback.questions.length > 0 && (
                    <div className="rounded-[12px] border border-[#FED7AA] bg-[#FFFBF5] p-3.5">
                      <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#9A3412]">
                        <CircleHelp size={13} /> Before {name} starts, {name} would ask
                      </p>
                      <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[12.5px] leading-[1.5] text-[#7C2D12]">
                        {card.readback.questions.map((q, i) => <li key={i}>{q}</li>)}
                      </ol>
                    </div>
                  )}
                </div>
              </div>

              {canEdit && (
                <div className="border-t border-[#F0F1F4] px-4 py-3">
                  {correcting ? (
                    <div className="space-y-2">
                      <textarea
                        value={note}
                        onChange={e => setNote(e.target.value)}
                        rows={2}
                        autoFocus
                        placeholder={`Tell ${name} what to change, or answer a question above`}
                        className="w-full resize-none rounded-[10px] border border-[#E8E8EC] px-3 py-2 text-[13px] text-[#323338] outline-none focus:border-[#C4B5FD]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void correct()}
                          disabled={!note.trim() || busy !== ''}
                          className="flex items-center gap-1.5 rounded-[8px] bg-[#0D0D0D] px-3.5 py-2 text-[12px] font-semibold text-white transition hover:bg-[#262626] disabled:opacity-50"
                        >
                          {busy === 'correct' && <Loader2 size={12} className="animate-spin" />}
                          {busy === 'correct' ? `${name} is reading it back…` : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setCorrecting(false); setNote('') }}
                          disabled={busy !== ''}
                          className="rounded-[8px] border border-[#E8E8EC] px-3.5 py-2 text-[12px] font-semibold text-[#72727E] transition hover:bg-[#F4F4F5] disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {!confirmed && (
                        <button
                          type="button"
                          onClick={() => void confirm()}
                          disabled={busy !== ''}
                          className="flex items-center gap-1.5 rounded-[8px] bg-[#0D0D0D] px-3.5 py-2 text-[12px] font-semibold text-white transition hover:bg-[#262626] disabled:opacity-50"
                        >
                          {busy === 'confirm' ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={13} />}
                          That&apos;s right
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setCorrecting(true)}
                        disabled={busy !== ''}
                        className="flex items-center gap-1.5 rounded-[8px] border border-[#E8E8EC] px-3.5 py-2 text-[12px] font-semibold text-[#3F3F46] transition hover:bg-[#F4F4F5] disabled:opacity-50"
                      >
                        <PencilLine size={13} /> Correct something
                      </button>
                      {confirmed && card.confirmed_at && (
                        <span className="text-[11.5px] text-[#9CA3AF]">
                          Confirmed {new Date(card.confirmed_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                        </span>
                      )}
                    </div>
                  )}
                  {error && <p className="mt-2 text-[12px] text-red-500">{error}</p>}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  )
}
