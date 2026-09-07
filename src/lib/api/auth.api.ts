import { createApiClient } from './client'
import type { ApiResponse, User } from '@/types'

interface SyncPayload {
  first_name?: string
  last_name?: string
  /**
   * The number Alex reaches you on, and the only thing that identifies you to WhatsApp -
   * our business number is shared, so the sender's phone is the login. Empty string
   * unlinks it; omitting the field leaves it untouched.
   *
   * The server normalises it to digits, so any way of typing it works here.
   */
  phone_number?: string
  /** Hosted URL or a compact JPEG data URL from the crop modal. */
  avatar_url?: string | null
}

interface MeResponse {
  profile: User
  active_workspace: {
    active_company_id: string
    companies: {
      id: string
      name: string
      onboarding_completed: boolean
    }
  } | null
  access?: import('@/lib/api/invitations.api').WorkspaceAccess | null
  pending_invite_token?: string | null
}

export interface AuthSessionResponse {
  access_token: string
  user: User
  has_workspace: boolean
  joined_via_invite?: boolean
  pending_invite_token?: string | null
  access?: import('@/lib/api/invitations.api').WorkspaceAccess | null
  active_workspace?: MeResponse['active_workspace']
}

export class AuthApi {
  async signup(payload: {
    email: string
    password: string
    first_name: string
    last_name: string
  }): Promise<AuthSessionResponse> {
    const client = createApiClient()
    const res = await client.post<ApiResponse<AuthSessionResponse>>('/auth/signup', payload)
    return res.data.data
  }

  async login(email: string, password: string): Promise<AuthSessionResponse> {
    const client = createApiClient()
    const res = await client.post<ApiResponse<AuthSessionResponse>>('/auth/login', { email, password })
    return res.data.data
  }

  async sync(token: string, payload: SyncPayload = {}): Promise<User> {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<User>>('/auth/sync', payload)
    return res.data.data
  }

  async me(token: string): Promise<MeResponse> {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<MeResponse>>('/auth/me')
    return res.data.data
  }
}

export const authApi = new AuthApi()
