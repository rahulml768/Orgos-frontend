import { createApiClient } from './client'
import type { ApiResponse, TemplateModule } from '@/types'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface GeneratedAsset {
  asset_id: string
  platform?: string
  prompt?: string
  url?: string
}

export interface DeliverableFile {
  report_id: string
  name: string
  title?: string
  format?: string
  size_bytes?: number
  url: string
  report_type?: string
  report_variant?: string
  seo_preview?: Record<string, unknown>
  deep_dive_available?: boolean
}

/**
 * Whether a deliverable opens as a rendered web page rather than downloading.
 *
 * The FILENAME decides, not `format`. Several manifests can share one report folder,
 * so a chip can carry format:'html' next to an .xlsx name - and a spreadsheet read as
 * text and wrapped in a text/html blob opens a tab full of raw ZIP bytes
 * ("PK..docProps/app.xml"). `format` is consulted only when the name has no extension
 * to judge by. Every place that opens a deliverable shares this rule; the same bug
 * has now appeared twice in two components that each decided it for themselves.
 */
export function opensAsWebPage(file: { name?: string; format?: string }): boolean {
  const ext = (file.name?.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase()
  return ext ? ext === 'html' || ext === 'htm' : file.format === 'html'
}

export interface SocialPost {
  platform?: string
  copy?: string
  caption?: string
  asset_id?: string
}

export interface ActionTaken {
  type: string
  task_id?: string
  workspace_id?: string
  chat_session_id?: string
  title?: string
  status?: string
  approval_id?: string
  count?: number
  department?: string
  agent?: string
  assets?: GeneratedAsset[]
  files?: DeliverableFile[]
  social_posts?: SocialPost[]
  community_inbox?: {
    safe?: Array<{
      platform?: string
      comment?: string
      reply?: string
      reason?: string
      sentiment?: string
      tags?: string[]
      needs_human_check?: boolean
      posted?: boolean
      bucket?: string
      on_file?: boolean
    }>
    escalate?: Array<{
      platform?: string
      comment?: string
      reply?: string
      reason?: string
      sentiment?: string
      tags?: string[]
      needs_human_check?: boolean
      posted?: boolean
      bucket?: string
      on_file?: boolean
    }>
    ignore?: Array<{
      platform?: string
      comment?: string
      reply?: string
      reason?: string
      sentiment?: string
      tags?: string[]
      needs_human_check?: boolean
      posted?: boolean
      bucket?: string
      on_file?: boolean
    }>
    not_connected?: string[]
  }
  best_times?: {
    timezone?: string
    card_only?: boolean
    platforms?: Array<{
      platform?: string
      basis?: string
      posts_measured?: number
      why?: string
      slots?: Array<{ weekday?: string; hour?: number; count?: number; label?: string }>
      plan?: Array<{ weekday?: string; hour?: number; label?: string }>
    }>
  }
  evergreen?: {
    recycle_after_days?: number
    empty?: boolean
    post_count?: number
    why?: string
    categories?: Array<{
      name?: string
      count?: number
      recycle?: number
      first_post?: number
      too_soon?: number
      posts?: Array<{
        category?: string
        platform?: string
        copy?: string
        source?: string
        kind?: string
        next_at?: string
        needs_visual?: boolean
      }>
    }>
  }
  // cross_department_coordinated
  departments?: string[]
  created?: string[]
  session_id?: string
  deliverable?: string
  delegations?: Array<{
    name?: string
    to?: string
    output?: string
    subtask?: string
  }>
  // agent_creation_proposal / department_install_proposal
  display_name?: string
  summary?: string
  needs_execution?: boolean
  task?: string
  template_id?: string
  install_and_run?: boolean
  // department_install_proposal for a team that comes in parts (Marketing): its parts, and the
  // ones this request needs, ticked to begin with.
  modules?: TemplateModule[]
  suggested_modules?: string[]
  // needs_clarification, and next_steps (moves offered after work lands - same shape,
  // rendered as the same tappable chips)
  question?: string
  options?: string[]
  // needs_clarification only: the same ask shaped as a short form. `known` is what we
  // already have and are proceeding with, shown read-only - it is what makes a
  // three-question form read as homework done rather than questions forgotten.
  form?: {
    fields: Array<{
      key: string
      label: string
      type: 'text' | 'choice' | 'number'
      options?: string[]
      required?: boolean
      // Set by the backend on money fields. The label already carries the account's own
      // currency by the time it arrives - this is here so the shape is honest, not so the
      // UI has to do anything with it.
      unit?: 'money'
    }>
    known?: string[]
  }
  // visualization - canonical spec built by the backend (validated again client-side)
  viz_type?: string
  spec?: Record<string, unknown>
  // SEO two-level reports
  report_variant?: string
  seo_preview?: Record<string, unknown>
  deep_dive_available?: boolean
  report_id?: string
  url?: string
}

export interface PendingAction {
  type: 'tool_action_draft'
  provider: string          // e.g. "gmail", "zoho_crm"
  action_name: string       // Pipedream action key
  action_label: string      // Human-readable label
  props: Record<string, string>  // action properties
  /** Set when this draft was filled from saved wording, so its use isn't counted as
   *  fresh evidence for automating the same playbook. */
  playbook_id?: string | null
  /** What happened when it was confirmed - written by the server (chat_action_ledger.py), so a
   *  reloaded card shows Sent instead of offering to send the same thing again. */
  executed?: { status: 'sending' | 'sent' | 'failed'; at?: string; message?: string; error?: string }
}

/** The line a confirmed action leaves in the thread - what went out, or why it did not. */
export interface ActionReceipt {
  key: string
  provider: string
  action_name: string
  label: string
  status: 'sent' | 'failed'
  at?: string
}

/**
 * Something that went out WITHOUT a confirmation step - because the action is set to
 * Allow, or because it came from a playbook the founder marked auto-send.
 *
 * `why` is not decoration. Nobody was asked, so a message appearing with no explanation
 * reads as something happening behind their back - which is how automation loses trust
 * faster than a mistake would.
 */
export interface SentAction {
  type: 'tool_action_sent'
  provider: string
  action_name: string
  action_label: string
  props: Record<string, string>
  why: string
  auto: true
  playbook_id?: string | null
  link?: string | null
}

/** The offer, once the same wording has genuinely been approved enough times. */
export interface PlaybookOffer {
  times: number
  provider: string
  action_name: string
  message: string
}

export interface ExecuteActionResult {
  success: boolean
  message?: string
  error?: string
  needs_reconnect?: boolean
  provider?: string
  /** Present only when this confirmation was the one that earned the offer. */
  playbook_offer?: PlaybookOffer
  /** This card had already been sent (another click, tab or a reload) - nothing went out now. */
  already_sent?: boolean
  /** Another click on this card is still sending it. */
  in_flight?: boolean
}

export interface ConnectSuggestion {
  type: 'connect_tool_suggestion'
  provider: string
  reason: string
}

export interface WorkflowInputField {
  key: string
  label: string
  required?: boolean
  type?: string
  placeholder?: string
  options?: string[]
}

export interface WorkflowIntake {
  type: 'workflow_intake'
  department_id: string
  department: string
  slug: string
  name: string
  description?: string
  missing_fields: WorkflowInputField[]
  input_specs?: WorkflowInputField[]
  inputs_partial?: Record<string, string>
}

export interface HireTermsIntake {
  type: 'hire_terms_intake'
  requisition_id: string
  title?: string
  name: string
  description?: string
  missing_fields: WorkflowInputField[]
  input_specs?: WorkflowInputField[]
  inputs_partial?: Record<string, string>
}

// One step of a company's own hiring process. `stage` is the canonical spine stage the
// step belongs to - it is what keeps reporting, the funnel and the stage guard working
// while the steps themselves are whatever this company actually runs.
export interface HiringProcessStep {
  key?: string
  name: string
  stage: string
  // Who executes the step. A type alone can be printed; an identity can be acted on -
  // which agent runs it, or which role is holding it up.
  owner?: {
    type: 'agent' | 'human' | 'hybrid'
    agent_id?: string
    agent_role?: string
    human_role?: string
  }
  required?: boolean
  description?: string
  sla_days?: number
  // What the step DOES on arrival and on completion. Only keys from the intake's
  // `actions` catalog are accepted - anything else is refused when the process is saved.
  on_enter?: string[]
  on_exit?: string[]
  /** Where a failure sends them. Absent = the application ends. */
  on_fail?: string
  /** A pass that skips ahead. Absent = the next step in the list. */
  on_pass?: string
  interview?: {
    mode?: string
    duration_minutes?: number
    panel?: string[]
    focus?: string
    scoring?: string
    /** Independent write-ups this round is not complete without. */
    required_reviewers?: number
    /** Whether a slot has to be booked - a take-home needs none, a panel does. */
    calendar_required?: boolean
  }
}

export interface HiringProcessIntake {
  type: 'hiring_process_intake'
  requisition_id: string
  title?: string
  name: string
  description?: string
  // 'saved' = their own default, 'model' = a draft for this role, 'spine' = the bare stages
  source?: 'saved' | 'model' | 'spine'
  process_name?: string
  saved_process_id?: string | null
  steps: HiringProcessStep[]
  stages: { stage: string; label: string; hint: string }[]
  stage_options: string[]
  interview_modes: string[]
  owner_options: string[]
  /** Everything a step can be made to do. `needs_approval` marks the ones a candidate
   *  would see, which wait for a person rather than firing. */
  actions?: { key: string; label: string; hooks: string[]; needs_approval: boolean }[]
  save_as_default_label?: string
}

export interface WorkflowPlanStep {
  id?: string
  kind: 'agent' | 'approval' | 'discussion' | 'review'
  role?: string
  agent_name?: string
  title?: string
  task_preview?: string
  depends_on?: string[]
  parallel_group?: string
  status?: 'pending' | 'running' | 'done' | 'waiting' | 'failed'
  summary?: string
  started_at?: string | null
  duration_ms?: number | null
}

export interface WorkflowPhase {
  id: string
  name: string
  kind?: string
  order?: number
  status: 'pending' | 'running' | 'done' | 'waiting' | 'failed'
  steps?: WorkflowPlanStep[]
  step_ids?: string[]
}

export interface WorkflowPlanIntegration {
  provider: string
  name: string
  required?: boolean
  connected?: boolean
}

export interface WorkflowPlan {
  type: 'workflow_plan'
  plan_id: string
  department_id: string
  department: string
  name: string
  description?: string
  source?: 'template' | 'generated'
  slug: string
  inputs?: Record<string, string>
  input_specs?: WorkflowInputField[]
  missing_fields?: WorkflowInputField[]
  steps: WorkflowPlanStep[]
  phases?: WorkflowPhase[]
  integrations?: WorkflowPlanIntegration[]
  integrations_needed?: string[]
  definition?: Record<string, unknown>
  user_edited?: boolean
}

export interface WorkflowStarted {
  type: 'workflow_started'
  run_id: string
  workflow_name: string
  slug: string
  status: string
  department_id: string
  department: string
  waiting_approval?: boolean
  pending_approval_id?: string
  /** Work produced so far, surfaced at an approval gate for review before approving. */
  pending_review?: import('./workflows.api').WorkflowReviewItem[]
  progress?: {
    total_steps?: number
    completed_steps?: number
    total_phases?: number
    completed_phases?: number
    current_phase_id?: string
    current_phase_name?: string
  }
  phases?: WorkflowPhase[]
}

export interface ChatReply {
  session_id: string
  message: string
  role: 'assistant'
  integration_suggestion?: {
    provider: string
    label: string
    reason: string
  } | null
  actions?: ActionTaken[]
  pending_action?: PendingAction | null
  connect_suggestion?: ConnectSuggestion | null
}

export interface BackendChatSession {
  id: string
  title: string
  created_at: string
  updated_at: string
  employee_id?: string | null
  department_id?: string | null
  session_kind?: 'alex' | 'employee'
  employee_name?: string
  employee_role?: string
  employee_avatar?: string
  department_name?: string
  awaiting_you?: boolean
  pinned_at?: string | null
}

export interface BackendChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  metadata?: {
    actions?: ActionTaken[]
    pending_action?: PendingAction
    action_receipt?: ActionReceipt
    connect_suggestion?: ConnectSuggestion
    connect_suggestions?: ConnectSuggestion[]
    workflow_intake?: WorkflowIntake
    hire_terms_intake?: HireTermsIntake
    hiring_process_intake?: HiringProcessIntake
    workflow_plan?: WorkflowPlan
    workflow_started?: WorkflowStarted
    system_resume?: boolean
    /**
     * Alex opened this thread himself — it holds a check-in, a review or a meeting brief
     * that nobody asked for. Set by `digest_delivery.open_chat_thread`.
     *
     * The distinction matters at render time: a digest is written in labelled sections and
     * a reply is not, so feeding both to the same markdown renderer flattened the one that
     * had structure. Everywhere else already renders these properly; the chat thread was
     * the last place showing the founder a grey wall.
     */
    unprompted?: boolean
    /** The first growth plan is being written - the thread refreshes until it lands. */
    growth_plan_pending?: boolean
    marketing_setup_card?: boolean
    marketing_setup_pending?: boolean
  }
  created_at: string
}

