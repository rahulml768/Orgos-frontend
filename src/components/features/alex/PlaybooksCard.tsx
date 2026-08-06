'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Zap } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { playbooksApi, type Playbook } from '@/lib/api/playbooks.api'

/**
 * What Alex sends without asking, and the switch to stop it.
 *
 * This page is the price of automation, not a nice-to-have alongside it. A founder who
 * cannot answer "what goes out without me?" in one glance will either never grant
 * auto-send or will revoke all of it the first time anything looks wrong - and the first
 * time is inevitable. So the auto-sending ones are listed first, marked, and switched off
 * in one click.
 */
export function PlaybooksCard() {
  const { getToken } = useAuthToken()
  const [books, setBooks] = useState<Playbook[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const token = await getToken()
      if (!token) return
      setBooks(await playbooksApi.list(token))
      setError('')
    } catch {
      setError('Could not load your playbooks.')
    } finally {
      setLoading(false)
    }
  }, [getToken])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const token = await getToken()
        if (!token || cancelled) return
        const rows = await playbooksApi.list(token)
        if (!cancelled) setBooks(rows)
      } catch {
        if (!cancelled) setError('Could not load your playbooks.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [getToken])

  async function toggle(book: Playbook) {
    setBusyId(book.id)
    try {
      const token = await getToken()
      if (!token) return
      await playbooksApi.setAutoSend(token, book.id, !book.auto_send)
      await load()
    } catch {
      setError('Could not change that. Try again.')
    } finally {
      setBusyId(null)
    }
  }

  async function remove(book: Playbook) {
    setBusyId(book.id)
    try {
      const token = await getToken()
      if (!token) return
      await playbooksApi.remove(token, book.id)
      await load()
    } catch {
      setError('Could not delete that. Try again.')
    } finally {
      setBusyId(null)
    }
  }

  // Auto-sending first: they are the ones with a consequence, and the ones somebody
  // scanning this page is here to check.
  const sorted = [...books].sort((a, b) => Number(b.auto_send) - Number(a.auto_send))
  const autoCount = books.filter(b => b.auto_send).length

  return (
    <section className="rounded-2xl border border-[#e7e3f3] bg-white p-5 shadow-soft sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#F5F3FF] text-[#7C3AED]">
          <Zap size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold tracking-[-0.01em] text-[#111318]">
            Playbooks
          </h2>
          <p className="mt-0.5 text-[13px] leading-snug text-[#676879]">
            Wording you’ve approved, that Alex reuses instead of writing something new.
            {autoCount > 0 && (
              <>
                {' '}
                <span className="font-semibold text-[#7C3AED]">
                  {autoCount} send{autoCount === 1 ? 's' : ''} without asking.
                </span>
              </>
            )}
          </p>
        </div>
      </div>

      {loading && (
        <div className="mt-4 flex items-center gap-2 text-[13px] text-[#9CA3AF]">
          <Loader2 size={14} className="animate-spin" /> Loading…
        </div>
      )}

      {error && <p className="mt-3 text-[12.5px] text-red-600">{error}</p>}

      {!loading && books.length === 0 && (
        <p className="mt-4 rounded-[10px] border border-dashed border-[#e0e2e9] px-4 py-5 text-center text-[12.5px] leading-relaxed text-[#676879]">
          Nothing saved yet. When you approve the same message a few times, Alex will offer
          to save it — or you can save one yourself from any draft in chat.
        </p>
      )}

      {!loading && sorted.length > 0 && (
        <ul className="mt-4 divide-y divide-[#eceef2]">
          {sorted.map(book => (
            <li key={book.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13.5px] font-semibold text-[#111318]">
                    {book.name}
                  </span>
                  {book.auto_send && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F3FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#7C3AED]">
                      <Zap size={9} /> Sends automatically
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11.5px] text-[#9CA3AF]">
                  {book.provider.replace(/_/g, ' ')}
                  {book.variables.length > 0 && ` · fills ${book.variables.join(', ')}`}
                  {book.times_used > 0 && ` · used ${book.times_used}×`}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => void toggle(book)}
                  disabled={busyId === book.id}
                  className={`h-8 rounded-[9px] px-3 text-[12px] font-semibold transition disabled:opacity-50 ${
                    book.auto_send
                      ? 'border border-[#e6e9ef] text-[#374151] hover:bg-[#f5f6f8]'
                      : 'bg-[#0D0D0D] text-white hover:bg-[#262626]'
                  }`}
                >
                  {book.auto_send ? 'Stop auto-send' : 'Auto-send'}
                </button>
                <button
                  type="button"
                  onClick={() => void remove(book)}
                  disabled={busyId === book.id}
                  aria-label={`Delete ${book.name}`}
                  className="h-8 rounded-[9px] px-2 text-[12px] text-[#9CA3AF] transition hover:bg-[#f5f6f8] hover:text-red-600 disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
