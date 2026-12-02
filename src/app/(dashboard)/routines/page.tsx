'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2, Plus, Repeat } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { can } from '@/lib/auth/permissions'
import { scrollPage } from '@/components/layout/responsive'
import { routinesApi, type CreateRoutinePayload, type Routine } from '@/lib/api/routines.api'
import { apiErrorMessage } from '@/lib/api/onboarding.api'
import { RoutineCard, type RoutineAction } from '@/components/features/routines/RoutineCard'
import { NewRoutineDialog } from '@/components/features/routines/NewRoutineDialog'
import { dayIn } from '@/components/features/routines/schedule'

// The same right the backend checks: whoever may approve for the company may start a routine.
const START_PERMISSION = 'approvals.review_ceo'

// Routines: work approved once that the team repeats on a schedule until it is stopped.
export default function RoutinesPage() {
  const { accessToken } = useAuthToken()
  const canStart = can(useAuthStore(s => s.workspaceAccess), START_PERMISSION)
  const [routines, setRoutines] = useState<Routine[] | null>(null)
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const reload = useCallback(() => setVersion(v => v + 1), [])

  // Fetched in a callback, so a stale answer from an older load never overwrites a newer one.
  useEffect(() => {
    if (!accessToken) return
    let live = true
    routinesApi.list(accessToken)
      .then(rows => { if (live) { setRoutines(rows); setError('') } })
      .catch(e => { if (live) setError(apiErrorMessage(e, 'Could not load routines.')) })
    return () => { live = false }
  }, [accessToken, version])

  // "2 running · 1 waiting for you · 1 paused": the page at a glance.
  const counts = useMemo(() => {
    const n = (s: Routine['status']) => (routines ?? []).filter(r => r.status === s).length
    return [[n('active'), 'running'], [n('pending'), 'waiting for you'], [n('paused'), 'paused'], [n('failed'), 'stopped']]
      .filter(([count]) => Number(count) > 0).map(([count, word]) => `${count} ${word}`).join(' · ')
  }, [routines])

  const closeDialog = useCallback(() => { setDialogOpen(false); setFormError('') }, [])

  const create = async (payload: CreateRoutinePayload) => {
    if (!accessToken) return
    setSaving(true)
    setFormError('')
    try {
      const made = await routinesApi.create(accessToken, payload)
      setDialogOpen(false)
      setOpenId(made.id)
      setNotice(made.status === 'active' && made.next_run_at
        ? `"${made.title}" started. First run ${dayIn(made.next_run_at, made.timezone, true)}.`
        : `"${made.title}" was sent for approval. It starts once approved.`)
      reload()
    } catch (e) {
      setFormError(apiErrorMessage(e, 'Could not save the routine.'))
    } finally {
      setSaving(false)
    }
  }

  const act = async (routine: Routine, action: RoutineAction) => {
    if (!accessToken) return
    if (action === 'cancel' && !window.confirm(`Cancel "${routine.title}"? It will not run again.`)) return
    setBusyId(routine.id)
    setNotice('')
    try {
      if (action === 'cancel') await routinesApi.cancel(accessToken, routine.id)
      else await routinesApi.act(accessToken, routine.id, action)
      reload()
    } catch (e) {
      setError(apiErrorMessage(e, 'That did not work. Try again.'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className={scrollPage}>
      <div className="mx-auto w-full max-w-[880px] px-4 py-5 sm:px-6 lg:py-7">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h1 className="text-[17px] font-semibold text-[#1a1714]">Routines</h1>
            <p className="mt-0.5 text-[13px] text-[#676879]">Approve once. The team repeats it until you stop it.</p>
          </div>
          <button type="button" onClick={() => setDialogOpen(true)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#1a1714] px-3.5 text-[13px] font-medium text-white hover:bg-black">
            <Plus size={14} aria-hidden="true" /> New routine
          </button>
        </div>

        {counts && <p className="mb-3 text-[12px] text-[#8a8278]">{counts}</p>}
        {notice && <p className="mb-3 rounded-lg bg-green-50 px-3 py-2 text-[12.5px] text-green-800">{notice}</p>}
        {error && <p className="mb-3 text-[12px] text-red-600">{error}</p>}

        {routines === null && !error && (
          <div className="flex justify-center py-10"><Loader2 size={18} className="animate-spin text-[#9aa0b3]" aria-label="Loading" /></div>
        )}

        {routines?.length === 0 && (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-[#e4ddd2] bg-white px-6 py-12 text-center">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f5f2ec] text-[#5c564e]"><Repeat size={18} aria-hidden="true" /></span>
            <p className="mt-3 text-[14px] font-semibold text-[#1a1714]">No routines yet</p>
            <p className="mt-1 max-w-sm text-[12.5px] text-[#676879]">
              Set work to repeat - a weekly post, a monthly report - and approve it once. Or tell Alex: &quot;every Monday, a LinkedIn post on what we shipped&quot;.
            </p>
            <button type="button" onClick={() => setDialogOpen(true)}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1a1714] px-3.5 text-[13px] font-medium text-white hover:bg-black">
              <Plus size={14} aria-hidden="true" /> New routine
            </button>
          </div>
        )}

        <div className="space-y-2">
          {routines?.map(r => (
            <RoutineCard key={r.id} routine={r} token={accessToken} canStart={canStart} busy={busyId === r.id}
              open={openId === r.id} onToggle={() => setOpenId(id => (id === r.id ? null : r.id))}
              onAction={action => void act(r, action)} />
          ))}
        </div>
      </div>

      {dialogOpen && (
        <NewRoutineDialog token={accessToken} canStart={canStart} saving={saving} error={formError}
          onSubmit={payload => void create(payload)} onClose={closeDialog} />
      )}
    </div>
  )
}
