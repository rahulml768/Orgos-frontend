'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import {
  proactiveApi, type PreparedWork, type PromiseSettings, type SentPromise,
} from '@/lib/api/proactive.api'
import { ROUTES } from '@/lib/constants'

const KIND_LABEL: Record<string, string> = {
  deliverable: 'Deliverable',
  reply: 'Reply',
  meeting: 'Meeting',
  intro: 'Intro',
  other: 'Follow-up',
}

function dueLabel(due: string | null): { text: string; late: boolean } | null {
  if (!due) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const when = new Date(`${due}T00:00:00`)
  const days = Math.round((when.getTime() - today.getTime()) / 86_400_000)
  if (days < 0) return { text: `${-days}d overdue`, late: true }
  if (days === 0) return { text: 'Due today', late: true }
  if (days === 1) return { text: 'Due tomorrow', late: false }
  return {
    text: `Due ${when.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}`,
    late: false,
  }
}

/** The server's own reason for a refusal (e.g. "Connect Gmail first"), when it gave one. */
function serverMessage(err: unknown): string | null {
  const data = (err as { response?: { data?: { message?: unknown } } } | null)?.response?.data
  return typeof data?.message === 'string' && data.message ? data.message : null
}

const IN_PROGRESS = new Set(['pending', 'researching', 'ready', 'delivering'])

/**
 * Where a promise's work stands, as the one thing to do next.
 *
 * A pending send approval outranks everything else: it is the only state where one click
 * from the founder keeps the promise.
 */
function PreparedStatus({ prepared }: { prepared: PreparedWork | null }) {
  if (!prepared) return null
  const maker = prepared.prepared_by ? ` · by ${prepared.prepared_by}` : ''
  if (prepared.approval_status === 'pending') {
    return (
      <Link
        href={ROUTES.DASHBOARD}
        className="rounded-full bg-[var(--orgos-accent)] px-3 py-1 text-[12px] font-semibold text-white transition hover:bg-[var(--orgos-accent-hover)]"
      >
        Ready to send — review
      </Link>
    )
  }
  if (prepared.approval_status === 'approved') {
    return <span className="text-[12px] font-semibold text-emerald-700">Sent</span>
  }
  if (prepared.status === 'delivered' && prepared.title) {
    return (
      <Link
        href={ROUTES.DOCUMENTS}
        className="text-[12px] font-semibold text-[var(--orgos-accent)] hover:underline"
      >
        Prepared: {prepared.title}{maker}
      </Link>
    )
  }
  if (IN_PROGRESS.has(prepared.status)) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--orgos-text-secondary)]">
        <Loader2 size={12} className="animate-spin" /> Alex is preparing this
      </span>
    )
  }
  return null
}

/**
 * What the founder promised other people, read from the mail they sent.
 *
 * Every other section on this page is somebody waiting on the founder because THEY asked.
 * This is the one nobody else tracks: the founder's own "I'll send it by Friday". Alex
 * prepares the promised thing before it is due - through the specialist whose job it is,
 * where one is installed - and when an email keeps the promise, queues it for one-click
 * approval. Nothing is sent until the founder approves it.
 *
 * Reading sent mail is its own consent, so until it is on this shows the ask, not a list -
 * or, with no Gmail connected, the way to connect one. Where no mailbox is read yet, the
 * same click also turns reading on for the main account, and the card says so first.
 * Hidden for a member without full access (the endpoints refuse them - it is the
 * founder's own mail) and on a server not yet set up for it.
 */
