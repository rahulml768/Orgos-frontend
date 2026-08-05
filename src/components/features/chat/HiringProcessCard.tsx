'use client'

/**
 * The step where the owner says how their company actually hires.
 *
 * It sits between the hiring-details form and the job going live, because that is the last
 * moment the question is cheap: after this the role is public, applications arrive, and any
 * process agreed later is one designed around the people already in it.
 *
 * The editing itself lives in HiringStepsEditor, shared with the settings screen. What this
 * card owns is the framing (why you are being asked now), the choice to keep the process as
 * the company default, and the submit that lets the hire continue.
 */

import { useState } from 'react'
import { CheckCircle2, Loader2, Zap } from 'lucide-react'
import {
  HiringStepsEditor, withRowIds, withoutRowId, type EditorStep,
} from '@/components/features/hiring/HiringStepsEditor'
import type { HiringProcessIntake, HiringProcessStep } from '@/lib/api/chat.api'

export function HiringProcessCard({
  intake,
  onSubmit,
}: {
  intake: HiringProcessIntake
  onSubmit: (steps: HiringProcessStep[], saveAsDefault: boolean) => Promise<void>
}) {
  const [steps, setSteps] = useState<EditorStep[]>(() => withRowIds(intake.steps ?? []))
  const [saveAsDefault, setSaveAsDefault] = useState(intake.source !== 'saved')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const handleSubmit = async () => {
    setError('')
    const cleaned = steps.filter(s => (s.name ?? '').trim())
    if (cleaned.length === 0) {
      setError('Add at least one step — this is the process candidates go through.')
      return
    }
    setLoading(true)
    try {
      await onSubmit(cleaned.map(withoutRowId), saveAsDefault)
      setDone(true)
    } catch (e) {
      setError((e as { message?: string }).message ?? 'Could not save — try again')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">
        <CheckCircle2 size={15} /> Steps saved — continuing hire…
      </div>
    )
  }

  return (
    <div className="w-full max-w-xl rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="mb-1 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-900">
          <Zap size={13} className="text-white" />
        </div>
        <div>
          <p className="text-[13px] font-semibold text-neutral-900">{intake.name}</p>
          <p className="text-[11px] text-neutral-500">
            {intake.source === 'saved'
              ? 'Your saved process'
              : intake.source === 'model'
                ? 'Draft for this role — edit anything'
                : 'Set your own steps'}
          </p>
        </div>
      </div>
      {intake.description && (
        <p className="mb-3 text-[12px] text-neutral-500">{intake.description}</p>
      )}

      <HiringStepsEditor steps={steps} setSteps={setSteps} vocab={intake} />

      <label className="mt-3 flex cursor-pointer items-center gap-2 text-[12px] text-neutral-600">
        <input
          type="checkbox"
          checked={saveAsDefault}
          onChange={e => setSaveAsDefault(e.target.checked)}
          className="h-3.5 w-3.5 accent-neutral-900"
        />
        {intake.save_as_default_label ?? 'Use this as our default process for future roles'}
      </label>

      {error && <p className="mt-2 text-[12px] text-red-500">{error}</p>}
      <button
        type="button"
        onClick={() => void handleSubmit()}
        disabled={loading}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
      >
        {loading ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} />}
        {loading ? 'Saving…' : 'Confirm steps and continue'}
      </button>
    </div>
  )
}

export default HiringProcessCard
