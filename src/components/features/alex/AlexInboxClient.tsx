'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { alexApi, type AlexInbox } from '@/lib/api/alex.api'
import { proactiveApi } from '@/lib/api/proactive.api'
import { getPageCache, setPageCache } from '@/lib/pageCache'
import { ROUTES } from '@/lib/constants'
import { pagePad, scrollPage } from '@/components/layout/responsive'
import { QuestionCard } from './QuestionCard'
import { PersonWaitingCard } from './PersonWaitingCard'
import { InboxItemCard } from './InboxItemCard'
import { SchedulingCard } from './SchedulingCard'

const EMPTY: AlexInbox = {
  waiting_on_you: [], people_waiting: [], scheduling: [], items: [],
}

/**
 * Everything Alex said without being asked, in one place.
 *
 * WAITING ON YOU comes first, always. It is the only part with a cost attached: an
 * unanswered question means Alex is holding a thread the founder doesn't know about, and
 * the rest of this page is - however well written - just reading.
 */
export function AlexInboxClient() {
  const { getToken, isSignedIn } = useAuthToken()
  const { activeWorkspace } = useAuthStore()
  const cacheKey = `alex:inbox:${activeWorkspace?.id ?? 'ws'}`
  const cached = getPageCache<AlexInbox>(cacheKey)

  const [inbox, setInbox] = useState<AlexInbox>(cached ?? EMPTY)
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)
  const [note, setNote] = useState('')

  // Fetching is separated from the state it produces so the effect below never sets state
  // synchronously - every setState here happens after an await, i.e. when the outside
  // world answers, which is what an effect is actually for.
  const fetchInbox = useCallback(async (): Promise<AlexInbox | null> => {
    const token = await getToken()
    if (!token) return null
    return alexApi.getInbox(token)
  }, [getToken])

  const load = useCallback(async () => {
    try {
      const data = await fetchInbox()
      if (!data) return
      setInbox(data)
      setPageCache(cacheKey, data)
      setError('')
    } catch {
      setError('Could not load Alex’s inbox.')
    } finally {
      setLoading(false)
    }
  }, [fetchInbox, cacheKey])

  useEffect(() => {
    if (!isSignedIn) return
    let cancelled = false
    void (async () => {
      try {
        const data = await fetchInbox()
        if (cancelled || !data) return
        setInbox(data)
        setPageCache(cacheKey, data)
        setError('')
      } catch {
        if (!cancelled) setError('Could not load Alex’s inbox.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [isSignedIn, fetchInbox, cacheKey])

  async function answer(id: string, text: string) {
    const token = await getToken()
    if (!token) throw new Error('no token')
    const res = await alexApi.answerQuestion(token, id, text)
    // Drop it from the list immediately. The server has already closed the question; the
    // agent run that turns the answer into tasks happens after, so waiting for it would
    // leave an answered question sitting there looking unanswered.
    setInbox(prev => ({
      ...prev,
      waiting_on_you: prev.waiting_on_you.filter(q => q.id !== id),
    }))
    setNote(res.message || 'Got it.')
    // Refresh a moment later so anything Alex writes in response shows up.
    setTimeout(() => void load(), 4000)
  }

  async function runCheck() {
    setRunning(true)
    setNote('')
    try {
      const token = await getToken()
      if (!token) return
      const ack = await proactiveApi.run(token)
      setNote(ack?.message || 'Alex is checking the company now.')
      setTimeout(() => void load(), 6000)
    } catch {
      setNote('Could not start a check just now.')
    } finally {
      setRunning(false)
    }
  }

  const { waiting_on_you: waiting, items } = inbox
  // Optional on the wire: a workspace with no mailbox connected has none, and the section
  // simply does not render rather than showing an empty heading.
  const people = inbox.people_waiting ?? []
  // Also optional on the wire - absent until migration 107 has run, and a workspace with
  // nothing being arranged has none. Either way the section does not render.
  const scheduling = inbox.scheduling ?? []
  const nothingYet = !loading && waiting.length === 0 && items.length === 0

  return (
    <div className={scrollPage}>
      <div className={`mx-auto w-full max-w-[820px] ${pagePad}`}>
        <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[19px] font-bold tracking-[-0.02em] text-[#111318]">
              Alex
            </h1>
            <p className="mt-0.5 text-[13px] leading-snug text-[#676879]">
              What your Chief of Staff raised on his own — and what he’s waiting on from you.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void runCheck()}
              disabled={running}
              className="h-9 rounded-[10px] border border-[#e6e9ef] bg-white px-3 text-[12px] font-semibold text-[#374151] transition hover:bg-[#f5f6f8] disabled:opacity-60"
            >
              {running ? 'Checking…' : 'Run check'}
            </button>
            <Link
              href={ROUTES.CHAT}
              className="flex h-9 items-center rounded-[10px] bg-[#0D0D0D] px-3.5 text-[12px] font-bold text-white transition hover:bg-[#262626]"
            >
              Chat
            </Link>
          </div>
        </header>

        {note && (
          <div className="mb-4 rounded-[10px] border border-[#e7e3f3] bg-[#FAF9FE] px-3.5 py-2.5 text-[12.5px] text-[#5B21B6]">
            {note}
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-[10px] border border-red-100 bg-red-50 px-3.5 py-2.5 text-[12.5px] text-red-600">
            {error}{' '}
            <button type="button" onClick={() => void load()} className="underline">
              retry
            </button>
          </div>
        )}

        {waiting.length > 0 && (
          <section className="mb-6">
            <div className="mb-2 flex items-baseline gap-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#7C3AED]">
                Waiting on you
              </h2>
              <span className="text-[11px] text-[#9CA3AF]">
                {waiting.length} question{waiting.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {waiting.map(q => (
                <QuestionCard key={q.id} question={q} onAnswer={answer} />
              ))}
            </div>
          </section>
        )}

        {/* Below Alex's own questions and above the reading. A question Alex asked is
            blocking HIM; this is a client whose patience is running out, which is the more
            expensive of the two but not the one the founder can clear in a sentence. */}
        {people.length > 0 && (
          <section className="mb-6">
            <div className="mb-2 flex items-baseline gap-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#7C3AED]">
                Waiting on a reply
              </h2>
              <span className="text-[11px] text-[#9CA3AF]">
                {people.length} {people.length === 1 ? 'person' : 'people'}
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {people.map(p => (
                <PersonWaitingCard key={`${p.thread_id}-${p.address}`} person={p} />
              ))}
            </div>
            {/* Stated once, under the list rather than on every card: we only see replies
                that went out through us, and telling a founder they ignored someone they
                answered from their phone is worse than saying nothing. */}
            <p className="mt-2 text-[11px] text-[#9CA3AF]">
              No reply recorded from us — mail sent outside Zavorik won’t show here.
            </p>
          </section>
        )}

        {/* Last of the three "who is waiting on whom" sections, and the only one where
            nobody is blocked: Alex asked, a stranger has not answered, and until it goes
            quiet there is nothing to do. It sits here because a founder scanning this page
            top-down should hit what is blocked before what is merely in flight. */}
        {scheduling.length > 0 && (
          <section className="mb-6">
            <div className="mb-2 flex items-baseline gap-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#7C3AED]">
                Arranging
              </h2>
              <span className="text-[11px] text-[#9CA3AF]">
                {scheduling.length} meeting{scheduling.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {scheduling.map(s => (
                <SchedulingCard key={s.id} item={s} />
              ))}
            </div>
            <p className="mt-2 text-[11px] text-[#9CA3AF]">
              Alex books it himself when they pick one of these — and tells you if they
              ask for something else.
            </p>
          </section>
        )}

        <section>
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#9aa0b3]">
            Recently
          </h2>

          {loading && (
            <div className="flex flex-col gap-2.5">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="h-[86px] animate-pulse rounded-[14px] border border-[#eceef2] bg-white"
                />
              ))}
            </div>
          )}

          {nothingYet && (
            <div className="rounded-[14px] border border-dashed border-[#e0e2e9] bg-white p-8 text-center">
              <p className="text-[13.5px] font-semibold text-[#111318]">
                Nothing from Alex yet
              </p>
              <p className="mx-auto mt-1 max-w-[400px] text-[12.5px] leading-relaxed text-[#676879]">
                He checks the company each morning, writes a brief before meetings, and asks
                what came of them after. A quiet day here is a real answer, not a gap.
              </p>
            </div>
          )}

          {!loading && items.length > 0 && (
            <div className="flex flex-col gap-2.5">
              {items.map(item => (
                <InboxItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
