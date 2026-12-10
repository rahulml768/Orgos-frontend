'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Send, Smile, Paperclip, Zap, Loader2, CheckCircle2 } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { departmentsApi } from '@/lib/api/departments.api'
import { employeesApi } from '@/lib/api/employees.api'
import { chatApi, type ConnectSuggestion, type PendingAction } from '@/lib/api/chat.api'
import { integrationsApi } from '@/lib/api/integrations.api'
import { useAuthStore } from '@/stores/auth.store'
import { isDepartmentScoped } from '@/lib/auth/permissions'
import { ConnectSuggestionsList } from '@/components/features/chat/ConnectSuggestionsList'
import { OnboardingCard } from '@/components/features/team/OnboardingCard'
import { MarkdownText } from '@/components/ui/MarkdownText'
import { collectConnectFromAction, suggestionsFromMessage } from '@/lib/chat/connectSuggestions'
import { appPage } from '@/components/layout/responsive'

interface AgentDef {
  id: string
  name: string
  role: string
  dept: string
  initials: string
  color: string
  online: boolean
  isAlex: boolean
  employeeId?: string
}

interface Msg {
  role: 'user' | 'agent'
  text: string
  connect_suggestions?: ConnectSuggestion[]
  pending_action?: PendingAction | null
}

function stripToolJson(text: string): string {
  return text
    .replace(/```(?:json)?\s*\{[\s\S]*?"tool_code"[\s\S]*?\}\s*```/g, '')
    .replace(/```(?:json)?\s*\{[\s\S]*?"prepare_tool_action"[\s\S]*?\}\s*```/g, '')
    .trim()
}

const DEPT_COLORS: Record<string, string> = {
  Marketing: 'bg-[#EC4899]',
  Sales: 'bg-[#22C55E]',
  Support: 'bg-[#3B82F6]',
  Finance: 'bg-[#F59E0B]',
  HR: 'bg-[#8B5CF6]',
  Operations: 'bg-[#06B6D4]',
  'Agentra AI': 'bg-[#0D0D0D]',
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function deptColor(dept: string) {
  return DEPT_COLORS[dept] ?? 'bg-[#6366F1]'
}

const ALEX: AgentDef = {
  id: 'alex',
  name: 'Alex',
  role: 'Chief of Staff',
  dept: 'Agentra AI',
  initials: 'AL',
  color: 'bg-[#0D0D0D]',
  online: true,
  isAlex: true,
}

function TypingBubble({ agent, status }: { agent: AgentDef; status: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-[11px] font-bold text-white ${agent.color}`}>
        {agent.initials}
      </div>
      <div className="rounded-[4px_14px_14px_14px] border border-[#E8E8EC] bg-white px-4 py-3">
        <div className="flex items-center gap-1.5">
          {(['bounce-dot-0', 'bounce-dot-1', 'bounce-dot-2'] as const).map(cls => (
            <span key={cls} className={`h-1.5 w-1.5 rounded-full bg-[#9CA3AF] ${cls}`} />
          ))}
        </div>
        <p className="mt-2 text-[12px] text-[#9CA3AF]">{status}</p>
      </div>
    </div>
  )
}