export interface ExtendedChatMessage extends ChatMessage {
  streaming?: boolean
  actions?: ActionTaken[]
  pending_action?: PendingAction | null
  action_receipt?: ActionReceipt | null
  connect_suggestion?: ConnectSuggestion | null
  connect_suggestions?: ConnectSuggestion[] | null
  workflow_intake?: WorkflowIntake | null
  hire_terms_intake?: HireTermsIntake | null
  hiring_process_intake?: HiringProcessIntake | null
  workflow_plan?: WorkflowPlan | null
  workflow_started?: WorkflowStarted | null
  /** A digest Alex wrote on his own — rendered as sections rather than as one blob. */
  unprompted?: boolean
  growth_plan_pending?: boolean
  marketing_setup_card?: boolean
  marketing_setup_pending?: boolean
  // Set when a run died mid-stream: the message the user sent, so Retry can re-send that
  // exact text instead of making them re-type it (or type "do it again", which the agent
  // reads as a fresh instruction and re-runs the whole job from scratch).
  failed_message?: string
}

function mapBackendMessage(m: BackendChatMessage): ExtendedChatMessage {
  const meta = m.metadata
  const suggestions = meta?.connect_suggestions
    ?? (meta?.connect_suggestion ? [meta.connect_suggestion] : null)
  return {
    role: m.role,
    content: m.content,
    actions: meta?.actions,
    pending_action: meta?.pending_action ?? null,
    action_receipt: meta?.action_receipt ?? null,
    connect_suggestion: meta?.connect_suggestion ?? suggestions?.[0] ?? null,
    connect_suggestions: suggestions,
    workflow_intake: meta?.workflow_intake ?? null,
    hire_terms_intake: meta?.hire_terms_intake ?? null,
    hiring_process_intake: meta?.hiring_process_intake ?? null,
    workflow_plan: meta?.workflow_plan ?? null,
    workflow_started: meta?.workflow_started ?? null,
    unprompted: meta?.unprompted ?? false,
    growth_plan_pending: meta?.growth_plan_pending ?? false,
    marketing_setup_card: meta?.marketing_setup_card ?? false,
    marketing_setup_pending: meta?.marketing_setup_pending ?? false,
  }
}

