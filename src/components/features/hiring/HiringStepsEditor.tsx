'use client'

/**
 * The hiring process, edited the way it is actually thought about: the pipeline first, one
 * step at a time second.
 *
 * The first version was a scrolling list of every step fully expanded. It worked, and it
 * read as a form - you could not see the shape of your own process without scrolling
 * through its internals, which is the one thing you came here to look at. So the pipeline
 * runs across the top and stays visible, and the panel below edits whichever step is
 * selected. Ten rounds stay as legible as three.
 *
 * Two smaller decisions with the same reasoning behind them:
 *
 *   - **Automation is numbered, not a bag of chips.** These fire in order, and an unordered
 *     set of toggles hides the only property that matters once two of them touch the
 *     candidate.
 *   - **Where it goes is part of the step.** Pass, fail and hold were configurable in the
 *     data and invisible here, so every process silently ran the defaults. A branch nobody
 *     can see is a branch nobody chose.
 *
 * Shared by the chat card and the settings screen. Two copies of an editor this size drift
 * within a month, and the process you can express in chat stops matching the one you can
 * express in settings.
 */

import { useState } from 'react'
import {
  ArrowRight, Bell, Calendar, CalendarClock, ChevronLeft, ChevronRight, ClipboardList,
  Mail, Plus, Trash2, UserRound,
} from 'lucide-react'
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
  /** Agents that exist in this workspace, so a step can be handed to one by name. */
  agents?: { role: string; name?: string | null }[]
}

const HOOKS = [
  { key: 'on_enter' as const, label: 'When a candidate reaches this step' },
  { key: 'on_exit' as const, label: 'When it is completed' },
]

/** What each action DOES, at a glance. Presentation only - the vocabulary is the server's,
 *  and an action with no icon here still works, it just gets the fallback. */
