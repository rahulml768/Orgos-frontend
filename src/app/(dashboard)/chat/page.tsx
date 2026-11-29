'use client'

import { Suspense, useState, useRef, useEffect, useId, useCallback } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { hasFirstTask, takeFirstTask } from '@/lib/firstTask'
import { greetingName } from '@/lib/auth/display-name'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { canAccessAlex } from '@/lib/auth/permissions'
import { useChatStore, runAbortControllers } from '@/stores/chat.store'
import { MarkdownText } from '@/components/ui/MarkdownText'
import { DigestView } from '@/components/features/alex/DigestView'
import { agentAvatar, alexAvatar, avatarFromSlug } from '@/lib/agentAvatars'
import { StarterPrompts } from '@/components/features/alex/StarterPrompts'
import { avatarUrl } from '@/app/(marketing)/_components/agentRoster'
import { AgentraMark } from '@/components/brand/AgentraMark'
import { chatApi, opensAsWebPage, type ActionTaken, type ConnectSuggestion, type ExtendedChatMessage, type GeneratedAsset, type DeliverableFile, type WorkflowPhase, type WorkflowStarted } from '@/lib/api/chat.api'
import { playbooksApi } from '@/lib/api/playbooks.api'
import { workflowsApi, runToWorkflowStarted } from '@/lib/api/workflows.api'
import { approvalsApi } from '@/lib/api/approvals.api'
import { integrationsApi } from '@/lib/api/integrations.api'
import { departmentsApi } from '@/lib/api/departments.api'
import { onboardingApi } from '@/lib/api/onboarding.api'
import {
  OrchestrationPanel,
  applyOrchestrationEvent,
  applyActivityEvent,
  closeGenericDelegationSteps,
  activityLabelForNode,
  type OrchestrationNode,
  type ActivityStep,
} from '@/components/features/chat/OrchestrationPanel'
import { AgentTeamCards } from '@/components/features/chat/AgentTeamCards'
import WorkflowPlanPanel from '@/components/features/workflows/WorkflowPlanPanel'
import WorkflowRunPanel from '@/components/features/workflows/WorkflowRunPanel'
import { ConnectSuggestionsList } from '@/components/features/chat/ConnectSuggestionsList'
import { MarketingSetupCard } from '@/components/features/chat/MarketingSetupCard'
import { HiringProcessCard } from '@/components/features/chat/HiringProcessCard'
import { VisualizationCard } from '@/components/features/chat/visualizations/VisualizationCard'
import { ConnectToolCard } from '@/components/features/chat/ConnectToolCard'
import { collectConnectFromAction } from '@/lib/chat/connectSuggestions'
import {
  SocialPostPreview,
  buildSocialPreview,
  TeamNotesCollapsible,
} from '@/components/features/chat/SocialPostPreview'
import {
  CommunityInbox,
  buildCommunityInbox,
} from '@/components/features/chat/CommunityInbox'
import {
  BestTimes,
  buildBestTimes,
} from '@/components/features/chat/BestTimes'
import {
  EvergreenRecycle,
  buildEvergreen,
} from '@/components/features/chat/EvergreenRecycle'
import {
  WebinarDeliverablePreview,
  buildWebinarPreview,
} from '@/components/features/chat/WebinarDeliverablePreview'
import { SeoAuditReports, collectSeoPreviews } from '@/components/features/chat/SeoAuditReport'
import { stripDsmlMarkup, isDsmlNoise } from '@/lib/stripDsml'
import { ROUTES } from '@/lib/constants'
import Link from 'next/link'
import {
  Send, Paperclip, Smile, X, Square,
  Sparkles, Bookmark, BookmarkCheck,
  CheckSquare, ShieldCheck, ListChecks,
  CheckCircle2, XCircle, RefreshCw,
  Database, Zap, Loader2, Download, FileText, FileSpreadsheet, ExternalLink,
  Maximize2, Briefcase, ChevronDown,
  Copy, Check, ThumbsUp, ThumbsDown, Users, History, Plus,
} from 'lucide-react'
import { useChatHistory } from '@/components/layout/ChatHistoryContext'
import { beginRouteLoad } from '@/components/layout/RouteLoader'
import { ModulePicker } from '@/components/features/departments/ModulePicker'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ExtendedMessage extends ExtendedChatMessage {
  saved?: boolean
}

type AgentStep = ActivityStep

function assistantReplyFromStream(
  streamText: string,
  actions: ActionTaken[],
  connectSuggestions: ConnectSuggestion[],
): string {
  // Strip DeepSeek DSML tool-call markup FIRST - otherwise an all-markup reply
  // looks non-empty here but renders to a blank bubble after MessageContent
  // strips it. If nothing real is left, fall through to the deliverable/action
  // fallbacks below.
  const trimmed = stripDsmlMarkup(streamText).trim()
  if (trimmed) return trimmed

  for (const a of actions) {
    if (a.type !== 'department_delegated') continue
    const del = a as ActionTaken & {
      deliverable?: string
      outcome?: string
      connect_providers?: string[]
      agent?: string
    }
    const deliverable = (del.deliverable ?? '').trim()
    if (deliverable.length > 60) return deliverable
    if (del.outcome === 'awaiting_connection') {
      const provs = (del.connect_providers ?? []).map(p => p.replace(/_/g, ' ')).join(', ') || 'Google Slides'
      const agent = (del.agent ?? 'the team').replace(/_/g, ' ')
      return `Handed off to ${agent}. Connect ${provs} below and I'll build your slides right after.`
    }
    if (deliverable) return deliverable
  }

  const cs = connectSuggestions.find(s => s.provider === 'google_slides') ?? connectSuggestions[0]
  if (cs?.reason?.trim()) return cs.reason.trim()
  if (connectSuggestions.length > 0) {
    const p = connectSuggestions[0].provider.replace(/_/g, ' ')
    return `Connect ${p} below to continue.`
  }
  if (actions.length > 0) return 'Done - see the details below.'
  return 'Hey! How can I help you today?'
}

// ─── Emoji palette ────────────────────────────────────────────────────────────

const EMOJIS = [
  '😊','😂','🤔','👍','👎','❤️','🔥','✅','❌','🎉',
  '💡','⚡','🚀','📊','💼','🤝','📧','💬','🎯','⚠️',
  '📈','📉','🔑','✨','👋','🙌','💪','🧠','📝','🔔',
]

// ─── Attached-file handling ───────────────────────────────────────────────────
// Files are read client-side and embedded in the message so the agent receives the
// actual data (no backend upload endpoint yet - real binary upload is a separate
// feature). Text/CSV are inlined; binaries are noted by name only.
const TEXT_FILE_RE = /\.(csv|tsv|txt|json|md|markdown|log|xml|ya?ml|ini|conf)$/i
// Stable empty refs so the per-session store selectors don't return a fresh [] each render
// (which would loop). Orchestration lives in the store, keyed by session, so the cards and
// activity survive the /chat -> /chat/[id] remount on a new chat's first message.
const EMPTY_NODES: OrchestrationNode[] = []
const EMPTY_STEPS: ActivityStep[] = []
const FILE_CONTENT_CAP = 60_000 // chars - keeps large sheets from blowing the context

// Markers the transcript parser recognises to render a file chip / image preview.
const FILE_BLOCK_RE = /📎 Attached file: (.+?)\n```([\w-]*)\n([\s\S]*?)\n```/g
const IMG_BLOCK_RE = /📷 Attached image: (.+?)\n⟦IMGDATA:([\s\S]+?)⟧/g
// The raw base64 spreadsheet blob must never render in the user's own bubble - collapse
// it to a clean chip line. (The backend strips it before the message is ever persisted.)
const SHEET_BLOCK_RE = /📊 Attached spreadsheet: (.+?)\n⟦SHEETDATA:[\s\S]+?⟧/g

// Downscale an image to a max dimension and re-encode as JPEG so we don't ship a
// multi-MB base64 blob. The backend turns this into a text description via vision.
function imageToScaledDataUrl(file: File, maxDim = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const objUrl = URL.createObjectURL(file)
    const img = new window.Image()
    img.onload = () => {
      URL.revokeObjectURL(objUrl)
      let { width, height } = img
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height)
        width = Math.round(width * scale)
        height = Math.round(height * scale)
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return reject(new Error('no canvas context'))
      ctx.drawImage(img, 0, 0, width, height)
      resolve(canvas.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = () => {
      URL.revokeObjectURL(objUrl)
      reject(new Error('image load failed'))
    }
    img.src = objUrl
  })
}

const SHEET_FILE_RE = /\.(xlsx?|xlsm|csv|tsv)$/i

async function fileToBase64(file: File): Promise<string> {
  const buf = await file.arrayBuffer()
  const bytes = new Uint8Array(buf)
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin)
}

async function readAttachedFileBlock(file: File): Promise<string> {
  if (file.type.startsWith('image/')) {
    try {
      const dataUrl = await imageToScaledDataUrl(file)
      return `\n\n📷 Attached image: ${file.name}\n⟦IMGDATA:${dataUrl}⟧`
    } catch {
      return `\n\n📷 Attached image: ${file.name}`
    }
  }
  // Spreadsheets (Excel + CSV) go up as raw bytes so the backend can parse them with
  // pandas. Excel is binary and was previously refused outright; CSV used to be pasted
  // inline as text and truncated at 60k - both now route through the same real parse.
  if (SHEET_FILE_RE.test(file.name)) {
    try {
      const b64 = await fileToBase64(file)
      return `\n\n📊 Attached spreadsheet: ${file.name}\n⟦SHEETDATA:${b64}⟧`
    } catch {
      return `\n\n📎 Attached file: ${file.name} (couldn't read the spreadsheet)`
    }
  }
  const isText =
    TEXT_FILE_RE.test(file.name) ||
    file.type.startsWith('text/') ||
    file.type === 'application/json'
  if (!isText) {
    return `\n\n📎 Attached file: ${file.name} (binary - I can't read its contents here; paste the data inline or share a link)`
  }
  let txt = ''
  try {
    txt = await file.text()
  } catch {
    return `\n\n📎 Attached file: ${file.name}`
  }
  const truncated = txt.length > FILE_CONTENT_CAP
  if (truncated) txt = txt.slice(0, FILE_CONTENT_CAP)
  const lang = (file.name.split('.').pop() || '').toLowerCase()
  return `\n\n📎 Attached file: ${file.name}\n\`\`\`${lang}\n${txt}${truncated ? '\n… (truncated)' : ''}\n\`\`\``
}

// ─── Page ─────────────────────────────────────────────────────────────────────

// useSearchParams() must sit inside a Suspense boundary during static export.
export default function ChatPage() {
  return (
    <Suspense fallback={null}>
      <ChatPageInner />
    </Suspense>
  )
}