export function PromisesSection() {
  const { getToken } = useAuthToken()
  const [settings, setSettings] = useState<PromiseSettings | null>(null)
  const [promises, setPromises] = useState<SentPromise[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [note, setNote] = useState('')

  const fetchAll = useCallback(async () => {
    const token = await getToken()
    if (!token) return null
    const s = await proactiveApi.promiseSettings(token)
    const list = s.enabled ? await proactiveApi.listPromises(token) : []
    return { s, list }
  }, [getToken])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const data = await fetchAll()
        if (cancelled || !data) return
        setSettings(data.s)
        setPromises(data.list)
      } catch {
        // No access or no backend support yet: the section simply does not render.
      }
    })()
    return () => { cancelled = true }
  }, [fetchAll])

  async function reload() {
    try {
      const data = await fetchAll()
      if (!data) return
      setSettings(data.s)
      setPromises(data.list)
    } catch {
      setNote('Could not refresh your promises.')
    }
  }

  async function turnOn() {
    setBusy('toggle')
    setNote('')
    try {
      const token = await getToken()
      if (!token) return
      const s = await proactiveApi.setPromises(token, true)
      setSettings(s)
      setNote('Reading your recent sent mail now — promises will appear here in a few minutes.')
      setTimeout(() => void reload(), 45_000)
    } catch (err) {
      setNote(serverMessage(err) ?? 'Could not turn this on. Try again in a moment.')
    } finally {
      setBusy(null)
    }
  }

  async function turnOff() {
    setBusy('toggle')
    try {
      const token = await getToken()
      if (!token) return
      setSettings(await proactiveApi.setPromises(token, false))
      setPromises([])
    } catch {
      setNote('Could not turn this off. Try again.')
    } finally {
      setBusy(null)
    }
  }

  async function close(p: SentPromise, status: 'done' | 'cancelled') {
    setBusy(p.id)
    try {
      const token = await getToken()
      if (!token) return
      await proactiveApi.closePromise(token, p.id, status)
      setPromises(prev => prev.filter(x => x.id !== p.id))
    } catch {
      setNote('Could not update that promise. Try again.')
    } finally {
      setBusy(null)
    }
  }

  // Nothing for a member without full access (the endpoints refuse them, so settings stay
  // null) - it is the founder's own mail.
  if (!settings) return null
  // Only an owner/admin gets this far, and they are the person who can fix it: say what
  // is missing instead of leaving an empty page they cannot explain.
  if (!settings.ready) {
    return (
      <section className="mb-6">
        <p className="rounded-[10px] border border-dashed border-[var(--orgos-border)] px-4 py-3 text-[12.5px] text-[var(--orgos-text-secondary)]">
          <span className="font-semibold text-[var(--orgos-text)]">Promises you made</span> needs
          a server update before it can start: apply database migrations 121 and 122, then
          restart the backend.
        </p>
      </section>
    )
  }

  return (
    <section className="mb-6">
      <div className="mb-2 flex items-baseline gap-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--orgos-accent)]">
          Promises you made
        </h2>
        {settings.enabled && (
          <span className="text-[11px] text-[var(--orgos-text-muted)]">
            {promises.length} open
          </span>
        )}
      </div>

      {note && (
        <p className="mb-2 text-[12px] text-[var(--orgos-text-secondary)]">{note}</p>
      )}

      {!settings.enabled && (
        <div className="rounded-2xl border border-[#e7e3f3] bg-white px-5 py-4 shadow-soft">
          <p className="text-[13.5px] font-semibold text-[var(--orgos-text)]">
            Never drop a promise you made over email
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--orgos-text-secondary)]">
            Alex reads the mail you <em>send</em> for things you said you’d do — “I’ll send
            the deck by Friday” — gets the right people on your team to make it, and reminds you
            the day before. When an email keeps the promise, it waits for your approval; nothing
            goes out on its own.
          </p>
          {settings.gmail_connected && !settings.available && (
            // Said before the button, because this click is also the yes to reading mail.
            <p className="mt-2 text-[12px] leading-relaxed text-[var(--orgos-text-secondary)]">
              This turns on mail reading for your main Gmail account — your inbox and your sent
              folder — so Alex also sees who is waiting on you.
            </p>
          )}
          {settings.gmail_connected ? (
            <button
              type="button"
              onClick={() => void turnOn()}
              disabled={busy === 'toggle'}
              className="mt-3 h-8 rounded-full bg-[var(--orgos-accent)] px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-[var(--orgos-accent-hover)] disabled:opacity-60"
            >
              {busy === 'toggle'
                ? 'Turning on…'
                : settings.available ? 'Read my sent mail for promises' : 'Turn on mail reading and promises'}
            </button>
          ) : (
            <Link
              href={ROUTES.INTEGRATIONS}
              className="mt-3 inline-flex h-8 items-center rounded-full bg-[var(--orgos-accent)] px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-[var(--orgos-accent-hover)]"
            >
              Connect Gmail first
            </Link>
          )}
        </div>
      )}

      {settings.enabled && promises.length === 0 && (
        <p className="rounded-[10px] border border-dashed border-[var(--orgos-border)] px-4 py-4 text-center text-[12.5px] text-[var(--orgos-text-secondary)]">
          No open promises found in your recent sent mail.
        </p>
      )}

      {settings.enabled && promises.length > 0 && (
        <div className="flex flex-col gap-2.5">
          {promises.map(p => {
            const due = dueLabel(p.due_date)
            const who = p.counterparty_name || p.counterparty
            const prepared = p.prepared
            return (
              <div key={p.id} className="rounded-2xl border border-[#e7e3f3] bg-white px-4 py-3.5 shadow-soft">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#F5F3FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#7C3AED]">
                    {KIND_LABEL[p.kind ?? 'other'] ?? 'Follow-up'}
                  </span>
                  {due && (
                    <span className={`text-[11.5px] font-semibold ${due.late ? 'text-red-600' : 'text-[var(--orgos-text-secondary)]'}`}>
                      {due.text}
                    </span>
                  )}
                  {who && (
                    <span className="text-[11.5px] text-[var(--orgos-text-muted)]">to {who}</span>
                  )}
                </div>
                <p className="mt-1.5 text-[13.5px] font-semibold leading-snug text-[var(--orgos-text)]">
                  {p.description}
                </p>
                {p.evidence && (
                  <p className="mt-1 border-l-2 border-[#ddd4f0] pl-2.5 text-[12.5px] italic leading-relaxed text-[var(--orgos-text-secondary)]">
                    “{p.evidence}”
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <PreparedStatus prepared={prepared} />
                  <div className="ml-auto flex gap-1.5">
                    <button
                      type="button"
                      disabled={busy === p.id}
                      onClick={() => void close(p, 'done')}
                      className="h-7 rounded-full border border-[var(--orgos-border)] px-3 text-[12px] font-semibold text-[var(--orgos-text)] transition hover:bg-[var(--orgos-surface-subtle)] disabled:opacity-60"
                    >
                      Done
                    </button>
                    <button
                      type="button"
                      disabled={busy === p.id}
                      onClick={() => void close(p, 'cancelled')}
                      className="h-7 rounded-full px-3 text-[12px] font-semibold text-[var(--orgos-text-muted)] transition hover:text-[var(--orgos-text)] disabled:opacity-60"
                    >
                      Drop
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {settings.enabled && (
        <button
          type="button"
          onClick={() => void turnOff()}
          disabled={busy === 'toggle'}
          className="mt-2 text-[11px] text-[var(--orgos-text-muted)] underline-offset-2 hover:underline"
        >
          Stop reading sent mail for promises
        </button>
      )}
    </section>
  )
}
