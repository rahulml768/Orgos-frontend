'use client'

import { useState, useEffect } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { tasksApi, type CreateTaskPayload } from '@/lib/api/tasks.api'
import type { Task } from '@/types'
import { MarkdownText } from '@/components/ui/MarkdownText'
import {
  CheckSquare, Plus, Circle, CheckCircle2, Clock,
  XCircle, RefreshCw, Building2, User, X, CalendarClock, AlertTriangle,
  Sparkles, Loader2, UserCircle2, GitBranch, Clock3,
} from 'lucide-react'

// A delegated task's title looks like "[Marketing] …" — those carry a deliverable.
const isDelegated = (t: Task) => /^\[.+?\]/.test(t.title)

// ─── Status config ────────────────────────────────────────────────────────────

const STATUS = {
  pending:     { label: 'Pending',     color: 'text-amber-600 bg-amber-50 border-amber-200',  icon: Circle },
  in_progress: { label: 'In Progress', color: 'text-blue-600 bg-blue-50 border-blue-200',     icon: Clock },
  completed:   { label: 'Completed',   color: 'text-green-600 bg-green-50 border-green-200',   icon: CheckCircle2 },
  done:        { label: 'Completed',   color: 'text-green-600 bg-green-50 border-green-200',   icon: CheckCircle2 },
  overdue:     { label: 'Overdue',     color: 'text-red-600 bg-red-50 border-red-200',         icon: AlertTriangle },
  cancelled:   { label: 'Cancelled',   color: 'text-gray-400 bg-gray-50 border-gray-200',     icon: XCircle },
} as const

type StatusKey = keyof typeof STATUS

