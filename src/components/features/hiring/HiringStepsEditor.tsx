'use client'

/**
 * The step editor itself - the rows, the ordering, the round details, the automation.
 *
 * Lives here rather than inside the chat card because there are two places a company edits
 * its hiring steps (in chat while opening a role, and on the settings screen afterwards)
 * and they must be the SAME editor. Two copies of a form like this drift within a month:
 * one grows the field the other lacks, and the process you can express in chat stops
 * matching the one you can express in settings.
 *
 * It owns no saving and no fetching. Whoever mounts it decides what a save means - the chat
 * card attaches the steps to one role, the settings screen stores them as the company
 * default - and this only ever hands back the edited list.
 */

import { useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from 'lucide-react'
import type { HiringProcessStep } from '@/lib/api/chat.api'

export type EditorStep = HiringProcessStep & { _id: string }
type OwnerType = NonNullable<HiringProcessStep['owner']>['type']

/** Everything the editor offers comes from the server, so the choices a UI shows are the
 *  ones the validator accepts. A hard-coded list here is a list that goes stale. */
export type StepVocabulary = {
  stages?: { stage: string; label: string; hint: string }[]
  stage_options?: string[]
  interview_modes?: string[]
  actions?: { key: string; label: string; hooks: string[]; needs_approval: boolean }[]
}

// The two moments a step can do something, in the owner's words rather than ours.
const HOOKS = [
  { key: 'on_enter' as const, label: 'When a candidate reaches this step' },
  { key: 'on_exit' as const, label: 'When it is completed' },
]

let nextId = 0
export const withRowIds = (steps: HiringProcessStep[]): EditorStep[] =>
  steps.map(s => ({ ...s, _id: `s${nextId++}` }))

/** `_id` is this editor's row identity for React - it is not part of the process. */
export function withoutRowId(row: EditorStep): HiringProcessStep {
  const step: Partial<EditorStep> = { ...row, name: (row.name ?? '').trim() }
  delete step._id
  return step as HiringProcessStep
}

export function HiringStepsEditor({
  steps,
  setSteps,
  vocab,
}: {
  steps: EditorStep[]
  setSteps: React.Dispatch<React.SetStateAction<EditorStep[]>>
  vocab: StepVocabulary
}) {
  const [openStep, setOpenStep] = useState<string | null>(null)

  const stageLabel = (stage: string) =>
    vocab.stages?.find(s => s.stage === stage)?.label ?? stage
  const stageHint = (stage: string) => vocab.stages?.find(s => s.stage === stage)?.hint ?? ''

  const patch = (id: string, change: Partial<HiringProcessStep>) =>
    setSteps(prev => prev.map(s => (s._id === id ? { ...s, ...change } : s)))

  const move = (index: number, by: number) =>
    setSteps(prev => {
      const to = index + by
      if (to < 0 || to >= prev.length) return prev
      const next = [...prev]
      const [row] = next.splice(index, 1)
      next.splice(to, 0, row)
      return next
    })

  const addStep = () =>
    setSteps(prev => [
      ...prev,
      {
        _id: `s${nextId++}`,
        name: '',
        stage: prev[prev.length - 1]?.stage ?? vocab.stage_options?.[1] ?? 'screened',
        owner: { type: 'human' },
        required: true,
      },
    ])

  return (
    <>
    <div className="space-y-2">
      {steps.map((step, i) => {
        const isInterview = step.stage === 'interviewed'
        const open = openStep === step._id
        const hasActions = (vocab.actions ?? []).length > 0
        return (
          <div key={step._id} className="rounded-lg border border-neutral-200 bg-neutral-50/60 p-2.5">
            <div className="flex items-start gap-2">
              <span className="mt-2 w-4 shrink-0 text-center text-[11px] font-semibold text-neutral-400">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <input
                  value={step.name}
                  onChange={e => patch(step._id, { name: e.target.value })}
                  placeholder="What is this step? e.g. take-home, panel, founder call"
                  className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[13px] outline-none focus:border-neutral-400"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={step.stage}
                    onChange={e => patch(step._id, { stage: e.target.value })}
                    title={stageHint(step.stage)}
                    className="rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11px] text-neutral-700 outline-none focus:border-neutral-400"
                  >
                    {(vocab.stage_options ?? []).map(stage => (
                      <option key={stage} value={stage}>{stageLabel(stage)}</option>
                    ))}
                  </select>
                  <select
                    value={step.owner?.type ?? 'human'}
                    onChange={e =>
                      patch(step._id, {
                        owner: { ...(step.owner ?? {}), type: e.target.value as OwnerType },
                      })
                    }
                    className="rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11px] text-neutral-700 outline-none focus:border-neutral-400"
                  >
                    <option value="human">Run by us</option>
                    <option value="agent">Run by an AI agent</option>
                    <option value="hybrid">AI + us</option>
                  </select>
                  {/* Who exactly. "A human does it" is not something anyone can chase,
                      and "an AI does it" is not something anything can execute. */}
                  <input
                    value={
                      (step.owner?.type === 'human'
                        ? step.owner?.human_role
                        : step.owner?.agent_role) ?? ''
                    }
                    onChange={e =>
                      patch(step._id, {
                        owner: {
                          ...(step.owner ?? { type: 'human' }),
                          type: step.owner?.type ?? 'human',
                          ...(step.owner?.type === 'human'
                            ? { human_role: e.target.value }
                            : { agent_role: e.target.value }),
                        },
                      })
                    }
                    placeholder={
                      step.owner?.type === 'human'
                        ? 'Which role, e.g. Engineering Manager'
                        : 'Which agent'
                    }
                    className="min-w-[10rem] flex-1 rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11px] text-neutral-700 outline-none focus:border-neutral-400"
                  />
                  <button
                    type="button"
                    onClick={() => patch(step._id, { required: !(step.required ?? true) })}
                    className={`rounded-md border px-2 py-1 text-[11px] transition ${
                      step.required ?? true
                        ? 'border-neutral-900 bg-neutral-900 text-white'
                        : 'border-neutral-200 bg-white text-neutral-500'
                    }`}
                  >
                    {step.required ?? true ? 'Required' : 'Optional'}
                  </button>
                  {(isInterview || hasActions) && (
                    <button
                      type="button"
                      onClick={() => setOpenStep(open ? null : step._id)}
                      className="flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11px] text-neutral-600 transition hover:border-neutral-400"
                    >
                      {isInterview ? 'Round details' : 'What happens'}
                      <ChevronDown size={11} className={open ? 'rotate-180 transition' : 'transition'} />
                    </button>
                  )}
                </div>

                {open && hasActions && (
                  <div className="space-y-1.5 rounded-md border border-neutral-200 bg-white p-2">
                    {HOOKS.map(hook => {
                      const available = (vocab.actions ?? []).filter(a =>
                        a.hooks.includes(hook.key))
                      if (available.length === 0) return null
                      const chosen = step[hook.key] ?? []
                      return (
                        <div key={hook.key}>
                          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.04em] text-neutral-400">
                            {hook.label}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {available.map(action => {
                              const on = chosen.includes(action.key)
                              return (
                                <button
                                  key={action.key}
                                  type="button"
                                  onClick={() =>
                                    patch(step._id, {
                                      [hook.key]: on
                                        ? chosen.filter(k => k !== action.key)
                                        : [...chosen, action.key],
                                    })
                                  }
                                  // Marked, not hidden: the owner should know which of
                                  // these reaches the candidate before they switch it on.
                                  title={action.needs_approval
                                    ? 'The candidate sees this — it waits for your approval'
                                    : undefined}
                                  className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                                    on
                                      ? 'border-neutral-900 bg-neutral-900 text-white'
                                      : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'
                                  }`}
                                >
                                  {action.label}
                                  {action.needs_approval && (
                                    <span className={on ? 'ml-1 opacity-70' : 'ml-1 text-neutral-400'}>
                                      · needs approval
                                    </span>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {isInterview && open && (
                  <div className="space-y-1.5 rounded-md border border-neutral-200 bg-white p-2">
                    <div className="flex flex-wrap gap-1.5">
                      {(vocab.interview_modes ?? []).map(mode => {
                        const selected = step.interview?.mode === mode
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() =>
                              patch(step._id, {
                                interview: { ...(step.interview ?? {}), mode: selected ? '' : mode },
                              })
                            }
                            className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                              selected
                                ? 'border-neutral-900 bg-neutral-900 text-white'
                                : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'
                            }`}
                          >
                            {mode}
                          </button>
                        )
                      })}
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min={5}
                        value={step.interview?.duration_minutes ?? ''}
                        onChange={e =>
                          patch(step._id, {
                            interview: {
                              ...(step.interview ?? {}),
                              duration_minutes: Number(e.target.value) || undefined,
                            },
                          })
                        }
                        placeholder="Minutes"
                        className="w-24 rounded-md border border-neutral-200 px-2 py-1.5 text-[12px] outline-none focus:border-neutral-400"
                      />
                      <input
                        value={(step.interview?.panel ?? []).join(', ')}
                        onChange={e =>
                          patch(step._id, {
                            interview: {
                              ...(step.interview ?? {}),
                              panel: e.target.value.split(',').map(p => p.trim()).filter(Boolean),
                            },
                          })
                        }
                        placeholder="Who runs it (comma separated)"
                        className="min-w-0 flex-1 rounded-md border border-neutral-200 px-2 py-1.5 text-[12px] outline-none focus:border-neutral-400"
                      />
                    </div>
                    <input
                      value={step.interview?.focus ?? ''}
                      onChange={e =>
                        patch(step._id, {
                          interview: { ...(step.interview ?? {}), focus: e.target.value },
                        })
                      }
                      placeholder="What this round is meant to find out"
                      className="w-full rounded-md border border-neutral-200 px-2 py-1.5 text-[12px] outline-none focus:border-neutral-400"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="flex items-center gap-1.5 text-[11px] text-neutral-600">
                        Write-ups needed
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={step.interview?.required_reviewers ?? ''}
                          onChange={e =>
                            patch(step._id, {
                              interview: {
                                ...(step.interview ?? {}),
                                required_reviewers: Number(e.target.value) || undefined,
                              },
                            })
                          }
                          className="w-14 rounded-md border border-neutral-200 px-2 py-1 text-[12px] outline-none focus:border-neutral-400"
                        />
                      </label>
                      {/* A take-home needs no slot; a panel does. It decides whether a
                          stalled round is waiting on us or on the candidate. */}
                      <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-neutral-600">
                        <input
                          type="checkbox"
                          checked={step.interview?.calendar_required ?? false}
                          onChange={e =>
                            patch(step._id, {
                              interview: {
                                ...(step.interview ?? {}),
                                calendar_required: e.target.checked,
                              },
                            })
                          }
                          className="h-3.5 w-3.5 accent-neutral-900"
                        />
                        Needs a booked slot
                      </label>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  className="rounded p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-30"
                  aria-label="Move step up"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === steps.length - 1}
                  className="rounded p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-30"
                  aria-label="Move step down"
                >
                  <ArrowDown size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => setSteps(prev => prev.filter(s => s._id !== step._id))}
                  className="rounded p-1 text-neutral-400 transition hover:bg-red-50 hover:text-red-500"
                  aria-label="Remove step"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          </div>
        )
      })}
    </div>

    <button
      type="button"
      onClick={addStep}
      className="mt-2 flex items-center gap-1.5 rounded-lg border border-dashed border-neutral-300 px-3 py-1.5 text-[12px] font-medium text-neutral-600 transition hover:border-neutral-400 hover:text-neutral-900"
    >
      <Plus size={12} /> Add a step
    </button>
    </>
  )
}

export default HiringStepsEditor
