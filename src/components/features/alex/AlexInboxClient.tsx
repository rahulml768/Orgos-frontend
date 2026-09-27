'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { alexApi, type AlexInbox } from '@/lib/api/alex.api'
import { proactiveApi } from '@/lib/api/proactive.api'
import { getPageCache, setPageCache } from '@/lib/pageCache'
import { ROUTES } from '@/lib/constants'
import { pagePad, scrollPage } from '@/components/layout/responsive'
import { beginRouteLoad, endRouteLoad } from '@/components/layout/RouteLoader'
import { QuestionCard } from './QuestionCard'
import { PersonWaitingCard } from './PersonWaitingCard'
import { InboxItemCard } from './InboxItemCard'
import { SchedulingCard } from './SchedulingCard'
import { WhatAlexKnows } from './WhatAlexKnows'
import { PromisesSection } from './PromisesSection'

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
  const searchParams = useSearchParams()
  const router = useRouter()
  const tab = searchParams.get('tab') === 'knows' ? 'knows' : 'inbox'

  const setTab = (next: 'inbox' | 'knows') => {
    const url = next === 'knows' ? `${ROUTES.ALEX}?tab=knows` : ROUTES.ALEX
    router.replace(url, { scroll: false })
  }
  const cacheKey = `alex:inbox:${activeWorkspace?.id ?? 'ws'}`
  const cached = getPageCache<AlexInbox>(cacheKey)

  const [inbox, setInbox] = useState<AlexInbox>(cached ?? EMPTY)
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)
  const [note, setNote] = useState('')
  const [showMore, setShowMore] = useState(false)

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
    const cold = !cached
    if (cold) beginRouteLoad()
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
        if (cold) endRouteLoad()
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
      <div className={`mx-auto w-full max-w-[1040px] ${pagePad}`}>
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-heading text-[34px] font-normal leading-[1.1] tracking-[-0.03em] text-[var(--orgos-text)]">
              Alex
            </h1>
            <p className="mt-1.5 text-[14px] leading-snug text-[var(--orgos-text-secondary)]">
              What he raised on his own — and what he already knows about you.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {tab === 'inbox' && (
              <button
                type="button"
                onClick={() => void runCheck()}
                disabled={running}
                className="h-9 rounded-full border border-[var(--orgos-border)] bg-[var(--orgos-surface)] px-3.5 text-[13px] font-semibold text-[var(--orgos-text)] transition hover:bg-[var(--orgos-surface-subtle)] disabled:opacity-60"
              >
                {running ? 'Checking…' : 'Run check'}
              </button>
            )}
            <Link
              href={ROUTES.CHAT}
              className="flex h-9 items-center rounded-full bg-[var(--orgos-accent)] px-4 text-[13px] font-semibold text-white transition hover:bg-[var(--orgos-accent-hover)]"
            >
              Chat
            </Link>
          </div>
        </header>

        <div className="mb-8 flex gap-1 rounded-full border border-[#ddd4f0] bg-[#f6f3fc] p-1.5">
          <button
            type="button"
            onClick={() => setTab('inbox')}
            className={`flex-1 rounded-full px-3 py-2 text-[13px] font-semibold transition ${
              tab === 'inbox'
                ? 'bg-white text-[var(--orgos-text)] shadow-soft'
                : 'text-[var(--orgos-text-secondary)] hover:text-[var(--orgos-text)]'
            }`}
          >
            Inbox
          </button>
          <button
            type="button"
            onClick={() => setTab('knows')}
            className={`flex-1 rounded-full px-3 py-2 text-[13px] font-semibold transition ${
              tab === 'knows'
                ? 'bg-white text-[var(--orgos-text)] shadow-soft'
                : 'text-[var(--orgos-text-secondary)] hover:text-[var(--orgos-text)]'
            }`}
          >
            What he knows
          </button>
        </div>

        {tab === 'knows' && <WhatAlexKnows />}
        {tab === 'inbox' && (<>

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
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--orgos-accent)]">
                Waiting on you
              </h2>
              <span className="text-[11px] text-[var(--orgos-text-muted)]">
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
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--orgos-accent)]">
                Waiting on a reply
              </h2>
              <span className="text-[11px] text-[var(--orgos-text-muted)]">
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
            <p className="mt-2 text-[11px] text-[var(--orgos-text-muted)]">
              No reply recorded from us — mail sent outside Zavorik won’t show here.
            </p>
          </section>
        )}

        {/* The founder's own promises, from their sent mail. After the people waiting on
            a reply - both are debts to someone outside - and before what is merely in
            flight. Renders nothing where no mailbox is connected. */}
        <PromisesSection />

        {/* Last of the three "who is waiting on whom" sections, and the only one where
            nobody is blocked: Alex asked, a stranger has not answered, and until it goes
            quiet there is nothing to do. It sits here because a founder scanning this page
            top-down should hit what is blocked before what is merely in flight. */}
        {scheduling.length > 0 && (
          <section className="mb-6">
            <div className="mb-2 flex items-baseline gap-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--orgos-accent)]">
                Arranging
              </h2>
              <span className="text-[11px] text-[var(--orgos-text-muted)]">
                {scheduling.length} meeting{scheduling.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {scheduling.map(s => (
                <SchedulingCard key={s.id} item={s} />
              ))}
            </div>
            <p className="mt-2 text-[11px] text-[var(--orgos-text-muted)]">
              Alex books it himself when they pick one of these — and tells you if they
              ask for something else.
            </p>
          </section>
        )}

        <section>
          <h2 className="mb-3 font-heading text-[22px] font-normal tracking-[-0.02em] text-[var(--orgos-text)]">
            Recently
          </h2>

          {loading && items.length === 0 && <div className="py-16" />}

          {nothingYet && (
            <div className="rounded-2xl border border-dashed border-[var(--orgos-border)] bg-[var(--orgos-surface)] px-6 py-12 text-center">
              <p className="font-heading text-[24px] text-[var(--orgos-text)]">
                A quiet day
              </p>
              <p className="mx-auto mt-2 max-w-[400px] text-[14px] leading-relaxed text-[var(--orgos-text-secondary)]">
                He checks the company each morning and writes when something needs you.
                Nothing here is a real answer, not a missing page.
              </p>
            </div>
          )}

          {!loading && items.length > 0 && (
            <div className="flex flex-col gap-3.5">
              {(showMore ? items : items.slice(0, 3)).map(item => (
                <InboxItemCard key={item.id} item={item} />
              ))}
              {items.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowMore(v => !v)}
                  className="rounded-xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] py-2.5 text-[13px] font-semibold text-[var(--orgos-text-secondary)] transition hover:bg-[#f6f3fc] hover:text-[var(--orgos-text)]"
                >
                  {showMore ? 'Show less' : `Show ${items.length - 3} more`}
                </button>
              )}
            </div>
          )}
        </section>
        </>)}
      </div>
    </div>
  )
}