const FILTERS: { label: string; value: string | undefined }[] = [
  { label: 'All', value: undefined },
  { label: 'Pending', value: 'pending' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Overdue', value: 'overdue' },
  { label: 'Completed', value: 'completed' },
]

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function TasksPage() {
  const { getToken, accessToken } = useAuthToken()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string | undefined>(undefined)
  const [showCreate, setShowCreate] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)

  const load = async (status?: string) => {
    setLoading(true)
    try {
      const token = await getToken()
      if (!token) return
      const data = await tasksApi.getAll(token, status)
      setTasks(data)
    } catch {
      setTasks([])
    } finally {
      setLoading(false)
    }
  }

  // accessToken in deps ensures we retry once the token is restored from storage
  // (on first render it can be null, then gets set asynchronously)
  useEffect(() => { load(filter) }, [filter, accessToken])

  const changeStatus = async (taskId: string, status: string) => {
    setActionLoading(taskId)
    try {
      const token = await getToken()
      if (!token) return
      await tasksApi.update(token, taskId, { status })
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: status as Task['status'] } : t))
    } finally {
      setActionLoading(null)
    }
  }

  const onCreated = (task: Task) => {
    setTasks(prev => [task, ...prev])
    setShowCreate(false)
  }

  const dispOf = (t: Task) => t.display_status ?? (t.status === 'done' ? 'completed' : t.status)
  const pending = tasks.filter(t => dispOf(t) === 'pending').length
  const inProgress = tasks.filter(t => dispOf(t) === 'in_progress').length
  const overdue = tasks.filter(t => dispOf(t) === 'overdue').length
  const done = tasks.filter(t => dispOf(t) === 'completed').length

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Tasks</h1>
            <p className="mt-0.5 text-sm text-gray-500">Manage and track all tasks across your departments</p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-gray-800"
          >
            <Plus size={15} /> New Task
          </button>
        </div>

        {/* Stats */}
        <div className="mt-5 flex gap-4">
          {[
            { label: 'Pending', count: pending, color: 'text-amber-600' },
            { label: 'In Progress', count: inProgress, color: 'text-blue-600' },
            { label: 'Overdue', count: overdue, color: 'text-red-600' },
            { label: 'Completed', count: done, color: 'text-green-600' },
            { label: 'Total', count: tasks.length, color: 'text-gray-700' },
          ].map(s => (
            <div key={s.label} className="rounded-xl border border-gray-100 bg-white px-4 py-2.5 shadow-sm">
              <p className={`text-xl font-bold ${s.color}`}>{s.count}</p>
              <p className="text-xs text-gray-400">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="px-8 py-6">
        {/* Filter tabs */}
        <div className="mb-5 flex gap-1.5">
          {FILTERS.map(f => (
            <button
              key={f.label}
              type="button"
              onClick={() => setFilter(f.value)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
                filter === f.value
                  ? 'bg-gray-900 text-white'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300 hover:text-gray-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Task list */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <RefreshCw size={20} className="animate-spin text-gray-600" />
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState onNew={() => setShowCreate(true)} />
        ) : (
          <div className="space-y-2">
            {tasks.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                actionLoading={actionLoading}
                onChangeStatus={changeStatus}
                onOpen={() => setDetailId(task.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create modal */}
      {showCreate && (
        <CreateTaskModal onClose={() => setShowCreate(false)} onCreated={onCreated} />
      )}

      {/* Detail modal — shows the delegated deliverable */}
      {detailId && (
        <TaskDetailModal taskId={detailId} onClose={() => setDetailId(null)} />
      )}
    </div>
  )
}

// ─── Task card ────────────────────────────────────────────────────────────────

function TaskCard({
  task,
  actionLoading,
  onChangeStatus,
  onOpen,
}: {
  task: Task
  actionLoading: string | null
  onChangeStatus: (id: string, status: string) => void
  onOpen: () => void
}) {
  const disp = (task.display_status ?? (task.status === 'done' ? 'completed' : task.status)) as StatusKey
  const cfg = STATUS[disp] ?? STATUS.pending
  const Icon = cfg.icon
  const isLoading = actionLoading === task.id
  const delegated = isDelegated(task)
  const dueLabel = task.due_date
    ? new Date(task.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    : null

  return (
    <div
      onClick={onOpen}
      className="flex cursor-pointer items-center gap-4 rounded-xl border border-gray-100 bg-white px-5 py-4 shadow-sm transition hover:border-gray-300 hover:shadow-md"
    >
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${cfg.color}`}>
        <Icon size={15} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="truncate text-sm font-semibold text-gray-900">{task.title}</p>
        <div className="mt-0.5 flex items-center gap-3 text-[11px] text-gray-400">
          {task.department_name && (
            <span className="flex items-center gap-1"><Building2 size={10} />{task.department_name}</span>
          )}
          {task.assigned_to && (
            <span className="flex items-center gap-1"><User size={10} />{task.assigned_to}</span>
          )}
          {dueLabel && (
            <span className={`flex items-center gap-1 ${task.is_overdue ? 'font-semibold text-red-500' : ''}`}>
              <CalendarClock size={10} />Due {dueLabel}
            </span>
          )}
          <span>{new Date(task.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
        </div>
      </div>

      {/* Status badge + quick action */}
      <div className="flex items-center gap-2 shrink-0">
        {delegated && (
          <span className="flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-600">
            <Sparkles size={10} /> Deliverable
          </span>
        )}
        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.color}`}>
          {cfg.label}
        </span>

        {/* Quick status change — stopPropagation so it doesn't open the detail modal */}
        {task.status === 'pending' && (
          <button
            type="button"
            disabled={isLoading}
            onClick={(e) => { e.stopPropagation(); onChangeStatus(task.id, 'in_progress') }}
            className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-600 transition hover:bg-blue-100 disabled:opacity-50"
          >
            Start
          </button>
        )}
        {task.status === 'in_progress' && (
          <button
            type="button"
            disabled={isLoading}
            onClick={(e) => { e.stopPropagation(); onChangeStatus(task.id, 'done') }}
            className="rounded-lg border border-green-200 bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-600 transition hover:bg-green-100 disabled:opacity-50"
          >
            Mark Done
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Task detail modal — shows description + delegated deliverable ─────────────

function TaskDetailModal({ taskId, onClose }: { taskId: string; onClose: () => void }) {
  const { getToken } = useAuthToken()
  const [task, setTask] = useState<Task | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    const run = async () => {
      setLoading(true)
      try {
        const token = await getToken()
        if (!token) return
        const data = await tasksApi.getOne(token, taskId)
        if (alive) setTask(data)
      } finally {
        if (alive) setLoading(false)
      }
    }
    run()
    return () => { alive = false }
  }, [taskId, getToken])

  const deliverable = task?.output?.deliverable
  const delegations: Array<{ name?: string; to?: string; subtask?: string }> =
    (task?.output?.delegations as Array<{ name?: string; to?: string; subtask?: string }>) ?? []
  const dispStatus = task
    ? (task.display_status ?? (task.status === 'done' ? 'completed' : task.status)) as StatusKey
    : 'pending'
  const cfg = STATUS[dispStatus] ?? STATUS.pending

  const createdAt = task?.created_at
    ? new Date(task.created_at).toLocaleString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      })
    : null

  // Strip the "[Department] " prefix from the title for display
  const cleanTitle = task?.title.replace(/^\[.+?\]\s*/, '') ?? ''
  const deptTag = task?.title.match(/^\[(.+?)\]/)?.[1] ?? null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-6 py-5">
          <div className="min-w-0 flex-1">
            {loading ? (
              <div className="h-5 w-2/3 animate-pulse rounded bg-gray-100" />
            ) : (
              <>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">{deptTag ?? 'Task'}</p>
                <h2 className="mt-0.5 text-[15px] font-bold leading-snug text-gray-900">{cleanTitle}</h2>
              </>
            )}
          </div>
          <button type="button" title="Close" onClick={onClose} className="mt-0.5 shrink-0">
            <X size={18} className="text-gray-400 hover:text-gray-600" />
          </button>
        </div>

        {/* Meta strip */}
        {task && !loading && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-gray-50 bg-gray-50/60 px-6 py-3 text-[12px] text-gray-500">
            {/* Status */}
            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.color}`}>{cfg.label}</span>

            {/* Department */}
            {task.department_name && (
              <span className="flex items-center gap-1.5">
                <Building2 size={11} className="text-gray-400" />
                <span className="font-medium text-gray-600">{task.department_name}</span>
              </span>
            )}

            {/* Assigned to (who executed) */}
            {task.assigned_to && (
              <span className="flex items-center gap-1.5">
                <UserCircle2 size={11} className="text-gray-400" />
                <span>Executed by <span className="font-medium text-gray-700">{task.assigned_to}</span></span>
              </span>
            )}

            {/* Delegated by */}
            {deptTag && (
              <span className="flex items-center gap-1.5">
                <User size={11} className="text-gray-400" />
                <span>Requested by <span className="font-medium text-gray-700">Alex</span> (you)</span>
              </span>
            )}

            {/* Sub-agents involved */}
            {delegations.length > 0 && (
              <span className="flex items-center gap-1.5">
                <GitBranch size={11} className="text-gray-400" />
                <span>
                  Team: <span className="font-medium text-gray-700">
                    {[...new Set(delegations.map(d => d.name).filter(Boolean))].join(', ')}
                  </span>
                </span>
              </span>
            )}

            {/* Created at (proxy for when work was done) */}
            {createdAt && (
              <span className="flex items-center gap-1.5 ml-auto">
                <Clock3 size={11} className="text-gray-400" />
                {createdAt}
              </span>
            )}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 size={20} className="animate-spin text-gray-400" />
            </div>
          ) : !task ? (
            <p className="py-10 text-center text-sm text-gray-400">Could not load this task.</p>
          ) : (
            <div className="space-y-6">
              {/* Original request */}
              {task.description && (
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">Original Request</p>
                  <p className="text-sm leading-relaxed text-gray-600">{task.description}</p>
                </div>
              )}

              {/* Sub-agent breakdown */}
              {delegations.length > 0 && (
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">Who Did What</p>
                  <div className="space-y-2">
                    {delegations.map((d, i) => (
                      <div key={i} className="flex gap-3 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
                        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-200 text-[10px] font-bold text-gray-600">
                          {(d.name ?? d.to ?? '?')[0].toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[12px] font-semibold text-gray-800">{d.name ?? d.to}</p>
                          {d.subtask && (
                            <p className="mt-0.5 truncate text-[11px] text-gray-400">{d.subtask}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Deliverable */}
              {deliverable ? (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-violet-500">
                    <Sparkles size={11} /> Deliverable
                  </p>
                  <div className="rounded-xl border border-violet-100 bg-violet-50/30 px-5 py-4 text-sm leading-7">
                    <MarkdownText content={deliverable} />
                  </div>
                </div>
              ) : (
                <p className="rounded-xl bg-gray-50 px-4 py-3 text-xs text-gray-400">
                  No deliverable — this task was created manually or hasn&apos;t been executed by a department yet.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Create modal ─────────────────────────────────────────────────────────────

function CreateTaskModal({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: (task: Task) => void
}) {
  const { getToken } = useAuthToken()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    if (!title.trim()) { setError('Title is required'); return }
    setSaving(true)
    setError('')
    try {
      const token = await getToken()
      if (!token) return
      const payload: CreateTaskPayload = { title: title.trim() }
      if (description.trim()) payload.description = description.trim()
      if (assignedTo.trim()) payload.assigned_to = assignedTo.trim()
      if (dueDate) payload.due_date = dueDate
      const task = await tasksApi.create(token, payload)
      onCreated(task)
    } catch {
      setError('Failed to create task. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-900">New Task</h2>
          <button type="button" onClick={onClose}>
            <X size={16} className="text-gray-400 hover:text-gray-600" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">Title *</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Follow up with 10 leads"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={3}
              placeholder="Optional details..."
              className="w-full resize-none rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">Assign to</label>
            <input
              value={assignedTo}
              onChange={e => setAssignedTo(e.target.value)}
              placeholder="e.g. Sales team, Jordan"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">Due date</label>
            <input
              type="date"
              aria-label="Due date"
              value={dueDate}
              onChange={e => setDueDate(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="mt-6 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={saving}
            className="flex-1 rounded-xl bg-gray-900 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
          >
            {saving ? 'Creating…' : 'Create Task'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-50">
        <CheckSquare size={24} className="text-gray-600" />
      </div>
      <p className="text-sm font-semibold text-gray-700">No tasks yet</p>
      <p className="mt-1 text-xs text-gray-400">Create a task to assign work to your AI departments</p>
      <button
        type="button"
        onClick={onNew}
        className="mt-4 flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800"
      >
        <Plus size={14} /> New Task
      </button>
    </div>
  )
}
