import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface DiscussionChannel {
  id: string
  company_id: string
  department_id?: string | null
  slug: string
  name: string
  department_name?: string | null
  created_at: string
}

export interface DiscussionMessage {
  id: string
  channel_id: string
  sender_type: 'user' | 'employee' | 'system'
  sender_name: string
  employee_id?: string | null
  content: string
  created_at: string
}

export interface PostDiscussionResult {
  message: DiscussionMessage
  replies: DiscussionMessage[]
}

export interface ChannelMember {
  id?: string
  name: string
  role?: string
  mention: string
}

export const discussionsApi = {
  listChannels: async (token: string): Promise<DiscussionChannel[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<DiscussionChannel[]>>('/discussions/channels')
    return res.data.data ?? []
  },

  createChannel: async (
    token: string,
    name: string,
    departmentId?: string,
  ): Promise<DiscussionChannel> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<DiscussionChannel>>('/discussions/channels', {
      name,
      department_id: departmentId ?? null,
    })
    return res.data.data
  },

  listMessages: async (token: string, channelId: string): Promise<DiscussionMessage[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<DiscussionMessage[]>>(
      `/discussions/channels/${channelId}/messages`,
    )
    return res.data.data ?? []
  },

  listMembers: async (token: string, channelId: string): Promise<ChannelMember[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<ChannelMember[]>>(
      `/discussions/channels/${channelId}/members`,
    )
    return res.data.data ?? []
  },

  postMessage: async (
    token: string,
    channelId: string,
    content: string,
  ): Promise<PostDiscussionResult> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<PostDiscussionResult>>(
      `/discussions/channels/${channelId}/messages`,
      { content },
    )
    return res.data.data
  },
}
