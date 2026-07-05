import { createApiClient } from './client'
import type { ApiResponse, Approval } from '@/types'

export const approvalsApi = {
  getAll: async (token: string, status?: string): Promise<Approval[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<Approval[]>>('/approvals/', {
      params: status ? { status } : {},
    })
    return res.data.data
  },

  review: async (
    token: string,
    approvalId: string,
    status: 'approved' | 'rejected',
    feedback?: string,
    editedInputs?: Record<string, unknown>,
  ): Promise<ApprovalReviewResult> => {
    const client = createApiClient(token)
    const res = await client.patch<ApiResponse<ApprovalReviewResult>>(`/approvals/${approvalId}`, {
      status,
      feedback,
      edited_inputs: editedInputs,
    })
    return res.data.data
  },
}

export interface ApprovalReviewResult extends Approval {
  workflow_run?: Record<string, unknown>
  workflow_resumed?: boolean
  workflow_resume_error?: string
  workflow_replan?: import('./chat.api').WorkflowPlan & {
    type?: 'workflow_replan'
    replaces_run_id?: string
    rejection_feedback?: string
  }
  workflow_replan_error?: string
}
