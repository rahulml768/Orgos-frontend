'use client'

import { useEffect, useState } from 'react'
import { Check, Loader2, Sparkles, X } from 'lucide-react'
import { departmentsApi } from '@/lib/api/departments.api'
import type { CreateRoutinePayload, RoutineCadence } from '@/lib/api/routines.api'
import { ROUTINE_IDEAS, type RoutineIdea } from './routineIdeas'
import { ordinal, WEEKDAYS } from './schedule'

const BRIEF_MAX = 10000   // same limit as the server's routines.settings.BRIEF_MAX
const field = 'rounded-lg border border-[#e4ddd2] bg-white px-3 py-2 text-[13px] text-[#1a1714] outline-none focus:border-[#5B3DF5]'
const label = 'mb-1 block text-[12px] font-medium text-[#5c564e]'

// New routine: pick an idea or write one, say when and who, and start it - one screen, no steps.
export function NewRoutineDialog({ token, canStart, saving, error, onSubmit, onClose }: {
  token: string | null
  canStart: boolean
  saving: boolean
  error: string
  onSubmit: (payload: CreateRoutinePayload) => void
  onClose: () => void
}) {
  const [idea, setIdea] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [brief, setBrief] = useState('')
  const [cadence, setCadence] = useState<RoutineCadence>('weekly')
  const [weekday, setWeekday] = useState(0)
  const [monthDay, setMonthDay] = useState(1)
  const [runAt, setRunAt] = useState('09:00')
  const [team, setTeam] = useState('')            // '' = Alex picks the team each run
  const [teams, setTeams] = useState<string[]>([])

  // The workspace's own departments, so "who does it" is a choice, not a guess.
  useEffect(() => {
    if (!token) return
    let live = true
    departmentsApi.list(token)
      .then(rows => { if (live) setTeams(rows.filter(d => d.status !== 'inactive').map(d => d.name)) })
      .catch(() => { /* the picker falls back to "Alex picks" */ })
    return () => { live = false }
  }, [token])

  // Escape closes, like every other dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const applyIdea = (i: RoutineIdea) => {
    setIdea(i.name); setName(i.name); setBrief(i.brief); setCadence(i.cadence); setRunAt(i.runAt)
    if (i.weekday !== undefined) setWeekday(i.weekday)
    if (i.monthDay !== undefined) setMonthDay(i.monthDay)
    setTeam(teams.find(t => t.toLowerCase() === i.team.toLowerCase()) ?? '')
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      title: name.trim(), brief: brief.trim(), cadence, run_at: runAt, team: team || undefined,
      ...(cadence === 'weekly' ? { weekday: WEEKDAYS[weekday].toLowerCase() } : {}),
      ...(cadence === 'monthly' ? { month_day: monthDay } : {}),
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 px-4 py-8 sm:items-center"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="new-routine-title"
        className="w-full max-w-[560px] rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#efeae2] px-5 py-4">
          <h2 id="new-routine-title" className="text-[15px] font-semibold text-[#1a1714]">New routine</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-lg text-[#8a8278] hover:bg-[#f5f2ec]">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div>
            <p className="mb-2 flex items-center gap-1 text-[12px] font-medium text-[#5c564e]"><Sparkles size={12} aria-hidden="true" />Start from an idea</p>
            <div className="flex flex-wrap gap-1.5">
              {ROUTINE_IDEAS.map(i => (
                <button key={i.name} type="button" onClick={() => applyIdea(i)} aria-pressed={idea === i.name}
                  className={`rounded-full border px-3 py-1 text-[12px] transition ${idea === i.name ? 'border-[#1a1714] bg-[#1a1714] text-white' : 'border-[#e4ddd2] text-[#1a1714] hover:bg-[#f5f2ec]'}`}>
                  {i.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="routine-name" className={label}>Name</label>
            <input id="routine-name" required maxLength={120} value={name} onChange={e => setName(e.target.value)}
              placeholder="Weekly LinkedIn post" className={`w-full ${field}`} />
          </div>

          <div>
            <label htmlFor="routine-brief" className={label}>What should the team do each time?</label>
            <textarea id="routine-brief" required maxLength={BRIEF_MAX} rows={4} value={brief} onChange={e => setBrief(e.target.value)}
              placeholder="Write one LinkedIn post on what we shipped this week, with one image in our site's look."
              className={`w-full leading-relaxed ${field}`} />
            <p className="mt-1 text-right text-[11px] text-[#9aa0b3]">
              {brief.length > BRIEF_MAX * 0.9 ? 'For more, put the details in a document and name it here · ' : ''}
              {brief.length.toLocaleString()} / {BRIEF_MAX.toLocaleString()}
            </p>
          </div>

          {/* The schedule reads as a sentence: Every [week] on [Monday] at [9:00]. */}
          <div>
            <p className={label}>When</p>
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#1a1714]">
              <span>Every</span>
              <select aria-label="Repeats every" value={cadence} onChange={e => setCadence(e.target.value as RoutineCadence)} className={field}>
                <option value="daily">day</option>
                <option value="weekly">week</option>
                <option value="monthly">month</option>
              </select>
              {cadence === 'weekly' && (<>
                <span>on</span>
                <select aria-label="Day of the week" value={weekday} onChange={e => setWeekday(Number(e.target.value))} className={field}>
                  {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
                </select>
              </>)}
              {cadence === 'monthly' && (<>
                <span>on the</span>
                <select aria-label="Day of the month" value={monthDay} onChange={e => setMonthDay(Number(e.target.value))} className={field}>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map(d => <option key={d} value={d}>{ordinal(d)}</option>)}
                </select>
              </>)}
              <span>at</span>
              <input type="time" aria-label="Time" required value={runAt} onChange={e => setRunAt(e.target.value)} className={field} />
            </div>
            <p className="mt-1 text-[11px] text-[#9aa0b3]">In your company&apos;s timezone.</p>
          </div>

          <div>
            <label htmlFor="routine-team" className={label}>Who does it</label>
            <select id="routine-team" value={team} onChange={e => setTeam(e.target.value)} className={`w-full ${field}`}>
              <option value="">Let Alex pick the team</option>
              {teams.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div className="flex gap-2 rounded-lg bg-[#f5f2ec] px-3 py-2.5 text-[12px] leading-relaxed text-[#5c564e]">
            <Check size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              {canStart ? 'Starting it here is your one approval.' : 'It starts once someone who can approve says yes in Approvals.'}
              {' '}After that, each run posts or sends what it makes without asking. Anything that spends money still asks. Pause it any time.
            </span>
          </div>
          {error && <p className="text-[12px] text-red-600">{error}</p>}
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-[#efeae2] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] text-[#8a8278]">Tip: you can also just tell Alex in chat.</p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="h-9 rounded-lg border border-[#e4ddd2] px-3.5 text-[13px] font-medium text-[#1a1714] hover:bg-[#f5f2ec]">Cancel</button>
            <button type="submit" disabled={saving}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1a1714] px-4 text-[13px] font-medium text-white hover:bg-black disabled:opacity-50">
              {saving && <Loader2 size={13} className="animate-spin" aria-hidden="true" />}
              {canStart ? 'Start routine' : 'Send for approval'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
