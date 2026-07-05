'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Sidebar from '@/components/layout/Sidebar'
import { useAuthSync } from '@/hooks/useAuthSync'
import { useChatInit } from '@/hooks/useChatInit'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useChatStore, groupSessionsByDate } from '@/stores/chat.store'

function ChatHistoryPanel() {
  const pathname = usePathname()
  const { getToken } = useAuthToken()
  const sessions = useChatStore(s => s.sessions)
  const sessionsLoading = useChatStore(s => s.sessionsLoading)
  const sessionsLoadingMore = useChatStore(s => s.sessionsLoadingMore)
  const hasMoreSessions = useChatStore(s => s.hasMoreSessions)
  const loadMoreSessions = useChatStore(s => s.loadMoreSessions)
  const { today: todaySessions, older: olderSessions } = groupSessionsByDate(sessions)

  const handleLoadMore = async () => {
    const token = await getToken()
    if (token) void loadMoreSessions(token)
  }

  const activeSessionId = pathname.startsWith('/chat/')
    ? pathname.replace('/chat/', '').split('/')[0] || null
    : null

  if (!pathname.startsWith('/chat')) return null

  return (
    <div className="flex w-52 shrink-0 flex-col overflow-hidden border-r border-[#EBEBED] bg-white">
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        {sessionsLoading ? (
          <p className="px-2 py-2 text-[12px] text-[#9CA3AF]">Loading…</p>
        ) : sessions.length === 0 ? (
          <p className="px-2 py-4 text-center text-[12px] text-[#C4C4CC]">No chats yet</p>
        ) : (
          <>
            {todaySessions.length > 0 && (
              <div className="mb-1">
                <p className="px-2 pb-0.5 pt-1 text-[10px] font-bold uppercase tracking-[0.5px] text-[#9CA3AF]">Today</p>
                {todaySessions.map(s => (
                  <Link
                    key={s.id}
                    href={`/chat/${s.id}`}
                    title={s.title?.trim() || 'New chat'}
                    className={`mb-px block truncate rounded-[7px] px-2.5 py-1.75 text-[12.5px] font-medium transition-colors duration-100 ${
                      activeSessionId === s.id
                        ? 'bg-[#EEEEF0] text-[#374151]'
                        : 'text-[#374151] hover:bg-[#F0F0F2]'
                    }`}
                  >
                    {s.title?.trim() || 'New chat'}
                  </Link>
                ))}
              </div>
            )}
            {olderSessions.length > 0 && (
              <div>
                <p className="px-2 pb-0.5 pt-2 text-[10px] font-bold uppercase tracking-[0.5px] text-[#9CA3AF]">Older</p>
                {olderSessions.map(s => (
                  <Link
                    key={s.id}
                    href={`/chat/${s.id}`}
                    title={s.title?.trim() || 'New chat'}
                    className={`mb-px block truncate rounded-[7px] px-2.5 py-1.75 text-[12.5px] font-medium transition-colors duration-100 ${
                      activeSessionId === s.id
                        ? 'bg-[#EEEEF0] text-[#374151]'
                        : 'text-[#374151] hover:bg-[#F0F0F2]'
                    }`}
                  >
                    {s.title?.trim() || 'New chat'}
                  </Link>
                ))}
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
  return (
    <div className="flex h-screen overflow-hidden bg-white">
      <Sidebar />
      <ChatHistoryPanel />
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {children}
      </main>
    </div>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardContent>{children}</DashboardContent>
}
