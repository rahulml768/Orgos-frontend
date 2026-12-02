'use client'

import { AlertCircle, ChevronDown, Clock, Repeat } from 'lucide-react'
import type { Routine, RoutineStatus } from '@/lib/api/routines.api'
import { RoutineRuns, RUN_DOT } from './RoutineRuns'
import { RoutineSwitch } from './RoutineSwitch'
import { dayIn, whenText } from './schedule'

export type RoutineAction = 'start' | 'pause' | 'resume' | 'cancel'

// Each status's look: the icon tile, the card border, and the icon itself.
const LOOK: Record<RoutineStatus, { tile: string; border: string; Icon: typeof Repeat }> = {
  active: { tile: 'bg-green-50 text-green-700', border: 'border-[#e4ddd2]', Icon: Repeat },
  paused: { tile: 'bg-gray-100 text-gray-500', border: 'border-[#e4ddd2]', Icon: Repeat },
  pending: { tile: 'bg-amber-50 text-amber-700', border: 'border-amber-200', Icon: Clock },
  failed: { tile: 'bg-red-50 text-red-600', border: 'border-red-200', Icon: AlertCircle },
  cancelled: { tile: 'bg-gray-100 text-gray-400', border: 'border-[#e4ddd2]', Icon: Repeat },
}

const darkBtn = 'h-8 shrink-0 rounded-lg bg-[#1a1714] px-3 text-[12px] font-medium text-white hover:bg-black disabled:opacity-50'
const lightBtn = 'h-8 shrink-0 rounded-lg border border-[#e4ddd2] bg-white px-3 text-[12px] font-medium text-[#1a1714] hover:bg-[#f5f2ec] disabled:opacity-50'

// One routine: a single row to scan, one control for its state, and the details one click away.
export function RoutineCard({ routine: r, token, canStart, busy, open, onToggle, onAction }: {
  routine: Routine
  token: string | null
  canStart: boolean
  busy: boolean
  open: boolean
  onToggle: () => void
  onAction: (action: RoutineAction) => void
}) {
  const look = LOOK[r.status] ?? LOOK.paused
  const muted = r.status === 'paused'
  return (
    <div className={`overflow-hidden rounded-xl border bg-white ${look.border}`}>
      <div className="flex items-center gap-3 px-4 py-3.5">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${look.tile}`}><look.Icon size={17} aria-hidden="true" /></span>
        <button type="button" onClick={onToggle} aria-expanded={open} className="min-w-0 flex-1 text-left">
          <span className={`block break-words text-[14px] font-semibold sm:truncate ${muted ? 'text-[#8a8278]' : 'text-[#1a1714]'}`}>{r.title}</span>
          <span className={`mt-0.5 block text-[12.5px] sm:truncate ${muted ? 'text-[#9aa0b3]' : 'text-[#676879]'}`}>
            {whenText(r)}{r.team ? ` · ${r.team}` : ''}{muted ? ' · Paused' : ''}
          </span>
        </button>
        {r.status === 'active' && r.next_run_at && (
          <span className="hidden text-right text-[12px] leading-tight text-[#8a8278] sm:block">
            Next run<br /><span className="font-medium text-[#1a1714]">{dayIn(r.next_run_at, r.timezone)}</span>
          </span>
        )}
        {(r.status === 'active' || r.status === 'paused') && (
          <RoutineSwitch on={r.status === 'active'} disabled={busy || (r.status === 'paused' && !canStart)}
            label={r.status === 'active' ? 'Pause this routine' : 'Turn this routine back on'}
            onChange={on => onAction(on ? 'resume' : 'pause')} />
        )}
        {r.status === 'pending' && canStart && (
          <button type="button" disabled={busy} onClick={() => onAction('start')} className={darkBtn}>Approve &amp; start</button>
        )}
        {r.status === 'failed' && canStart && (
          <button type="button" disabled={busy} onClick={() => onAction('resume')} className={lightBtn}>Turn back on</button>
        )}
        <button type="button" onClick={onToggle} aria-label={open ? 'Hide details' : 'Show details'} className="shrink-0 text-[#8a8278]">
          <ChevronDown size={16} className={`transition ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </div>

      <StatusLine routine={r} canStart={canStart} />

      {open && (
        <div className="border-t border-[#efeae2] bg-[#fcfbf8] px-4 py-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#9aa0b3]">Each time the team</p>
          <p className="mt-1 whitespace-pre-line break-words text-[13px] leading-relaxed text-[#1a1714]">{r.brief}</p>
          <p className="mt-2 text-[12px] text-[#8a8278]">
            {r.team ? `Done by ${r.team}` : 'Alex picks the team'} · times in {r.timezone}
          </p>
          <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.04em] text-[#9aa0b3]">Recent runs</p>
          <div className="mt-2"><RoutineRuns token={token} routineId={r.id} timeZone={r.timezone} /></div>
          <div className="mt-4 flex justify-end">
            <button type="button" disabled={busy} onClick={() => onAction('cancel')}
              className="text-[12px] font-medium text-red-600 hover:underline disabled:opacity-50">Cancel this routine</button>
          </div>
        </div>
      )}
    </div>
  )
}

// The one line under the row: how the last run went, or what the routine is waiting on.
function StatusLine({ routine: r, canStart }: { routine: Routine; canStart: boolean }) {
  const line = 'border-t border-[#efeae2] px-4 py-2 text-[12.5px]'
  if (r.status === 'pending') {
    return <p className={`${line} text-amber-800`}>{canStart ? "Waiting for your OK. Nothing runs until it's approved." : 'Waiting for approval in Approvals. Nothing runs until then.'}</p>
  }
  if (r.status === 'failed') {
    return <p className={`${line} text-red-600`}>Stopped after 3 failed runs.{r.last_error ? ` Last error: ${r.last_error}` : ''}</p>
  }
  if (r.status !== 'active') return null
  const last = r.last_run
  if (!last) {
    return <p className={`${line} text-[#5c564e]`}>{r.next_run_at ? `First run ${dayIn(r.next_run_at, r.timezone, true)}` : 'Starting soon'}</p>
  }
  const held = last.held > 0 ? ` · ${last.held} waiting for you` : ''
  return (
    <p className={`${line} flex items-center gap-1.5 text-[#5c564e]`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${RUN_DOT[last.status] ?? RUN_DOT.failed}`} />
      <span className="truncate">Last run {dayIn(last.started_at, r.timezone)}{last.summary ? ` · ${last.summary}` : ''}{held}</span>
    </p>
  )
}
