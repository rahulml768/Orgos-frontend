import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface WorkspaceAccess {
  role: string | null
  permissions: string[]
  department_ids: string[]
  departments: Array<{
    id: string
    name?: string
    authority_type?: string
  }>
  is_department_authority: boolean
  is_full_access: boolean
}

export interface InvitationRow {
  id: string
  email: string
  status: string
  token?: string
  invite_url?: string
  email_sent?: boolean
  department_id?: string
  department_name?: string
  role_name?: string
  authority_type?: string
  department_role?: string | null
  first_name?: string
  last_name?: string
  created_at: string
  expires_at?: string
}

export interface DepartmentAuthorityRow {
  id: string
  user_id: string
  department_id: string
  department_name?: string
  email?: string
  first_name?: string
  last_name?: string
  authority_type: string
}

export interface PublicInvite {
  email: string
  first_name?: string
  last_name?: string
  company_name?: string
  department_name?: string
  department_id?: string
  role_name?: string
  authority_type?: string
  department_role?: string | null
}

export const invitationsApi = {
  list: async (token: string) => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<{
      invitations: InvitationRow[]
      authorities: DepartmentAuthorityRow[]
    }>>('/invitations/')
    return res.data.data
  },

  create: async (
    token: string,
    payload: {
      email: string
      department_id: string
      first_name?: string
      last_name?: string
      authority_type?: string
      department_role?: string | null
      role_name?: 'admin' | 'manager' | 'member'
    },
  ) => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<InvitationRow>>('/invitations/', payload)
    return res.data.data
  },

  cancel: async (token: string, invitationId: string) => {
    const client = createApiClient(token)
    await client.delete(`/invitations/${invitationId}`)
  },

  resend: async (token: string, invitationId: string) => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ email_sent: boolean; invite_url: string }>>(
      `/invitations/${invitationId}/resend`,
      {},
    )
    return res.data.data
  },

  getPublic: async (inviteToken: string): Promise<PublicInvite> => {
    const client = createApiClient()
    const res = await client.get<ApiResponse<PublicInvite>>(`/invitations/public/${inviteToken}`)
    return res.data.data
  },

  accept: async (
    inviteToken: string,
    payload: {
      password?: string
      first_name?: string
      last_name?: string
      email?: string
    },
    authToken?: string,
  ) => {
    const client = createApiClient(authToken)
    const res = await client.post<ApiResponse<{
      access_token: string
      user: Record<string, unknown>
      has_workspace: boolean
      company_id?: string
      company_name?: string
      access?: WorkspaceAccess | null
    }>>(`/invitations/${inviteToken}/accept`, payload)
    return res.data.data
  },
}
