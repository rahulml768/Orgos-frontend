'use client'

/**
 * How this company hires - the version you edit outside a conversation.
 *
 * The chat card asks for a process while a role is being opened, which is the right moment
 * to ASK and the wrong moment to redesign. This is where the answer is revisited: change
 * the default every future role starts from, and say when the company can actually
 * interview.
 *
 * Those two live on one screen on purpose. A process with a "Panel — needs a booked slot"
 * step and no working hours recorded is a process that quietly falls back to asking a
 * person every single time, and the owner would have no way to see why.
 */

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, CalendarClock, Check, Loader2, Save } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import {
  HiringStepsEditor, withRowIds, withoutRowId, type EditorStep,
} from '@/components/features/hiring/HiringStepsEditor'
import {
  hiringApi, type HiringProcessCatalog, type HiringScheduling,
} from '@/lib/api/hiring.api'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** The browser's own zone, offered as the obvious first guess for the field - suggested,
 *  never written on the owner's behalf. */
function localZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''
  } catch {
    return ''
  }
}

export default function HiringProcessSettingsPage() {
  const { getToken } = useAuthToken()
  const [catalog, setCatalog] = useState<HiringProcessCatalog | null>(null)
  const [steps, setSteps] = useState<EditorStep[]>([])
  const [processId, setProcessId] = useState<string | null>(null)
  const [name, setName] = useState('Our hiring process')
  const [scheduling, setScheduling] = useState<HiringScheduling | null>(null)
  const [preview, setPreview] = useState<string[] | null>(null)
  const [previewError, setPreviewError] = useState('')
  const [saving, setSaving] = useState<'process' | 'scheduling' | null>(null)
  const [saved, setSaved] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  // Three situations that used to render identically as an empty card: nothing saved yet,
  // a load that failed, and a genuinely empty process. Only the first one is normal.
  const [unsaved, setUnsaved] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)

  const load = useCallback(async () => {
    const token = await getToken()
    if (!token) return
    const [cat, sched] = await Promise.all([
      hiringApi.listProcesses(token).catch(() => null),
      hiringApi.getScheduling(token).catch(() => null),
    ])
    if (cat) {
      setCatalog(cat)
      const preferred = cat.processes.find(p => p.is_default) ?? cat.processes[0]
      if (preferred) {
        setSteps(withRowIds(preferred.steps ?? []))
        setProcessId(preferred.id ?? null)
        setName(preferred.name ?? 'Our hiring process')
        setUnsaved(false)
      } else {
        // Nothing saved. Open with the skeleton rather than a blank card - a screen showing
        // an empty box and calling it a process teaches nothing about what a step is, and
        // nobody designs one from nothing on the way to something else.
        setSteps(withRowIds(cat.starter ?? []))
        setUnsaved(true)
      }
    } else {
      setLoadFailed(true)
    }
    if (sched) setScheduling(sched)
    setLoading(false)
  }, [getToken])

  useEffect(() => {
    let alive = true
    getToken()
      .then(token => (token
        ? Promise.all([
            hiringApi.listProcesses(token).catch(() => null),
            hiringApi.getScheduling(token).catch(() => null),
          ])
        : null))
      .then(result => {
        if (!alive || !result) return
        const [cat, sched] = result
        if (cat) {
          setCatalog(cat)
          const preferred = cat.processes.find(p => p.is_default) ?? cat.processes[0]
          if (preferred) {
            setSteps(withRowIds(preferred.steps ?? []))
            setProcessId(preferred.id ?? null)
            setName(preferred.name ?? 'Our hiring process')
          } else {
            setSteps(withRowIds(cat.starter ?? []))
            setUnsaved(true)
          }
        } else {
          setLoadFailed(true)
        }
        if (sched) setScheduling(sched)
      })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [getToken])

  const saveProcess = async () => {
    setSaving('process'); setError(''); setSaved('')
    try {
      const token = await getToken()
      if (!token) return
      const cleaned = steps.filter(s => (s.name ?? '').trim())
      if (cleaned.length === 0) {
        setError('Add at least one step.')
        return
      }
      const result = await hiringApi.saveProcess(token, {
        name,
        steps: cleaned.map(withoutRowId),
        process_id: processId,
        make_default: true,
      })
      setProcessId(result.process?.id ?? processId)
      setUnsaved(false)
      setSaved(result.reordered
        ? 'Saved — steps were put back into pipeline order'
        : 'Saved as your default process')
      if (result.errors?.length) setError(result.errors[0])
      await load()
    } catch (e) {
      setError((e as { message?: string }).message ?? 'Could not save the process')
    } finally {
      setSaving(null)
    }
  }

  const saveScheduling = async () => {
    if (!scheduling) return
    setSaving('scheduling'); setError(''); setSaved(''); setPreview(null)
    try {
      const token = await getToken()
      if (!token) return
      const result = await hiringApi.saveScheduling(token, scheduling)
      setScheduling(result.scheduling)
      setSaved('Interview hours saved')
    } catch (e) {
      setError((e as { message?: string }).message ?? 'Could not save the hours')
    } finally {
      setSaving(null)
    }
  }

  const showPreview = async () => {
    setPreview(null); setPreviewError('')
    try {
      const token = await getToken()
      if (!token) return
      const result = await hiringApi.previewSlots(token)
      setPreview(result.slots)
    } catch (e) {
      setPreviewError((e as { message?: string }).message
        ?? 'No times could be proposed with these hours')
    }
  }

  const patchSched = (change: Partial<HiringScheduling>) =>
    setScheduling(prev => (prev ? { ...prev, ...change } : prev))

  const toggleDay = (day: number) =>
    patchSched({
      work_days: scheduling?.work_days?.includes(day)
        ? scheduling.work_days.filter(d => d !== day)
        : [...(scheduling?.work_days ?? []), day].sort(),
    })

  return (
    <div className="mx-auto max-w-3xl px-5 py-6">
      <Link href="/hiring" className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#676879] transition hover:text-[#323338]">
        <ArrowLeft size={13} /> Back to hiring
      </Link>

      <h1 className="text-[20px] font-bold tracking-[-0.02em] text-[#323338]">How you hire</h1>
      <p className="mt-1 text-[13px] text-[#676879]">
        The steps every new role starts from, and when this company can interview. Roles
        already open keep the process they were opened with — changing this does not move
        anyone mid-pipeline.
      </p>

      {loading ? (
        <p className="mt-8 text-[13px] text-[#9aa0b3]">Loading…</p>
      ) : (
        <>
          {/* ── The steps ─────────────────────────────────────────────────── */}
          <section className="mt-6 rounded-[12px] border border-[#e6e9ef] bg-white p-4">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="What you call this process"
              className="mb-3 w-full rounded-lg border border-neutral-200 px-3 py-2 text-[13px] font-semibold outline-none focus:border-neutral-400"
            />
            {unsaved && (
              <p className="mb-2 rounded-[8px] border border-[#f0d9b5] bg-[#fff8ec] px-3 py-2 text-[11.5px] text-[#b35c00]">
                Nothing saved yet — this is a starting point. Edit it into how you actually
                hire, then save. Until you do, every new role is drafted from scratch.
              </p>
            )}
            {loadFailed && (
              <p className="mb-2 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] text-red-600">
                Could not load your saved process. Saving here would replace it — reload
                before editing.
              </p>
            )}
            <HiringStepsEditor steps={steps} setSteps={setSteps} vocab={catalog ?? {}} />
            <button
              type="button"
              onClick={() => void saveProcess()}
              disabled={saving !== null}
              className="mt-4 flex items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
            >
              {saving === 'process'
                ? <Loader2 size={12} className="animate-spin" />
                : <Save size={12} />}
              Save as our default
            </button>
          </section>

          {/* ── When we can interview ─────────────────────────────────────── */}
          <section className="mt-5 rounded-[12px] border border-[#e6e9ef] bg-white p-4">
            <div className="mb-1 flex items-center gap-2">
              <CalendarClock size={15} className="text-[#0073ea]" />
              <h2 className="text-[14px] font-semibold text-[#323338]">Interview hours</h2>
              {scheduling?.configured ? (
                <span className="rounded-full bg-[#e3f7ee] px-2 py-0.5 text-[10px] font-semibold text-[#00875a]">
                  Times can be proposed automatically
                </span>
              ) : (
                <span className="rounded-full bg-[#fff4e4] px-2 py-0.5 text-[10px] font-semibold text-[#b35c00]">
                  Not set — scheduling stays manual
                </span>
              )}
            </div>
            <p className="mb-3 text-[12px] text-[#676879]">
              Until a time zone is recorded here, nothing proposes times to a candidate —
              a step that needs a slot raises a task for a person instead. That is
              deliberate: guessing a zone is how somebody is offered 3am.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-[11px] font-medium text-[#676879]">
                Time zone (IANA)
                <input
                  value={scheduling?.timezone ?? ''}
                  onChange={e => patchSched({ timezone: e.target.value })}
                  placeholder={localZone() || 'Asia/Kolkata'}
                  className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2 text-[13px] outline-none focus:border-neutral-400"
                />
                {!scheduling?.timezone && localZone() && (
                  <button
                    type="button"
                    onClick={() => patchSched({ timezone: localZone() })}
                    className="mt-1 text-[11px] font-medium text-[#0073ea] hover:underline"
                  >
                    Use {localZone()}
                  </button>
                )}
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-[11px] font-medium text-[#676879]">
                  Day starts
                  <input
                    type="time"
                    value={scheduling?.work_start ?? '10:00'}
                    onChange={e => patchSched({ work_start: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-neutral-200 px-2 py-2 text-[13px] outline-none focus:border-neutral-400"
                  />
                </label>
                <label className="text-[11px] font-medium text-[#676879]">
                  Day ends
                  <input
                    type="time"
                    value={scheduling?.work_end ?? '18:00'}
                    onChange={e => patchSched({ work_end: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-neutral-200 px-2 py-2 text-[13px] outline-none focus:border-neutral-400"
                  />
                </label>
              </div>
            </div>

            <p className="mt-3 text-[11px] font-medium text-[#676879]">Working days</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {DAYS.map((label, day) => {
                const on = scheduling?.work_days?.includes(day)
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                      on
                        ? 'border-[#323338] bg-[#323338] text-white'
                        : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="text-[11px] font-medium text-[#676879]">
                Earliest, in hours
                <input
                  type="number"
                  min={0}
                  value={scheduling?.lead_time_hours ?? 24}
                  onChange={e => patchSched({ lead_time_hours: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2 text-[13px] outline-none focus:border-neutral-400"
                />
              </label>
              <label className="text-[11px] font-medium text-[#676879]">
                Look ahead, days
                <input
                  type="number"
                  min={1}
                  value={scheduling?.horizon_days ?? 10}
                  onChange={e => patchSched({ horizon_days: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2 text-[13px] outline-none focus:border-neutral-400"
                />
              </label>
              <label className="text-[11px] font-medium text-[#676879]">
                Options offered
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={scheduling?.options_offered ?? 4}
                  onChange={e => patchSched({ options_offered: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2 text-[13px] outline-none focus:border-neutral-400"
                />
              </label>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void saveScheduling()}
                disabled={saving !== null}
                className="flex items-center gap-1.5 rounded-lg bg-gray-900 px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
              >
                {saving === 'scheduling'
                  ? <Loader2 size={12} className="animate-spin" />
                  : <Save size={12} />}
                Save hours
              </button>
              {/* Shown before anyone is sent anything - the only honest way to check that
                  these hours produce times a person would actually accept. */}
              <button
                type="button"
                onClick={() => void showPreview()}
                className="rounded-lg border border-[#d7dae2] px-3 py-2 text-[12px] font-medium text-[#323338] transition hover:border-[#0073ea] hover:text-[#0073ea]"
              >
                Preview the times a candidate would see
              </button>
            </div>

            {preview && (
              <ul className="mt-3 space-y-1">
                {preview.map(iso => (
                  <li key={iso} className="text-[12px] text-[#323338]">
                    {new Date(iso).toLocaleString(undefined, {
                      weekday: 'short', day: 'numeric', month: 'short',
                      hour: 'numeric', minute: '2-digit',
                    })}
                  </li>
                ))}
                <li className="pt-1 text-[11px] text-[#9aa0b3]">
                  Shown in your time zone. Candidates see them in theirs.
                </li>
              </ul>
            )}
            {previewError && <p className="mt-2 text-[12px] text-red-500">{previewError}</p>}
          </section>

          {saved && (
            <p className="mt-3 flex items-center gap-1.5 text-[12px] text-[#00875a]">
              <Check size={13} /> {saved}
            </p>
          )}
          {error && <p className="mt-3 text-[12px] text-red-500">{error}</p>}
        </>
      )}
    </div>
  )
}
