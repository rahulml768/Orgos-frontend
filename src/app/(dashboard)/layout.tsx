'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Loader2, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import Sidebar from '@/components/layout/Sidebar'
import { useAuthSync } from '@/hooks/useAuthSync'
import { useChatInit } from '@/hooks/useChatInit'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useChatStore, groupSessionsByDate } from '@/stores/chat.store'
import { OrgOsLogo } from '@/components/ui/OrgOsLogo'

function ChatHistoryPanel({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const pathname = usePathname()
  const { getToken } = useAuthToken()
  const sessions = useChatStore(s => s.sessions)
  const sessionsLoading = useChatStore(s => s.sessionsLoading)
  const sessionsLoadingMore = useChatStore(s => s.sessionsLoadingMore)
  const hasMoreSessions = useChatStore(s => s.hasMoreSessions)
  const loadMoreSessions = useChatStore(s => s.loadMoreSessions)
  const generatingSessionIds = useChatStore(s => s.generatingSessionIds)
  const { today: todaySessions, older: olderSessions } = groupSessionsByDate(sessions)

  // A chat still writing its reply keeps a spinner on its row, so leaving the tab
  // doesn't look like the answer was dropped - it's still coming, over there.
  const renderRow = (s: { id: string; title: string; awaitingYou?: boolean }) => {
    const generating = generatingSessionIds.includes(s.id)
    // Something Alex said here without being asked, and nobody has answered it. Without a
    // mark, an update that arrived hours ago looks exactly like a chat that ended.
    const waiting = !!s.awaitingYou && !generating
    return (
      <Link
        key={s.id}
        href={`/chat/${s.id}`}
        title={generating ? `${s.title?.trim() || 'New chat'} - replying…` : (s.title?.trim() || 'New chat')}
        className={`mb-px flex items-center gap-1.5 rounded-[7px] px-2.5 py-1.75 text-[12.5px] font-medium transition-colors duration-100 ${
          activeSessionId === s.id
            ? 'bg-[#EEEEF0] text-[#374151]'
            : 'text-[#374151] hover:bg-[#F0F0F2]'
        }`}
      >
        {waiting && (
          <span
            aria-hidden
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]"
          />
        )}
        <span
          className={`min-w-0 flex-1 truncate ${waiting ? 'font-semibold text-[#111827]' : ''}`}
        >
          {s.title?.trim() || 'New chat'}
        </span>
        {generating && (
          <Loader2
            size={12}
            aria-label="Replying"
            className="shrink-0 animate-spin text-[#9CA3AF]"
          />
        )}
      </Link>
    )
  }

  const handleLoadMore = async () => {
    const token = await getToken()
    if (token) void loadMoreSessions(token)
  }

  const activeSessionId = pathname.startsWith('/chat/')
    ? pathname.replace('/chat/', '').split('/')[0] || null
    : null

  if (!pathname.startsWith('/chat')) return null

  // Collapsed: a slim rail with just the expand toggle.
  if (!open) {
    return (
      <div className="hidden w-11 shrink-0 flex-col items-center border-r border-[#e6e9ef] bg-white py-2 md:flex">
        <button
          type="button"
          onClick={onToggle}
          title="Show chats"
          aria-label="Show chat history"
          className="flex h-8 w-8 items-center justify-center rounded-md text-[#676879] transition hover:bg-[#f5f6f8] hover:text-[#323338]"
        >
          <PanelLeftOpen size={17} />
        </button>
      </div>
    )
  }

  return (
    <div className="hidden w-52 shrink-0 flex-col overflow-hidden border-r border-[#e6e9ef] bg-white md:flex">
      <div className="flex shrink-0 items-center justify-between px-2 pb-1 pt-2">
        <span className="px-1 text-[10px] font-bold uppercase tracking-[0.5px] text-[#9CA3AF]">Chats</span>
        <button
          type="button"
          onClick={onToggle}
          title="Hide chats"
          aria-label="Hide chat history"
          className="flex h-7 w-7 items-center justify-center rounded-md text-[#9CA3AF] transition hover:bg-[#f5f6f8] hover:text-[#323338]"
        >
          <PanelLeftClose size={16} />
        </button>
      </div>
      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2 py-2">
        {sessionsLoading ? (
          <p className="px-2 py-2 text-[12px] text-[#9CA3AF]">Loading…</p>
        ) : sessions.length === 0 ? (
          <p className="px-2 py-4 text-center text-[12px] text-[#C4C4CC]">No chats yet</p>
        ) : (
          <>
            {todaySessions.length > 0 && (
              <div className="mb-1">
                <p className="px-2 pb-0.5 pt-1 text-[10px] font-bold uppercase tracking-[0.5px] text-[#9CA3AF]">Today</p>
                {todaySessions.map(renderRow)}
              </div>
            )}
            {olderSessions.length > 0 && (
              <div>
                <p className="px-2 pb-0.5 pt-2 text-[10px] font-bold uppercase tracking-[0.5px] text-[#9CA3AF]">Older</p>
                {olderSessions.map(renderRow)}
              </div>
            )}
            {hasMoreSessions && (
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={sessionsLoadingMore}
                className="mt-1 w-full rounded-[7px] px-2.5 py-1.75 text-center text-[12px] font-medium text-[#9CA3AF] transition-colors duration-100 hover:bg-[#F0F0F2] hover:text-[#374151] disabled:opacity-50"
              >
                {sessionsLoadingMore ? 'Loading…' : 'Load more'}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function DashboardContent({ children }: { children: React.ReactNode }) {
  useAuthSync()
  useChatInit()
  const pathname = usePathname()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  // Chat thread list: collapsed by default, persisted per browser.
  const [chatPanelOpen, setChatPanelOpen] = useState(false)

  useEffect(() => {
    try { setChatPanelOpen(localStorage.getItem('orgos_chat_panel') === '1') } catch {}
  }, [])

  const toggleChatPanel = () =>
    setChatPanelOpen(o => {
      const next = !o
      try { localStorage.setItem('orgos_chat_panel', next ? '1' : '0') } catch {}
      return next
    })

  useEffect(() => {
    setMobileNavOpen(false)
  }, [pathname])

  useEffect(() => {
    document.body.style.overflow = mobileNavOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileNavOpen])

  return (
    <div className="dashboard-shell flex h-[100dvh] w-full overflow-hidden bg-white">
      {/* Desktop sidebar - in document flow */}
      <div className="hidden h-full shrink-0 md:flex">
        <Sidebar mobileOpen={false} onClose={() => {}} />
      </div>

      {/* Main column - full width on mobile */}
      <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-[#e6e9ef] bg-white px-4 md:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E8E8EC] text-[#374151]"
            aria-label="Open navigation menu"
          >
            <Menu size={18} />
          </button>
          <OrgOsLogo />
        </header>

        <div className="flex min-h-0 min-w-0 w-full flex-1 overflow-hidden">
          <ChatHistoryPanel open={chatPanelOpen} onToggle={toggleChatPanel} />
          <main className="dashboard-shell-main flex min-h-0 min-w-0 w-full max-w-full flex-1 flex-col overflow-hidden">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile drawer - overlay only, never squeezes content */}
      {mobileNavOpen && (
        <Sidebar mobileOpen onClose={() => setMobileNavOpen(false)} />
      )}
    </div>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardContent>{children}</DashboardContent>
}