function ChatPageInner() {
  const { getToken, isSignedIn } = useAuthToken()
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useParams()

  const raw = params.sessionId
  const sessionId = Array.isArray(raw) ? raw[0] : (raw as string | undefined) ?? null

  const sessions = useChatStore(s => s.sessions)
  const setGenerating = useChatStore(s => s.setGenerating)
  const appendStreamDraft = useChatStore(s => s.appendStreamDraft)
  const clearStreamDraft = useChatStore(s => s.clearStreamDraft)
  const setStreamPendingAction = useChatStore(s => s.setStreamPendingAction)
  const workspaceAccess = useAuthStore(s => s.workspaceAccess)
  const alexAllowed = canAccessAlex(workspaceAccess)
  // The team panel/pill carries THIS company's name, not a generic "Agent Team".
  const companyName = useAuthStore(s => s.activeWorkspace?.name)?.trim()
  const teamPanelTitle = companyName ? `${companyName} Team` : 'Agent Team'
  const sessionsLoading = useChatStore(s => s.sessionsLoading)
  const refreshSessionsStore = useChatStore(s => s.refreshSessions)
  const loadSessionMessagesStore = useChatStore(s => s.loadSessionMessages)
  const createSessionStore = useChatStore(s => s.createSession)
  const updateSession = useChatStore(s => s.updateSession)
  const documentsEnabled = useChatStore(s => s.documentsEnabled)
  const autoMode = useChatStore(s => s.autoMode)
  const setDocumentsEnabled = useChatStore(s => s.setDocumentsEnabled)
  const setAutoMode = useChatStore(s => s.setAutoMode)

  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [liveStatus, setLiveStatus] = useState('')
  // Orchestration is per-session in the store so it survives the first-message remount.
  const orchNodes = useChatStore(s => (sessionId ? s.orchestrationBySession[sessionId]?.nodes : undefined) ?? EMPTY_NODES)
  const agentSteps = useChatStore(s => (sessionId ? s.orchestrationBySession[sessionId]?.steps : undefined) ?? EMPTY_STEPS)
  const storeSetOrchNodes = useChatStore(s => s.setOrchNodes)
  const storeSetAgentSteps = useChatStore(s => s.setAgentSteps)
  const storeResetOrchestration = useChatStore(s => s.resetOrchestration)
  // Panel visibility is DERIVED from "are there nodes" + "did the user close it", not a
  // stored flag - so after the remount the panel reopens on its own when nodes exist.
  const [orchClosed, setOrchClosed] = useState(false)
  const [workflowPanelRun, setWorkflowPanelRun] = useState<WorkflowStarted | null>(null)
  const [requestStartedAt, setRequestStartedAt] = useState<number | null>(null)
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [showEmoji, setShowEmoji] = useState(false)
  const [attachedFile, setAttachedFile] = useState<File | null>(null)
  // A message typed while Alex is still working - auto-sent when the run finishes.
  const [queued, setQueued] = useState<string | null>(null)
  const [savedMsgIndices, setSavedMsgIndices] = useState<Set<string>>(new Set())
  const [connectedProviders, setConnectedProviders] = useState<Set<string>>(new Set())

  const fileRef = useRef<HTMLInputElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const stepIdRef = useRef(0)
  const prevLoadingRef = useRef(false)
  // Guards the narrow window between send() starting and `loading` actually flipping
  // true - a double Enter/double-click fired in that window bypassed the `loading`
  // queue-guard below entirely (it isn't true yet) and each concurrent call
  // independently created its own new session for the SAME first message. Measured
  // live: 3 sessions created ~1s apart from one submission.
  const creatingSessionRef = useRef(false)
  // Marks that an abort was user-initiated (Stop) so the catch treats it as a clean stop
  // (keep the partial reply) rather than a dropped connection to recover. The controller
  // itself lives in the module-level runAbortControllers map, keyed by session.
  const stoppedRef = useRef(false)
  const uid = useId()

  // Abort the run for the CURRENT session - its controller lives in the module map, so
  // the Stop button still reaches it after the first-message remount.
  const stop = () => {
    const c = sessionId ? runAbortControllers.get(sessionId) : null
    if (!c) return
    stoppedRef.current = true
    c.abort()
  }

  const nextStepId = () => {
    stepIdRef.current += 1
    return `${Date.now()}-${stepIdRef.current}`
  }

  const pushAgentStatus = (sid: string, message: string) => {
    // Live label next to the typing dots - the user sees WHAT Alex is doing.
    const trimmed = message.trim()
    const norm = trimmed.toLowerCase()
    // Socket keepalives must not become activity rows ("Still working" ×20).
    if (norm === 'still working' || norm === 'keepalive') {
      setLiveStatus((prev) => prev || 'Working…')
      return
    }
    setLiveStatus(trimmed)
    storeSetAgentSteps(sid, prev => applyActivityEvent(prev, trimmed, nextStepId))
  }

  const pushOrchestration = (sid: string, event: Record<string, unknown>) => {
    setOrchClosed(false)
    const kind = event.event as string | undefined
    if (kind === 'activity') {
      storeSetAgentSteps(sid, prev =>
        applyActivityEvent(closeGenericDelegationSteps(prev), String(event.message ?? ''), nextStepId))
      return
    }
    if (kind === 'node_start') {
      storeSetAgentSteps(sid, prev =>
        applyActivityEvent(closeGenericDelegationSteps(prev), activityLabelForNode(event), nextStepId))
      storeSetOrchNodes(sid, prev => applyOrchestrationEvent(prev, event))
      return
    }
    if (kind === 'node_done') {
      storeSetOrchNodes(sid, prev => applyOrchestrationEvent(prev, event))
      storeSetAgentSteps(sid, prev =>
        applyActivityEvent(closeGenericDelegationSteps(prev), activityLabelForNode(event, true), nextStepId))
      return
    }
    storeSetOrchNodes(sid, prev => applyOrchestrationEvent(prev, event))
  }

  const clearOrchestration = (sid: string) => {
    stepIdRef.current = 0
    storeResetOrchestration(sid)
    setRequestStartedAt(null)
  }

  const beginOrchestration = (sid: string) => {
    clearOrchestration(sid)
    setOrchClosed(false)
    setRequestStartedAt(Date.now())
    // Instant feedback - don't wait for the server round-trip (~5-15s on cold start).
    stepIdRef.current = 1
    storeSetAgentSteps(sid, () => [{
      id: `${Date.now()}-1`,
      label: 'Reading your message',
      status: 'active',
      startedAt: Date.now(),
    }])
  }

  const finishOrchestration = (sid: string) => {
    storeSetAgentSteps(sid, prev =>
      prev.map(s => s.status === 'active'
        ? { ...s, status: 'done' as const, durationMs: Date.now() - s.startedAt } : s))
    storeSetOrchNodes(sid, prev =>
      prev.map(n => n.status === 'active'
        ? { ...n, status: 'done' as const, durationMs: Date.now() - n.startedAt } : n))
  }

  const openWorkflowPanel = (run: WorkflowStarted) => {
    // The orchestration panel is gated on !workflowPanelRun, so setting this hides it.
    setWorkflowPanelRun(run)
  }

  const isActiveWorkflow = (run: WorkflowStarted) =>
    !['completed', 'failed', 'cancelled'].includes(run.status)

  const hydrateWorkflowRun = useCallback(async (started: WorkflowStarted): Promise<WorkflowStarted | null> => {
    if (!started.run_id) return started
    try {
      const token = await getToken()
      if (!token) return started
      const live = await workflowsApi.getRun(token, started.run_id)
      return runToWorkflowStarted(live, {
        department: started.department,
        department_id: started.department_id,
      })
    } catch {
      return started
    }
  }, [getToken])

  const restoreWorkflowFromMessages = useCallback(async (messages: ExtendedMessage[]) => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i]
      if (!m.workflow_started?.run_id) continue
      const fresh = await hydrateWorkflowRun(m.workflow_started)
      if (fresh && isActiveWorkflow(fresh)) {
        setWorkflowPanelRun(fresh)
        return
      }
    }
    setWorkflowPanelRun(null)
  }, [hydrateWorkflowRun])

  const appendStreamToken = (targetId: string, chunk: string) => {
    appendStreamDraft(targetId, chunk)
  }

  /** The text streamed so far for `targetId`, read synchronously. Replaces the old
   *  streamAccRef: a ref only ever held the draft for whichever chat happened to be
   *  mounted, so switching chats mid-reply lost it. */
  const streamAccFor = (targetId: string) =>
    useChatStore.getState().streamDrafts[targetId] ?? ''

  const resetStreamUi = (targetId: string) => {
    clearStreamDraft(targetId)
    setLiveStatus('')
  }

  const actionStatusLabel = (action: Record<string, unknown>): string | null => {
    const t = action.type as string
    if (t === 'tool_action_draft') {
      const label = (action as { action_label?: string }).action_label
      return label ? `Draft ready: ${label}` : 'Action draft ready'
    }
    if (t === 'tool_action_sent') {
      const label = (action as { action_label?: string }).action_label
      return label ? `Sent: ${label}` : 'Sent'
    }
    if (t === 'connect_tool_suggestion') {
      const p = ((action as { provider?: string }).provider ?? 'tool').replace(/_/g, ' ')
      return `Suggest connecting ${p}`
    }
    if (t === 'integrations_needed') {
      const missing = (action as { missing?: string[] }).missing ?? []
      const names = missing.map(p => p.replace(/_/g, ' ')).join(', ')
      return names ? `Need to connect: ${names}` : 'Platform connection needed'
    }
    if (t === 'workflow_intake') return 'Need a few details'
    if (t === 'hire_terms_intake') return 'Need hiring details'
    if (t === 'hiring_process_intake') return 'Confirm your hiring steps'
    if (t === 'needs_clarification') return 'Need a quick detail before we start'
    if (t === 'workflow_plan') {
      const n = (action as { name?: string }).name ?? 'Your request'
      return `Plan ready: ${n}`
    }
    if (t === 'workflow_started') {
      const n = (action as { workflow_name?: string }).workflow_name ?? 'Your task'
      return `Started: ${n}`
    }
    if (t === 'workflows_listed') return 'Checking what the team can do'
    if (t === 'task_created') return `Task created: ${(action as { title?: string }).title ?? 'new task'}`
    if (t === 'department_delegated') {
      const dept = (action as { department?: string }).department ?? 'Team'
      const agent = (action as { agent?: string }).agent
      const outcome = (action as { outcome?: string }).outcome
      const providers = (action as { connect_providers?: string[] }).connect_providers ?? []
      if (outcome === 'awaiting_connection') {
        const prov = providers.map(p => p.replace(/_/g, ' ')).join(', ') || 'tool'
        return agent
          ? `${dept} · ${agent} ready - connect ${prov} to build`
          : `${dept} · connect ${prov} to continue`
      }
      const delegations = (action as { delegations?: Array<{name?: string; to?: string}> }).delegations ?? []
      if (delegations.length > 0) {
        const workers = delegations.map(d => d.name || d.to || '').filter(Boolean).join(', ')
        return workers ? `${dept} · ${workers} delivered drafts` : `${dept} team delivered drafts`
      }
      return agent ? `${dept} · ${agent} delivered drafts` : `${dept} team delivered drafts`
    }
    if (t === 'approvals_fetched') return `Loaded ${(action as { count?: number }).count ?? ''} approvals`.trim()
    if (t === 'cross_department_coordinated') {
      const created = (action as { created?: string[] }).created ?? []
      return created.length > 0
        ? `New team created: ${created.join(', ')}`
        : `Departments coordinated`
    }
    if (t === 'agent_creation_proposal') {
      const dn = (action as { display_name?: string }).display_name
      return dn ? `Proposing a new agent: ${dn}` : 'Proposing a new agent'
    }
    if (t === 'department_install_proposal') {
      const dn = (action as { department?: string; display_name?: string }).display_name
        || (action as { department?: string }).department
      return dn ? `Install ${dn} & run` : 'Install team & run'
    }
    return null
  }


  const activeSession = sessionId ? sessions.find(s => s.id === sessionId) ?? null : null
  // Draft + generating state come from the store keyed by THIS session, so walking back
  // into a chat mid-reply picks the stream up exactly where it is rather than showing
  // an empty thread until the run lands.
  const streamDraft = useChatStore(s => (sessionId ? s.streamDrafts[sessionId] ?? '' : ''))
  const streamCard = useChatStore(s => (sessionId ? s.streamPendingActions[sessionId] ?? null : null))
  const sessionGenerating = useChatStore(
    s => (sessionId ? s.generatingSessionIds.includes(sessionId) : false),
  )
  const showTyping = loading || sessionGenerating
  const isEmployeeChat = activeSession?.sessionKind === 'employee'
  // The face the assistant wears in this thread: the specialist you're chatting with in
  // an employee session, otherwise Alex. Passed down to every AI bubble + typing indicator.
  const assistantAvatar = isEmployeeChat
    ? (avatarFromSlug(activeSession?.employeeAvatar)
      ?? agentAvatar(activeSession?.employeeName, activeSession?.employeeRole) ?? undefined)
    : alexAvatar

  useEffect(() => {
    if (sessionsLoading) return
    if (isEmployeeChat) return
    if (!alexAllowed) {
      router.replace(ROUTES.DEPARTMENTS)
    }
  }, [sessionsLoading, isEmployeeChat, alexAllowed, router])

  const currentSessionId = sessionId ?? undefined
  const chatTargetName = isEmployeeChat
    ? (activeSession?.employeeName ?? 'team member')
    : 'Alex'

  // `silent`: a background check for a reply that is still being written. It must not show the
  // loading skeleton - every eight seconds that blanked the whole chat, unmounted the setup card
  // and looked like the page reloading itself after onboarding.
  const loadSessionMessages = async (id: string, opts?: { silent?: boolean }) => {
    const token = await getToken()
    if (!token) return
    if (opts?.silent) {
      await loadSessionMessagesStore(token, id)
      return
    }
    setMessagesLoading(true)
    try {
      await loadSessionMessagesStore(token, id)
    } finally {
      setMessagesLoading(false)
    }
  }

  // Auto-scroll on new message / streaming - but only for someone who is already at the bottom.
  // This used to pull the page to the end every time the messages were re-read (the plan thread
  // refreshes while it is being written) or a step arrived, so anyone scrolling up to read the
  // plan was thrown back down, and scrolling felt broken.
  const stickToBottomRef = useRef(true)
  const onMessagesScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 160
  }
  useEffect(() => {
    if (!stickToBottomRef.current) return
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeSession?.messages, showTyping, streamDraft, agentSteps])
  // A conversation just opened starts at the bottom; one the person has since scrolled away from stays put.
  useEffect(() => { stickToBottomRef.current = true }, [sessionId])

  // Side panel when switching to a chat with an active workflow
  useEffect(() => {
    if (!activeSession?.loaded || !activeSession.messages.length) {
      if (!activeSession?.loaded) return
      setWorkflowPanelRun(null)
      return
    }
    void restoreWorkflowFromMessages(activeSession.messages as ExtendedMessage[])
  }, [sessionId, activeSession?.loaded, activeSession?.messages, restoreWorkflowFromMessages])

  // The first growth plan is written in the background after onboarding. While the
  // thread's last word is "I'm writing it", check back so it appears without a refresh -
  // and stop the moment it lands (or after ten minutes, if something went wrong).
  const planPending = !!activeSession?.loaded &&
    (!!(activeSession.messages.at(-1) as ExtendedMessage | undefined)?.growth_plan_pending ||
      activeSession.messages.some(m => (m as ExtendedMessage).marketing_setup_pending))
  useEffect(() => {
    if (!planPending || !sessionId) return
    const started = Date.now()
    const id = setInterval(() => {
      if (Date.now() - started > 10 * 60_000) { clearInterval(id); return }
      void loadSessionMessages(sessionId, { silent: true })
    }, 8000)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loadSessionMessages is stable in practice
  }, [planPending, sessionId])

  // Deep-link after approval: /chat/[id]?workflow=runId
  useEffect(() => {
    const runId = searchParams.get('workflow')
    if (!runId) return
    let cancelled = false
    void (async () => {
      const token = await getToken()
      if (!token || cancelled) return
      try {
        const run = await workflowsApi.getRun(token, runId)
        if (cancelled) return
        const started = runToWorkflowStarted(run)
        setWorkflowPanelRun(started)
        const linkedSession = run.chat_session_id
        if (linkedSession && linkedSession !== sessionId) {
          router.replace(`/chat/${linkedSession}?workflow=${runId}`)
          return
        }
        if (sessionId) {
          await loadSessionMessages(sessionId)
        }
        router.replace(sessionId ? `/chat/${sessionId}` : '/chat')
      } catch {
        // keep current view
      }
    })()
    return () => { cancelled = true }
  }, [searchParams, sessionId, getToken, router])

  // Auto-resize textarea
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [input])

  // Load integrations on mount
  useEffect(() => {
    const init = async () => {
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
    }
    init()
  }, [getToken])

  // Load messages when opening a session from sidebar or direct URL
  useEffect(() => {
    setSavedMsgIndices(new Set())
    if (!sessionId) return

    const run = async () => {
      const token = await getToken()
      if (!token) return

      // NOTE: no authApi.me()/sync() here - useAuthSync() already does this once
      // per app load in the dashboard layout. Re-running it on every chat mount
      // (including every "New chat" click) added a full redundant network round
      // trip whose result wasn't even used.

      const store = useChatStore.getState()
      if (!store.initialized && !store.sessionsLoading) {
        await store.initSessions(token)
      }

      let session = useChatStore.getState().sessions.find(s => s.id === sessionId)
      if (!session) {
        await refreshSessionsStore(token)
        session = useChatStore.getState().sessions.find(s => s.id === sessionId)
      }

      if (!session) {
        useChatStore.getState().ensureSession({
          id: sessionId,
          title: 'Chat',
          created_at: new Date().toISOString(),
        })
      }

      const current = useChatStore.getState().sessions.find(s => s.id === sessionId)
      if (current) {
        // A freshly-created chat (e.g. via "New chat") is already loaded=true with
        // an empty message list - skip the redundant fetch that would just
        // re-confirm "still empty" and add another network round trip.
        if (!current.loaded) {
          await loadSessionMessages(sessionId)
        }
        const msgs = useChatStore.getState().sessions.find(s => s.id === sessionId)?.messages ?? []
        await restoreWorkflowFromMessages(msgs as ExtendedMessage[])
      }
    }
    run().catch(() => {})
  }, [sessionId, getToken, refreshSessionsStore, restoreWorkflowFromMessages])

  const send = async (override?: string) => {
    const text = (override ?? input).trim()
    // Read the attached file's contents (for text/CSV) so the agent actually
    // RECEIVES the data - not just the filename. The same block renders as a
    // collapsible chip in the transcript (see MessageContent → FileAttachmentBlock).
    const fileBlock =
      override === undefined && attachedFile ? await readAttachedFileBlock(attachedFile) : ''
    const content = (text + fileBlock).trim()
    if (!content) return

    // Typed while a run is still in flight → queue it (append if several) and
    // clear the box; it auto-sends the moment the current run finishes.
    if (loading && override === undefined) {
      setQueued(prev => (prev ? `${prev}\n${text}` : text))
      setInput('')
      setAttachedFile(null)
      return
    }

    const token = await getToken()
    if (!token) return

    let targetId = sessionId
    if (!targetId) {
      if (creatingSessionRef.current) return
      creatingSessionRef.current = true
      try {
        targetId = await createSessionStore(token)
      } finally {
        creatingSessionRef.current = false
      }
      if (!targetId) return
      router.push(`/chat/${targetId}`)
    }

    setInput('')
    setAttachedFile(null)
    setShowEmoji(false)

    const session = useChatStore.getState().sessions.find(s => s.id === targetId)
    const userMsg: ExtendedMessage = { role: 'user', content }
    const baseMessages = [...(session?.messages ?? []), userMsg]
    const isFirst = (session?.messages.length ?? 0) === 0
    const title = isFirst ? content.slice(0, 36) + (content.length > 36 ? '…' : '') : undefined

    updateSession(targetId, baseMessages, title)
    // Send the full content (incl. any attached file data) to the agent, not just
    // the typed text - otherwise the specialist never sees the file.
    await runAgentStream(token, targetId, baseMessages, content)
  }

  // THE HOMEPAGE TASK, SENT ONCE. A visitor who typed what they wanted done before signing
  // up lands here after onboarding, and that task is the first message - see lib/firstTask.
  // Taken only once a token exists, so an auth race cannot consume it and send nothing;
  // the ref stops a double effect run from sending it twice.
  const firstTaskSentRef = useRef(false)
  useEffect(() => {
    if (firstTaskSentRef.current || sessionId || !isSignedIn || !alexAllowed) return
    if (!hasFirstTask()) return
    firstTaskSentRef.current = true
    void (async () => {
      const token = await getToken()
      if (!token) { firstTaskSentRef.current = false; return }
      const task = takeFirstTask()
      if (task) await send(task)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, isSignedIn, alexAllowed])

  // When the current run finishes, auto-send whatever the user queued mid-run.
  useEffect(() => {
    if (prevLoadingRef.current && !loading && queued) {
      const q = queued
      setQueued(null)
      void send(q)
    }
    prevLoadingRef.current = loading
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, queued])

  const approveAgentProposal = async (targetId: string, proposal: ActionTaken) => {
    if (loading) return
    const token = await getToken()
    if (!token) return

    const who = proposal.display_name ?? 'the agent'
    const task = proposal.task ? `: ${proposal.task}` : ''
    const confirmText = `Yes - create ${who} and go ahead${task}`

    const session = useChatStore.getState().sessions.find(s => s.id === targetId)
    const userMsg: ExtendedMessage = { role: 'user', content: confirmText }
    const baseMessages = [...(session?.messages ?? []), userMsg]
    updateSession(targetId, baseMessages)
    await runAgentStream(token, targetId, baseMessages, confirmText, { confirmAgentCreation: true })
  }

  const approveDepartmentInstall = async (targetId: string, proposal: ActionTaken, modules?: string[]) => {
    const token = await getToken()
    if (!token) throw new Error('Not signed in')

    const dept = proposal.department || proposal.display_name || 'team'
    let templateId = (proposal.template_id || '').trim()
    // Streamed cards can lose template_id on reload; resolve from the catalog by name.
    if (!templateId) {
      const templates = await onboardingApi.getTemplates(token)
      const want = dept.trim().toLowerCase()
      const match = templates.find(t => (t.name || '').trim().toLowerCase() === want)
      templateId = match?.id || ''
    }
    if (!templateId) {
      throw new Error(`No installable template found for ${dept}`)
    }

    // Permanent catalog install first. Card must finish here - do NOT hold it open for
    // the follow-up stream (a GA report can take minutes / wait on Connect).
    await onboardingApi.installDepartments(token, [templateId], modules)

    const task = (proposal.task || '').trim()
    const confirmText = task
      || `The ${dept} team is installed - acknowledge they're ready and ask what to run first.`

    const session = useChatStore.getState().sessions.find(s => s.id === targetId)
    const userMsg: ExtendedMessage = { role: 'user', content: confirmText }
    const baseMessages = [...(session?.messages ?? []), userMsg]
    updateSession(targetId, baseMessages)
    // Fire-and-continue: install card is done; the report runs as a normal stream.
    void runAgentStream(token, targetId, baseMessages, confirmText)
  }

  // Coming back from a hosted OAuth page with an action that was waiting on it.
  //
  // Reported from the running product: the founder reconnected Gmail several times and no
  // email ever went. The connection was fine every time - what was missing was anything
  // that finished the job. The hosted flow leaves the page, so the component holding the
  // draft is gone by the time the grant exists; only what was written down survives.
  //
  // WAITS for the token before claiming the stash. The first version read and deleted it
  // on mount and then bailed if `getToken()` came back empty - which it does on a cold
  // page load, because the auth store hydrates a tick later. So the one record of what to
  // send was destroyed before anything could use it, every time, and the founder was left
  // pressing Connect on a card that could no longer lead anywhere. The bug was mine and it
  // is the reason a working Gmail connection still sent nothing.
  //
  // Claimed immediately BEFORE executing, not on read: that is what makes a refresh
  // unable to send the same email twice, without throwing it away on a run that never
  // got as far as sending. Five minutes is generous for an OAuth round trip and short
  // enough that a tab reopened tomorrow does not silently send yesterday's message.
  const resumeFired = useRef(false)
  useEffect(() => {
    if (resumeFired.current) return
    // Both are hydrated asynchronously; without them there is nothing to send WITH and
    // nowhere to report back TO.
    if (!isSignedIn || !currentSessionId) return

    let raw: string | null = null
    try { raw = sessionStorage.getItem('orgos:resume-action') } catch { return }
    if (!raw) return

    const run = async () => {
      try {
        const saved = JSON.parse(raw as string) as {
          provider: string; action_name: string
          props: Record<string, string>; playbook_id?: string | null; at?: number
        }
        if (!saved?.provider || !saved.action_name) return
        if (saved.at && Date.now() - saved.at > 5 * 60_000) return
        const token = await getToken()
        if (!token) return

        resumeFired.current = true
        try { sessionStorage.removeItem('orgos:resume-action') } catch { /* ignore */ }

        await chatApi.executeAction(
          token, saved.provider, saved.action_name, saved.props,
          currentSessionId, saved.playbook_id ?? null,
        )
        // Ask the server to carry on the conversation, so the thread says what happened
        // rather than the founder having to guess from a card that changed colour.
        await resumeAfterConnect(currentSessionId, saved.provider)
      } catch {
        // The Try again button is still on the card - this is the shortcut, not the only way.
      }
    }
    void run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn, currentSessionId])

  const resumeAfterConnect = async (targetId: string, provider: string) => {
    if (loading) return
    const token = await getToken()
    if (!token) return

    const session = useChatStore.getState().sessions.find(s => s.id === targetId)
    const baseMessages = [...(session?.messages ?? [])]

    resetStreamUi(targetId)
    beginOrchestration(targetId)
    setLoading(true)

    try {
      const collectedActions: ActionTaken[] = []
      let pendingAction: import('@/lib/api/chat.api').PendingAction | null = null
      const connectSuggestions: import('@/lib/api/chat.api').ConnectSuggestion[] = []

      await chatApi.resumeAfterConnect(
        token,
        targetId,
        provider,
        (chunk) => {
          appendStreamToken(targetId, chunk)
        },
        (action) => {
          const t = (action as { type: string }).type
          const statusLabel = actionStatusLabel(action)
          if (statusLabel) pushAgentStatus(targetId, statusLabel)
          if (t === 'tool_action_draft') {
            pendingAction = action as unknown as import('@/lib/api/chat.api').PendingAction
            setStreamPendingAction(targetId, pendingAction)
          } else if (t === 'connect_tool_suggestion' || t === 'integrations_needed') {
            collectConnectFromAction(connectSuggestions, action)
          } else {
            collectedActions.push(action as unknown as ActionTaken)
          }
        },
        undefined,
        {
          documentsEnabled,
          autoMode,
          onStatus: (m) => pushAgentStatus(targetId, m),
          onOrchestration: (e) => pushOrchestration(targetId, e),
        },
      )

      const reply = assistantReplyFromStream(
        streamAccFor(targetId),
        collectedActions,
        connectSuggestions,
      )
      resetStreamUi(targetId)
      finishOrchestration(targetId)

      if (reply || collectedActions.length > 0 || connectSuggestions.length > 0) {
        updateSession(targetId, [
          ...baseMessages,
          {
            role: 'assistant',
            content: reply,
            actions: collectedActions.length > 0 ? collectedActions : undefined,
            pending_action: pendingAction,
            connect_suggestion: connectSuggestions[0] ?? null,
            connect_suggestions: connectSuggestions.length > 0 ? connectSuggestions : undefined,
          },
        ])
      }

      // The reply is already on screen; the sidebar list catches up on its own. Awaited, it kept
      // "Thinking…" under a finished answer for as long as the session list took to load.
      void refreshSessionsStore(token)
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not resume after connecting.'
      resetStreamUi(targetId)
      finishOrchestration(targetId)
      updateSession(targetId, [
        ...baseMessages,
        { role: 'assistant', content: msg },
      ])
    } finally {
      setLoading(false)
    }
  }

  const runAgentStream = async (
    token: string,
    targetId: string,
    baseMessages: ExtendedMessage[],
    messageText: string,
    runOpts?: { confirmAgentCreation?: boolean },
  ) => {
    resetStreamUi(targetId)
    beginOrchestration(targetId)
    const controller = new AbortController()
    runAbortControllers.set(targetId, controller)
    stoppedRef.current = false
    setLoading(true)
    // `loading` only describes the chat on screen. Mark the SESSION too, so its row in
    // the history panel can show a spinner once you've navigated somewhere else - the
    // reply keeps streaming into the store either way.
    setGenerating(targetId, true)

    let gotTokens = false

    try {
      const collectedActions: ActionTaken[] = []
      let pendingAction: import('@/lib/api/chat.api').PendingAction | null = null
      const connectSuggestions: import('@/lib/api/chat.api').ConnectSuggestion[] = []
      let workflowIntake: import('@/lib/api/chat.api').WorkflowIntake | null = null
      let hireTermsIntake: import('@/lib/api/chat.api').HireTermsIntake | null = null
      let hiringProcessIntake: import('@/lib/api/chat.api').HiringProcessIntake | null = null
      let workflowPlan: import('@/lib/api/chat.api').WorkflowPlan | null = null
      let workflowStarted: import('@/lib/api/chat.api').WorkflowStarted | null = null

      await chatApi.streamMessage(
        token,
        messageText,
        targetId,
        (chunk) => {
          if (chunk?.trim()) gotTokens = true
          appendStreamToken(targetId, chunk)
        },
        (action) => {
          const t = (action as { type: string }).type
          const statusLabel = actionStatusLabel(action)
          if (statusLabel) pushAgentStatus(targetId, statusLabel)
          if (t === 'tool_action_draft') {
            pendingAction = action as unknown as import('@/lib/api/chat.api').PendingAction
            setStreamPendingAction(targetId, pendingAction)
          } else if (t === 'connect_tool_suggestion' || t === 'integrations_needed') {
            collectConnectFromAction(connectSuggestions, action)
          } else if (t === 'workflow_intake') {
            workflowIntake = action as unknown as import('@/lib/api/chat.api').WorkflowIntake
          } else if (t === 'hire_terms_intake') {
            hireTermsIntake = action as unknown as import('@/lib/api/chat.api').HireTermsIntake
          } else if (t === 'hiring_process_intake') {
            hiringProcessIntake = action as unknown as import('@/lib/api/chat.api').HiringProcessIntake
          } else if (t === 'workflow_plan') {
            workflowPlan = action as unknown as import('@/lib/api/chat.api').WorkflowPlan
          } else if (t === 'workflow_started') {
            workflowStarted = action as unknown as import('@/lib/api/chat.api').WorkflowStarted
          } else {
            collectedActions.push(action as unknown as ActionTaken)
          }
        },
        () => { /* session id already known */ },
        controller.signal,
        {
          documentsEnabled,
          autoMode,
          confirmAgentCreation: runOpts?.confirmAgentCreation ?? false,
          onStatus: (m) => pushAgentStatus(targetId, m),
          onOrchestration: (e) => pushOrchestration(targetId, e),
        },
      )

      const reply = assistantReplyFromStream(
        streamAccFor(targetId),
        collectedActions,
        connectSuggestions,
      )

      resetStreamUi(targetId)
      finishOrchestration(targetId)

      const hasSideEffects = collectedActions.length > 0
        || connectSuggestions.length > 0
        || pendingAction
        || workflowIntake
        || hireTermsIntake
        || hiringProcessIntake
        || workflowPlan
        || workflowStarted

      if (reply || hasSideEffects) {
        updateSession(targetId, [
          ...baseMessages,
          {
            role: 'assistant',
            content: reply,
            actions: collectedActions.length > 0 ? collectedActions : undefined,
            pending_action: pendingAction,
            connect_suggestion: connectSuggestions[0] ?? null,
            connect_suggestions: connectSuggestions.length > 0 ? connectSuggestions : undefined,
            workflow_intake: workflowIntake,
            hire_terms_intake: hireTermsIntake,
            hiring_process_intake: hiringProcessIntake,
            workflow_plan: workflowPlan,
            workflow_started: workflowStarted,
          },
        ])
        if (workflowStarted) openWorkflowPanel(workflowStarted)
      } else if (!gotTokens) {
        updateSession(targetId, [
          ...baseMessages,
          { role: 'assistant', content: 'Hey! How can I help you today?' },
        ])
      }

      void refreshSessionsStore(token)

    } catch (e) {
      const partial = streamAccFor(targetId).trim()
      resetStreamUi(targetId)
      finishOrchestration(targetId)

      // User pressed Stop - a clean, deliberate halt, not a failure. Keep whatever had
      // already streamed and mark it stopped; do NOT recover from the server or offer a
      // retry (that would fight the very thing they asked to stop).
      if (stoppedRef.current || (e instanceof DOMException && e.name === 'AbortError')) {
        stoppedRef.current = false
        updateSession(targetId, [
          ...baseMessages,
          {
            role: 'assistant',
            content: partial
              ? `${partial}\n\n_(Stopped.)_`
              : '_(Stopped before Alex replied.)_',
          },
        ])
        return
      }

      // The stream died - but the WORK may not have. The backend persists whatever it
      // finished (a specialist's deliverable is saved before the reply is even written),
      // so ask the server what actually landed before assuming anything was lost. Redoing
      // a delegation that already ran costs the user minutes and gets them a different
      // answer to the one they were promised.
      let recovered = false
      try {
        const rows = await chatApi.getSessionMessages(token, targetId)
        const serverAssistant = rows.filter(r => r.role === 'assistant').length
        const localAssistant = baseMessages.filter(m => m.role === 'assistant').length
        if (serverAssistant > localAssistant) {
          await loadSessionMessagesStore(token, targetId)
          recovered = true
        }
      } catch {
        // couldn't reach the server either - fall through to the retry prompt
      }

      if (!recovered) {
        updateSession(targetId, [
          ...baseMessages,
          {
            role: 'assistant',
            content: partial
              ? `${partial}\n\n_(The connection dropped before I finished.)_`
              : "The connection dropped before I could finish - nothing was lost, and nothing ran.",
            failed_message: messageText,
          },
        ])
      }
    } finally {
      if (runAbortControllers.get(targetId) === controller) runAbortControllers.delete(targetId)
      setLoading(false)
      setGenerating(targetId, false)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  const insertEmoji = (em: string) => {
    setInput(prev => prev + em)
    setShowEmoji(false)
    inputRef.current?.focus()
  }

  const saveToMemory = async (content: string, key: string) => {
    try {
      const token = await getToken()
      if (!token) return
      await chatApi.saveMemory(token, content, currentSessionId)
      setSavedMsgIndices(prev => new Set(prev).add(key))
    } catch {
      // silent
    }
  }

  // Re-run a message whose stream died. The failed bubble and the original user turn are
  // dropped first, so the retry replays that exact request - rather than the user typing
  // "do it again", which Alex reads as a brand-new instruction and starts the whole job
  // over from nothing.
  const retryFailed = async (text: string, failedIndex: number) => {
    if (loading || !sessionId) return
    const token = await getToken()
    if (!token) return
    const session = useChatStore.getState().sessions.find(s => s.id === sessionId)
    if (!session) return
    // Everything before the user turn that failed (which sits just above the error).
    const kept = session.messages.slice(0, Math.max(0, failedIndex - 1))
    const baseMessages = [...kept, { role: 'user' as const, content: text }]
    updateSession(sessionId, baseMessages)
    await runAgentStream(token, sessionId, baseMessages, text)
  }

  // Feedback goes to Alex's learning memory, not a metrics counter - a thumbs-down on
  // an answer that missed becomes a lesson she carries into the next one.
  const sendFeedback = async (verdict: 'up' | 'down', content: string) => {
    try {
      const token = await getToken()
      if (!token) return
      await chatApi.sendFeedback(token, verdict, content, currentSessionId)
    } catch {
      // silent - the UI has already acknowledged the click
    }
  }

  const handleHireTermsIntakeSubmit = async (
    intake: import('@/lib/api/chat.api').HireTermsIntake,
    values: Record<string, string>,
    messageIndex: number,
  ) => {
    if (!sessionId) return
    const token = await getToken()
    if (!token) return

    const result = await chatApi.submitHireTermsIntake(token, {
      session_id: sessionId,
      requisition_id: intake.requisition_id,
      inputs: values,
    })

    const session = useChatStore.getState().sessions.find(s => s.id === sessionId)
    const messages = [...(session?.messages ?? [])]
    if (messages[messageIndex]) {
      messages[messageIndex] = {
        ...messages[messageIndex],
        hire_terms_intake: null,
      }
    }

    // The steps card comes back instead of a continue message: the role does not go live
    // until the owner has said how they hire, so this is one more card, not a new turn.
    if (result.hiring_process_intake) {
      const assistantMsg: ExtendedMessage = {
        role: 'assistant',
        content: result.message ?? 'Terms saved. Now confirm the steps you run candidates through.',
        hiring_process_intake: result.hiring_process_intake,
      }
      updateSession(sessionId, [...messages, assistantMsg])
      return
    }

    const userMsg: ExtendedMessage = { role: 'user', content: result.continue_message ?? '' }
    const baseMessages = [...messages, userMsg]
    updateSession(sessionId, baseMessages)

    // Continue the hire with the confirmed terms (Alex → Harper → Quinn).
    await runAgentStream(token, sessionId, baseMessages, result.continue_message ?? '')
  }

  const handleHiringProcessIntakeSubmit = async (
    intake: import('@/lib/api/chat.api').HiringProcessIntake,
    steps: import('@/lib/api/chat.api').HiringProcessStep[],
    saveAsDefault: boolean,
    messageIndex: number,
  ) => {
    if (!sessionId) return
    const token = await getToken()
    if (!token) return

    const result = await chatApi.submitHiringProcessIntake(token, {
      session_id: sessionId,
      requisition_id: intake.requisition_id,
      steps,
      name: intake.process_name,
      save_as_default: saveAsDefault,
    })

    const session = useChatStore.getState().sessions.find(s => s.id === sessionId)
    const messages = [...(session?.messages ?? [])]
    if (messages[messageIndex]) {
      messages[messageIndex] = {
        ...messages[messageIndex],
        hiring_process_intake: null,
      }
    }
    const userMsg: ExtendedMessage = { role: 'user', content: result.continue_message }
    const baseMessages = [...messages, userMsg]
    updateSession(sessionId, baseMessages)

    await runAgentStream(token, sessionId, baseMessages, result.continue_message)
  }

  const handleWorkflowIntakeSubmit = async (
    intake: import('@/lib/api/chat.api').WorkflowIntake,
    values: Record<string, string>,
    messageIndex: number,
  ) => {
    if (!sessionId) return
    const token = await getToken()
    if (!token) return

    const merged = { ...(intake.inputs_partial ?? {}), ...values }
    const result = await chatApi.submitWorkflowIntake(token, {
      session_id: sessionId,
      department_id: intake.department_id,
      slug: intake.slug,
      inputs: merged,
    })

    const session = useChatStore.getState().sessions.find(s => s.id === sessionId)
    const messages = [...(session?.messages ?? [])]
    const started: import('@/lib/api/chat.api').WorkflowStarted = {
      type: 'workflow_started',
      run_id: result.run_id,
      workflow_name: result.workflow_name,
      slug: result.slug,
      status: result.status,
      department_id: intake.department_id,
      department: intake.department,
      waiting_approval: result.waiting_approval,
      progress: result.progress,
    }

    if (messages[messageIndex]) {
      messages[messageIndex] = {
        ...messages[messageIndex],
        workflow_intake: null,
      }
    }

    const statusNote = result.waiting_approval
      ? 'Approve in Approvals to continue.'
      : 'The team is working on it now.'

    messages.push({
      role: 'assistant',
      content: `Got it - the team is on it.\n\n${statusNote}`,
      workflow_started: started,
    })

    updateSession(sessionId, messages)
    openWorkflowPanel(started)
    await loadSessionMessages(sessionId)
  }

  const handleWorkflowPlanApprove = async (
    plan: import('@/lib/api/chat.api').WorkflowPlan,
    messageIndex: number,
  ) => {
    if (!sessionId) return
    const token = await getToken()
    if (!token) return

    const result = await chatApi.approveWorkflowPlan(token, {
      session_id: sessionId,
      department_id: plan.department_id,
      plan,
    })

    const session = useChatStore.getState().sessions.find(s => s.id === sessionId)
    const messages = [...(session?.messages ?? [])]

    const started: import('@/lib/api/chat.api').WorkflowStarted = {
      type: 'workflow_started',
      run_id: result.run_id,
      workflow_name: result.workflow_name,
      slug: result.slug,
      status: result.status,
      department_id: plan.department_id,
      department: plan.department,
      waiting_approval: result.waiting_approval,
      progress: result.progress,
      phases: result.phases ?? plan.phases,
    }

    if (messages[messageIndex]) {
      messages[messageIndex] = {
        ...messages[messageIndex],
        workflow_plan: null,
      }
    }

    const statusNote = result.waiting_approval
      ? 'You’ll need to approve before we publish.'
      : 'The team is working on it now.'

    messages.push({
      role: 'assistant',
      content: `Perfect - I’ve kicked this off.\n\n${statusNote}`,
      workflow_started: started,
    })

    updateSession(sessionId, messages)
    openWorkflowPanel(started)
    await loadSessionMessages(sessionId)
  }

  const showWelcome = !sessionId
    || (activeSession?.loaded && activeSession.messages.length === 0 && !loading)

  return (
    // Row layout: the message column and the workflow/orchestration side
    // panel (WorkflowRunPanel / OrchestrationPanel) sit side by side.
    <div className="scrollbar-none flex h-full min-h-0 w-full min-w-0 flex-1 flex-row overflow-hidden bg-[var(--orgos-canvas)]">

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <ChatHistoryToggle />
        {/* Persistent way back to the run's trail. Pinned rather than inline because the
            question "who actually did this?" comes up after scrolling, and an in-flow
            pill scrolls away with the message it belonged to. */}
        {orchClosed && !workflowPanelRun && orchNodes.length > 0 && (
          <button
            type="button"
            onClick={() => setOrchClosed(false)}
            title="See who did what"
            className="group absolute right-4 top-3 z-20 inline-flex items-center gap-2 rounded-full border border-[#E8E8EC] bg-white/95 px-3 py-1.5 text-[11.5px] font-semibold text-[#72727E] shadow-sm backdrop-blur transition hover:border-[#d6d9e0] hover:text-[#0D0D0D]"
          >
            <span className="flex -space-x-1.5">
              {orchNodes.slice(0, 3).map(n => (
                <NodeFace key={n.id} name={n.agent} role={n.role} />
              ))}
            </span>
            {teamPanelTitle}
            <Users size={12} className="text-[#9CA3AF] transition group-hover:text-[#0D0D0D]" />
          </button>
        )}
        <div className="flex-1 overflow-y-auto" onScroll={onMessagesScroll}>
          {sessionsLoading ? (
            <PageLoader />
          ) : sessionId && (messagesLoading || (activeSession && !activeSession.loaded)) ? (
              <PageLoader />
            ) : showWelcome ? (
              isEmployeeChat ? (
                <EmployeeWelcomeScreen
                  name={activeSession?.employeeName ?? 'Team member'}
                  avatar={assistantAvatar}
                  role={activeSession?.employeeRole}
                  department={activeSession?.departmentName}
                />
              ) : (
                <WelcomeScreen onPick={t => { void send(t) }} />
              )
            ) : activeSession && activeSession.messages.length > 0 ? (
              // max-w-4xl, not 3xl: 768px left a canyon of dead space either side on a
              // wide screen. The composer below must carry the same width or the input
              // drifts out of the thread's column.
              <div className="mx-auto max-w-4xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
                {activeSession.messages.map((m, i) => (
                  <Message
                    key={`${uid}-${i}`}
                    msg={m as ExtendedMessage}
                    saved={savedMsgIndices.has(`${uid}-${i}`)}
                    connectedProviders={connectedProviders}
                    onConnected={(provider) => {
                      setConnectedProviders(prev => new Set(prev).add(provider))
                      if (sessionId) void resumeAfterConnect(sessionId, provider)
                    }}
                    onSave={m.role === 'assistant' && !m.streaming ? () => saveToMemory(m.content, `${uid}-${i}`) : undefined}
                    onFeedback={(verdict) => void sendFeedback(verdict, m.content)}
                    onRetry={(text) => void retryFailed(text, i)}
                    onExecute={async (provider, actionName, props, playbookId) => {
                      const token = await getToken()
                      if (!token) return { success: false, error: 'Not authenticated' }
                      return chatApi.executeAction(
                        token, provider, actionName, props, currentSessionId, playbookId,
                      )
                    }}
                    onWorkflowIntakeSubmit={
                      (m as ExtendedMessage).workflow_intake
                        ? (values) => handleWorkflowIntakeSubmit((m as ExtendedMessage).workflow_intake!, values, i)
                        : undefined
                    }
                    onHireTermsIntakeSubmit={
                      (m as ExtendedMessage).hire_terms_intake
                        ? (values) => handleHireTermsIntakeSubmit((m as ExtendedMessage).hire_terms_intake!, values, i)
                        : undefined
                    }
                    onHiringProcessIntakeSubmit={
                      (m as ExtendedMessage).hiring_process_intake
                        ? (steps, saveAsDefault) => handleHiringProcessIntakeSubmit(
                            (m as ExtendedMessage).hiring_process_intake!, steps, saveAsDefault, i)
                        : undefined
                    }
                    onWorkflowPlanApprove={
                      (m as ExtendedMessage).workflow_plan
                        ? (approvedPlan) => handleWorkflowPlanApprove(approvedPlan, i)
                        : undefined
                    }
                    onOpenWorkflowPanel={openWorkflowPanel}
                    onDynamicTeamDecision={async (ephemeralSessionId, keep) => {
                      const token = await getToken()
                      if (!token) return
                      if (keep) {
                        await departmentsApi.promoteSession(token, ephemeralSessionId)
                      } else {
                        await departmentsApi.discardSession(token, ephemeralSessionId)
                      }
                    }}
                    onApproveProposal={
                      currentSessionId
                        ? (proposal) => approveAgentProposal(currentSessionId, proposal)
                        : undefined
                    }
                    onApproveDepartmentInstall={
                      currentSessionId
                        ? (proposal, modules) => approveDepartmentInstall(currentSessionId, proposal, modules)
                        : undefined
                    }
                    onQuickReply={(t) => { void send(t) }}
                    assistantAvatar={assistantAvatar}
                  />
                ))}
                {streamDraft && (
                  <Message
                    msg={{ role: 'assistant', content: streamDraft, streaming: true }}
                    connectedProviders={connectedProviders}
                    assistantAvatar={assistantAvatar}
                  />
                )}
                {/* The draft is readable the moment it is made. Confirm waits for the reply to
                    be stored: the server claims the stored message before sending, and the
                    receipt must land after the draft in the thread Alex reads. */}
                {streamCard && (
                  <div className="ml-11">
                    <ConfirmActionCard action={streamCard} finishing
                      onExecute={async () => ({ success: false, error: 'Still finishing - try again in a moment.' })} />
                  </div>
                )}
                {/* Once agents are named, the chat shows WHO is working as cards; the
                    step-by-step trail stays in the orchestration panel instead of being
                    printed twice. Before anyone is picked, the typing line still carries
                    the "reading / thinking" phase. */}
                {showTyping && !streamDraft && orchNodes.length === 0 && (
                  <TypingIndicator label={liveStatus} avatar={assistantAvatar} />
                )}
                {/* Show WHO is working while any delegated agent is still active - even
                    after Alex's conversational lead-in has begun streaming (that lead-in
                    sets streamDraft, which previously hid the cards entirely). Cards drop
                    away once every node is done and only the final reply is streaming. */}
                {showTyping && orchNodes.length > 0 && orchNodes.some(n => n.status === 'active') && (
                  <AgentTeamCards nodes={orchNodes} assistantAvatar={assistantAvatar} />
                )}
                <div ref={bottomRef} />
              </div>
            ) : (
              <WelcomeScreen />
            )}
          </div>

          {/* Input */}
          <div className="shrink-0 px-4 pb-4 pt-2 sm:px-6 sm:pb-6">
            <div className="mx-auto max-w-4xl">
              {queued && (
                <div className="mb-2 flex items-center gap-2 rounded-[10px] border border-violet-200 bg-violet-50 px-3 py-2 text-[12px] text-violet-700">
                  <Loader2 size={13} className="animate-spin shrink-0" />
                  <span className="flex-1 truncate">Queued - will send when Alex finishes: “{queued}”</span>
                  <button type="button" title="Cancel queued message" onClick={() => setQueued(null)}><X size={13} /></button>
                </div>
              )}
              {attachedFile && (
                <div className="mb-2 flex items-center gap-2 rounded-[10px] border border-[#E8E8EC] bg-white px-3 py-2 text-[12px] text-[#72727E]">
                  <Paperclip size={13} />
                  <span className="flex-1 truncate">{attachedFile.name}</span>
                  <button type="button" title="Remove attachment" onClick={() => setAttachedFile(null)}><X size={13} /></button>
                </div>
              )}

              <div className="relative rounded-[14px] border-[1.5px] border-[var(--orgos-border)] bg-[var(--orgos-surface)] transition focus-within:border-[var(--orgos-text)] focus-within:shadow-[0_0_0_3px_rgba(26,23,20,.07)]">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder={`Message ${chatTargetName}…`}
                  rows={1}
                  className="block w-full resize-none bg-transparent px-4 pt-3.5 pb-14 text-[15px] text-[#0D0D0D] outline-none placeholder:text-[#9CA3AF]"
                />

                <div className="absolute bottom-0 left-0 right-0 flex items-center gap-0.5 overflow-x-auto px-2.5 pb-2.5">
                  <button type="button" title="Emoji" onClick={() => setShowEmoji(v => !v)} className="rounded-[8px] p-1.5 text-[#9CA3AF] transition hover:bg-[#F4F4F5] hover:text-[#72727E]">
                    <Smile size={15} />
                  </button>
                  {showEmoji && (
                    <div className="absolute bottom-12 left-0 right-0 z-20 max-w-[min(16rem,calc(100vw-2rem))] rounded-[14px] border border-[#E8E8EC] bg-white p-2 shadow-[0_8px_24px_rgba(0,0,0,.10)] sm:right-auto sm:w-64">
                      <div className="grid grid-cols-10 gap-0.5">
                        {EMOJIS.map(em => (
                          <button key={em} type="button" onClick={() => insertEmoji(em)} className="rounded-[6px] p-1 text-lg hover:bg-[#F4F4F5]">{em}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  <button type="button" title="Attach" onClick={() => fileRef.current?.click()} className="rounded-[8px] p-1.5 text-[#9CA3AF] transition hover:bg-[#F4F4F5] hover:text-[#72727E]">
                    <Paperclip size={15} />
                  </button>
                  <input ref={fileRef} type="file" className="hidden" aria-label="Attach file" onChange={e => setAttachedFile(e.target.files?.[0] ?? null)} />

                  <button
                    type="button"
                    title={documentsEnabled ? 'Documents on - Alex can search saved memory' : 'Documents off - chat only, no memory search'}
                    onClick={() => setDocumentsEnabled(!documentsEnabled)}
                    className={`flex items-center gap-1 rounded-[8px] px-2 py-1 text-[11px] font-semibold transition ${
                      documentsEnabled
                        ? 'bg-[#F4F4F5] text-[#0D0D0D]'
                        : 'text-[#9CA3AF] hover:bg-[#F4F4F5]'
                    }`}
                  >
                    <Database size={12} />
                    Docs
                  </button>

                  <button
                    type="button"
                    title={autoMode ? 'Auto on - Alex can send emails, create tasks, etc.' : 'Auto off - chat only, no actions'}
                    onClick={() => setAutoMode(!autoMode)}
                    className={`flex items-center gap-1 rounded-[8px] px-2 py-1 text-[11px] font-semibold transition ${
                      autoMode
                        ? 'bg-[#F4F4F5] text-[#0D0D0D]'
                        : 'text-[#9CA3AF] hover:bg-[#F4F4F5]'
                    }`}
                  >
                    <Zap size={12} />
                    Auto
                  </button>

                  <div className="flex-1" />
                  {showTyping ? (
                    <button
                      type="button"
                      title="Stop"
                      onClick={stop}
                      className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#0D0D0D] text-white transition hover:bg-[#262626]"
                    >
                      <Square size={12} fill="currentColor" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      title="Send"
                      onClick={() => void send()}
                      disabled={!input.trim() && !attachedFile}
                      className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#0D0D0D] text-white transition hover:bg-[#262626] disabled:opacity-40"
                    >
                      <Send size={14} />
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-2 text-center text-[11px] text-[#C4C4C8]">
                {isEmployeeChat
                  ? `${chatTargetName} replies from live workflow and task data.`
                  : 'Alex can make mistakes. Verify important information.'}
              </p>
            </div>
          </div>
      </div>

      {!orchClosed && orchNodes.length > 0 && !workflowPanelRun && (
        <OrchestrationPanel
          nodes={orchNodes}
          steps={agentSteps}
          loading={showTyping}
          requestStartedAt={requestStartedAt}
          onClose={() => setOrchClosed(true)}
        />
      )}

      {workflowPanelRun && (
        <WorkflowRunPanel
          started={workflowPanelRun}
          onClose={() => setWorkflowPanelRun(null)}
          onUpdate={run => {
            setWorkflowPanelRun(run)
            if (!sessionId) return
            const session = useChatStore.getState().sessions.find(s => s.id === sessionId)
            if (!session) return
            const messages = session.messages.map(m =>
              m.workflow_started?.run_id === run.run_id
                ? { ...m, workflow_started: run }
                : m,
            )
            updateSession(sessionId, messages)
          }}
        />
      )}
    </div>
  )
}

// ─── Welcome screen ───────────────────────────────────────────────────────────

/**
 * The empty chat, showing what signup actually read.
 *
 * Roughly a hundred seconds of work happens right after a founder finishes signup - their
 * site crawled, a fact sheet distilled from it, named competitors researched, a positioning
 * set - and every bit of it used to land somewhere only agents look. The founder's first
 * screen was a greeting and a blank box.
 *
 * Shown as a record rather than said by Alex, deliberately. Every line here was read off
 * their own site, and a record invites correction in a way an assistant telling you about
 * your own company does not. The gaps carry as much weight as the facts: a heading their
 * site never states is a question their customers will ask and nothing can answer yet.
 */
function ChatHistoryToggle() {
  const { open, toggle } = useChatHistory()
  const router = useRouter()
  if (open) return null
  return (
    <div className="absolute left-3 top-3 z-20 flex items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        title="Chat history"
        aria-label="Open chat history"
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--orgos-border)] bg-[var(--orgos-surface)]/95 px-2.5 py-1.5 text-[12px] font-semibold text-[var(--orgos-text-secondary)] shadow-soft backdrop-blur transition hover:border-[#d6cfc4] hover:text-[var(--orgos-text)]"
      >
        <History size={14} />
        <span className="hidden sm:inline">Chats</span>
      </button>
      <button
        type="button"
        onClick={() => {
          beginRouteLoad()
          router.push('/chat')
        }}
        title="New chat"
        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--orgos-text)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--orgos-surface)] shadow-soft"
      >
        <Plus size={13} />
        New chat
      </button>
    </div>
  )
}

function WelcomeScreen({ onPick }: { onPick?: (prompt: string) => void }) {
  const { userProfile } = useAuthStore()
  const firstName = greetingName(userProfile)
  const day = new Date().toLocaleDateString('en-US', { weekday: 'long' })

  // WHAT SIGNUP READ OFF THE SITE USED TO RENDER HERE, and this screen runs on every
  // empty chat - so the category, the facts, the gaps and the competitor list stood in
  // front of anyone opening a new chat to type one sentence. It moved to
  // "What Alex knows" (components/knowledge/OnboardingLearned), where a founder arrives
  // already asking what the product knows about them.
  return (
    <div className="flex h-full flex-col items-center justify-center pb-24 text-center">
      <RobotAvatar src={alexAvatar} size={14} />
      <p className="mt-3 text-[13px] font-semibold text-[#72727E]">Alex · Chief of Staff</p>
      <h1 className="mt-3 font-heading text-[32px] font-normal tracking-[-0.03em] text-[var(--orgos-text)]">
        Happy {day}, {firstName}
      </h1>
      <p className="mt-2 text-[15px] text-[#9CA3AF]">What&apos;s on your mind?</p>
      {/* Somewhere to start instead of a blank box. */}
      {onPick && <div className="mt-7 flex w-full justify-center px-4"><StarterPrompts onPick={onPick} /></div>}
    </div>
  )
}

function EmployeeWelcomeScreen({
  name,
  avatar,
  role,
  department,
}: {
  name: string
  avatar?: string
  role?: string
  department?: string
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center pb-24 text-center">
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element -- fixed-size portrait
        <img src={avatar} alt="" className="h-16 w-16 rounded-[16px] bg-[#f1edff] object-cover ring-2 ring-white shadow-soft" />
      ) : (
        <div className="flex h-14 w-14 items-center justify-center rounded-[14px] bg-[#F0F0F3] text-[18px] font-bold text-[#0D0D0D]">
          {name.charAt(0)}
        </div>
      )}
      <h1 className="mt-6 text-[22px] font-extrabold tracking-[-0.4px] text-[#0D0D0D]">Chat with {name}</h1>
      <p className="mt-2 text-[14px] text-[#72727E]">
        {[role?.replace(/_/g, ' '), department].filter(Boolean).join(' · ') || 'Direct 1:1 with your specialist'}
      </p>
      <p className="mt-4 max-w-sm text-[13px] text-[#9CA3AF]">
        Ask about their work, status, blockers, or what they need from you.
      </p>
    </div>
  )
}

function workspaceIdFromActions(actions?: ActionTaken[]): string | undefined {
  if (!actions?.length) return undefined
  for (const a of actions) {
    if (a.type === 'department_delegated') {
      const id = a.workspace_id ?? a.task_id
      if (id) return id
    }
    if (a.type === 'task_created' && a.task_id) return a.task_id
  }
  return undefined
}

function OpenWorkspaceLink({ workspaceId }: { workspaceId: string }) {
  return (
    <Link
      href={`${ROUTES.WORK}/${workspaceId}`}
      className="inline-flex items-center gap-2 rounded-xl border border-[#E8915A]/30 bg-[#FFF7F0] px-3.5 py-2 text-sm font-medium text-[#C46A2E] transition hover:border-[#E8915A]/50 hover:bg-[#FFEFE0]"
    >
      <Briefcase size={15} />
      Open workspace
      <ExternalLink size={13} className="opacity-60" />
    </Link>
  )
}

// ─── Generated assets (images from Creative Designer) ─────────────────────────

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

function assetsFromActions(actions?: ActionTaken[]): GeneratedAsset[] {
  if (!actions?.length) return []
  const seen = new Set<string>()
  const out: GeneratedAsset[] = []

  const add = (asset: GeneratedAsset) => {
    if (asset.asset_id && !seen.has(asset.asset_id)) {
      seen.add(asset.asset_id)
      out.push(asset)
    }
  }

  const walk = (delegations: ActionTaken['delegations']) => {
    for (const d of delegations ?? []) {
      for (const asset of (d as { assets?: GeneratedAsset[] }).assets ?? []) add(asset)
      walk((d as { delegations?: ActionTaken['delegations'] }).delegations)
    }
  }

  for (const a of actions) {
    if (a.type !== 'department_delegated') continue
    for (const asset of a.assets ?? []) add(asset)
    walk(a.delegations)
  }
  return out
}

function assetFrameClass(platform?: string): string {
  const p = (platform || '').toLowerCase()
  if (p.includes('story') || p.includes('reel')) return 'aspect-[9/16] max-h-[28rem] mx-auto'
  if (p.includes('instagram') || p === 'general' || p === 'image') return 'aspect-square'
  if (p.includes('youtube') || p.includes('thumb')) return 'aspect-video'
  return 'aspect-[1.91/1]'
}

function GeneratedAssetImage({ asset }: { asset: GeneratedAsset }) {
  const { getToken } = useAuthToken()
  const [src, setSrc] = useState<string | null>(null)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [failed, setFailed] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const label = (asset.platform || 'image').replace(/_/g, ' ')
  const fileName = `agentra-${label.replace(/\s+/g, '-')}-${(asset.asset_id || 'image').slice(0, 8)}.png`

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null

    void (async () => {
      const token = await getToken()
      if (!token || !asset.asset_id) return
      const path = asset.url?.startsWith('http')
        ? asset.url
        : `${API_BASE}/assets/${asset.asset_id}/file`
      try {
        const res = await fetch(path, { headers: { Authorization: `Bearer ${token}` } })
        if (!res.ok) throw new Error('failed')
        const imageBlob = await res.blob()
        if (cancelled) return
        objectUrl = URL.createObjectURL(imageBlob)
        setBlob(imageBlob)
        setSrc(objectUrl)
      } catch {
        if (!cancelled) setFailed(true)
      }
    })()

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [asset.asset_id, asset.url, getToken])

  useEffect(() => {
    if (!previewOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [previewOpen])

  const saveImage = async () => {
    if (!src && !blob) return
    setSaving(true)
    try {
      const imageBlob = blob ?? await (await fetch(src!)).blob()
      const url = URL.createObjectURL(imageBlob)
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      link.click()
      URL.revokeObjectURL(url)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch {
      // ignore
    } finally {
      setSaving(false)
    }
  }

  if (failed) {
    return (
      <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500">
        Could not load {label} image
      </div>
    )
  }
  if (!src) {
    return (
      <div className="flex h-40 items-center justify-center rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-400">
        <Loader2 size={18} className="mr-2 animate-spin" />
        Loading {label}…
      </div>
    )
  }

  return (
    <>
      <figure className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="group relative block w-full cursor-zoom-in text-left"
          aria-label={`Preview ${label} image`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={label}
            className={`${assetFrameClass(asset.platform)} w-full bg-[#ecebe8] object-contain`}
          />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/10">
            <span className="flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-gray-700 opacity-0 shadow-sm transition group-hover:opacity-100">
              <Maximize2 size={12} />
              Preview
            </span>
          </span>
        </button>
        <figcaption className="flex items-center justify-between gap-2 border-t border-gray-100 px-3 py-2">
          <span className="text-xs capitalize text-gray-500">{label}</span>
          <button
            type="button"
            onClick={() => void saveImage()}
            disabled={saving}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-gray-600 transition hover:bg-gray-100 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={12} className="animate-spin" />
            ) : saved ? (
              <CheckCircle2 size={12} className="text-green-600" />
            ) : (
              <Download size={12} />
            )}
            {saved ? 'Saved' : 'Save'}
          </button>
        </figcaption>
      </figure>

      {previewOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          onClick={() => setPreviewOpen(false)}
          role="presentation"
        >
          <div
            className="flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`${label} image preview`}
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <p className="text-sm font-medium capitalize text-gray-800">{label} image</p>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close preview"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex max-h-[68vh] items-center justify-center bg-[#F8F8FA] p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={label}
                className="max-h-[60vh] max-w-full object-contain"
              />
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-gray-100 px-4 py-3">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-lg px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => void saveImage()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D0D0D] px-3 py-1.5 text-sm font-medium text-white hover:bg-black/90 disabled:opacity-50"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                {saved ? 'Saved to downloads' : 'Save image'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function GeneratedAssetsGallery({ assets }: { assets: GeneratedAsset[] }) {
  if (!assets.length) return null
  const wide = assets.length === 1
  return (
    <div className="space-y-3">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Generated images</p>
      <div className={wide ? 'mx-auto w-full max-w-xl' : 'grid gap-3 sm:grid-cols-2'}>
        {assets.map(a => (
          <GeneratedAssetImage key={a.asset_id} asset={a} />
        ))}
      </div>
    </div>
  )
}

// ─── Deliverable files (downloadable blog .md, CSV/xlsx) ──────────────────────

function filesFromActions(actions?: ActionTaken[]): DeliverableFile[] {
  if (!actions?.length) return []
  const seen = new Set<string>()
  const out: DeliverableFile[] = []
  for (const a of actions) {
    // Files land on department_delegated OR directly on site_audit / deep_dive actions.
    if (a.type !== 'department_delegated'
        && a.type !== 'site_audit'
        && a.type !== 'seo_audit_deep_dive'
        && a.type !== 'deliverable_created') continue
    const files = a.files ?? []
    for (const f of files) {
      const key = f.url?.startsWith('http') ? f.url : `${f.report_id}/${f.name}`
      if (f.url && !seen.has(key)) {
        seen.add(key)
        // Bubble the SEO preview down from the action only when this delegation produced
        // ONE report, so there is no doubt which file it describes. A delegation that
        // fanned out - analytics, a competitor dossier and an SEO audit in one run - hoists
        // the audit's preview to the action, and stamping it on every file marked the
        // dossier and the GA4 report as seo_executive too. They were then filtered out as
        // "already shown as a card", so a run that produced four deliverables surfaced one.
        // The backend sets seo_preview on the file it belongs to; with several files that
        // per-file value is the only trustworthy one.
        const enriched: DeliverableFile = { ...f }
        if (!enriched.seo_preview && a.seo_preview && files.length === 1) {
          enriched.seo_preview = a.seo_preview
          enriched.report_variant = a.report_variant || enriched.report_variant
          enriched.deep_dive_available = a.deep_dive_available ?? enriched.deep_dive_available
        }
        out.push(enriched)
      }
    }
  }
  return out
}

type WorkSection = { title: string; body: string }

// Normalise text for containment checks (ignore markdown/case/whitespace noise).
function _normForMatch(s: string): string {
  return stripDsmlMarkup(s).toLowerCase().replace(/[|*#`_>\-\s]+/g, ' ').trim()
}

function workSectionsFromActions(actions?: ActionTaken[], replyText = ''): WorkSection[] {
  if (!actions?.length) return []
  const sections: WorkSection[] = []
  const seen = new Set<string>()
  const replyNorm = _normForMatch(replyText)

  const push = (title: string, body: string) => {
    const text = stripDsmlMarkup(body).trim()
    if (text.length < 60 || isDsmlNoise(body)) return
    // Skip if the reply already shows this content (Alex copies the deliverable
    // verbatim into its message) - otherwise the same thing renders twice.
    //
    // Sampling only the FIRST 140 chars missed the common case: the deliverable opens
    // with its own preamble ("Here's the LinkedIn draft you can post…") that the reply
    // doesn't repeat, while the actual post body below it is identical. Probe a few
    // windows through the body so a shared middle still counts as a duplicate.
    const bodyNorm = _normForMatch(text)
    if (replyNorm && bodyNorm.length >= 80) {
      const probes = [0, Math.floor(bodyNorm.length * 0.25), Math.floor(bodyNorm.length * 0.5)]
        .map(o => bodyNorm.slice(o, o + 120))
        .filter(p => p.length >= 80)
      if (probes.some(p => replyNorm.includes(p))) return
    }
    const key = `${title}:${text.slice(0, 120)}`
    if (seen.has(key)) return
    seen.add(key)
    sections.push({ title, body: text })
  }

  for (const a of actions) {
    if (a.type !== 'department_delegated') continue
    for (const d of a.delegations ?? []) {
      const who = d.name || (d.to ?? '').replace(/_/g, ' ') || 'Specialist'
      push(who, d.output ?? '')
    }
    if (a.deliverable) {
      const lead = a.agent || a.department || 'Team'
      push(`${lead} - combined deliverable`, a.deliverable)
    }
  }
  return sections
}

function ClarifyOptions({
  options,
  onQuickReply,
}: {
  options: string[]
  onQuickReply?: (text: string) => void
}) {
  const [otherOpen, setOtherOpen] = useState(false)
  const [otherText, setOtherText] = useState('')
  const submitOther = () => {
    const t = otherText.trim()
    if (!t) return
    onQuickReply?.(t)
    setOtherText('')
    setOtherOpen(false)
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {options.map((opt, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onQuickReply?.(opt)}
          className="cursor-pointer rounded-full border border-[#E8E8EC] bg-white px-3.5 py-1.5 text-[13px] font-medium text-[#3F3F46] transition hover:border-[#0D0D0D] hover:bg-[#F4F4F5]"
        >
          {opt}
        </button>
      ))}
      {!otherOpen ? (
        <button
          type="button"
          onClick={() => setOtherOpen(true)}
          className="cursor-pointer rounded-full border border-dashed border-[#C4C4C8] bg-transparent px-3.5 py-1.5 text-[13px] font-medium text-[#72727E] transition hover:border-[#72727E] hover:text-[#3F3F46]"
        >
          Other…
        </button>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#0D0D0D] bg-white py-1 pl-3 pr-1">
          <input
            autoFocus
            value={otherText}
            onChange={(e) => setOtherText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); submitOther() }
              if (e.key === 'Escape') { setOtherOpen(false); setOtherText('') }
            }}
            placeholder="Type your own…"
            className="w-40 bg-transparent text-[13px] text-[#0D0D0D] outline-none placeholder:text-[#A1A1AA]"
          />
          <button
            type="button"
            onClick={submitOther}
            disabled={!otherText.trim()}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0D0D0D] text-white transition disabled:opacity-30"
            aria-label="Send"
          >
            <Send size={12} />
          </button>
        </span>
      )}
    </div>
  )
}

// ─── Who actually did the work ────────────────────────────────────────────────

type Credit = { name: string; role: string; dept: string; slug: string }

// Portrait files are named by roster slug, with the department prefixed where a first
// name repeats across teams (Quinn in Marketing vs Quinn in HR).
function creditSlug(name: string, dept: string): string {
  const first = name.trim().split(/\s+/)[0].toLowerCase()
  const d = dept.toLowerCase()
  if (d.startsWith('sales')) return `sales-${first}`
  if (d.startsWith('hr') || d.includes('people')) return `hr-${first}`
  return first
}

/**
 * Alex relays a specialist's work verbatim, so without a byline the founder reads a
 * post Blake wrote as something Alex typed itself - which makes the whole department
 * look decorative. The delegation actions already carry who produced what; this just
 * surfaces it.
 */
function creditsFromActions(actions?: ActionTaken[]): Credit[] {
  if (!actions?.length) return []
  const seen = new Set<string>()
  const out: Credit[] = []
  const add = (name?: string, role?: string, dept?: string) => {
    const n = (name || '').trim()
    if (!n || seen.has(n.toLowerCase())) return
    seen.add(n.toLowerCase())
    const d = (dept || '').trim()
    out.push({
      name: n,
      role: (role || '').replace(/_/g, ' ').trim(),
      dept: d,
      slug: creditSlug(n, d),
    })
  }
  for (const a of actions) {
    if (a.type !== 'department_delegated') continue
    const dept = (a as { department?: string }).department
    const delegations = (a as { delegations?: Array<{ name?: string; to?: string }> }).delegations ?? []
    // A director's own name is worth showing only when nobody under them is credited -
    // otherwise the founder wants the makers, not the routing.
    if (delegations.length > 0) {
      for (const d of delegations) add(d.name, d.to, dept)
    } else {
      add((a as { agent?: string }).agent, (a as { role?: string }).role, dept)
    }
  }
  return out
}

function CreditFace({ credit }: { credit: Credit }) {
  const [broken, setBroken] = useState(false)
  const initials = credit.name.slice(0, 2).toUpperCase()
  if (broken) {
    return (
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E8E8EC] text-[9px] font-semibold text-[#52525B]">
        {initials}
      </span>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={avatarUrl(credit.slug)}
      alt=""
      width={24}
      height={24}
      className="h-6 w-6 rounded-full object-cover"
      onError={() => setBroken(true)}
    />
  )
}

function TeamCredit({ credits }: { credits: Credit[] }) {
  if (!credits.length) return null
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-[#F1F1F4] pt-2.5">
      <span className="text-[11px] font-medium uppercase tracking-wide text-[#A1A1AA]">
        Produced by
      </span>
      {credits.map(c => (
        <span
          key={c.name}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F7F8] py-0.5 pl-0.5 pr-2.5"
        >
          <CreditFace credit={c} />
          <span className="text-[12px] font-medium text-[#3F3F46]">{c.name}</span>
          {c.role && <span className="text-[11px] text-[#A1A1AA]">{c.role}</span>}
        </span>
      ))}
    </div>
  )
}

function TeamDeliverables({ sections }: { sections: WorkSection[] }) {
  if (!sections.length) return null
  return (
    <div className="space-y-3">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Team deliverables</p>
      {sections.map((s, i) => (
        <details
          key={`${s.title}-${i}`}
          className="group rounded-xl border border-gray-100 bg-gray-50/80 open:bg-white"
          open={sections.length === 1 || i === 0}
        >
          <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium text-gray-800 marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-center justify-between gap-2">
              {s.title}
              <span className="text-xs font-normal text-gray-400 group-open:hidden">Show</span>
            </span>
          </summary>
          <div className="border-t border-gray-100 px-4 py-3 text-[14px] leading-relaxed text-gray-700">
            <MarkdownText content={s.body} />
          </div>
        </details>
      ))}
    </div>
  )
}

function fileIconFor(format?: string, name?: string) {
  const ext = (format || name?.split('.').pop() || '').toLowerCase()
  if (ext === 'xlsx' || ext === 'csv') return FileSpreadsheet
  return FileText
}

function DeliverableFileChip({ file }: { file: DeliverableFile }) {
  const { getToken } = useAuthToken()
  const [busy, setBusy] = useState(false)
  const isExternal = Boolean(file.url?.startsWith('http'))
  // An HTML report OPENS as a rendered web page (agency-style deliverable), not a download.
  // Shared with the SEO audit card so both cannot drift - see opensAsWebPage for why the
  // filename decides this and `format` does not.
  const isReport = opensAsWebPage(file)
  const Icon = isReport ? ExternalLink : fileIconFor(file.format, file.name)

  const handleClick = async () => {
    if (busy) return
    if (isExternal && file.url) {
      window.open(file.url, '_blank', 'noopener,noreferrer')
      return
    }
    // For a report, open the tab synchronously (before the async fetch) so popup
    // blockers don't kill it, then point it at the fetched blob. NOTE: no 'noopener'
    // here - window.open returns null when noopener is set, which left the tab blank
    // and fell back to a download. It's our own generated report, so the opener ref
    // is fine; a null tab (popup fully blocked) still falls back to download below.
    const tab = isReport ? window.open('', '_blank') : null
    setBusy(true)
    try {
      const token = await getToken()
      if (!token) { tab?.close(); return }
      const path = `${API_BASE}/deliverables/${file.report_id}/${encodeURIComponent(file.name)}`
      const res = await fetch(path, { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error('download failed')
      const blob = isReport
        ? new Blob([await res.text()], { type: 'text/html;charset=utf-8' })
        : await res.blob()
      const objectUrl = URL.createObjectURL(blob)
      if (isReport && tab) {
        tab.location.href = objectUrl
        setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
      } else {
        const link = document.createElement('a')
        link.href = objectUrl
        link.download = file.name
        document.body.appendChild(link)
        link.click()
        link.remove()
        URL.revokeObjectURL(objectUrl)
      }
    } catch {
      tab?.close()
      /* swallow - chip stays clickable to retry */
    } finally {
      setBusy(false)
    }
  }

  // Name each report from its (now distinct) filename so multiple reports in one message
  // are told apart - "google-analytics-4-report.html" → "Google Analytics 4 Report" -
  // instead of a row of identical "Open report" buttons.
  const reportName = file.name
    .replace(/\.html?$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\bhttps?\b/gi, '')
    .replace(/\bwww\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b(seo|ga4|gsc|ctr|url|eeat|e e a t)\b/gi, (m) => m.replace(/\s/g, '').toUpperCase())
    .replace(/\b\w/g, (c) => c.toUpperCase())
  const label = isReport ? (reportName || 'Open report') : file.name
  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition disabled:opacity-60 ${
        isReport
          ? 'border-[#7C3AED]/25 bg-[#7C3AED]/[0.06] text-[#6D28D9] hover:bg-[#7C3AED]/10'
          : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
      }`}
    >
      <Icon size={15} className={isReport ? 'text-[#7C3AED]' : 'text-gray-500'} />
      <span className="font-medium">{label}</span>
      {busy ? <Loader2 size={14} className="animate-spin text-gray-400" /> : (isExternal || isReport) ? <ExternalLink size={14} className={isReport ? 'text-[#7C3AED]/70' : 'text-gray-400'} /> : <Download size={14} className="text-gray-400" />}
    </button>
  )
}

function DeliverableFiles({ files }: { files: DeliverableFile[] }) {
  if (!files.length) return null
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Files</p>
      <div className="flex flex-wrap gap-2">
        {files.map(f => (
          <DeliverableFileChip key={f.url?.startsWith('http') ? f.url : `${f.report_id}/${f.name}`} file={f} />
        ))}
      </div>
    </div>
  )
}

// ─── Robot avatar (AI messages) ──────────────────────────────────────────────

/** Tiny stacked face for the "see who did what" pill. */
function NodeFace({ name, role }: { name: string; role?: string }) {
  const src = agentAvatar(name, role)
  const [failed, setFailed] = useState(false)
  const initials = (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- tiny fixed avatar
      <img
        src={src}
        alt=""
        onError={() => setFailed(true)}
        className="h-[18px] w-[18px] rounded-full object-cover ring-2 ring-white"
      />
    )
  }
  return (
    <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#F0F0F3] text-[8px] font-bold text-[#72727E] ring-2 ring-white">
      {initials}
    </span>
  )
}

function RobotAvatar({ src, size = 8 }: { src?: string; size?: 8 | 14 }) {
  const [failed, setFailed] = useState(false)
  const box = size === 14 ? 'h-14 w-14 rounded-[16px]' : 'h-8 w-8 rounded-[9px]'
  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- fixed-size chat/hero avatar
      <img
        src={src}
        alt=""
        onError={() => setFailed(true)}
        className={`${box} shrink-0 object-cover`}
      />
    )
  }
  return (
    <div className={`flex ${box} shrink-0 items-center justify-center bg-[#F0F0F3]`}>
      <AgentraMark size={22} />
    </div>
  )
}

// ─── Message bubble ───────────────────────────────────────────────────────────

function Message({
  msg,
  saved,
  connectedProviders,
  onConnected,
  onSave,
  onExecute,
  onWorkflowIntakeSubmit,
  onHireTermsIntakeSubmit,
  onHiringProcessIntakeSubmit,
  onWorkflowPlanApprove,
  onOpenWorkflowPanel,
  onDynamicTeamDecision,
  onApproveProposal,
  onApproveDepartmentInstall,
  onQuickReply,
  onFeedback,
  onRetry,
  assistantAvatar,
}: {
  msg: ExtendedMessage
  saved?: boolean
  connectedProviders: Set<string>
  assistantAvatar?: string
  onConnected?: (provider: string) => void
  onSave?: () => void
  onExecute?: (provider: string, actionName: string, props: Record<string, string>, playbookId?: string | null) => Promise<import('@/lib/api/chat.api').ExecuteActionResult>
  onWorkflowIntakeSubmit?: (values: Record<string, string>) => Promise<void>
  onHireTermsIntakeSubmit?: (values: Record<string, string>) => Promise<void>
  onHiringProcessIntakeSubmit?: (
    steps: import('@/lib/api/chat.api').HiringProcessStep[],
    saveAsDefault: boolean,
  ) => Promise<void>
  onWorkflowPlanApprove?: (plan: import('@/lib/api/chat.api').WorkflowPlan) => Promise<void>
  onOpenWorkflowPanel?: (run: WorkflowStarted) => void
  onDynamicTeamDecision?: (sessionId: string, keep: boolean) => Promise<void>
  onApproveProposal?: (proposal: ActionTaken) => Promise<void>
  onApproveDepartmentInstall?: (proposal: ActionTaken, modules?: string[]) => Promise<void>
  onQuickReply?: (text: string) => void
  onFeedback?: (verdict: 'up' | 'down') => void
  onRetry?: (text: string) => void
}) {
  const isUser = msg.role === 'user'
  const [hover, setHover] = useState(false)
  const activeWorkspace = useAuthStore(s => s.activeWorkspace)
  const vizActions = (msg.actions ?? []).filter(a => a.type === 'visualization' && a.spec)
  const generatedAssets = assetsFromActions(msg.actions)
  const deliverableFiles = filesFromActions(msg.actions)
  const seoPreviews = collectSeoPreviews(msg.actions, deliverableFiles)
  const teamDeliverables = workSectionsFromActions(msg.actions, msg.content)
  const teamCredits = creditsFromActions(msg.actions)
  const socialPreview = buildSocialPreview(msg.actions, activeWorkspace?.name ?? 'Agentra')
  const communityInbox = buildCommunityInbox(msg.actions)
  const bestTimes = buildBestTimes(msg.actions)
  const evergreen = buildEvergreen(msg.actions)
  const webinarPreview = buildWebinarPreview(msg.actions)
  const workspaceId = workspaceIdFromActions(msg.actions)
  const clarifyForm =
    msg.actions?.find(a => a.type === 'needs_clarification' && a.form)?.form ?? null
  // The form and the chips are the same ask in two shapes. Showing both asks twice, and
  // a founder who taps a chip has answered one of the fields and still faces the form.
  const clarifyOptions = clarifyForm
    ? null
    : msg.actions?.find(a => a.type === 'needs_clarification' && (a.options?.length ?? 0) > 0)?.options ?? null
  // Offered only after real work landed. A clarification already asks the user something,
  // so never stack both - the question wins.
  const nextStepOptions = clarifyOptions
    ? null
    : msg.actions?.find(a => a.type === 'next_steps' && (a.options?.length ?? 0) > 0)?.options ?? null
  const dynamicTeamAction = msg.actions?.find(
    a => a.type === 'cross_department_coordinated' && (a.created?.length ?? 0) > 0
  ) ?? null
  const proposalAction = msg.actions?.find(a => a.type === 'agent_creation_proposal') ?? null
  const installProposalAction = msg.actions?.find(a => a.type === 'department_install_proposal') ?? null

  // Streaming with no text yet - handled by page-level TypingIndicator
  if (!isUser && msg.streaming && !msg.content.trim()) {
    return null
  }
  // A confirmed action's receipt is the thread's record for Alex ("sent, to whom") - the card
  // above it already shows the outcome, so it is not drawn a second time.
  if (!isUser && msg.action_receipt) {
    return null
  }

  return (
    <div
      className={`group ${isUser ? 'flex justify-end' : 'flex items-start gap-3'}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {!isUser && <RobotAvatar src={assistantAvatar} />}
      <div className={`relative ${isUser ? 'max-w-[78%]' : 'min-w-0 flex-1'}`}>
        <div className={`text-[15px] leading-[1.65] ${
          isUser
            ? 'rounded-[16px_16px_4px_16px] border border-[#E8E8EC] bg-[#F4F4F5] px-4 py-2.5 text-[#0D0D0D]'
            : 'rounded-[4px_14px_14px_14px] border border-[#E8E8EC] bg-white px-4 py-3 text-[#3F3F46]'
        }`}>
          {/* A digest Alex opened this thread with is written in labelled sections, and a
              reply is not. Both went through the same markdown renderer, so the one that
              had structure was the one that lost it - the dashboard, the inbox and the
              email all render these properly and the chat thread was the last grey wall. */}
          {!isUser && msg.unprompted && !msg.streaming ? (
            <DigestView content={msg.content} />
          ) : (
            <MessageContent content={msg.content} />
          )}
          {msg.streaming && msg.content && (
            <span className={`ml-0.5 inline-block h-4 w-0.5 animate-pulse rounded-full ${isUser ? 'bg-[#0D0D0D]/60' : 'bg-[#0D0D0D]'}`} />
          )}
          {!isUser && !msg.streaming && <TeamCredit credits={teamCredits} />}
        </div>

        {!isUser && msg.failed_message && onRetry && (
          <button
            type="button"
            onClick={() => onRetry(msg.failed_message!)}
            className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E8EC] bg-white px-3 py-1.5 text-[13px] font-medium text-[#3F3F46] transition hover:border-[#0D0D0D] hover:bg-[#F4F4F5]"
          >
            <RefreshCw size={13} /> Retry
          </button>
        )}

        {!isUser && !msg.streaming && !msg.failed_message && (
          <MessageActions
            content={msg.content}
            saved={saved}
            visible={hover || !!saved}
            onSave={onSave}
            onFeedback={onFeedback}
          />
        )}

        <div className="mt-2 space-y-2">
          {msg.actions && msg.actions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {msg.actions.map((action, i) => (
                <ActionChip key={i} action={action} />
              ))}
            </div>
          )}
          {vizActions.map((a, i) => (
            <VisualizationCard key={`viz-${i}`} spec={a.spec} />
          ))}
          {!isUser && clarifyOptions && (
            <ClarifyOptions options={clarifyOptions} onQuickReply={onQuickReply} />
          )}
          {!isUser && clarifyForm && onQuickReply && (
            <AskIntakeCard form={clarifyForm} onSubmit={onQuickReply} />
          )}
          {msg.pending_action && onExecute && (
            <ConfirmActionCard action={msg.pending_action} onExecute={onExecute} />
          )}
          {!isUser && msg.marketing_setup_card && <MarketingSetupCard connectedProviders={connectedProviders} onConnected={onConnected} />}
          {(msg.connect_suggestions ?? (msg.connect_suggestion ? [msg.connect_suggestion] : [])).length > 0 && (
            <ConnectSuggestionsList
              suggestions={msg.connect_suggestions ?? (msg.connect_suggestion ? [msg.connect_suggestion] : [])}
              connectedProviders={connectedProviders}
              onConnected={onConnected}
            />
          )}
          {msg.workflow_intake && onWorkflowIntakeSubmit && (
            <WorkflowIntakeCard
              intake={msg.workflow_intake}
              onSubmit={onWorkflowIntakeSubmit}
            />
          )}
          {msg.hire_terms_intake && onHireTermsIntakeSubmit && (
            <HireTermsIntakeCard
              intake={msg.hire_terms_intake}
              onSubmit={onHireTermsIntakeSubmit}
            />
          )}
          {msg.hiring_process_intake && onHiringProcessIntakeSubmit && (
            <HiringProcessCard
              intake={msg.hiring_process_intake}
              onSubmit={onHiringProcessIntakeSubmit}
            />
          )}
          {msg.workflow_plan && onWorkflowPlanApprove && (
            <WorkflowPlanPanel
              plan={msg.workflow_plan}
              onApprove={onWorkflowPlanApprove}
            />
          )}
          {msg.workflow_started && (
            <WorkflowRunChip
              started={msg.workflow_started}
              onOpen={() => onOpenWorkflowPanel?.(msg.workflow_started!)}
            />
          )}
          {dynamicTeamAction && onDynamicTeamDecision && (
            <DynamicTeamCard
              deptNames={dynamicTeamAction.created!}
              sessionId={dynamicTeamAction.session_id!}
              onDecide={onDynamicTeamDecision}
            />
          )}
          {installProposalAction && onApproveDepartmentInstall && (
            <DepartmentInstallCard
              proposal={installProposalAction}
              onApprove={onApproveDepartmentInstall}
            />
          )}
          {proposalAction && onApproveProposal && (
            <AgentProposalCard
              proposal={proposalAction}
              onApprove={onApproveProposal}
            />
          )}
          {workspaceId && <OpenWorkspaceLink workspaceId={workspaceId} />}
          {communityInbox && <CommunityInbox pack={communityInbox} />}
          {evergreen && <EvergreenRecycle pack={evergreen} />}
          {bestTimes && <BestTimes pack={bestTimes} />}
          {webinarPreview ? (
            <WebinarDeliverablePreview
              pack={webinarPreview}
              googleSlidesConnected={connectedProviders.has('google_slides')}
              onConnected={onConnected}
            />
          ) : socialPreview ? (
            <>
              <SocialPostPreview pack={socialPreview} />
              <TeamNotesCollapsible actions={msg.actions} />
            </>
          ) : (
            <>
              <GeneratedAssetsGallery assets={generatedAssets} />
              {seoPreviews.length === 0 ? <TeamDeliverables sections={teamDeliverables} /> : null}
            </>
          )}
          {seoPreviews.length > 0 ? (
            <SeoAuditReports
              actions={msg.actions}
              files={deliverableFiles}
              onAskDeepDive={() => onQuickReply?.('Yes, show the Deep Dive report')}
              onDeclineDeepDive={() => onQuickReply?.('No, executive report is enough')}
            />
          ) : null}
          <DeliverableFiles files={seoPreviews.length > 0
            ? deliverableFiles.filter(f => {
                const v = (f as DeliverableFile).report_variant
                  || ((f as DeliverableFile).seo_preview as { variant?: string } | undefined)?.variant
                return v !== 'seo_executive' && v !== 'seo_deep_dive'
                  && !/seo.*(executive|deep)/i.test(f.name || '')
              })
            : deliverableFiles} />
          {!isUser && nextStepOptions && seoPreviews.length === 0 && (
            <ClarifyOptions options={nextStepOptions} onQuickReply={onQuickReply} />
          )}
        </div>
      </div>
    </div>
  )
}

type ContentPart =
  | { type: 'text'; value: string }
  | { type: 'file'; name: string; body: string }
  | { type: 'image'; name: string; src: string }

// Pull out file (📎) blocks from a text run into chips.
function tokenizeFiles(text: string): ContentPart[] {
  const parts: ContentPart[] = []
  let last = 0
  const re = new RegExp(FILE_BLOCK_RE)
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push({ type: 'text', value: text.slice(last, m.index) })
    parts.push({ type: 'file', name: m[1].trim(), body: m[3] })
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push({ type: 'text', value: text.slice(last) })
  return parts
}

function MessageContent({ content: rawContent }: { content: string }) {
  // Render "📷 Attached image: …⟦IMGDATA:…⟧" as a preview and "📎 Attached file:
  // …```…```" as a collapsible chip; everything else is normal markdown.
  // Collapse the spreadsheet blob to a chip line first so its base64 never shows.
  const content = rawContent.replace(SHEET_BLOCK_RE, (_m, name) => `📊 **${name}** _(spreadsheet)_`)
  const parts: ContentPart[] = []
  let last = 0
  const imgRe = new RegExp(IMG_BLOCK_RE)
  let m: RegExpExecArray | null
  while ((m = imgRe.exec(content)) !== null) {
    if (m.index > last) parts.push(...tokenizeFiles(content.slice(last, m.index)))
    parts.push({ type: 'image', name: m[1].trim(), src: m[2].trim() })
    last = m.index + m[0].length
  }
  if (last < content.length) parts.push(...tokenizeFiles(content.slice(last)))

  if (parts.length === 1 && parts[0].type === 'text') {
    return <MarkdownText content={stripDsmlMarkup(content)} />
  }
  return (
    <div className="space-y-2">
      {parts.map((p, i) =>
        p.type === 'file' ? (
          <FileAttachmentBlock key={i} name={p.name} body={p.body} />
        ) : p.type === 'image' ? (
          <a key={i} href={p.src} target="_blank" rel="noopener noreferrer" className="block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt={p.name} className="max-h-64 w-auto rounded-[10px] border border-[#E8E8EC]" />
          </a>
        ) : p.value.trim() ? (
          <MarkdownText key={i} content={stripDsmlMarkup(p.value)} />
        ) : null,
      )}
    </div>
  )
}

function FileAttachmentBlock({ name, body }: { name: string; body: string }) {
  const [open, setOpen] = useState(false)
  const lines = body.split('\n').filter(Boolean).length
  const download = () => {
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
  }
  const isSheet = /\.(csv|tsv|xlsx?)$/i.test(name)
  return (
    <div className="overflow-hidden rounded-[10px] border border-[#E8E8EC] bg-white">
      <div className="flex items-center gap-2 px-3 py-2">
        {isSheet ? <FileSpreadsheet size={15} className="shrink-0 text-[#16A34A]" /> : <FileText size={15} className="shrink-0 text-[#6366F1]" />}
        <button type="button" onClick={() => setOpen(o => !o)} className="min-w-0 flex-1 text-left">
          <span className="block truncate text-[12.5px] font-semibold text-[#0D0D0D]">{name}</span>
          <span className="text-[11px] text-[#9CA3AF]">{lines} lines · click to {open ? 'hide' : 'view'}</span>
        </button>
        <button type="button" title="Download" onClick={download} className="rounded-[7px] p-1.5 text-[#9CA3AF] hover:bg-[#F4F4F5] hover:text-[#0D0D0D]">
          <Download size={14} />
        </button>
        <button type="button" title={open ? 'Collapse' : 'Expand'} onClick={() => setOpen(o => !o)} className="rounded-[7px] p-1.5 text-[#9CA3AF] hover:bg-[#F4F4F5] hover:text-[#0D0D0D]">
          <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {open && (
        <pre className="max-h-72 overflow-auto border-t border-[#F4F4F5] bg-[#FAFAFA] px-3 py-2 text-[11.5px] leading-relaxed text-[#3F3F46]">
          {body}
        </pre>
      )}
    </div>
  )
}

// ─── Confirmation card (dynamic - works for any tool) ─────────────────────────

function ConfirmActionCard({
  action,
  onExecute,
  finishing = false,
}: {
  action: import('@/lib/api/chat.api').PendingAction
  onExecute: (provider: string, actionName: string, props: Record<string, string>, playbookId?: string | null) => Promise<import('@/lib/api/chat.api').ExecuteActionResult>
  /** Shown while the reply is still streaming: readable, but Confirm waits until it is stored. */
  finishing?: boolean
}) {
  // A card the server already sent (this tab, another one, before a reload) opens as sent -
  // it must never offer to send the same thing a second time.
  const done = action.executed?.status === 'sent'
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'reconnect'>(done ? 'success' : 'idle')
  const [resultMsg, setResultMsg] = useState(done ? `Sent: ${action.action_label}` : '')
  const [reconnectProvider, setReconnectProvider] = useState('')
  // Surfaced only when this confirmation was the one that earned it - see the backend's
  // record_approval. Never shown speculatively.
  const [offer, setOffer] = useState<import('@/lib/api/chat.api').PlaybookOffer | null>(null)
  const [saveOpen, setSaveOpen] = useState(false)

  const providerLabel = action.provider.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

  // What to re-run when the founder comes back from a hosted OAuth page. Composio's flow
  // navigates away, so this component - and any callback it holds - is gone by the time
  // the connection exists. sessionStorage is what survives that round trip, and it is
  // per-tab and cleared on read, so a stashed action cannot fire twice or leak into
  // another tab.
  const stashForResume = () => {
    try {
      sessionStorage.setItem('orgos:resume-action', JSON.stringify({
        provider: action.provider,
        action_name: action.action_name,
        props: action.props,
        playbook_id: action.playbook_id ?? null,
        at: Date.now(),
      }))
    } catch { /* private mode - the Try again button still covers it */ }
  }

  const handleConfirm = async () => {
    setStatus('loading')
    try {
      const res = await onExecute(
        action.provider, action.action_name, action.props, action.playbook_id ?? null,
      )
      if (res.success) {
        setStatus('success')
        setResultMsg(res.already_sent ? `Already sent - ${res.message || 'nothing went out twice'}` : (res.message ?? 'Done!'))
        setOffer(res.playbook_offer ?? null)
      } else if (res.in_flight) {
        setStatus('idle')
        setResultMsg(res.error ?? 'Already sending - give it a moment.')
      } else if (res.needs_reconnect) {
        setStatus('reconnect')
        setReconnectProvider(res.provider ?? action.provider)
        setResultMsg(res.error ?? 'Connection expired.')
      } else {
        setStatus('error')
        setResultMsg(res.error ?? 'Action failed. Please try again.')
      }
    } catch {
      setStatus('error')
      setResultMsg('Something went wrong. Please try again.')
    }
  }

  if (status === 'success') {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">
          <CheckCircle2 size={15} /> {resultMsg}
        </div>
        {offer && (
          <SavePlaybookCard
            offer={offer}
            action={action}
            onDone={() => setOffer(null)}
          />
        )}
      </div>
    )
  }
  if (status === 'reconnect') {
    // Reported from the running product, and the reason this is not just a Connect card:
    // the founder reconnected Gmail several times and nothing ever sent. The connection
    // was fine every time - the send was gone. This card is frozen into the transcript at
    // the moment the action failed, so after reconnecting there was a Connect button and
    // no way back to the email they had spent four corrections getting right.
    //
    // So the retry lives here, next to the action it retries. `onConnected` fires only on
    // the in-page (Pipedream) flow; the hosted flow leaves the page entirely, which is why
    // Try again stays visible rather than depending on a callback that may never run.
    return (
      <div className="flex flex-col gap-2">
        <ConnectToolCard
          suggestion={{ type: 'connect_tool_suggestion', provider: reconnectProvider, reason: resultMsg }}
          onConnected={() => { void handleConfirm() }}
          onBeforeConnect={stashForResume}
        />
        <button
          type="button"
          onClick={() => { void handleConfirm() }}
          className="flex items-center justify-center gap-1.5 self-start rounded-lg border border-neutral-200 px-3 py-2 text-[12px] font-semibold text-neutral-700 transition hover:bg-neutral-50"
        >
          Try sending again
        </button>
      </div>
    )
  }
  if (status === 'error') {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-600">
        <XCircle size={15} /> {resultMsg}
      </div>
    )
  }

  return (
    <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-900">
          <Sparkles size={13} className="text-white" />
        </div>
        <p className="text-[13px] font-semibold text-neutral-900">{action.action_label}</p>
        <span className="ml-auto rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600">
          {providerLabel}
        </span>
      </div>

      {/* Show all props as key-value rows */}
      <div className="space-y-1.5 rounded-lg border border-neutral-100 bg-neutral-50 px-3 py-2.5 text-[12px]">
        {Object.entries(action.props).map(([key, val]) => (
          <div key={key} className="flex gap-2">
            <span className="w-20 shrink-0 font-medium capitalize text-neutral-400">
              {key.replace(/_/g, ' ')}
            </span>
            <span className="whitespace-pre-wrap text-neutral-800 leading-relaxed">{val}</span>
          </div>
        ))}
      </div>

      {action.playbook_id && (
        <p className="mt-2 text-[11px] text-[#7C3AED]">
          Filled from a saved playbook — only the variables changed.
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={handleConfirm}
          disabled={status === 'loading' || finishing}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
        >
          {status === 'loading' || finishing ? <RefreshCw size={12} className="animate-spin" /> : <Send size={12} />}
          {finishing ? 'Finishing up…' : status === 'loading' ? 'Executing…' : 'Confirm & Run'}
        </button>
        {/* Saving is a separate, quieter action - never bundled into the send button.
            Automating something has to be a thing you chose, not a thing you did by
            reaching for the primary button. */}
        {!action.playbook_id && !finishing && (
          <button
            type="button"
            onClick={() => setSaveOpen(o => !o)}
            title="Save this wording to reuse"
            aria-expanded={saveOpen}
            className="flex shrink-0 items-center justify-center rounded-lg border border-neutral-200 px-3 text-[12px] font-medium text-neutral-600 transition hover:bg-neutral-50"
          >
            Save…
          </button>
        )}
      </div>

      {resultMsg && status === 'idle' && (
        <p className="mt-2 text-[11.5px] text-neutral-500">{resultMsg}</p>
      )}

      {saveOpen && (
        <SavePlaybookCard action={action} onDone={() => setSaveOpen(false)} compact />
      )}
    </div>
  )
}

// ─── Saving approved wording ─────────────────────────────────────────────────

/**
 * Turn a message the founder approved into wording Alex can reuse.
 *
 * Two paths reach this: they pressed "Save…" themselves, or the same wording has now been
 * approved enough times that Alex offered. Either way the SAME rule holds - auto-send is a
 * separate checkbox, unticked, and never rides along with saving. Saving means "use these
 * words again"; auto-send means "and don't ask me". Bundling them would make automation
 * something you acquire by accident.
 */
function SavePlaybookCard({
  action,
  offer,
  onDone,
  compact = false,
}: {
  action: import('@/lib/api/chat.api').PendingAction
  offer?: import('@/lib/api/chat.api').PlaybookOffer
  onDone: () => void
  compact?: boolean
}) {
  const { getToken } = useAuthToken()
  const [name, setName] = useState(action.action_label || '')
  const [autoSend, setAutoSend] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  const save = async () => {
    if (!name.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      const token = await getToken()
      if (!token) throw new Error('no token')
      const res = await playbooksApi.save(token, {
        name: name.trim(),
        provider: action.provider,
        action_name: action.action_name,
        template: action.props,
        auto_send: autoSend,
      })
      if (!res.saved) {
        setError(res.message ?? 'Could not save that.')
        return
      }
      setSaved(autoSend
        ? `Saved. “${name.trim()}” will send without asking from now on.`
        : `Saved as “${name.trim()}”.`)
      setTimeout(onDone, 2500)
    } catch {
      setError('Could not save that. Try again.')
    } finally {
      setBusy(false)
    }
  }

  if (saved) {
    return (
      <div className="rounded-xl border border-[#e7e3f3] bg-[#FAF9FE] px-3.5 py-2.5 text-[12.5px] text-[#5B21B6]">
        {saved}{' '}
        <Link href={ROUTES.SETTINGS} className="underline">Manage playbooks</Link>
      </div>
    )
  }

  return (
    <div className={`rounded-xl border border-[#e7e3f3] bg-white p-3.5 ${compact ? 'mt-2' : ''}`}>
      {offer && (
        <p className="mb-2 text-[12.5px] leading-relaxed text-[#374151]">
          You’ve approved this same wording{' '}
          <span className="font-semibold">{offer.times} times</span>. Save it so Alex reuses
          it instead of writing a new one each time?
        </p>
      )}

      <label className="block text-[11px] font-medium uppercase tracking-[0.04em] text-[#9aa0b3]">
        Playbook name
      </label>
      <input
        value={name}
        onChange={e => setName(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void save() } }}
        placeholder="Meeting confirmation"
        className="mt-1 w-full rounded-[10px] border border-[#e6e9ef] bg-[#fbfbfd] px-3 py-2 text-[13px] outline-none transition focus:border-[#8B5CF6] focus:bg-white"
      />

      <label className="mt-2.5 flex cursor-pointer items-start gap-2 text-[12.5px] text-[#374151]">
        <input
          type="checkbox"
          checked={autoSend}
          onChange={e => setAutoSend(e.target.checked)}
          className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#7C3AED]"
        />
        <span>
          Send this automatically next time
          <span className="block text-[11.5px] text-[#9CA3AF]">
            Only this exact wording — the variables change, nothing else. You can turn it
            off in Settings.
          </span>
        </span>
      </label>

      {error && <p className="mt-2 text-[12px] text-red-600">{error}</p>}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => void save()}
          disabled={!name.trim() || busy}
          className="rounded-[10px] bg-[#0D0D0D] px-3.5 py-1.5 text-[12px] font-bold text-white transition hover:bg-[#262626] disabled:opacity-40"
        >
          {busy ? 'Saving…' : 'Save playbook'}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-[10px] border border-[#e6e9ef] px-3 py-1.5 text-[12px] font-medium text-[#676879] transition hover:bg-[#f5f6f8]"
        >
          Not now
        </button>
      </div>
    </div>
  )
}

// ─── Workflow intake card ─────────────────────────────────────────────────────

// What the team needs before it starts, as a short form instead of a paragraph of
// questions. Measured: asked to set up a campaign, the assistant replied with ten
// questions in prose - and six of them were already answered by the company profile and
// the connected ad account. This shows those six as settled and asks only the rest.
//
// Submitting sends the answers as an ordinary message rather than posting to an endpoint
// of its own. That keeps the conversation linear: what the founder chose stays readable
// in the thread afterwards, which a silent POST would not.
function AskIntakeCard({
  form,
  onSubmit,
}: {
  form: NonNullable<import('@/lib/api/chat.api').ActionTaken['form']>
  onSubmit: (text: string) => void
}) {
  const fields = form.fields ?? []
  const [values, setValues] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const setField = (key: string, value: string) =>
    setValues(prev => ({ ...prev, [key]: value }))

  const handleSubmit = () => {
    setError('')
    for (const f of fields) {
      if (f.required && !values[f.key]?.trim()) {
        setError(`Please fill in ${f.label}`)
        return
      }
    }
    const lines = fields
      .filter(f => values[f.key]?.trim())
      .map(f => `${f.label}: ${values[f.key].trim()}`)
    if (!lines.length) {
      setError('Fill in at least one before sending')
      return
    }
    setSent(true)
    onSubmit(lines.join('\n'))
  }

  if (sent) {
    return (
      <div className="mt-2 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">
        <CheckCircle2 size={15} /> Sent
      </div>
    )
  }

  return (
    <div className="mt-2 w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
      {(form.known?.length ?? 0) > 0 && (
        <div className="mb-3 space-y-1 rounded-lg bg-neutral-50 px-3 py-2">
          {form.known!.map(line => (
            <p key={line} className="flex items-start gap-1.5 text-[11px] text-neutral-500">
              <CheckCircle2 size={11} className="mt-0.5 shrink-0 text-neutral-400" />
              <span>{line}</span>
            </p>
          ))}
        </div>
      )}
      <div className="space-y-2.5">
        {fields.map(f => (
          <div key={f.key}>
            <label className="mb-1 block text-[11px] font-medium text-neutral-500">
              {f.label}{f.required ? ' *' : ''}
            </label>
            {f.type === 'choice' && f.options?.length ? (
              <div className="flex flex-wrap gap-1.5">
                {f.options.map(opt => {
                  const active = values[f.key] === opt
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setField(f.key, active ? '' : opt)}
                      className={`rounded-lg border px-2.5 py-1.5 text-[12px] transition ${
                        active
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'
                      }`}
                    >
                      {opt}
                    </button>
                  )
                })}
              </div>
            ) : (
              <input
                type={f.type === 'number' ? 'number' : 'text'}
                value={values[f.key] ?? ''}
                onChange={e => setField(f.key, e.target.value)}
                className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-[13px] outline-none focus:border-neutral-400"
                placeholder={f.label}
              />
            )}
          </div>
        ))}
      </div>
      {error && <p className="mt-2 text-[12px] text-red-500">{error}</p>}
      <button
        type="button"
        onClick={handleSubmit}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-gray-800"
      >
        <Zap size={12} /> Send
      </button>
    </div>
  )
}

function WorkflowIntakeCard({
  intake,
  onSubmit,
}: {
  intake: import('@/lib/api/chat.api').WorkflowIntake
  onSubmit: (values: Record<string, string>) => Promise<void>
}) {
  const fields = intake.missing_fields?.length
    ? intake.missing_fields
    : (intake.input_specs ?? []).filter(f => f.required)
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    for (const f of fields) {
      const v = intake.inputs_partial?.[f.key]
      if (v) init[f.key] = v
    }
    return init
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const handleSubmit = async () => {
    setError('')
    for (const f of fields) {
      if (f.required && !values[f.key]?.trim()) {
        setError(`Please fill in ${f.label}`)
        return
      }
    }
    setLoading(true)
    try {
      await onSubmit(values)
      setDone(true)
    } catch (e) {
      setError((e as { message?: string }).message ?? 'Could not start - try again')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">
        <CheckCircle2 size={15} /> Starting…
      </div>
    )
  }

  return (
    <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-900">
          <ListChecks size={13} className="text-white" />
        </div>
        <div>
          <p className="text-[13px] font-semibold text-neutral-900">{intake.name}</p>
          <p className="text-[11px] text-neutral-500">Quick details</p>
        </div>
      </div>
      {intake.description && (
        <p className="mb-3 text-[12px] text-neutral-500">{intake.description}</p>
      )}
      <div className="space-y-2">
        {fields.map(f => (
          <div key={f.key}>
            <label className="mb-1 block text-[11px] font-medium text-neutral-500">
              {f.label}{f.required ? ' *' : ''}
            </label>
            <input
              type="text"
              value={values[f.key] ?? ''}
              onChange={e => setValues(prev => ({ ...prev, [f.key]: e.target.value }))}
              className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-[13px] outline-none focus:border-neutral-400"
              placeholder={f.label}
            />
          </div>
        ))}
      </div>
      {error && <p className="mt-2 text-[12px] text-red-500">{error}</p>}
      <button
        type="button"
        onClick={() => void handleSubmit()}
        disabled={loading}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
      >
        {loading ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} />}
        {loading ? 'Starting…' : 'Go'}
      </button>
    </div>
  )
}

function HireTermsIntakeCard({
  intake,
  onSubmit,
}: {
  intake: import('@/lib/api/chat.api').HireTermsIntake
  onSubmit: (values: Record<string, string>) => Promise<void>
}) {
  const fields = intake.missing_fields?.length
    ? intake.missing_fields
    : (intake.input_specs ?? [])
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    for (const f of fields) {
      const v = intake.inputs_partial?.[f.key]
      if (v) init[f.key] = v
    }
    return init
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const setField = (key: string, value: string) =>
    setValues(prev => ({ ...prev, [key]: value }))

  const handleSubmit = async () => {
    setError('')
    for (const f of fields) {
      if (f.required && !values[f.key]?.trim()) {
        setError(`Please fill in ${f.label}`)
        return
      }
    }
    setLoading(true)
    try {
      await onSubmit(values)
      setDone(true)
    } catch (e) {
      setError((e as { message?: string }).message ?? 'Could not save - try again')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">
        <CheckCircle2 size={15} /> Saved — continuing hire…
      </div>
    )
  }

  return (
    <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-900">
          <ListChecks size={13} className="text-white" />
        </div>
        <div>
          <p className="text-[13px] font-semibold text-neutral-900">{intake.name}</p>
          <p className="text-[11px] text-neutral-500">Fill once — we won’t invent salary or location</p>
        </div>
      </div>
      {intake.description && (
        <p className="mb-3 text-[12px] text-neutral-500">{intake.description}</p>
      )}
      <div className="space-y-3">
        {fields.map(f => (
          <div key={f.key}>
            <label className="mb-1 block text-[11px] font-medium text-neutral-500">
              {f.label}{f.required ? ' *' : ''}
            </label>
            {f.type === 'choice' && f.options?.length ? (
              <div className="flex flex-wrap gap-1.5">
                {f.options.map(opt => {
                  const selected = (values[f.key] ?? '') === opt
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setField(f.key, opt)}
                      className={`rounded-full border px-3 py-1 text-[12px] font-medium transition ${
                        selected
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400'
                      }`}
                    >
                      {opt}
                    </button>
                  )
                })}
              </div>
            ) : (
              <input
                type={f.type === 'number' ? 'number' : 'text'}
                value={values[f.key] ?? ''}
                onChange={e => setField(f.key, e.target.value)}
                className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-[13px] outline-none focus:border-neutral-400"
                placeholder={f.placeholder || f.label}
                min={f.type === 'number' ? 1 : undefined}
              />
            )}
          </div>
        ))}
      </div>
      {error && <p className="mt-2 text-[12px] text-red-500">{error}</p>}
      <button
        type="button"
        onClick={() => void handleSubmit()}
        disabled={loading}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
      >
        {loading ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} />}
        {loading ? 'Saving…' : 'Continue hire'}
      </button>
    </div>
  )
}

// ─── Workflow phases UI ───────────────────────────────────────────────────────

function phaseStatusIcon(status: string) {
  if (status === 'done') return <CheckCircle2 size={14} className="text-green-600" />
  if (status === 'running') return <Loader2 size={14} className="animate-spin text-violet-600" />
  if (status === 'waiting') return <ShieldCheck size={14} className="text-amber-600" />
  if (status === 'failed') return <XCircle size={14} className="text-red-500" />
  return <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-neutral-300" />
}

function phaseStatusRing(status: string) {
  if (status === 'done') return 'border-green-300 bg-green-50'
  if (status === 'running') return 'border-violet-400 bg-violet-50 ring-2 ring-violet-100'
  if (status === 'waiting') return 'border-amber-300 bg-amber-50'
  if (status === 'failed') return 'border-red-300 bg-red-50'
  return 'border-neutral-200 bg-white'
}

function WorkflowPhasesList({
  phases,
  showAgents = true,
}: {
  phases: WorkflowPhase[]
  showAgents?: boolean
}) {
  const sorted = [...phases].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

  return (
    <div className="space-y-2">
      {sorted.map((phase, pidx) => (
        <div
          key={phase.id}
          className={`rounded-lg border px-3 py-2.5 ${phaseStatusRing(phase.status)}`}
        >
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-neutral-500 shadow-sm">
              {pidx + 1}
            </span>
            {phaseStatusIcon(phase.status)}
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold text-neutral-900">{phase.name}</p>
              {phase.status === 'running' && (
                <p className="text-[10px] text-violet-600">In progress…</p>
              )}
              {phase.status === 'waiting' && (
                <p className="text-[10px] text-amber-700">Waiting for your approval</p>
              )}
              {phase.status === 'done' && (
                <p className="text-[10px] text-green-700">Complete</p>
              )}
            </div>
          </div>

          {showAgents && (phase.steps?.length ?? 0) > 0 && (
            <div className="mt-2 space-y-1 border-t border-neutral-100/80 pt-2 pl-8">
              {phase.steps!.map((step, sidx) => (
                <div key={step.id ?? `s-${sidx}`} className="flex items-start gap-2">
                  <span className="mt-1 shrink-0">
                    {phase.status === 'running' && step.status === 'running'
                      ? <span className="flex h-3 w-3 items-center justify-center rounded-full border-2 border-violet-300" />
                      : phaseStatusIcon(step.status ?? 'pending')}
                  </span>
                  {step.kind === 'approval' ? (
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-amber-800">
                        {step.title ?? 'Your approval'}
                      </p>
                    </div>
                  ) : (
                    <div className="flex min-w-0 items-center gap-2">
                      <NodeFace name={step.agent_name ?? ''} role={step.role} />
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-neutral-800">
                          {step.agent_name ?? step.role?.replace(/_/g, ' ')}
                        </p>
                        {(step.task_preview || step.summary) && (
                          <p className="truncate text-[10px] text-neutral-500">
                            {step.summary ?? step.task_preview}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// ─── Workflow run chip (full progress lives in side panel) ─────────────────────

function WorkflowRunChip({
  started,
  onOpen,
}: {
  started: WorkflowStarted
  onOpen: () => void
}) {
  const { getToken } = useAuthToken()
  const [busy, setBusy] = useState<'approved' | 'rejected' | null>(null)
  const [reviewed, setReviewed] = useState<'approved' | 'rejected' | null>(null)
  const [err, setErr] = useState(false)

  const isDone = started.status === 'completed'
  const isFailed = started.status === 'failed' || started.status === 'cancelled'
  // Paused waiting on a human decision (e.g. approve spend) - nothing is actually
  // running, so don't show a spinner implying otherwise.
  const isWaiting = !isDone && !isFailed && !!started.waiting_approval
  const isRunning = !isDone && !isFailed && !isWaiting

  // Approve/reject right here in chat. The approval id may not be on the message
  // payload, so fetch the fresh run to get it before reviewing - self-contained,
  // doesn't depend on the side panel being open.
  const review = async (decision: 'approved' | 'rejected') => {
    if (busy) return
    setBusy(decision)
    setErr(false)
    try {
      const token = await getToken()
      if (!token) return
      let approvalId = started.pending_approval_id
      if (!approvalId) {
        const run = await workflowsApi.getRun(token, started.run_id)
        approvalId = run.pending_approval_id
      }
      if (!approvalId) { setErr(true); return }
      await approvalsApi.review(token, approvalId, decision)
      setReviewed(decision)
    } catch {
      setErr(true)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="w-full max-w-sm">
      <button
        type="button"
        onClick={onOpen}
        className={`flex w-full items-center gap-2 rounded-xl border px-4 py-2.5 text-left transition hover:opacity-90 ${
          isDone ? 'border-green-200 bg-green-50' :
          isFailed ? 'border-red-200 bg-red-50' :
          isWaiting ? 'border-amber-200 bg-amber-50' :
          'border-violet-200 bg-violet-50'
        }`}
      >
        {isWaiting ? (
          <ShieldCheck size={15} className="text-amber-600" />
        ) : (
          <ListChecks size={15} className={isDone ? 'text-green-600' : isFailed ? 'text-red-500' : 'text-violet-600'} />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-neutral-900">{started.workflow_name}</p>
          <p className="text-[11px] text-neutral-500">
            {isDone ? 'Complete' : isFailed ? 'Stopped' :
             isWaiting ? (reviewed ? (reviewed === 'approved' ? 'Approved - resuming…' : 'Rejected') : 'Needs your approval - tap to review the work') :
             'Running - tap to view live progress →'}
          </p>
        </div>
        {isRunning && <Loader2 size={14} className="shrink-0 animate-spin text-violet-500" />}
      </button>

      {isWaiting && !reviewed && (
        <div className="mt-1.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void review('approved')}
            disabled={busy !== null}
            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0D0D0D] text-[12px] font-semibold text-white transition hover:bg-[#262626] disabled:opacity-50"
          >
            {busy === 'approved' ? <Loader2 size={13} className="animate-spin" /> : 'Approve & continue'}
          </button>
          <button
            type="button"
            onClick={() => void review('rejected')}
            disabled={busy !== null}
            className="flex h-8 items-center justify-center rounded-lg border border-[#E8E8EC] px-3 text-[12px] font-semibold text-[#6B7280] transition hover:bg-[#F8F8FA] disabled:opacity-50"
          >
            Reject
          </button>
        </div>
      )}
      {err && <p className="mt-1 text-[11px] text-red-500">Couldn&apos;t submit - tap the card to review.</p>}
    </div>
  )
}

// ─── Agent creation proposal (confirm before create) ────────────────────────

function AgentProposalCard({
  proposal,
  onApprove,
}: {
  proposal: ActionTaken
  onApprove: (proposal: ActionTaken) => Promise<void>
}) {
  const [status, setStatus] = useState<'idle' | 'creating' | 'declined'>('idle')

  const displayName = proposal.display_name ?? `${proposal.department ?? 'New'} Specialist`
  const summary = proposal.summary ?? ''

  const create = async () => {
    if (status !== 'idle') return
    setStatus('creating')
    try {
      await onApprove(proposal)
      // The new run replaces the UI; leave the button in its creating state.
    } catch {
      setStatus('idle')
    }
  }

  if (status === 'declined') {
    return (
      <div className="rounded-[10px] border border-[#E8E8EC] bg-[#FAFAFA] px-4 py-2.5 text-[12px] text-[#72727E]">
        No problem - tell me what you’d like instead.
      </div>
    )
  }

  return (
    <div className="rounded-[10px] border border-[#E8E8EC] bg-[#FAFAFA] px-4 py-3">
      <div className="mb-1.5 flex items-center gap-2">
        <Sparkles size={14} className="shrink-0 text-violet-500" />
        <p className="text-[13px] font-semibold text-[#0D0D0D]">Create a new agent?</p>
      </div>
      <p className="mb-3 text-[12px] leading-relaxed text-[#52525B]">
        <span className="font-semibold text-[#0D0D0D]">{displayName}</span>
        {summary ? <> - {summary}</> : null}
        {proposal.needs_execution ? (
          <span className="ml-1.5 rounded-full border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium text-violet-700">
            can run code
          </span>
        ) : null}
      </p>
      {status === 'idle' && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void create()}
            className="rounded-[8px] bg-[#0D0D0D] px-3 py-1.5 text-[12px] font-semibold text-white transition hover:bg-[#3F3F46]"
          >
            Create &amp; run
          </button>
          <button
            type="button"
            onClick={() => setStatus('declined')}
            className="rounded-[8px] border border-[#E8E8EC] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#3F3F46] transition hover:bg-[#F4F4F5]"
          >
            No, something else
          </button>
        </div>
      )}
      {status === 'creating' && (
        <p className="flex items-center gap-1.5 text-[12px] font-medium text-[#72727E]">
          <Loader2 size={13} className="animate-spin" /> Creating {displayName}…
        </p>
      )}
    </div>
  )
}

// ─── Catalog department install (permanent team + original ask) ───────────────

function DepartmentInstallCard({
  proposal,
  onApprove,
}: {
  proposal: ActionTaken
  onApprove: (proposal: ActionTaken, modules?: string[]) => Promise<void>
}) {
  const [status, setStatus] = useState<'idle' | 'installing' | 'done' | 'declined' | 'error'>('idle')
  const [error, setError] = useState('')
  // A team that comes in parts: the parts this request needs are ticked; the owner can change them.
  const parts = proposal.modules ?? []
  const [picked, setPicked] = useState<string[]>(proposal.suggested_modules ?? ['content'])

  const displayName = proposal.display_name || proposal.department || 'team'
  const summary = proposal.summary ?? ''

  const install = async () => {
    if (status !== 'idle' && status !== 'error') return
    setStatus('installing')
    setError('')
    try {
      await onApprove(proposal, parts.length > 0 ? picked : undefined)
      setStatus('done')
    } catch (e) {
      setStatus('error')
      setError(e instanceof Error ? e.message : 'Install failed - try again')
    }
  }

  if (status === 'declined') {
    return (
      <div className="rounded-[10px] border border-[#E8E8EC] bg-[#FAFAFA] px-4 py-2.5 text-[12px] text-[#72727E]">
        No problem - tell me what you’d like instead.
      </div>
    )
  }

  if (status === 'done') {
    return (
      <div className="rounded-[10px] border border-[#E8E8EC] bg-[#FAFAFA] px-4 py-2.5 text-[12px] font-medium text-green-700">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 size={13} /> {displayName} installed - running your request…
        </span>
      </div>
    )
  }

  return (
    <div className="rounded-[10px] border border-[#E8E8EC] bg-[#FAFAFA] px-4 py-3">
      <div className="mb-1.5 flex items-center gap-2">
        <Users size={14} className="shrink-0 text-violet-500" />
        <p className="text-[13px] font-semibold text-[#0D0D0D]">Install {displayName}?</p>
      </div>
      <p className="mb-3 text-[12px] leading-relaxed text-[#52525B]">
        {summary || (
          <>Full {displayName} team - installs permanently, then runs your request.</>
        )}
      </p>
      {parts.length > 0 && (status === 'idle' || status === 'error') && (
        <div className="mb-3">
          <ModulePicker modules={parts} value={picked} onChange={setPicked} />
        </div>
      )}
      {status === 'error' && error ? (
        <p className="mb-2 text-[12px] text-red-600">{error}</p>
      ) : null}
      {(status === 'idle' || status === 'error') && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void install()}
            className="rounded-[8px] bg-[#0D0D0D] px-3 py-1.5 text-[12px] font-semibold text-white transition hover:bg-[#3F3F46]"
          >
            {status === 'error' ? 'Try again' : <>Install &amp; run</>}
          </button>
          <button
            type="button"
            onClick={() => setStatus('declined')}
            className="rounded-[8px] border border-[#E8E8EC] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#3F3F46] transition hover:bg-[#F4F4F5]"
          >
            No, something else
          </button>
        </div>
      )}
      {status === 'installing' && (
        <p className="flex items-center gap-1.5 text-[12px] font-medium text-[#72727E]">
          <Loader2 size={13} className="animate-spin" /> Installing {displayName}…
        </p>
      )}
    </div>
  )
}

// ─── Dynamic team keep/discard card ──────────────────────────────────────────

function DynamicTeamCard({
  deptNames,
  sessionId,
  onDecide,
}: {
  deptNames: string[]
  sessionId: string
  onDecide: (sessionId: string, keep: boolean) => Promise<void>
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'kept' | 'discarded'>('idle')

  const decide = async (keep: boolean) => {
    if (status !== 'idle') return
    setStatus('loading')
    try {
      await onDecide(sessionId, keep)
      setStatus(keep ? 'kept' : 'discarded')
    } catch {
      setStatus('idle')
    }
  }

  return (
    <div className="rounded-[10px] border border-[#E8E8EC] bg-[#FAFAFA] px-4 py-3">
      <div className="mb-2 flex items-center gap-2">
        <Sparkles size={14} className="shrink-0 text-violet-500" />
        <p className="text-[13px] font-semibold text-[#0D0D0D]">New team created for this task</p>
      </div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {deptNames.map(name => (
          <span key={name} className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-medium text-violet-700">
            {name}
          </span>
        ))}
      </div>
      {status === 'idle' && (
        <p className="mb-2 text-[12px] text-[#72727E]">These agents are temporary. Keep them permanently?</p>
      )}
      {status === 'kept' && (
        <p className="flex items-center gap-1.5 text-[12px] font-medium text-green-600">
          <CheckCircle2 size={13} /> Team saved permanently
        </p>
      )}
      {status === 'discarded' && (
        <p className="flex items-center gap-1.5 text-[12px] font-medium text-[#72727E]">
          <XCircle size={13} /> Team removed
        </p>
      )}
      {status === 'idle' && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => decide(true)}
            className="rounded-[8px] bg-[#0D0D0D] px-3 py-1.5 text-[12px] font-semibold text-white transition hover:bg-[#3F3F46]"
          >
            Keep team
          </button>
          <button
            type="button"
            onClick={() => decide(false)}
            className="rounded-[8px] border border-[#E8E8EC] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#3F3F46] transition hover:bg-[#F4F4F5]"
          >
            Discard
          </button>
        </div>
      )}
      {status === 'loading' && (
        <Loader2 size={14} className="animate-spin text-[#72727E]" />
      )}
    </div>
  )
}

// ─── Action chip ─────────────────────────────────────────────────────────────

function ActionChip({ action }: { action: import('@/lib/api/chat.api').ActionTaken }) {
  // cross_department_coordinated with new depts is shown as a DynamicTeamCard instead
  if (action.type === 'cross_department_coordinated' && (action.created?.length ?? 0) > 0) return null
  // agent_creation_proposal / department_install_proposal render as cards, not chips
  if (action.type === 'agent_creation_proposal') return null
  if (action.type === 'department_install_proposal') return null

  const config: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
    task_created:      { label: `Task created: "${action.title ?? ''}"`,  icon: <CheckSquare size={11} />, color: 'bg-green-50 border-green-200 text-green-700' },
    task_updated:      { label: `Task ${action.status ?? 'updated'}`,      icon: <CheckSquare size={11} />, color: 'bg-blue-50 border-blue-200 text-blue-700' },
    approval_reviewed: { label: `Approval ${action.status ?? 'reviewed'}`, icon: <ShieldCheck size={11} />, color: action.status === 'approved' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-600' },
    tasks_fetched:     { label: `${action.count ?? 0} tasks loaded`,       icon: <ListChecks size={11} />,  color: 'bg-gray-50 border-gray-200 text-gray-600' },
    approvals_fetched: { label: `${action.count ?? 0} approvals loaded`,   icon: <ShieldCheck size={11} />, color: 'bg-gray-50 border-gray-200 text-gray-600' },
    cross_department_coordinated: { label: 'Departments coordinated', icon: <Zap size={11} />, color: 'bg-violet-50 border-violet-200 text-violet-700' },
  }
  const cfg = config[action.type]
  if (!cfg) return null
  return (
    <span className={`flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.color}`}>
      {cfg.icon}
      {cfg.label}
    </span>
  )
}

// ─── Page loader (full-screen centering) ─────────────────────────────────────

function PageLoader() {
  // The shape of a conversation (Alex on the left, you on the right) instead of a spinner,
  // so the page does not look empty while the thread loads.
  return (
    <div className="mx-auto flex h-full w-full max-w-[760px] flex-col gap-6 px-6 pt-10" role="status" aria-label="Loading conversation">
      <div className="ml-auto w-[46%] space-y-2 rounded-2xl p-4">
        <div className="route-skel h-3 w-full rounded" />
        <div className="route-skel h-3 w-[70%] rounded" />
      </div>
      <div className="flex gap-3">
        <div className="route-skel h-8 w-8 shrink-0 rounded-full" />
        <div className="w-[78%] space-y-2.5 pt-1">
          <div className="route-skel h-3 w-full rounded" />
          <div className="route-skel h-3 w-[92%] rounded" />
          <div className="route-skel h-3 w-[64%] rounded" />
        </div>
      </div>
      <div className="ml-auto w-[34%] space-y-2 rounded-2xl p-4">
        <div className="route-skel h-3 w-full rounded" />
      </div>
      <div className="flex gap-3">
        <div className="route-skel h-8 w-8 shrink-0 rounded-full" />
        <div className="w-[70%] space-y-2.5 pt-1">
          <div className="route-skel h-3 w-full rounded" />
          <div className="route-skel h-3 w-[55%] rounded" />
        </div>
      </div>
    </div>
  )
}

// ─── Typing indicator ─────────────────────────────────────────────────────────

function MessageActions({
  content,
  saved,
  visible,
  onSave,
  onFeedback,
}: {
  content: string
  saved?: boolean
  visible: boolean
  onSave?: () => void
  onFeedback?: (verdict: 'up' | 'down') => void
}) {
  const [copied, setCopied] = useState(false)
  const [verdict, setVerdict] = useState<'up' | 'down' | null>(null)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard blocked (insecure origin / denied) - nothing useful to say */
    }
  }

  // Feedback is not a rating widget: it feeds Alex's learning memory, so a thumbs-down
  // on the same kind of answer twice is something she can actually act on.
  const rate = (v: 'up' | 'down') => {
    if (verdict) return
    setVerdict(v)
    onFeedback?.(v)
  }

  const btn =
    'rounded-[6px] p-1 text-[#C4C4C8] transition hover:bg-[#F4F4F5] hover:text-[#3F3F46]'

  return (
    <div
      className={`mt-1.5 flex items-center gap-0.5 transition ${
        visible || copied || verdict ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <button type="button" onClick={copy} title={copied ? 'Copied' : 'Copy'} className={btn}>
        {copied ? <Check size={14} className="text-[#0D0D0D]" /> : <Copy size={14} />}
      </button>
      <button
        type="button"
        onClick={() => rate('up')}
        title="Good answer"
        className={`${btn} ${verdict === 'up' ? 'text-[#0D0D0D]' : ''}`}
      >
        <ThumbsUp size={14} />
      </button>
      <button
        type="button"
        onClick={() => rate('down')}
        title="Not helpful - Alex will remember"
        className={`${btn} ${verdict === 'down' ? 'text-[#0D0D0D]' : ''}`}
      >
        <ThumbsDown size={14} />
      </button>
      {onSave && (
        <button
          type="button"
          onClick={onSave}
          title={saved ? 'Saved to memory' : 'Save to memory'}
          className={`${btn} ${saved ? 'text-[#0D0D0D]' : ''}`}
        >
          {saved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
        </button>
      )}
    </div>
  )
}

function TypingIndicator({ label, avatar }: { label?: string; avatar?: string }) {
  // A running count of how long they've been waiting. The wait is real; a ticking number
  // reads as work in progress, where a frozen spinner reads as a hang.
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const startedAt = Date.now()
    const id = setInterval(() => setElapsed((Date.now() - startedAt) / 1000), 100)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="flex items-start gap-3">
      <RobotAvatar src={avatar} />
      <div className="flex items-center gap-2 rounded-[4px_14px_14px_14px] border border-[#E8E8EC] bg-white px-4 py-3.5">
        <span className="flex items-center gap-1">
          {(['bounce-dot-0', 'bounce-dot-1', 'bounce-dot-2'] as const).map(cls => (
            <span key={cls} className={`h-1.5 w-1.5 rounded-full bg-[#C4C4C8] ${cls}`} />
          ))}
        </span>
        <span className="text-[12px] text-[#9CA3AF]">{label || 'Thinking'}…</span>
        <span className="text-[12px] tabular-nums text-[#C4C4C8]">{elapsed.toFixed(1)}s</span>
      </div>
    </div>
  )
}