export interface SessionsPage {
  sessions: BackendChatSession[]
  total: number
  has_more: boolean
}

export const chatApi = {
  getSessions: async (token: string, limit = 20, offset = 0): Promise<SessionsPage> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<SessionsPage>>(
      `/chat/sessions?limit=${limit}&offset=${offset}`,
    )
    return res.data.data
  },

  setPinned: async (token: string, sessionId: string, pinned: boolean): Promise<{ id: string; pinned_at: string | null }> => {
    const client = createApiClient(token)
    const res = await client.patch<ApiResponse<{ id: string; pinned_at: string | null }>>(
      `/chat/sessions/${sessionId}/pin`, { pinned },
    )
    return res.data.data
  },

  createSession: async (token: string): Promise<BackendChatSession> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<BackendChatSession>>('/chat/sessions')
    return res.data.data
  },

  getSessionMessages: async (token: string, sessionId: string): Promise<ExtendedChatMessage[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<BackendChatMessage[]>>(`/chat/sessions/${sessionId}/messages`)
    return (res.data.data ?? []).map(mapBackendMessage)
  },

  sendMessage: async (
    token: string,
    message: string,
    sessionId?: string,
  ): Promise<ChatReply> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<ChatReply>>('/chat/message', {
      message,
      session_id: sessionId ?? null,
    })
    return res.data.data
  },

  saveMemory: async (token: string, content: string, sessionId?: string): Promise<void> => {
    const client = createApiClient(token)
    await client.post('/chat/memory', { content, session_id: sessionId ?? null })
  },

  sendFeedback: async (
    token: string,
    verdict: 'up' | 'down',
    content: string,
    sessionId?: string,
  ): Promise<void> => {
    const client = createApiClient(token)
    await client.post('/chat/feedback', { verdict, content, session_id: sessionId ?? null })
  },

  streamMessage: async (
    token: string,
    message: string,
    sessionId: string | undefined,
    onToken: (chunk: string) => void,
    onAction: (action: Record<string, unknown>) => void,
    onSession: (sessionId: string) => void,
    signal?: AbortSignal,
    options?: {
      documentsEnabled?: boolean
      autoMode?: boolean
      confirmAgentCreation?: boolean
      onStatus?: (message: string) => void
      onOrchestration?: (event: Record<string, unknown>) => void
    },
  ): Promise<void> => {
    const res = await fetch(`${API_BASE}/chat/message/stream`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        session_id: sessionId ?? null,
        documents_enabled: options?.documentsEnabled ?? true,
        auto_mode: options?.autoMode ?? true,
        confirm_agent_creation: options?.confirmAgentCreation ?? false,
        local_time: new Intl.DateTimeFormat('en-US', {
          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
          hour: 'numeric', minute: '2-digit', hour12: true,
        }).format(new Date()),
      }),
      signal,
    })

    if (!res.ok) throw new Error(`Stream failed: ${res.status}`)
    if (!res.body) throw new Error('No response body')

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) {
        if (buffer.trim()) {
          const line = buffer.trimEnd()
          buffer = ''
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim()
            if (data === '[DONE]') return
          }
        }
        break
      }

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6).trim()
        if (data === '[DONE]') return

        try {
          const event = JSON.parse(data) as Record<string, unknown>
          if (event.type === 'token') {
            const content = event.content as string
            if (content) onToken(content)
          }
          else if (event.type === 'status') options?.onStatus?.(event.message as string)
          else if (event.type === 'orchestration') options?.onOrchestration?.(event as Record<string, unknown>)
          else if (event.type === 'session') onSession(event.session_id as string)
          else if (event.type === 'action') onAction(event.action as Record<string, unknown>)
          else if (event.type === 'error') throw new Error(event.message as string)
        } catch (e) {
          if (e instanceof SyntaxError) continue
          throw e
        }
      }
    }
    // Socket closed without a clean [DONE] - usually a proxy/idle drop mid-hire.
    throw new Error('Stream closed before the reply finished')
  },

  executeAction: async (
    token: string,
    provider: string,
    actionName: string,
    props: Record<string, string>,
    sessionId?: string,
    playbookId?: string | null,
  ): Promise<ExecuteActionResult> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<ExecuteActionResult>>(
      '/chat/execute',
      {
        provider, action_name: actionName, props, session_id: sessionId ?? null,
        // Passed so a playbook's own use is not counted as fresh evidence for
        // automating that playbook - it would otherwise approve of itself.
        playbook_id: playbookId ?? null,
      },
    )
    return res.data.data
  },

  resumeAfterConnect: async (
    token: string,
    sessionId: string,
    provider: string,
    onToken: (chunk: string) => void,
    onAction: (action: Record<string, unknown>) => void,
    signal?: AbortSignal,
    options?: {
      documentsEnabled?: boolean
      autoMode?: boolean
      onStatus?: (message: string) => void
      onOrchestration?: (event: Record<string, unknown>) => void
    },
  ): Promise<void> => {
    const res = await fetch(`${API_BASE}/chat/resume-after-connect`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        session_id: sessionId,
        provider,
        documents_enabled: options?.documentsEnabled ?? true,
        auto_mode: options?.autoMode ?? true,
      }),
      signal,
    })

    if (!res.ok) throw new Error(`Resume failed: ${res.status}`)
    if (!res.body) throw new Error('No response body')

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6).trim()
        if (data === '[DONE]') return

        try {
          const event = JSON.parse(data) as Record<string, unknown>
          if (event.type === 'token') {
            const content = event.content as string
            if (content) onToken(content)
          }
          else if (event.type === 'status') options?.onStatus?.(event.message as string)
          else if (event.type === 'orchestration') options?.onOrchestration?.(event as Record<string, unknown>)
          else if (event.type === 'action') onAction(event.action as Record<string, unknown>)
          else if (event.type === 'error') throw new Error(event.message as string)
        } catch (e) {
          if (e instanceof SyntaxError) continue
          throw e
        }
      }
    }
  },

  submitWorkflowIntake: async (
    token: string,
    payload: {
      session_id?: string
      department_id: string
      slug: string
      inputs: Record<string, string>
    },
  ): Promise<WorkflowStarted & { run_id: string }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<WorkflowStarted & { run_id: string }>>(
      '/chat/workflow-intake',
      payload,
    )
    return res.data.data
  },

  submitHireTermsIntake: async (
    token: string,
    payload: {
      session_id?: string
      requisition_id: string
      inputs: Record<string, string>
    },
  ): Promise<{
    requisition_id: string
    terms: Record<string, unknown>
    // Set when the next thing to answer is the hiring steps - the role does not go live
    // until they are confirmed, so the chat shows that card instead of continuing.
    hiring_process_intake?: HiringProcessIntake | null
    message?: string
    continue_message?: string
  }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{
      requisition_id: string
      terms: Record<string, unknown>
      hiring_process_intake?: HiringProcessIntake | null
      message?: string
      continue_message?: string
    }>>('/chat/hire-terms-intake', payload)
    return res.data.data
  },

  submitHiringProcessIntake: async (
    token: string,
    payload: {
      session_id?: string
      requisition_id: string
      steps: HiringProcessStep[]
      name?: string
      save_as_default?: boolean
    },
  ): Promise<{
    requisition_id: string
    process: { name: string; steps: HiringProcessStep[] }
    saved_as_default: boolean
    continue_message: string
  }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{
      requisition_id: string
      process: { name: string; steps: HiringProcessStep[] }
      saved_as_default: boolean
      continue_message: string
    }>>('/chat/hiring-process-intake', payload)
    return res.data.data
  },

  approveWorkflowPlan: async (
    token: string,
    payload: {
      session_id?: string
      department_id: string
      plan: WorkflowPlan
    },
  ): Promise<WorkflowStarted> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<WorkflowStarted>>(
      '/chat/workflow-plan/approve',
      payload,
    )
    return res.data.data
  },
}
