import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface Playbook {
  id: string
  name: string
  provider: string
  action_name: string
  variables: string[]
  /** Whether this wording goes out with no confirmation step. */
  auto_send: boolean
  times_used: number
  last_used_at: string | null
  template: Record<string, string>
}

export const playbooksApi = {
  list: async (token: string): Promise<Playbook[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<Playbook[]>>('/playbooks')
    return res.data.data ?? []
  },

  save: async (
    token: string,
    data: {
      name: string
      provider: string
      action_name: string
      template: Record<string, string>
      // Only ever true because a person pressed the button that says so.
      auto_send?: boolean
    },
  ): Promise<{ saved: boolean; id?: string; name?: string; message?: string }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ saved: boolean; id?: string; name?: string; message?: string }>>(
      '/playbooks', data,
    )
    return res.data.data
  },

  // Off has to be as easy as on - a founder who can't revoke automation quickly
  // won't grant it in the first place.
  setAutoSend: async (token: string, id: string, autoSend: boolean): Promise<boolean> => {
    const client = createApiClient(token)
    const res = await client.patch<ApiResponse<{ updated: boolean }>>(
      `/playbooks/${id}/auto-send`, { auto_send: autoSend },
    )
    return Boolean(res.data.data?.updated)
  },

  remove: async (token: string, id: string): Promise<boolean> => {
    const client = createApiClient(token)
    const res = await client.delete<ApiResponse<{ deleted: boolean }>>(`/playbooks/${id}`)
    return Boolean(res.data.data?.deleted)
  },
}
