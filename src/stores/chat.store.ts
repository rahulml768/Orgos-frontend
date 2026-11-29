import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { chatApi, type ExtendedChatMessage, type PendingAction } from '@/lib/api/chat.api'
import type { OrchestrationNode, ActivityStep } from '@/components/features/chat/OrchestrationPanel'

/** Abort controllers for in-flight runs, keyed by session id. Kept OUTSIDE the store
 *  (an AbortController is not serialisable) so the Stop button still reaches the live
 *  request after a first-message navigation remounts the chat page. */
export const runAbortControllers = new Map<string, AbortController>()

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
  /** Portrait slug the backend assigned (app/data/agent_avatars.py). */
  employeeAvatar?: string
  departmentName?: string
  sessionKind?: 'alex' | 'employee'
  /** Its last message is Alex speaking unprompted - something is sitting here for you. */
  awaitingYou?: boolean
  /** Pinned chats stay above the date groups; set by the founder or at birth (growth plan). */
  pinnedAt?: Date | null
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
  /** Sessions with a reply in flight. Lives here, not in the chat page, because the
   *  point is to be visible AFTER you navigate away from that chat - a `loading` flag
   *  in the page can only describe the chat you're currently looking at. */
  generatingSessionIds: string[]
  /** Partial reply text per session, keyed by session id. Same reason: held in the page
   *  it died the moment you switched chats, so coming back mid-reply showed an empty
   *  thread until the run finished. Keyed by session so two chats can stream at once
   *  without bleeding into each other. */
  streamDrafts: Record<string, string>
  /** A Confirm card that arrived mid-reply, per session - shown under the streaming text at
   *  once instead of after the stream's last event (which waited on post-reply checks). */
  streamPendingActions: Record<string, PendingAction>
  /** Orchestration (who's working) + activity trail per session. Held here for the same
   *  reason as streamDrafts: the first message of a NEW chat navigates /chat -> /chat/[id],
   *  which remounts the page and would wipe page-local state - so the cards vanished and
   *  the run looked like a bare "Thinking...". Keyed by session, it survives the remount. */
  orchestrationBySession: Record<string, { nodes: OrchestrationNode[]; steps: ActivityStep[] }>

  setDocumentsEnabled: (enabled: boolean) => void
  setAutoMode: (enabled: boolean) => void
  setGenerating: (sessionId: string, generating: boolean) => void
  appendStreamDraft: (sessionId: string, chunk: string) => void
  clearStreamDraft: (sessionId: string) => void
  setStreamPendingAction: (sessionId: string, action: PendingAction) => void
  setOrchNodes: (sessionId: string, updater: (prev: OrchestrationNode[]) => OrchestrationNode[]) => void
  setAgentSteps: (sessionId: string, updater: (prev: ActivityStep[]) => ActivityStep[]) => void
  resetOrchestration: (sessionId: string) => void
  initSessions: (token: string) => Promise<void>
  setCompanyScope: (companyId: string | null) => void
  refreshSessions: (token: string) => Promise<void>
  loadMoreSessions: (token: string) => Promise<void>
  setPinned: (token: string, sessionId: string, pinned: boolean) => Promise<void>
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
    employee_avatar?: string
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
  employee_avatar?: string
  department_name?: string
  session_kind?: 'alex' | 'employee'
  awaiting_you?: boolean
  pinned_at?: string | null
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
    employeeAvatar: s.employee_avatar ?? prev?.employeeAvatar,
    departmentName: s.department_name ?? prev?.departmentName,
    sessionKind: s.session_kind ?? prev?.sessionKind ?? 'alex',
    // Not carried over from `prev`: the server recomputes it on every page, and a stale
    // true would leave a dot on a chat that has since been answered.
    awaitingYou: s.awaiting_you === true,
    pinnedAt: s.pinned_at ? new Date(s.pinned_at) : null,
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
      generatingSessionIds: [],
      streamDrafts: {},
      streamPendingActions: {},
      orchestrationBySession: {},

      setDocumentsEnabled: (enabled) => set({ documentsEnabled: enabled }),

      setAutoMode: (enabled) => set({ autoMode: enabled }),

      setGenerating: (sessionId, generating) => {
        if (!sessionId) return
        set(state => {
          const has = state.generatingSessionIds.includes(sessionId)
          if (generating === has) return state          // no-op keeps referential equality
          return {
            generatingSessionIds: generating
              ? [...state.generatingSessionIds, sessionId]
              : state.generatingSessionIds.filter(id => id !== sessionId),
          }
        })
      },

      appendStreamDraft: (sessionId, chunk) => {
        if (!sessionId || !chunk) return
        set(state => ({
          streamDrafts: {
            ...state.streamDrafts,
            [sessionId]: (state.streamDrafts[sessionId] ?? '') + chunk,
          },
        }))
      },

      clearStreamDraft: (sessionId) => {
        if (!sessionId) return
        set(state => {
          if (!(sessionId in state.streamDrafts) && !(sessionId in state.streamPendingActions)) return state
          const { [sessionId]: _dropped, ...rest } = state.streamDrafts
          const { [sessionId]: _card, ...cards } = state.streamPendingActions
          return { streamDrafts: rest, streamPendingActions: cards }
        })
      },

      setStreamPendingAction: (sessionId, action) => {
        if (!sessionId) return
        set(state => ({ streamPendingActions: { ...state.streamPendingActions, [sessionId]: action } }))
      },

      setOrchNodes: (sessionId, updater) => {
        if (!sessionId) return
        set(state => {
          const cur = state.orchestrationBySession[sessionId] ?? { nodes: [], steps: [] }
          return {
            orchestrationBySession: {
              ...state.orchestrationBySession,
              [sessionId]: { ...cur, nodes: updater(cur.nodes) },
            },
          }
        })
      },

      setAgentSteps: (sessionId, updater) => {
        if (!sessionId) return
        set(state => {
          const cur = state.orchestrationBySession[sessionId] ?? { nodes: [], steps: [] }
          return {
            orchestrationBySession: {
              ...state.orchestrationBySession,
              [sessionId]: { ...cur, steps: updater(cur.steps) },
            },
          }
        })
      },

      resetOrchestration: (sessionId) => {
        if (!sessionId) return
        set(state => ({
          orchestrationBySession: {
            ...state.orchestrationBySession,
            [sessionId]: { nodes: [], steps: [] },
          },
        }))
      },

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
          // No session is created here. A brand-new user opening the app used to get an
          // empty "New Chat" row written for them before they'd typed a word; send()
          // creates the session on the first message and titles it from that message, so
          // an empty history should just look empty.
          const page = await chatApi.getSessions(token, SESSIONS_PAGE_SIZE, 0).catch(() => null)
          set(state => {
            const prevMap = new Map(state.sessions.map(s => [s.id, s]))
            return {
              sessions: (page?.sessions ?? []).map(s => mapSession(s, prevMap.get(s.id))),
              hasMoreSessions: page?.has_more ?? false,
              initialized: true,
            }
          })
        } catch {
          // Auth/backend not ready - mark initialized so we don't spam 401s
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
          // Auth/workspace still syncing - keep existing sessions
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
          // leave hasMoreSessions as-is - user can retry the button
        } finally {
          set({ sessionsLoadingMore: false })
        }
      },

      setPinned: async (token, sessionId, pinned) => {
        const apply = (value: Date | null) => set(state => ({
          sessions: state.sessions.map(s => (s.id === sessionId ? { ...s, pinnedAt: value } : s)),
        }))
        const before = get().sessions.find(s => s.id === sessionId)?.pinnedAt ?? null
        apply(pinned ? new Date() : null)
        try {
          const res = await chatApi.setPinned(token, sessionId, pinned)
          apply(res.pinned_at ? new Date(res.pinned_at) : null)
        } catch {
          apply(before)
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

  const pinned: ChatSessionMeta[] = []
  const today: ChatSessionMeta[] = []
  const older: ChatSessionMeta[] = []

  for (const s of sorted) {
    if (s.pinnedAt) pinned.push(s)
    else if (s.updatedAt >= startOfToday) today.push(s)
    else older.push(s)
  }
  pinned.sort((a, b) => (b.pinnedAt?.getTime() ?? 0) - (a.pinnedAt?.getTime() ?? 0))

  return { pinned, today, older }
}
