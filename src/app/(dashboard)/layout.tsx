'use client'

import Link from 'next/link'
import { Suspense, useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Loader2, Menu, Pin, PinOff, Plus, X } from 'lucide-react'
import RouteLoader, { beginRouteLoad } from '@/components/layout/RouteLoader'
import Sidebar from '@/components/layout/Sidebar'
import { useAuthSync } from '@/hooks/useAuthSync'
import { useAutoLogo } from '@/hooks/useAutoLogo'
import { useChatInit } from '@/hooks/useChatInit'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useChatStore, groupSessionsByDate } from '@/stores/chat.store'
import { OrgOsLogo } from '@/components/ui/OrgOsLogo'
import { ChatHistoryProvider } from '@/components/layout/ChatHistoryContext'

function ChatHistoryDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname()
  const router = useRouter()
  const { getToken } = useAuthToken()
  const sessions = useChatStore(s => s.sessions)
  const sessionsLoading = useChatStore(s => s.sessionsLoading)
  const sessionsLoadingMore = useChatStore(s => s.sessionsLoadingMore)
  const hasMoreSessions = useChatStore(s => s.hasMoreSessions)
  const loadMoreSessions = useChatStore(s => s.loadMoreSessions)
  const generatingSessionIds = useChatStore(s => s.generatingSessionIds)
  const setPinned = useChatStore(s => s.setPinned)
  const { pinned: pinnedSessions, today: todaySessions, older: olderSessions } = groupSessionsByDate(sessions)

  const togglePin = async (id: string, pinned: boolean) => {
    const token = await getToken()
    if (token) void setPinned(token, id, pinned)
  }

  const activeSessionId = pathname.startsWith('/chat/')
    ? pathname.replace('/chat/', '').split('/')[0] || null
    : null

  const renderRow = (s: { id: string; title: string; awaitingYou?: boolean; pinnedAt?: Date | null }) => {
    const generating = generatingSessionIds.includes(s.id)
    const waiting = !!s.awaitingYou && !generating
    const isPinned = !!s.pinnedAt
    return (
      <div key={s.id} className="group relative">
      <Link
        href={`/chat/${s.id}`}
        onClick={onClose}
        title={generating ? `${s.title?.trim() || 'New chat'} - replying…` : (s.title?.trim() || 'New chat')}
        className={`mb-0.5 flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
          activeSessionId === s.id
            ? 'bg-[var(--orgos-surface-subtle)] font-medium text-[var(--orgos-text)]'
            : 'text-[var(--orgos-text-secondary)] hover:bg-[var(--orgos-surface-subtle)] hover:text-[var(--orgos-text)]'
        }`}
      >
        {waiting && (
          <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--orgos-accent)]" />
        )}
        <span className={`min-w-0 flex-1 truncate ${waiting ? 'font-semibold text-[var(--orgos-text)]' : ''}`}>
          {s.title?.trim() || 'New chat'}
        </span>
        {generating && (
          <Loader2 size={12} aria-label="Replying" className="shrink-0 animate-spin text-[var(--orgos-text-muted)]" />
        )}
        <span aria-hidden className="w-6 shrink-0" />
      </Link>
      <button
        type="button"
        onClick={() => void togglePin(s.id, !isPinned)}
        title={isPinned ? 'Unpin' : 'Pin to top'}
        aria-label={isPinned ? 'Unpin chat' : 'Pin chat'}
        className={`absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[var(--orgos-text-muted)] transition hover:bg-[var(--orgos-border)] hover:text-[var(--orgos-text)] focus:opacity-100 ${
          isPinned ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        }`}
      >
        {isPinned
          ? <><Pin size={13} className="group-hover:hidden" /><PinOff size={13} className="hidden group-hover:block" /></>
          : <Pin size={13} />}
      </button>
      </div>
    )
  }

  const handleLoadMore = async () => {
    const token = await getToken()
    if (token) void loadMoreSessions(token)
  }

  if (!pathname.startsWith('/chat') || !open) return null

  return (
    <>
      <button
        type="button"
        aria-label="Close chat history"
        className="absolute inset-0 z-30 bg-[#1a1714]/20 md:bg-[#1a1714]/12"
        onClick={onClose}
      />
      <div className="absolute inset-y-0 left-0 z-40 flex w-[min(288px,86vw)] flex-col border-r border-[var(--orgos-border)] bg-[var(--orgos-surface)] shadow-[12px_0_40px_-20px_rgba(26,23,20,0.28)]">
        <div className="flex shrink-0 items-center justify-between gap-2 px-3 pb-1 pt-3">
          <span className="px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--orgos-text-muted)]">
            Chats
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                beginRouteLoad()
                onClose()
                router.push('/chat')
              }}
              title="New chat"
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[12px] font-semibold text-[var(--orgos-text)] transition hover:bg-[var(--orgos-surface-subtle)]"
            >
              <Plus size={14} />
              New
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Hide chats"
              aria-label="Hide chat history"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--orgos-text-muted)] transition hover:bg-[var(--orgos-surface-subtle)] hover:text-[var(--orgos-text)]"
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2 py-2">
          {sessionsLoading ? (
            <p className="px-2 py-2 text-[13px] text-[var(--orgos-text-muted)]">Loading…</p>
          ) : sessions.length === 0 ? (
            <p className="px-2 py-6 text-center text-[13px] text-[var(--orgos-text-muted)]">No chats yet</p>
          ) : (
            <>
              {pinnedSessions.length > 0 && (
                <div className="mb-2">
                  <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--orgos-text-muted)]">
                    Pinned
                  </p>
                  {pinnedSessions.map(renderRow)}
                </div>
              )}
              {todaySessions.length > 0 && (
                <div className="mb-2">
                  <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--orgos-text-muted)]">
                    Today
                  </p>
                  {todaySessions.map(renderRow)}
                </div>
              )}
              {olderSessions.length > 0 && (
                <div>
                  <p className="px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--orgos-text-muted)]">
                    Older
                  </p>
                  {olderSessions.map(renderRow)}
                </div>
              )}
              {hasMoreSessions && (
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={sessionsLoadingMore}
                  className="mt-1 w-full rounded-lg px-2.5 py-2 text-center text-[13px] font-medium text-[var(--orgos-text-muted)] transition hover:bg-[var(--sidebar-accent)] hover:text-[var(--orgos-text)] disabled:opacity-50"
                >
                  {sessionsLoadingMore ? 'Loading…' : 'Load more'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </>
  )
}

function DashboardContent({ children }: { children: React.ReactNode }) {
  useAuthSync()
  useAutoLogo()
  useChatInit()
  const pathname = usePathname()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [chatPanelOpen, setChatPanelOpen] = useState(false)

  useEffect(() => {
    try { setChatPanelOpen(localStorage.getItem('orgos_chat_drawer') === '1') } catch {}
  }, [])

  const setOpen = (next: boolean) => {
    setChatPanelOpen(next)
    try { localStorage.setItem('orgos_chat_drawer', next ? '1' : '0') } catch {}
  }

  const toggleChatPanel = () => setOpen(!chatPanelOpen)

  useEffect(() => {
    setMobileNavOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!pathname.startsWith('/chat')) setOpen(false)
  }, [pathname])

  useEffect(() => {
    document.body.style.overflow = mobileNavOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileNavOpen])

  return (
    <ChatHistoryProvider value={{ open: chatPanelOpen, toggle: toggleChatPanel, setOpen }}>
      <div className="dashboard-shell flex h-[100dvh] w-full overflow-hidden bg-[var(--orgos-canvas)]">
        <div className="hidden h-full shrink-0 md:flex">
          <Sidebar mobileOpen={false} onClose={() => {}} />
        </div>

        <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden">
          <header className="flex h-14 shrink-0 items-center gap-3 border-b border-[var(--orgos-border)] bg-[var(--orgos-surface)] px-4 md:hidden">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--orgos-border)] text-[var(--orgos-text)]"
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <OrgOsLogo />
          </header>

          <div className="relative flex min-h-0 min-w-0 w-full flex-1 overflow-hidden">
            <ChatHistoryDrawer open={chatPanelOpen} onClose={() => setOpen(false)} />
            <main className="dashboard-shell-main relative flex min-h-0 min-w-0 w-full max-w-full flex-1 flex-col overflow-hidden">
              {children}
            </main>
          </div>
        </div>

        {mobileNavOpen && (
          <Sidebar mobileOpen onClose={() => setMobileNavOpen(false)} />
        )}
      </div>
    </ChatHistoryProvider>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Suspense because RouteLoader reads useSearchParams. */}
      <Suspense fallback={null}>
        <RouteLoader />
      </Suspense>
      <DashboardContent>{children}</DashboardContent>
    </>
  )
}
