'use client'

import { useCallback, useEffect, useState } from 'react'
import type { WorkflowPlan, WorkflowPlanStep } from '@/lib/api/chat.api'
import type { WorkflowRoleOption } from '@/lib/api/workflows.api'
import {
  GripVertical,
  Trash2,
  Plus,
  User,
  ShieldCheck,
  Loader2,
} from 'lucide-react'

function newStepId() {
  return `step_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
}

function reorder<T>(list: T[], from: number, to: number): T[] {
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export function createBlankPlan(departmentId: string, departmentName: string): WorkflowPlan {
  const id = newStepId()
  return {
    type: 'workflow_plan',
    plan_id: crypto.randomUUID(),
    department_id: departmentId,
    department: departmentName,
    name: 'Custom workflow',
    description: 'Drag steps to reorder, edit tasks, then run.',
    source: 'generated',
    slug: `gen-${id}`,
    steps: [
      {
        id,
        kind: 'agent',
        role: 'marketing_director',
        agent_name: 'Alex',
        task_preview: 'Plan the campaign approach',
      },
      {
        id: newStepId(),
        kind: 'approval',
        title: 'Your approval',
        task_preview: 'Review before publishing',
      },
    ],
    phases: [],
    inputs: {},
  }
}

type Props = {
  steps: WorkflowPlanStep[]
  roles: WorkflowRoleOption[]
  onChange: (steps: WorkflowPlanStep[]) => void
  onRebuild?: (steps: WorkflowPlanStep[]) => Promise<void>
  compact?: boolean
}

export default function WorkflowStepEditor({
  steps,
  roles,
  onChange,
  onRebuild,
  compact = false,
}: Props) {
  const [localSteps, setLocalSteps] = useState(steps)
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [rebuilding, setRebuilding] = useState(false)

  useEffect(() => {
    setLocalSteps(steps)
  }, [steps])

  const commitRebuild = useCallback(
    async (next: WorkflowPlanStep[]) => {
      setLocalSteps(next)
      onChange(next)
      if (onRebuild) {
        setRebuilding(true)
        try {
          await onRebuild(next)
        } finally {
          setRebuilding(false)
        }
      }
    },
    [onChange, onRebuild],
  )

  const patchLocal = (idx: number, patch: Partial<WorkflowPlanStep>) => {
    setLocalSteps(prev => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)))
  }

  const flushTextEdits = async () => {
    if (JSON.stringify(localSteps) !== JSON.stringify(steps)) {
      await commitRebuild(localSteps)
    }
  }

  const handleDrop = async (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null)
      return
    }
    await commitRebuild(reorder(localSteps, dragIdx, targetIdx))
    setDragIdx(null)
  }

  const removeStep = async (idx: number) => {
    if (localSteps.length <= 1) return
    await commitRebuild(localSteps.filter((_, i) => i !== idx))
  }

  const addAgentStep = async () => {
    const role = roles[0]?.role ?? 'content_writer'
    const label = roles.find(r => r.role === role)?.label ?? 'Specialist'
    await commitRebuild([
      ...localSteps,
      {
        id: newStepId(),
        kind: 'agent',
        role,
        agent_name: label,
        task_preview: 'Describe what this step should do',
      },
    ])
  }

  const addApprovalStep = async () => {
    await commitRebuild([
      ...localSteps,
      {
        id: newStepId(),
        kind: 'approval',
        title: 'Your approval',
        task_preview: 'Pauses before risky actions',
      },
    ])
  }

  return (
    <div className="relative">
      {rebuilding && (
        <div className="absolute right-0 top-0 flex items-center gap-1 text-[10px] text-violet-600">
          <Loader2 size={10} className="animate-spin" />
          Updating…
        </div>
      )}

      <div className={`space-y-2 ${compact ? '' : 'rounded-xl border border-neutral-200 bg-neutral-50/50 p-3'}`}>
        {localSteps.map((step, idx) => (
          <div
            key={step.id ?? `step-${idx}`}
            draggable
            onDragStart={() => setDragIdx(idx)}
            onDragOver={e => e.preventDefault()}
            onDrop={() => void handleDrop(idx)}
            className={`group rounded-lg border bg-white shadow-sm transition ${
              dragIdx === idx ? 'border-violet-400 opacity-60' : 'border-neutral-200'
            }`}
          >
            <div className="flex items-start gap-2 p-3">
              <button
                type="button"
                className="mt-1 cursor-grab touch-none text-neutral-300 hover:text-neutral-500 active:cursor-grabbing"
                aria-label="Drag to reorder"
                onMouseDown={() => setDragIdx(idx)}
              >
                <GripVertical size={16} />
              </button>

              <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-[10px] font-bold text-neutral-500">
                {idx + 1}
              </span>

              <div className="min-w-0 flex-1 space-y-2">
                {step.kind === 'approval' ? (
                  <>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800">
                      <ShieldCheck size={12} />
                      Approval gate
                    </div>
                    <input
                      value={step.title ?? ''}
                      onChange={e => patchLocal(idx, { title: e.target.value })}
                      onBlur={() => void flushTextEdits()}
                      placeholder="Approval title"
                      className="w-full rounded-md border border-neutral-200 px-2 py-1.5 text-[12px] outline-none focus:border-violet-400"
                    />
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-700">
                      <User size={12} />
                      Agent step
                    </div>
                    <select
                      value={step.role ?? ''}
                      onChange={e => {
                        const role = e.target.value
                        const label = roles.find(r => r.role === role)?.label
                        void commitRebuild(
                          localSteps.map((s, i) =>
                            i === idx ? { ...s, role, agent_name: label } : s,
                          ),
                        )
                      }}
                      className="w-full rounded-md border border-neutral-200 px-2 py-1.5 text-[12px] outline-none focus:border-violet-400"
                    >
                      {roles.map(r => (
                        <option key={r.role} value={r.role}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                    <textarea
                      value={step.task_preview ?? ''}
                      onChange={e => patchLocal(idx, { task_preview: e.target.value })}
                      onBlur={() => void flushTextEdits()}
                      rows={compact ? 2 : 3}
                      placeholder="What should this agent do?"
                      className="w-full resize-none rounded-md border border-neutral-200 px-2 py-1.5 text-[12px] outline-none focus:border-violet-400"
                    />
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => void removeStep(idx)}
                disabled={localSteps.length <= 1}
                className="mt-1 rounded p-1 text-neutral-300 hover:bg-red-50 hover:text-red-500 disabled:opacity-30"
                aria-label="Remove step"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void addAgentStep()}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50"
        >
          <Plus size={12} />
          Add agent step
        </button>
        <button
          type="button"
          onClick={() => void addApprovalStep()}
          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
        >
          <Plus size={12} />
          Add approval
        </button>
      </div>

      <p className="mt-2 text-[10px] text-neutral-400">
        Drag the handle to reorder steps. Changes update phases automatically.
      </p>
    </div>
  )
}
