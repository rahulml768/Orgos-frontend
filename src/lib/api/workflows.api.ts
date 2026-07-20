import { createApiClient } from './client'
import type { ApiResponse } from '@/types'
import type { WorkflowPhase, WorkflowPlan, WorkflowPlanStep } from './chat.api'

export interface AuditEntry {
  id: string
  action_type: string
  summary: string
  actor_type?: string
  actor_name?: string
  entity_type?: string
  entity_id?: string
  reversible?: boolean
  reversed_at?: string | null
  created_at: string
  payload?: Record<string, unknown>
}

export interface WorkflowRun {
  id: string
  status: string
  template_name?: string
  template_slug?: string
  department_id?: string
  resumable?: boolean
  progress?: {
    total_steps?: number
    completed_steps?: number
    total_phases?: number
    completed_phases?: number
    current_phase_id?: string
    current_phase_name?: string
    current_step_index?: number
    current_step_id?: string
  }
  phases?: WorkflowPhase[]
  audit_trail?: AuditEntry[]
  waiting_approval?: boolean
  pending_approval_id?: string
  /** Work produced so far, surfaced at an approval gate so it can be reviewed
   *  before approving (backend: engine._pending_review_items). */
  pending_review?: WorkflowReviewItem[]
  chat_session_id?: string
}

export interface WorkflowReviewItem {
  step_id?: string
  role?: string
  agent?: string
  title?: string
  output: string
}

export interface TakeoverContextStep {
  step_id: string
  kind: string
  role?: string
  output: string
  summary: string
  status: 'done'
}

export interface TakeoverPendingStep {
  step_id: string
  kind: string
  role?: string
  title?: string
  status: string
}

export interface TakeoverResult {
  run_id: string
  workflow_name: string
  context_steps: TakeoverContextStep[]
  pending_step: TakeoverPendingStep | null
  task?: { id: string; title: string } | null
  status: 'taken_over'
}

export interface WorkflowTemplateSummary {
  slug: string
  name: string
  description?: string
  version?: number
  inputs?: unknown[]
  step_count?: number
}

export interface WorkflowRoleOption {
  role: string
  label: string
}

export const workflowsApi = {
  getRun: async (token: string, runId: string): Promise<WorkflowRun> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<WorkflowRun>>(`/workflows/runs/${runId}`)
    return res.data.data
  },

  listResumableRuns: async (token: string, departmentId?: string): Promise<WorkflowRun[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<WorkflowRun[]>>('/workflows/runs/resumable', {
      params: departmentId ? { department_id: departmentId } : {},
    })
    return res.data.data ?? []
  },

  resumeRun: async (token: string, runId: string): Promise<WorkflowRun> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<WorkflowRun>>(`/workflows/runs/${runId}/resume`)
    return res.data.data
  },

  listAudit: async (
    token: string,
    params?: { workflow_run_id?: string; limit?: number },
  ): Promise<AuditEntry[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<AuditEntry[]>>('/audit/actions', { params })
    return res.data.data
  },

  listTemplates: async (token: string, departmentId: string): Promise<WorkflowTemplateSummary[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<WorkflowTemplateSummary[]>>('/workflows/templates', {
      params: { department_id: departmentId },
    })
    return res.data.data
  },

  getTemplate: async (
    token: string,
    departmentId: string,
    slug: string,
  ): Promise<{ inputs?: import('./chat.api').WorkflowInputField[] }> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<{ inputs?: import('./chat.api').WorkflowInputField[] }>>(
      `/workflows/templates/${slug}`,
      { params: { department_id: departmentId } },
    )
    return res.data.data
  },

  getTemplatePlan: async (token: string, departmentId: string, slug: string): Promise<WorkflowPlan> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<WorkflowPlan>>(`/workflows/templates/${slug}/plan`, {
      params: { department_id: departmentId },
    })
    return res.data.data
  },

  listRoles: async (token: string, departmentId: string): Promise<WorkflowRoleOption[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<WorkflowRoleOption[]>>('/workflows/roles', {
      params: { department_id: departmentId },
    })
    return res.data.data
  },

  rebuildPlan: async (
    token: string,
    departmentId: string,
    plan: WorkflowPlan,
    steps: WorkflowPlanStep[],
  ): Promise<WorkflowPlan> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<WorkflowPlan>>('/workflows/plan/rebuild', {
      department_id: departmentId,
      plan,
      steps,
    })
    return res.data.data
  },

  cancelRun: async (token: string, runId: string): Promise<WorkflowRun> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<WorkflowRun>>(`/workflows/runs/${runId}/cancel`)
    return res.data.data
  },

  takeoverRun: async (token: string, runId: string, note?: string): Promise<TakeoverResult> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<TakeoverResult>>(`/workflows/runs/${runId}/takeover`, { note })
    return res.data.data
  },

  saveTemplate: async (
    token: string,
    departmentId: string,
    plan: WorkflowPlan,
  ): Promise<{ slug: string; name: string }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ slug: string; name: string }>>('/workflows/plan/save-template', {
      department_id: departmentId,
      plan,
      save_as_template: true,
    })
    return res.data.data
  },
}

export function runToWorkflowStarted(
  run: WorkflowRun,
  extras?: { department?: string; department_id?: string },
): import('./chat.api').WorkflowStarted {
  return {
    type: 'workflow_started',
    run_id: run.id,
    workflow_name: run.template_name ?? run.template_slug ?? 'Workflow',
    slug: run.template_slug ?? '',
    status: run.status,
    department_id: extras?.department_id ?? run.department_id ?? '',
    department: extras?.department ?? '',
    progress: run.progress,
    phases: run.phases,
    waiting_approval: run.waiting_approval ?? run.status === 'waiting_approval',
    pending_approval_id: run.pending_approval_id,
    pending_review: run.pending_review,
  }
}