function PendingActionCard({
  action,
  sessionId,
  onExecuted,
  onCancelled,
}: {
  action: PendingAction
  sessionId?: string
  onExecuted: (result: string) => void
  onCancelled: () => void
}) {
  const { getToken } = useAuthToken()
  const [executing, setExecuting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const providerLabel = action.provider.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

  const DISPLAY_KEYS = ['to', 'recipient_email', 'recipient', 'subject', 'title', 'name']
  const displayProps = Object.entries(action.props).filter(([k]) => DISPLAY_KEYS.includes(k))

  const execute = async () => {
    setExecuting(true)
    setError('')
    try {
      const token = await getToken()
      if (!token) return
      const result = await chatApi.executeAction(token, action.provider, action.action_name, action.props, sessionId)
      if (result.success) {
        setDone(true)
        onExecuted(result.message ?? `${action.action_label} sent successfully.`)
      } else if (result.needs_reconnect) {
        setError(`${providerLabel} needs to be reconnected - go to Integrations.`)
      } else {
        setError(result.error ?? 'Action failed.')
      }
    } catch (e) {
      setError((e as Error).message ?? 'Could not execute action.')
    } finally {
      setExecuting(false)
    }
  }

  if (done) {
    return (
      <div className="mt-2 flex items-center gap-2 rounded-[10px] border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-[13px] font-medium text-[#16A34A]">
        <CheckCircle2 size={14} />
        {action.action_label} sent!
      </div>
    )
  }

  return (
    <div className="mt-2 rounded-[12px] border border-[#E8E8EC] bg-[#FAFAFA] p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="text-[12.5px] font-bold text-[#0D0D0D]">{action.action_label}</span>
        <span className="ml-auto rounded-full border border-[#E8E8EC] px-2 py-0.5 text-[10px] font-semibold text-[#72727E]">{providerLabel}</span>
      </div>
      {displayProps.length > 0 && (
        <div className="mb-3 space-y-1 rounded-[8px] bg-white p-2.5 border border-[#E8E8EC]">
          {displayProps.map(([k, v]) => (
            <div key={k} className="flex gap-2 text-[12px]">
              <span className="w-14 shrink-0 capitalize text-[#9CA3AF]">{k}</span>
              <span className="min-w-0 break-words text-[#3F3F46]">{v}</span>
            </div>
          ))}
        </div>
      )}
      {error && <p className="mb-2 text-[12px] text-red-500">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => void execute()}
          disabled={executing}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[#0D0D0D] py-2 text-[12px] font-semibold text-white transition hover:bg-[#262626] disabled:opacity-60"
        >
          {executing && <Loader2 size={12} className="animate-spin" />}
          {executing ? 'Sending…' : 'Confirm & send'}
        </button>
        <button
          type="button"
          onClick={onCancelled}
          disabled={executing}
          className="rounded-[8px] border border-[#E8E8EC] px-4 py-2 text-[12px] font-semibold text-[#72727E] transition hover:bg-[#F4F4F5] disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

function AgentMessageBody({
  text,
  suggestions,
  pendingAction,
  sessionId,
  connectedProviders,
  onConnected,
  onActionExecuted,
  onActionCancelled,
}: {
  text: string
  suggestions?: ConnectSuggestion[]
  pendingAction?: PendingAction | null
  sessionId?: string
  connectedProviders: Set<string>
  onConnected?: (provider: string) => void
  onActionExecuted?: (result: string) => void
  onActionCancelled?: () => void
}) {
  const displayText = pendingAction ? stripToolJson(text) : text
  return (
    <div className="max-w-[78%]">
      {displayText && (
        <div className="rounded-[4px_14px_14px_14px] border border-[#E8E8EC] bg-white px-4 py-3 text-[14px] leading-[1.65] text-[#3F3F46]">
          <MarkdownText content={displayText} />
        </div>
      )}
      {pendingAction && (
        <PendingActionCard
          action={pendingAction}
          sessionId={sessionId}
          onExecuted={(result) => onActionExecuted?.(result)}
          onCancelled={() => onActionCancelled?.()}
        />
      )}
      {suggestions && suggestions.length > 0 && (
        <ConnectSuggestionsList
          suggestions={suggestions}
          connectedProviders={connectedProviders}
          onConnected={onConnected}
        />
      )}
    </div>
  )
}

export default function AgentChatPage() {
  const { getToken, accessToken } = useAuthToken()
  const workspaceAccess = useAuthStore(s => s.workspaceAccess)
  const deptOnly = isDepartmentScoped(workspaceAccess)
  const [agents, setAgents] = useState<AgentDef[]>([ALEX])
  const [activeAgent, setActiveAgent] = useState<AgentDef>(ALEX)
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [loadingAgents, setLoadingAgents] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [streamText, setStreamText] = useState('')
  const [streamSuggestions, setStreamSuggestions] = useState<ConnectSuggestion[]>([])
  const [typingStatus, setTypingStatus] = useState('')
  const [connectedProviders, setConnectedProviders] = useState<Set<string>>(new Set())
  const [mobileAgentList, setMobileAgentList] = useState(true)
  const sessionMap = useRef<Record<string, string>>({})
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamText, streamSuggestions, sending, typingStatus])

  useEffect(() => {
    if (!accessToken) return
    void (async () => {
      try {
        const token = await getToken()
        if (!token) return
        const integrations = await integrationsApi.getIntegrations(token).catch(() => [])
        setConnectedProviders(new Set(
          integrations.filter(i => i.status === 'connected').map(i => i.provider),
        ))
      } catch {
        // silent
      }
    })()
  }, [accessToken, getToken])

  useEffect(() => {
    if (!accessToken) return
    void (async () => {
      setLoadingAgents(true)
      try {
        const token = await getToken()
        if (!token) return
        const depts = await departmentsApi.list(token)
        const rows: AgentDef[] = deptOnly ? [] : [ALEX]
        for (const dept of depts) {
          for (const emp of dept.employees) {
            if (!emp.is_active) continue
            rows.push({
              id: emp.id,
              employeeId: emp.id,
              name: emp.name,
              role: emp.role,
              dept: dept.name,
              initials: initials(emp.name),
              color: deptColor(dept.name),
              online: true,
              isAlex: false,
            })
          }
        }
        setAgents(rows)
        if (deptOnly && rows.length > 0) {
          setActiveAgent(rows[0])
        }
      } catch {
        setAgents([ALEX])
      } finally {
        setLoadingAgents(false)
      }
    })()
  }, [accessToken, getToken])

  const ensureSession = useCallback(async (agent: AgentDef): Promise<string | null> => {
    const cached = sessionMap.current[agent.id]
    if (cached) return cached

    const token = await getToken()
    if (!token) return null

    if (agent.isAlex) {
      const { sessions } = await chatApi.getSessions(token, 50, 0)
      const existing = sessions.find(s => s.session_kind === 'alex' || !s.employee_id)
      const session = existing ?? await chatApi.createSession(token)
      sessionMap.current[agent.id] = session.id
      return session.id
    }

    if (!agent.employeeId) return null
    const session = await employeesApi.createChatSession(token, agent.employeeId)
    sessionMap.current[agent.id] = session.id
    return session.id
  }, [getToken])

  const loadMessages = useCallback(async (agent: AgentDef) => {
    setLoadingMessages(true)
    setMessages([])
    try {
      const token = await getToken()
      if (!token) return
      const sessionId = await ensureSession(agent)
      if (!sessionId) return
      const rows = await chatApi.getSessionMessages(token, sessionId)
      if (rows.length === 0) {
        setMessages([{
          role: 'agent',
          text: agent.isAlex
            ? "Hi! I'm Alex, your Chief of Staff. How can I help you today?"
            : `Hi! I'm ${agent.name}, your ${agent.role}. How can I help you today?`,
        }])
      } else {
        setMessages(rows.map(m => ({
          role: m.role === 'user' ? 'user' : 'agent',
          text: m.content,
          connect_suggestions: suggestionsFromMessage(m.connect_suggestions, m.connect_suggestion),
        })))
      }
    } catch {
      setMessages([{
        role: 'agent',
        text: `Hi! I'm ${agent.name}. How can I help you today?`,
      }])
    } finally {
      setLoadingMessages(false)
    }
  }, [ensureSession, getToken])

  const selectAgent = (agent: AgentDef) => {
    setActiveAgent(agent)
    setInput('')
    setStreamText('')
    setStreamSuggestions([])
    setMobileAgentList(false)
    void loadMessages(agent)
  }

  useEffect(() => {
    if (!accessToken || deptOnly) return
    void loadMessages(ALEX)
  }, [accessToken, deptOnly]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleProviderConnected = useCallback((provider: string) => {
    setConnectedProviders(prev => new Set(prev).add(provider))
  }, [])

  const resumeAfterConnect = async (sessionId: string, provider: string, agent: AgentDef) => {
    const token = await getToken()
    if (!token) return

    setSending(true)
    setStreamText('')
    setStreamSuggestions([])
    setTypingStatus(`${agent.name} is resuming…`)

    try {
      const connectSuggestions: ConnectSuggestion[] = []
      let acc = ''

      await chatApi.resumeAfterConnect(
        token,
        sessionId,
        provider,
        chunk => {
          acc += chunk
          setStreamText(acc)
          setTypingStatus('')
        },
        action => collectConnectFromAction(connectSuggestions, action),
        undefined,
        {
          documentsEnabled: false,
          autoMode: true,
          onStatus: msg => setTypingStatus(msg || `${agent.name} is typing…`),
        },
      )

      const reply = acc.trim() || "Connected - I'm ready to continue."
      setStreamText('')
      setTypingStatus('')
      setMessages(prev => [...prev, {
        role: 'agent',
        text: reply,
        connect_suggestions: connectSuggestions.length > 0 ? connectSuggestions : undefined,
      }])
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not resume after connecting.'
      setStreamText('')
      setTypingStatus('')
      setMessages(prev => [...prev, { role: 'agent', text: msg }])
    } finally {
      setSending(false)
    }
  }

  const onConnectSuggestion = useCallback((provider: string) => {
    handleProviderConnected(provider)
    if (!activeAgent.isAlex) return
    const sessionId = sessionMap.current[activeAgent.id]
    if (!sessionId) return
    void resumeAfterConnect(sessionId, provider, activeAgent)
  }, [activeAgent, handleProviderConnected]) // eslint-disable-line react-hooks/exhaustive-deps

  const send = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim()
    if (!text || sending) return

    const token = await getToken()
    if (!token) return

    const agent = activeAgent
    setSending(true)
    setInput('')
    setStreamText('')
    setStreamSuggestions([])
    setTypingStatus(`${agent.name} is typing…`)
    setMessages(prev => [...prev, { role: 'user', text }])

    try {
      const sessionId = await ensureSession(agent)
      if (!sessionId) throw new Error('No session')

      const connectSuggestions: ConnectSuggestion[] = []
      let pendingAction: PendingAction | null = null
      let acc = ''

      await chatApi.streamMessage(
        token,
        text,
        sessionId,
        chunk => {
          acc += chunk
          setStreamText(acc)
          setTypingStatus('')
        },
        action => {
          const t = (action as { type: string }).type
          if (t === 'tool_action_draft') {
            pendingAction = action as unknown as PendingAction
          } else {
            collectConnectFromAction(connectSuggestions, action)
            setStreamSuggestions([...connectSuggestions])
          }
        },
        id => { sessionMap.current[agent.id] = id },
        undefined,
        {
          documentsEnabled: false,
          autoMode: true,
          onStatus: msg => {
            setTypingStatus(msg || `${agent.name} is typing…`)
          },
        },
      )

      const reply = acc.trim() || "I'm here - could you say that again?"
      setStreamText('')
      setStreamSuggestions([])
      setTypingStatus('')
      setMessages(prev => [...prev, {
        role: 'agent',
        text: reply,
        connect_suggestions: connectSuggestions.length > 0 ? connectSuggestions : undefined,
        pending_action: pendingAction,
      }])
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Something went wrong.'
      setStreamText('')
      setStreamSuggestions([])
      setTypingStatus('')
      setMessages(prev => [...prev, { role: 'agent', text: msg }])
    } finally {
      setSending(false)
    }
  }

  return (
    <div className={appPage}>
      <aside className={`flex w-full shrink-0 flex-col border-r border-[#e6e9ef] bg-white sm:w-64 ${mobileAgentList ? 'flex' : 'hidden'} md:flex`}>
        <div className="border-b border-[#e6e9ef] px-4 py-3.5">
          <h1 className="text-[15px] font-semibold tracking-[-0.01em] text-[#323338]">Agent Chat</h1>
          <p className="mt-0.5 text-[13px] text-[#676879]">Chat directly with AI employees</p>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          <p className="px-2 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.6px] text-[#C4C4CC]">Your AI team</p>
          {loadingAgents ? (
            <div className="flex justify-center py-8">
              <Loader2 size={18} className="animate-spin text-[#9CA3AF]" />
            </div>
          ) : (
            agents.map(agent => (
              <button
                key={agent.id}
                type="button"
                onClick={() => selectAgent(agent)}
                className={`mb-px flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left transition ${
                  activeAgent.id === agent.id ? 'bg-[#f5f6f8]' : 'hover:bg-[#f5f6f8]'
                }`}
              >
                <div className="relative shrink-0">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-[9px] text-[11px] font-bold text-white ${agent.color}`}>
                    {agent.initials}
                  </div>
                  {agent.online && (
                    <div className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#22C55E]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-[#0D0D0D]">{agent.name}</p>
                  <p className="truncate text-[11px] text-[#72727E]">{agent.role}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>

      <div className={`flex min-w-0 flex-1 flex-col ${!mobileAgentList ? 'flex' : 'hidden'} md:flex`}>
        <div className="flex shrink-0 items-center gap-3 border-b border-[#EBEBED] bg-white px-4 py-3 sm:px-6 sm:py-4">
          <button
            type="button"
            onClick={() => setMobileAgentList(true)}
            className="rounded-md px-2 py-1 text-[12px] font-semibold text-[#72727E] hover:bg-[#F4F4F5] md:hidden"
          >
            ← Agents
          </button>
          <div className="relative shrink-0">
            <div className={`flex h-10 w-10 items-center justify-center rounded-[11px] text-[13px] font-bold text-white ${activeAgent.color}`}>
              {activeAgent.initials}
            </div>
            {activeAgent.online && (
              <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#22C55E]" />
            )}
          </div>
          <div>
            <p className="text-[14px] font-bold text-[#0D0D0D]">{activeAgent.name}</p>
            <p className="text-[11.5px] text-[#72727E]">{activeAgent.role} · {activeAgent.dept}</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {sending && (
              <span className="text-[11px] font-medium text-[#9CA3AF]">Typing…</span>
            )}
            <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${activeAgent.online ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#F4F4F5] text-[#9CA3AF]'}`}>
              {activeAgent.online ? 'Online' : 'Away'}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6 sm:py-6">
          {loadingMessages ? (
            <div className="flex justify-center py-12">
              <Loader2 size={22} className="animate-spin text-[#9CA3AF]" />
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-5">
              {!activeAgent.isAlex && activeAgent.employeeId && (
                <OnboardingCard
                  key={activeAgent.employeeId}
                  employeeId={activeAgent.employeeId}
                  name={activeAgent.name}
                  initials={activeAgent.initials}
                  colorClass={activeAgent.color}
                  canEdit={!deptOnly}
                />
              )}
              {messages.map((msg, i) => (
                <div key={i} className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  {msg.role === 'agent' && (
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-[11px] font-bold text-white ${activeAgent.color}`}>
                      {activeAgent.initials}
                    </div>
                  )}
                  {msg.role === 'user' ? (
                    <div className="max-w-[78%] rounded-[16px_16px_4px_16px] bg-[#0D0D0D] px-4 py-3 text-[14px] leading-[1.65] text-white">
                      {msg.text}
                    </div>
                  ) : (
                    <AgentMessageBody
                      text={msg.text}
                      suggestions={msg.connect_suggestions}
                      pendingAction={msg.pending_action}
                      sessionId={sessionMap.current[activeAgent.id]}
                      connectedProviders={connectedProviders}
                      onConnected={activeAgent.isAlex ? onConnectSuggestion : handleProviderConnected}
                      onActionExecuted={(result) => {
                        setMessages(prev => prev.map((m, j) =>
                          j === i ? { ...m, pending_action: null, text: m.text + `\n\n✓ ${result}` } : m
                        ))
                      }}
                      onActionCancelled={() => {
                        setMessages(prev => prev.map((m, j) =>
                          j === i ? { ...m, pending_action: null } : m
                        ))
                      }}
                    />
                  )}
                </div>
              ))}
              {streamText && (
                <div className="flex items-start gap-3">
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-[11px] font-bold text-white ${activeAgent.color}`}>
                    {activeAgent.initials}
                  </div>
                  <AgentMessageBody
                    text={streamText}
                    suggestions={streamSuggestions}
                    connectedProviders={connectedProviders}
                    onConnected={activeAgent.isAlex ? onConnectSuggestion : handleProviderConnected}
                  />
                </div>
              )}
              {sending && !streamText && (
                <TypingBubble agent={activeAgent} status={typingStatus} />
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="shrink-0 px-4 pb-4 pt-2 sm:px-6 sm:pb-6">
          <div className="mx-auto max-w-2xl">
            {!activeAgent.isAlex && (
              <div className="mb-2 flex gap-2">
                {(['status', 'report'] as const).map(kind => (
                  <button
                    key={kind}
                    type="button"
                    disabled={sending || loadingMessages}
                    onClick={() => {
                      void send(kind === 'status' ? 'status - what are you working on?' : 'report')
                    }}
                    className="rounded-full border border-[#E8E8EC] bg-white px-3 py-1 text-[11px] font-semibold text-[#52525B] transition hover:border-[#0D0D0D] hover:text-[#0D0D0D] disabled:opacity-40"
                  >
                    {kind === 'status' ? 'Status' : 'Report'}
                  </button>
                ))}
              </div>
            )}
            <div className="relative rounded-[14px] border-[1.5px] border-[#E8E8EC] bg-white transition focus-within:border-[#0D0D0D] focus-within:shadow-[0_0_0_3px_rgba(13,13,13,.07)]">
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }}
                placeholder={`Message ${activeAgent.name}…`}
                rows={1}
                disabled={sending || loadingMessages}
                className="block w-full resize-none bg-transparent px-4 pb-12 pt-3.5 text-[15px] text-[#0D0D0D] outline-none placeholder:text-[#9CA3AF] disabled:opacity-50"
              />
              <div className="absolute bottom-0 left-0 right-0 flex items-center gap-0.5 px-2.5 pb-2.5">
                <button type="button" aria-label="Emoji" className="rounded-[8px] p-1.5 text-[#9CA3AF] transition hover:bg-[#F4F4F5]">
                  <Smile size={15} />
                </button>
                <button type="button" aria-label="Attach" className="rounded-[8px] p-1.5 text-[#9CA3AF] transition hover:bg-[#F4F4F5]">
                  <Paperclip size={15} />
                </button>
                <button type="button" aria-label="Auto mode" className="flex items-center gap-1 rounded-[8px] px-2 py-1 text-[11px] font-semibold text-[#9CA3AF] transition hover:bg-[#F4F4F5]">
                  <Zap size={12} />
                  Auto
                </button>
                <div className="flex-1" />
                <button
                  type="button"
                  onClick={() => void send()}
                  disabled={!input.trim() || sending || loadingMessages}
                  className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#0D0D0D] text-white transition hover:bg-[#262626] disabled:opacity-40"
                >
                  {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                </button>
              </div>
            </div>
            <p className="mt-2 text-center text-[11px] text-[#C4C4C8]">
              {activeAgent.name} replies based on real-time workflow and task data.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
