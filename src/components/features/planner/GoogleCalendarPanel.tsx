'use client'

/**
 * The connected-calendars panel: connect Google, sync, disconnect.
 *
 * Three things it deliberately says out loud, because each one is a promise this product
 * would otherwise be making silently:
 *
 *   - WHOSE account is connected. People have three Google accounts and grant the wrong
 *     one; the address is the only way they find out before a meeting lands in the wrong
 *     diary.
 *   - WHEN it last synced, and what moved. "Connected" with no timestamp is indis-
 *     tinguishable from a connection that has been failing for a week.
 *   - What disconnect actually does. Meetings this workspace created stay in Google -
 *     other people already hold them - and only imported copies are removed here. A
 *     button that reads "Disconnect" and quietly deletes real interviews from someone's
 *     diary would be unforgivable, so the panel says which way round it is before the
 *     click, not after.
 */

import { useCallback, useEffect, useState } from 'react'
import { CalendarDays, Check, Loader2, Plug, RefreshCw, X } from 'lucide-react'
import { calendarApi, type GoogleCalendarStatus } from '@/lib/api/calendar.api'

function timeAgo(iso?: string | null): string {
  if (!iso) return 'never'
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return 'never'
  const mins = Math.round((Date.now() - then) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}

export function GoogleCalendarPanel({
  getToken,
  onChanged,
}: {
  getToken: () => Promise<string | null>
  /** Fired after a sync or disconnect so the calendar reloads its range. */
  onChanged?: () => void
}) {
  const [status, setStatus] = useState<GoogleCalendarStatus | null>(null)
  const [busy, setBusy] = useState<'load' | 'sync' | 'connect' | 'disconnect' | null>('load')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false)

  const load = useCallback(async () => {
    const token = await getToken()
    if (!token) return
    try {
      setStatus(await calendarApi.googleStatus(token))
    } catch {
      // A status read that fails is not worth a red banner - the actions below report
      // their own failures, and those are the ones the user asked for.
    } finally {
      setBusy(null)
    }
  }, [getToken])

  // Written as a subscription rather than `void load()`: state lands in the promise
  // callbacks, and `alive` stops a panel unmounted mid-request from setting state on a
  // component that is gone.
  useEffect(() => {
    let alive = true
    getToken()
      .then(token => (token ? calendarApi.googleStatus(token) : null))
      .then(next => { if (alive && next) setStatus(next) })
      .catch(() => {})
      .finally(() => { if (alive) setBusy(null) })
    return () => { alive = false }
  }, [getToken])

  const connect = async () => {
    setBusy('connect'); setError(''); setMessage('')
    try {
      const token = await getToken()
      if (!token) return
      window.location.href = await calendarApi.googleAuthorizeUrl(token)
    } catch (e) {
      setError((e as { message?: string }).message ?? 'Could not start Google consent')
      setBusy(null)
    }
  }

  const sync = async () => {
    setBusy('sync'); setError(''); setMessage('')
    try {
      const token = await getToken()
      if (!token) return
      const result = await calendarApi.googleSync(token)
      const parts = [
        result.pulled ? `${result.pulled} new` : '',
        result.updated ? `${result.updated} updated` : '',
        result.pushed ? `${result.pushed} sent to Google` : '',
      ].filter(Boolean)
      setMessage(parts.length ? parts.join(' · ') : 'Already up to date')
      if (result.errors?.length) setError(result.errors[0])
      onChanged?.()
      await load()
    } catch (e) {
      setError((e as { message?: string }).message ?? 'Sync failed')
    } finally {
      setBusy(null)
    }
  }

  const disconnect = async () => {
    setBusy('disconnect'); setError(''); setMessage('')
    try {
      const token = await getToken()
      if (!token) return
      const result = await calendarApi.googleDisconnect(token)
      setMessage(
        `Disconnected · ${result.imported_events_removed} imported event(s) removed from here`
        + (result.pushed_events_left_in_google
          ? `, ${result.pushed_events_left_in_google} left in your Google Calendar`
          : ''),
      )
      setConfirmingDisconnect(false)
      onChanged?.()
      await load()
    } catch (e) {
      setError((e as { message?: string }).message ?? 'Could not disconnect')
    } finally {
      setBusy(null)
    }
  }

  const connected = !!status?.connected
  // A held token is not a working connection. Google expires grants after 7 days while an
  // app is in Testing, and a green dot over a dead link is how a user spends a week
  // believing the sync is broken software rather than one click from fixed.
  const needsReconnect = !!status?.needs_reconnect
  const live = connected && !needsReconnect

  return (
    <div className="rounded-[12px] border border-[#e6e9ef] bg-white p-3">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#9aa0b3]">
        Calendars
      </p>

      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#f5f6f8]">
          <CalendarDays size={14} className="text-[#0073ea]" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[12.5px] font-semibold text-[#323338]">Google Calendar</p>
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                live ? 'bg-[#00c875]' : needsReconnect ? 'bg-[#fdab3d]' : 'bg-[#c5c7d0]'
              }`}
              aria-label={live ? 'Connected' : needsReconnect ? 'Needs reconnecting' : 'Not connected'}
            />
          </div>
          <p className="truncate text-[10.5px] text-[#9aa0b3]">
            {busy === 'load'
              ? 'Checking…'
              : needsReconnect
                ? `Stopped working ${timeAgo(status?.grant_failed_at)} — reconnect to resume`
                : connected
                  ? `${status?.account ?? 'Connected'} · synced ${timeAgo(status?.last_synced_at)}`
                  : status?.configured === false
                    ? 'Not configured on the server'
                    : 'Not connected'}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {needsReconnect ? (
          <>
            <button
              type="button"
              onClick={() => void connect()}
              disabled={busy !== null}
              className="flex items-center gap-1.5 rounded-[8px] bg-[#fdab3d] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#e89a2f] disabled:opacity-50"
            >
              {busy === 'connect'
                ? <Loader2 size={11} className="animate-spin" />
                : <RefreshCw size={11} />}
              Reconnect
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDisconnect(true)}
              disabled={busy !== null}
              className="flex items-center gap-1.5 rounded-[8px] border border-[#d7dae2] px-2.5 py-1 text-[11px] font-medium text-[#676879] transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
            >
              <X size={11} /> Remove
            </button>
          </>
        ) : connected ? (
          <>
            <button
              type="button"
              onClick={() => void sync()}
              disabled={busy !== null}
              className="flex items-center gap-1.5 rounded-[8px] border border-[#d7dae2] px-2.5 py-1 text-[11px] font-medium text-[#323338] transition hover:border-[#0073ea] hover:text-[#0073ea] disabled:opacity-50"
            >
              {busy === 'sync'
                ? <Loader2 size={11} className="animate-spin" />
                : <RefreshCw size={11} />}
              Sync
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDisconnect(true)}
              disabled={busy !== null}
              className="flex items-center gap-1.5 rounded-[8px] border border-[#d7dae2] px-2.5 py-1 text-[11px] font-medium text-[#676879] transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
            >
              <X size={11} /> Disconnect
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => void connect()}
            disabled={busy !== null || status?.configured === false}
            className="flex items-center gap-1.5 rounded-[8px] bg-[#0073ea] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#0060c2] disabled:opacity-50"
          >
            {busy === 'connect'
              ? <Loader2 size={11} className="animate-spin" />
              : <Plug size={11} />}
            Connect
          </button>
        )}
      </div>

      {confirmingDisconnect && (
        <div className="mt-2 rounded-[8px] border border-[#f0d9d9] bg-[#fff8f8] p-2">
          <p className="text-[11px] text-[#676879]">
            Events imported from Google are removed from here. Meetings booked in OrgOS
            <strong> stay in your Google Calendar</strong> — people already have them.
          </p>
          <div className="mt-1.5 flex gap-1.5">
            <button
              type="button"
              onClick={() => void disconnect()}
              disabled={busy !== null}
              className="flex items-center gap-1 rounded-[6px] bg-red-600 px-2 py-1 text-[11px] font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
            >
              {busy === 'disconnect'
                ? <Loader2 size={11} className="animate-spin" />
                : <Check size={11} />}
              Yes, disconnect
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDisconnect(false)}
              className="rounded-[6px] border border-[#d7dae2] px-2 py-1 text-[11px] text-[#676879] transition hover:border-[#c5c7d0]"
            >
              Keep it
            </button>
          </div>
        </div>
      )}

      {needsReconnect && status?.reconnect_reason && (
        <p className="mt-2 text-[10.5px] text-[#9aa0b3]">
          Google said: {status.reconnect_reason}
        </p>
      )}
      {message && <p className="mt-2 text-[10.5px] text-[#00875a]">{message}</p>}
      {error && <p className="mt-2 text-[10.5px] text-red-500">{error}</p>}
    </div>
  )
}

export default GoogleCalendarPanel
