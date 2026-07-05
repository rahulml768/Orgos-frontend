import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { chatApi, type ExtendedChatMessage } from '@/lib/api/chat.api'

export interface ChatSessionMeta {
  id: string
  title: string
  createdAt: Date
  updatedAt: Date
  messages: ExtendedChatMessage[]
  loaded: boolean
  employeeId?: string
  employeeName?: string
  employeeRole?: string
  departmentName?: string
  sessionKind?: 'alex' | 'employee'
}

const SESSIONS_PAGE_SIZE = 20

interface ChatStore {
  sessions: ChatSessionMeta[]
  sessionsLoading: boolean
  sessionsLoadingMore: boolean
  hasMoreSessions: boolean
  initialized: boolean
  companyScopeId: string | null
  documentsEnabled: boolean
  autoMode: boolean

  setDocumentsEnabled: (enabled: boolean) => void
  setAutoMode: (enabled: boolean) => void
  initSessions: (token: string) => Promise<void>
  setCompanyScope: (companyId: string | null) => void
  refreshSessions: (token: string) => Promise<void>
  loadMoreSessions: (token: string) => Promise<void>
  createSession: (token: string) => Promise<string | null>
  loadSessionMessages: (token: string, sessionId: string) => Promise<void>
  updateSession: (id: string, messages: ExtendedChatMessage[], title?: string) => void
  ensureSession: (session: {
    id: string
    title: string
    created_at: string
    updated_at?: string
    employee_id?: string | null
    employee_name?: string
    employee_role?: string
    department_name?: string
    session_kind?: 'alex' | 'employee'
  }) => void
}

function mapSession(s: {
  id: string
  title: string
  created_at: string
  updated_at?: string
  employee_id?: string | null
  employee_name?: string
  employee_role?: string
  department_name?: string
  session_kind?: 'alex' | 'employee'
}, prev?: ChatSessionMeta): ChatSessionMeta {
  return {
    id: s.id,
    title: s.title || 'New Chat',
    createdAt: new Date(s.created_at),
    updatedAt: new Date(s.updated_at ?? s.created_at),
    messages: prev?.messages ?? [],
    loaded: prev?.loaded ?? false,
    employeeId: s.employee_id ?? prev?.employeeId,
    employeeName: s.employee_name ?? prev?.employeeName,
    employeeRole: s.employee_role ?? prev?.employeeRole,
    departmentName: s.department_name ?? prev?.departmentName,
    sessionKind: s.session_kind ?? prev?.sessionKind ?? 'alex',
  }
}

