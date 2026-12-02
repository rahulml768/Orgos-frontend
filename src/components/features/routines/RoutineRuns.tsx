'use client'

import { useEffect, useState } from 'react'
import { Check, Loader2, X } from 'lucide-react'
import { routinesApi, type RoutineRun } from '@/lib/api/routines.api'
import { apiErrorMessage } from '@/lib/api/onboarding.api'
import { dayIn } from './schedule'

// Run outcome -> the dot on the timeline.
export const RUN_DOT: Record<RoutineRun['status'], string> = {
  done: 'bg-green-600', blocked: 'bg-amber-500', failed: 'bg-red-500', running: 'bg-violet-500',
}

const didNotGoOut = (outcome?: string) => ['error', 'failed', 'not_scheduled', 'no_executor'].includes(outcome ?? '')

// A routine's recent runs as a timeline: what each made, what went out, what still needs the founder.
export function RoutineRuns({ token, routineId, timeZone }: { token: string | null; routineId: string; timeZone: string }) {
  const [runs, setRuns] = useState<RoutineRun[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    let live = true
    routinesApi.runs(token, routineId)
      .then(r => { if (live) setRuns(r) })
      .catch(e => { if (live) setError(apiErrorMessage(e, 'Could not load the runs.')) })
    return () => { live = false }
  }, [token, routineId])

  if (error) return <p className="text-[12px] text-red-600">{error}</p>
  if (!runs) return <Loader2 size={14} className="animate-spin text-[#9aa0b3]" aria-label="Loading runs" />
  if (runs.length === 0) return <p className="text-[12.5px] text-[#8a8278]">No runs yet. The first one shows up here.</p>

  return (
    <ol className="space-y-3 border-l border-[#e4ddd2] pl-4">
      {runs.map(run => (
        <li key={run.id} className="relative">
          <span className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-[#fcfbf8] ${RUN_DOT[run.status] ?? RUN_DOT.failed}`} />
          <p className="text-[12px] text-[#8a8278]">
            {dayIn(run.started_at, timeZone, true)}{run.status === 'running' ? ' · running now' : ''}
          </p>
          {run.summary && <p className="text-[13px] text-[#1a1714]">{run.summary}</p>}
          {run.went_out.map(item => didNotGoOut(item.outcome) ? (
            <p key={item.id} className="mt-0.5 flex items-start gap-1 text-[12px] text-red-600">
              <X size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{item.title}{item.message ? ` - ${item.message}` : ''}</span>
            </p>
          ) : (
            <p key={item.id} className="mt-0.5 flex items-start gap-1 text-[12px] text-green-700">
              <Check size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{item.title}</span>
            </p>
          ))}
          {run.approvals.length > 0 && (
            <p className="mt-0.5 text-[12px] text-amber-800">
              {run.approvals.length} {run.approvals.length === 1 ? 'item waits' : 'items wait'} in Approvals for you
            </p>
          )}
          {run.needs_founder && (
            <p className="mt-1 inline-block rounded-md bg-amber-50 px-2 py-1 text-[12px] text-amber-900">Needs you: {run.needs_founder}</p>
          )}
        </li>
      ))}
    </ol>
  )
}