const ACTION_ICON: Record<string, typeof Mail> = {
  notify_owner: Bell,
  request_interview_slots: CalendarClock,
  offer_interview_times: Calendar,
  request_scorecards: ClipboardList,
  notify_candidate: Mail,
}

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
  const [selectedId, setSelectedId] = useState<string | null>(steps[0]?._id ?? null)

  const found = steps.findIndex(s => s._id === selectedId)
  const index = found >= 0 ? found : 0
  const step: EditorStep | undefined = steps[index]

  const stageLabel = (stage: string) =>
    vocab.stages?.find(s => s.stage === stage)?.label ?? stage
  const stageHint = (stage: string) => vocab.stages?.find(s => s.stage === stage)?.hint ?? ''

  const patch = (id: string, change: Partial<HiringProcessStep>) =>
    setSteps(prev => prev.map(s => (s._id === id ? { ...s, ...change } : s)))

  const move = (by: number) =>
    setSteps(prev => {
      const to = index + by
      if (to < 0 || to >= prev.length) return prev
      const next = [...prev]
      const [row] = next.splice(index, 1)
      next.splice(to, 0, row)
      return next
    })

  const addStep = () => {
    const row: EditorStep = {
      _id: `s${nextId++}`,
      name: '',
      stage: steps[steps.length - 1]?.stage ?? vocab.stage_options?.[1] ?? 'screened',
      owner: { type: 'human' },
      required: true,
    }
    setSteps(prev => [...prev, row])
    setSelectedId(row._id)
  }

  const removeStep = () => {
    if (!step) return
    const fallback = steps[index - 1]?._id ?? steps[index + 1]?._id ?? null
    setSteps(prev => prev.filter(s => s._id !== step._id))
    setSelectedId(fallback)
  }

  const toggleAction = (hook: 'on_enter' | 'on_exit', key: string) => {
    if (!step) return
    const chosen = step[hook] ?? []
    patch(step._id, {
      [hook]: chosen.includes(key) ? chosen.filter(k => k !== key) : [...chosen, key],
    })
  }

  const ownerValue = step?.owner?.type === 'agent' && step.owner.agent_role
    ? `agent:${step.owner.agent_role}`
    : step?.owner?.type ?? 'human'

  const setOwner = (value: string) => {
    if (!step) return
    if (value.startsWith('agent:')) {
      patch(step._id, { owner: { type: 'agent', agent_role: value.slice(6) } })
      return
    }
    patch(step._id, { owner: { type: value as OwnerType } })
  }

  const isInterview = step?.stage === 'interviewed'

  return (
    <div className="space-y-2.5">
      {/* ── The pipeline, always visible ──────────────────────────────────── */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {steps.map((s, i) => (
          <div key={s._id} className="flex shrink-0 items-center gap-1">
            {i > 0 && <ChevronRight size={12} className="shrink-0 text-neutral-300" />}
            <button
              type="button"
              onClick={() => setSelectedId(s._id)}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] transition ${
                s._id === step?._id
                  ? 'border-neutral-900 bg-neutral-900 text-white'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
              }`}
            >
              <span className={s._id === step?._id ? 'opacity-60' : 'text-neutral-400'}>
                {i + 1}
              </span>
              {s.name?.trim() || 'Untitled step'}
              {s.required === false && (
                <span className={`text-[10px] ${s._id === step?._id ? 'opacity-60' : 'text-neutral-400'}`}>
                  optional
                </span>
              )}
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={addStep}
          className="ml-1 flex shrink-0 items-center gap-1 rounded-lg border border-dashed border-neutral-300 px-2.5 py-1.5 text-[12px] font-medium text-neutral-600 transition hover:border-neutral-500 hover:text-neutral-900"
        >
          <Plus size={12} /> Add
        </button>
      </div>

      {!step ? (
        <p className="rounded-lg border border-dashed border-neutral-300 px-3 py-6 text-center text-[12px] text-neutral-500">
          No steps yet. Add the first one candidates go through.
        </p>
      ) : (
        <div className="rounded-lg border border-neutral-200 bg-neutral-50/60 p-3">
          {/* ── Name and position ──────────────────────────────────────── */}
          <div className="flex items-center gap-1.5">
            <input
              value={step.name}
              onChange={e => patch(step._id, { name: e.target.value })}
              placeholder="What is this step? e.g. take-home, panel, founder call"
              className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[13px] font-medium outline-none focus:border-neutral-400"
            />
            <button type="button" onClick={() => move(-1)} disabled={index === 0}
              aria-label="Move earlier"
              className="rounded-md border border-neutral-200 bg-white p-1.5 text-neutral-500 transition hover:text-neutral-900 disabled:opacity-30">
              <ChevronLeft size={13} />
            </button>
            <button type="button" onClick={() => move(1)} disabled={index === steps.length - 1}
              aria-label="Move later"
              className="rounded-md border border-neutral-200 bg-white p-1.5 text-neutral-500 transition hover:text-neutral-900 disabled:opacity-30">
              <ChevronRight size={13} />
            </button>
            <button type="button" onClick={removeStep} aria-label="Remove step"
              className="rounded-md border border-neutral-200 bg-white p-1.5 text-neutral-400 transition hover:border-red-200 hover:text-red-500">
              <Trash2 size={13} />
            </button>
          </div>

          {/* ── Stage, owner, required, chase ──────────────────────────── */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <select
              value={step.stage}
              onChange={e => patch(step._id, { stage: e.target.value })}
              // The one control here that is ours rather than theirs, so it says so.
              title={`Counts as ${stageLabel(step.stage)}${stageHint(step.stage) ? ` — ${stageHint(step.stage)}` : ''}. Reporting and the fairness audit read this, not the step name.`}
              className="rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11.5px] text-neutral-700 outline-none focus:border-neutral-400"
            >
              {(vocab.stage_options ?? []).map(stage => (
                <option key={stage} value={stage}>Counts as: {stageLabel(stage)}</option>
              ))}
            </select>

            <select
              value={ownerValue}
              onChange={e => setOwner(e.target.value)}
              // Says what it actually does. Naming an agent here does NOT hand the step to
              // that agent to run - nothing dispatches a step yet - and a picker that
              // implied otherwise would have people waiting on work nobody had started.
              title="Who this step belongs to. It shows on the task and in the chase reminder; the automation below runs either way."
              className="max-w-60 rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11.5px] text-neutral-700 outline-none focus:border-neutral-400"
            >
              <option value="human">Owner: a person</option>
              <option value="hybrid">Owner: a person + AI</option>
              {(vocab.agents ?? []).map(a => (
                <option key={a.role} value={`agent:${a.role}`}>
                  Owner: {a.name || a.role.replace(/_/g, ' ')} (AI)
                </option>
              ))}
              {(vocab.agents ?? []).length === 0 && (
                <option value="agent">Owner: an AI agent</option>
              )}
            </select>

            {(step.owner?.type === 'human' || step.owner?.type === 'hybrid') && (
              <input
                value={step.owner?.human_role ?? ''}
                onChange={e =>
                  patch(step._id, {
                    owner: {
                      ...(step.owner ?? { type: 'human' }),
                      type: step.owner?.type ?? 'human',
                      human_role: e.target.value,
                    },
                  })
                }
                placeholder="Which role, e.g. Engineering Manager"
                className="min-w-44 flex-1 rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11.5px] text-neutral-700 outline-none focus:border-neutral-400"
              />
            )}

            <label className="flex cursor-pointer items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11.5px] text-neutral-700">
              <input
                type="checkbox"
                checked={step.required ?? true}
                onChange={e => patch(step._id, { required: e.target.checked })}
                className="h-3.5 w-3.5 accent-neutral-900"
              />
              Required
            </label>

            {/* Read by the overdue sweep. A number nothing reads is a promise nobody keeps. */}
            <label className="flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11.5px] text-neutral-600">
              Chase after
              <input
                type="number"
                min={1}
                value={step.sla_days ?? ''}
                onChange={e => patch(step._id, { sla_days: Number(e.target.value) || undefined })}
                placeholder="—"
                className="w-11 rounded border border-neutral-200 px-1 py-0.5 text-[11.5px] outline-none focus:border-neutral-400"
              />
              days
            </label>
          </div>

          {/* ── The round ──────────────────────────────────────────────── */}
          {isInterview && (
            <div className="mt-2 rounded-md border border-neutral-200 bg-white p-2">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                The round
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(vocab.interview_modes ?? []).map(mode => {
                  const on = step.interview?.mode === mode
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        patch(step._id, {
                          interview: { ...(step.interview ?? {}), mode: on ? '' : mode },
                        })
                      }
                      className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                        on
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'
                      }`}
                    >
                      {mode}
                    </button>
                  )
                })}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <input
                  type="number" min={5}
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
                  className="w-20 rounded-md border border-neutral-200 px-2 py-1 text-[11.5px] outline-none focus:border-neutral-400"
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
                  placeholder="Who is in the room (comma separated)"
                  className="min-w-0 flex-1 rounded-md border border-neutral-200 px-2 py-1 text-[11.5px] outline-none focus:border-neutral-400"
                />
                <label className="flex items-center gap-1.5 text-[11.5px] text-neutral-600">
                  <input
                    type="number" min={1} max={10}
                    value={step.interview?.required_reviewers ?? ''}
                    onChange={e =>
                      patch(step._id, {
                        interview: {
                          ...(step.interview ?? {}),
                          required_reviewers: Number(e.target.value) || undefined,
                        },
                      })
                    }
                    className="w-11 rounded border border-neutral-200 px-1 py-0.5 text-[11.5px] outline-none focus:border-neutral-400"
                  />
                  write-ups
                </label>
                <label className="flex cursor-pointer items-center gap-1.5 text-[11.5px] text-neutral-600">
                  <input
                    type="checkbox"
                    checked={step.interview?.calendar_required ?? false}
                    onChange={e =>
                      patch(step._id, {
                        interview: { ...(step.interview ?? {}), calendar_required: e.target.checked },
                      })
                    }
                    className="h-3.5 w-3.5 accent-neutral-900"
                  />
                  Needs a slot
                </label>
              </div>
              <input
                value={step.interview?.focus ?? ''}
                onChange={e =>
                  patch(step._id, {
                    interview: { ...(step.interview ?? {}), focus: e.target.value },
                  })
                }
                placeholder="What this round is meant to find out"
                className="mt-1.5 w-full rounded-md border border-neutral-200 px-2 py-1 text-[11.5px] outline-none focus:border-neutral-400"
              />
            </div>
          )}

          {/* ── What happens, in the order it happens ──────────────────── */}
          {(vocab.actions ?? []).length > 0 && (
            <div className="mt-2 rounded-md border border-neutral-200 bg-white p-2">
              {HOOKS.map(hook => {
                const available = (vocab.actions ?? []).filter(a => a.hooks.includes(hook.key))
                if (available.length === 0) return null
                const chosen = step[hook.key] ?? []
                return (
                  <div key={hook.key} className="mb-1.5 last:mb-0">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                      {hook.label}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {available.map(action => {
                        const at = chosen.indexOf(action.key)
                        const on = at >= 0
                        const Icon = ACTION_ICON[action.key] ?? UserRound
                        return (
                          <button
                            key={action.key}
                            type="button"
                            onClick={() => toggleAction(hook.key, action.key)}
                            title={action.needs_approval
                              ? 'The candidate sees this — it waits for your approval'
                              : 'Runs on its own'}
                            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition ${
                              on
                                ? 'border-neutral-900 bg-neutral-900 text-white'
                                : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'
                            }`}
                          >
                            {/* The number IS the firing order - the property that matters
                                most once two of these touch the candidate. */}
                            {on && <span className="opacity-60">{at + 1}</span>}
                            <Icon size={11} className={on ? '' : 'text-neutral-400'} />
                            {action.label}
                            {action.needs_approval && (
                              <span className={on ? 'opacity-60' : 'text-neutral-400'}>
                                · approval
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
              <p className="mt-1 text-[10.5px] leading-snug text-neutral-400">
                These run on their own, whoever the step belongs to — assigning it to an
                agent does not make that agent run them.
              </p>
            </div>
          )}

          {/* ── Where it goes ──────────────────────────────────────────── */}
          <div className="mt-2 rounded-md border border-neutral-200 bg-white p-2">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Where it goes
            </p>
            <div className="flex flex-col gap-1.5 text-[11.5px] text-neutral-700">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="w-9 font-semibold text-[#00875a]">Pass</span>
                <ArrowRight size={11} className="text-neutral-300" />
                <select
                  value={step.on_pass ?? ''}
                  onChange={e => patch(step._id, { on_pass: e.target.value || undefined })}
                  className="rounded-md border border-neutral-200 px-2 py-1 text-[11.5px] outline-none focus:border-neutral-400"
                >
                  <option value="">
                    {steps[index + 1]?.name?.trim()
                      ? `${steps[index + 1].name.trim()} (next step)`
                      : 'Process complete'}
                  </option>
                  {/* Forward only. A pass pointing backwards is a loop with a real person
                      waiting inside it, and the server refuses it anyway. */}
                  {steps.slice(index + 2).map(s => (
                    <option key={s._id} value={s.key ?? ''} disabled={!s.key}>
                      Skip to {s.name?.trim() || 'untitled step'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="w-9 font-semibold text-red-500">Fail</span>
                <ArrowRight size={11} className="text-neutral-300" />
                <select
                  value={step.on_fail ?? 'rejected'}
                  onChange={e => patch(step._id, { on_fail: e.target.value })}
                  className="rounded-md border border-neutral-200 px-2 py-1 text-[11.5px] outline-none focus:border-neutral-400"
                >
                  <option value="rejected">Application ends</option>
                  {steps.filter(s => s.key && s._id !== step._id).map(s => (
                    <option key={s._id} value={s.key}>
                      Back to {s.name?.trim() || 'untitled step'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5 text-neutral-500">
                <span className="w-9 font-semibold text-[#b35c00]">Hold</span>
                <ArrowRight size={11} className="text-neutral-300" />
                <span>Stays here, and the chase clock stops</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default HiringStepsEditor
