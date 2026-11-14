import { createApiClient } from './client'
import type { ApiResponse, Approval } from '@/types'

export interface PublishPostResult {
  approval_id: string
  approval: { execution_result?: { status?: string; link?: string; message?: string } } | null
}

export const approvalsApi = {
  /** Publish a drafted X post now. The click is recorded as the approval and the normal publisher runs. */
  publishPost: async (
    token: string,
    post: { platform: string; post_copy: string; asset_id?: string; campaign?: string },
  ): Promise<PublishPostResult> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<PublishPostResult>>('/approvals/publish-post', post)
    return res.data.data
  },

  getAll: async (token: string, status?: string): Promise<Approval[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<Approval[]>>('/approvals/', {
      params: status ? { status } : {},
    })
    return res.data.data
  },

  /**
   * Change what is being approved, without deciding it.
   *
   * `body` is the founder's own text and goes out verbatim. `instruction` describes the
   * change in words and is redrafted - which is what Slack and WhatsApp can send, and what
   * someone on a phone will actually type. The approval stays pending either way.
   */
  revise: async (
    token: string,
    approvalId: string,
    change: { body?: string; instruction?: string },
  ): Promise<Approval | null> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<Approval | null>>(
      `/approvals/${approvalId}/revise`, change,
    )
    return res.data.data ?? null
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