export const useChatStore = create<ChatStore>()(
  persist(
    (set, get) => ({
      sessions: [],
      sessionsLoading: false,
      sessionsLoadingMore: false,
      hasMoreSessions: false,
      initialized: false,
      companyScopeId: null,
      documentsEnabled: true,
      autoMode: true,

      setDocumentsEnabled: (enabled) => set({ documentsEnabled: enabled }),

      setAutoMode: (enabled) => set({ autoMode: enabled }),

      setCompanyScope: (companyId) => {
        if (!companyId) return
        if (get().companyScopeId === companyId) return
        set({
          companyScopeId: companyId,
          initialized: false,
          sessions: [],
        })
      },

      initSessions: async (token) => {
        if (get().initialized) return
        set({ sessionsLoading: true })
        try {
          let page = await chatApi.getSessions(token, SESSIONS_PAGE_SIZE, 0).catch(() => null)
          if (page && page.sessions.length === 0) {
            const created = await chatApi.createSession(token).catch(() => null)
            if (created) page = { sessions: [created], total: 1, has_more: false }
          }
          set(state => {
            const prevMap = new Map(state.sessions.map(s => [s.id, s]))
            return {
              sessions: (page?.sessions ?? []).map(s => mapSession(s, prevMap.get(s.id))),
              hasMoreSessions: page?.has_more ?? false,
              initialized: true,
            }
          })
        } catch {
          // Auth/backend not ready — mark initialized so we don't spam 401s
          set({ initialized: true })
        } finally {
          set({ sessionsLoading: false })
        }
      },

      // Re-fetches the currently-visible window (not just the first page) so a
      // background refresh (new session created elsewhere, title updated, etc.)
      // doesn't make already-loaded-more sessions disappear from the sidebar.
      refreshSessions: async (token) => {
        try {
          const currentCount = Math.max(get().sessions.length, SESSIONS_PAGE_SIZE)
          const page = await chatApi.getSessions(token, currentCount, 0)
          set(state => {
            const prevMap = new Map(state.sessions.map(s => [s.id, s]))
            return {
              sessions: page.sessions.map(s => mapSession(s, prevMap.get(s.id))),
              hasMoreSessions: page.has_more,
            }
          })
        } catch {
          // Auth/workspace still syncing — keep existing sessions
        }
      },

      loadMoreSessions: async (token) => {
        if (get().sessionsLoadingMore || !get().hasMoreSessions) return
        set({ sessionsLoadingMore: true })
        try {
          const offset = get().sessions.length
          const page = await chatApi.getSessions(token, SESSIONS_PAGE_SIZE, offset)
          set(state => {
            const existingIds = new Set(state.sessions.map(s => s.id))
            const fresh = page.sessions.filter(s => !existingIds.has(s.id))
            return {
              sessions: [...state.sessions, ...fresh.map(s => mapSession(s))],
              hasMoreSessions: page.has_more,
            }
          })
        } catch {
          // leave hasMoreSessions as-is — user can retry the button
        } finally {
          set({ sessionsLoadingMore: false })
        }
      },

      createSession: async (token) => {
        try {
          const s = await chatApi.createSession(token)
          const newSession: ChatSessionMeta = {
            id: s.id,
            title: s.title || 'New Chat',
            messages: [],
            createdAt: new Date(s.created_at),
            updatedAt: new Date(s.updated_at ?? s.created_at),
            loaded: true,
          }
          set(state => ({
            sessions: [newSession, ...state.sessions],
          }))
          return s.id
        } catch {
          return null
        }
      },

      ensureSession: (s) => {
        set(state => {
          if (state.sessions.some(x => x.id === s.id)) return state
          return {
            sessions: [mapSession(s), ...state.sessions],
          }
        })
      },

      loadSessionMessages: async (token, sessionId) => {
        try {
          const messages = await chatApi.getSessionMessages(token, sessionId)
          set(state => {
            const exists = state.sessions.some(s => s.id === sessionId)
            const sessions = exists
              ? state.sessions.map(s =>
                  s.id === sessionId ? { ...s, messages, loaded: true } : s,
                )
              : [
                  {
                    id: sessionId,
                    title: 'Chat',
                    createdAt: new Date(),
                    updatedAt: new Date(),
                    messages,
                    loaded: true,
                  },
                  ...state.sessions,
                ]
            return { sessions }
          })
        } catch {
          set(state => ({
            sessions: state.sessions.map(s =>
              s.id === sessionId ? { ...s, messages: [], loaded: true } : s,
            ),
          }))
        }
      },

      updateSession: (id, messages, title) => {
        set(state => ({
          sessions: state.sessions.map(s =>
            s.id === id
              ? {
                  ...s,
                  messages,
                  title: title ?? s.title,
                  loaded: true,
                  updatedAt: new Date(),
                }
              : s
          ),
        }))
      },
    }),
    {
      name: 'orgos-chat-prefs',
      partialize: (state) => ({
        documentsEnabled: state.documentsEnabled,
        autoMode: state.autoMode,
      }),
    },
  ),
)

/** Group sessions by last activity (ChatGPT-style). */
export function groupSessionsByDate(sessions: ChatSessionMeta[]) {
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)

  const sorted = [...sessions].sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime(),
  )

  const today: ChatSessionMeta[] = []
  const older: ChatSessionMeta[] = []

  for (const s of sorted) {
    if (s.updatedAt >= startOfToday) today.push(s)
    else older.push(s)
  }

  return { today, older }
}
