'use client'

import { useCallback, useEffect, useState } from 'react'
import type { WorkflowPlan } from '@/lib/api/chat.api'
import { workflowsApi, type WorkflowRoleOption } from '@/lib/api/workflows.api'
import { useAuthToken } from '@/hooks/useAuthToken'
import WorkflowStepEditor from './WorkflowStepEditor'
import {
  Sparkles,
  CheckCircle2,
  Plug,
  Loader2,
  ShieldCheck,
  Pencil,
  Eye,
  Save,
  ListChecks,
} from 'lucide-react'
import type { WorkflowInputField } from '@/lib/api/chat.api'

function PhasesPreview({ plan }: { plan: WorkflowPlan }) {
  const phases = plan.phases ?? []
  if (!phases.length) {
    return (
      <div className="space-y-1.5">
        {plan.steps.map((step, idx) => (
          <div
            key={step.id ?? idx}
            className="flex items-start gap-2 rounded-lg border border-neutral-100 bg-white px-3 py-2"
          >
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-[10px] font-bold text-neutral-500">
              {idx + 1}
            </span>
            <div className="min-w-0">
              {step.kind === 'approval' ? (
                <p className="text-[12px] font-medium text-amber-800">
                  <ShieldCheck size={12} className="mr-1 inline" />
                  {step.title ?? 'Your approval'}
                </p>
              ) : (
                <>
                  <p className="text-[12px] font-medium text-neutral-900">
                    {step.agent_name ?? step.role?.replace(/_/g, ' ')}
                  </p>
                  <p className="truncate text-[11px] text-neutral-500">{step.task_preview}</p>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {[...phases].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((phase, pidx) => (
        // A phase id (e.g. "create") can legitimately recur non-contiguously,
        // so combine it with order/index for a stable-unique React key.
        <div key={`${phase.id}-${phase.order ?? pidx}`} className="rounded-lg border border-neutral-100 bg-white px-3 py-2">
          <p className="text-[12px] font-semibold text-neutral-800">
            {pidx + 1}. {phase.name}
          </p>
          <div className="mt-1 space-y-0.5 pl-3">
            {(phase.steps ?? []).map((s, i) => (
              <p key={s.id ?? i} className="text-[11px] text-neutral-500">
                • {s.kind === 'approval' ? s.title : s.agent_name ?? s.role}
              </p>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// The backend can send input values as numbers/objects, but the form + all the
// .trim() checks assume strings. Coerce everything to a string at the source.
function toStringInputs(inputs: Record<string, unknown> | undefined | null): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(inputs ?? {})) {
    out[k] = v == null ? '' : typeof v === 'string' ? v : String(v)
  }
  return out
}

function planIntakeFields(plan: WorkflowPlan): WorkflowInputField[] {
  if (plan.missing_fields?.length) return plan.missing_fields
  // inputs is typed Record<string,string> but the backend can send numbers/objects,
  // so guard the type before calling .trim() (a bare number/object would crash it).
  const inputs = (plan.inputs ?? {}) as Record<string, unknown>
  return (plan.input_specs ?? []).filter(f => {
    if (!f.required) return false
    const v = inputs[f.key]
    if (v == null) return true                      // missing
    return typeof v === 'string' && v.trim() === '' // empty string = missing
  })
}

function apiErrorMessage(e: unknown): string {
  const ax = e as { response?: { data?: { message?: string } }; message?: string }
  return ax.response?.data?.message ?? ax.message ?? 'Could not start — try again'
}

type Props = {
  plan: WorkflowPlan
  onApprove: (plan: WorkflowPlan) => Promise<void>
  showSaveTemplate?: boolean
  onPlanChange?: (plan: WorkflowPlan) => void
}

export default function WorkflowPlanPanel({
  plan: initialPlan,
  onApprove,
  showSaveTemplate = false,
  onPlanChange,
}: Props) {
  const { getToken } = useAuthToken()
  const [plan, setPlan] = useState(initialPlan)
  const [editing, setEditing] = useState(false)
  const [roles, setRoles] = useState<WorkflowRoleOption[]>([])
  const [loading, setLoading] = useState(false)
  const [savingTpl, setSavingTpl] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [savedMsg, setSavedMsg] = useState('')
  const intakeFields = planIntakeFields(plan)
  const [inputValues, setInputValues] = useState<Record<string, string>>(
    () => toStringInputs(initialPlan.inputs),
  )

  useEffect(() => {
    setPlan(initialPlan)
    setInputValues(toStringInputs(initialPlan.inputs))
  }, [initialPlan])

  useEffect(() => {
    const load = async () => {
      const token = await getToken()
      if (!token || !plan.department_id) return
      try {
        const r = await workflowsApi.listRoles(token, plan.department_id)
        setRoles(r)
      } catch {
        setRoles([])
      }
      if (!plan.input_specs?.length && plan.slug && !plan.slug.startsWith('gen-')) {
        try {
          const tpl = await workflowsApi.getTemplate(token, plan.department_id, plan.slug)
          if (tpl.inputs?.length) {
            setPlan(prev => ({ ...prev, input_specs: tpl.inputs }))
          }
        } catch {
          // template specs optional
        }
      }
    }
    void load()
  }, [getToken, plan.department_id, plan.slug, plan.input_specs?.length])

  const syncPlan = useCallback(
    (next: WorkflowPlan) => {
      setPlan(next)
      onPlanChange?.(next)
    },
    [onPlanChange],
  )

  const rebuild = useCallback(
    async (steps: typeof plan.steps) => {
      const token = await getToken()
      if (!token) return
      const updated = await workflowsApi.rebuildPlan(
        token,
        plan.department_id,
        plan,
        steps,
      )
      syncPlan(updated)
    },
    [getToken, plan, syncPlan],
  )

  const missingIntegrations = (plan.integrations ?? []).filter(i => i.required && !i.connected)

  const planWithInputs = (): WorkflowPlan => ({
    ...plan,
    inputs: { ...(plan.inputs ?? {}), ...inputValues },
    missing_fields: intakeFields.filter(f => !(inputValues[f.key] ?? '').trim()),
  })

  const inputsComplete = intakeFields.every(f => (inputValues[f.key] ?? '').trim())

  const handleApprove = async () => {
    setError('')
    for (const f of intakeFields) {
      if (f.required !== false && !(inputValues[f.key] ?? '').trim()) {
        setError(`Please fill in ${f.label}`)
        return
      }
    }
    setLoading(true)
    try {
      await onApprove(planWithInputs())
      setDone(true)
    } catch (e) {
      setError(apiErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  const handleSaveTemplate = async () => {
    setError('')
    setSavingTpl(true)
    setSavedMsg('')
    try {
      const token = await getToken()
      if (!token) return
      const saved = await workflowsApi.saveTemplate(token, plan.department_id, plan)
      setSavedMsg(`Saved as “${saved.name}”`)
    } catch {
      setError('Could not save template')
    } finally {
      setSavingTpl(false)
    }
  }

  if (done) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">
        <CheckCircle2 size={15} /> Starting…
      </div>
    )
  }

  return (
    <div className="w-full max-w-lg rounded-xl border border-violet-200 bg-gradient-to-b from-violet-50/80 to-white p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600">
            <Sparkles size={14} className="text-white" />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-neutral-900">{plan.name}</p>
            <p className="text-[11px] text-violet-600">
              {editing ? 'Visual editor — drag to reorder' : 'Here’s what we’ll do'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setEditing(e => !e)}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-[11px] font-medium text-neutral-600 hover:bg-neutral-50"
        >
          {editing ? <Eye size={12} /> : <Pencil size={12} />}
          {editing ? 'Preview' : 'Edit steps'}
        </button>
      </div>

      {plan.description && !editing && (
        <p className="mb-3 text-[12px] text-neutral-600">{plan.description}</p>
      )}

      {editing ? (
        roles.length > 0 ? (
          <WorkflowStepEditor
            steps={plan.steps}
            roles={roles}
            onChange={steps => syncPlan({ ...plan, steps })}
            onRebuild={rebuild}
            compact
          />
        ) : (
          <p className="text-[12px] text-neutral-500">Loading roles…</p>
        )
      ) : (
        <div className="mb-3">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Phases</p>
          <PhasesPreview plan={plan} />
        </div>
      )}

      {(plan.integrations?.length ?? 0) > 0 && !editing && (
        <div className="mb-3">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Tools</p>
          <div className="flex flex-wrap gap-1.5">
            {plan.integrations!.map(integ => (
              <span
                key={integ.provider}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] ${
                  integ.connected ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-800'
                }`}
              >
                {integ.connected ? <CheckCircle2 size={10} /> : <Plug size={10} />}
                {integ.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {missingIntegrations.length > 0 && (
        <p className="mb-2 text-[11px] text-amber-700">
          Connect {missingIntegrations.map(i => i.name).join(', ')} before publish steps run.
        </p>
      )}

      {intakeFields.length > 0 && !editing && (
        <div className="mb-3 rounded-lg border border-neutral-200 bg-white p-3">
          <div className="mb-2 flex items-center gap-2">
            <ListChecks size={14} className="text-neutral-600" />
            <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
              Quick details
            </p>
          </div>
          <div className="space-y-2">
            {intakeFields.map(f => (
              <div key={f.key}>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600">
                  {f.label}{f.required !== false ? ' *' : ''}
                </label>
                <input
                  type="text"
                  value={inputValues[f.key] ?? ''}
                  onChange={e =>
                    setInputValues(prev => ({ ...prev, [f.key]: e.target.value }))
                  }
                  placeholder={f.label}
                  className="w-full rounded-md border border-neutral-200 px-2.5 py-1.5 text-[12px] outline-none focus:border-violet-400"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {error && <p className="mb-2 text-[12px] text-red-500">{error}</p>}
      {savedMsg && <p className="mb-2 text-[12px] text-green-600">{savedMsg}</p>}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => void handleApprove()}
          disabled={loading || editing || !inputsComplete}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2.5 text-[12px] font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
        >
          {loading ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
          {loading ? 'Starting…' : 'Looks good — go ahead'}
        </button>
        {showSaveTemplate && (
          <button
            type="button"
            onClick={() => void handleSaveTemplate()}
            disabled={savingTpl}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-[12px] font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-60"
          >
            {savingTpl ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
            Save template
          </button>
        )}
      </div>
      <p className="mt-2 text-center text-[10px] text-neutral-400">
        {editing
          ? 'Switch to Preview to run, or save as a reusable template'
          : intakeFields.length > 0
            ? 'Fill in the details above, then confirm to start'
            : 'Nothing runs until you confirm'}
      </p>
    </div>
  )
}
