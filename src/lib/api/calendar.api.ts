import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export type CalendarItemStatus = 'draft' | 'scheduled' | 'published' | 'cancelled'
export type CalendarContentType = 'post' | 'email' | 'campaign' | 'blog' | 'other'

export interface CalendarItem {
  id: string
  company_id: string
  department_id?: string | null
  title: string
  content_type: CalendarContentType
  platform?: string | null
  status: CalendarItemStatus
  scheduled_at?: string | null
  published_at?: string | null
  body?: string | null
  author_name?: string | null
  author_role?: string | null
  workflow_run_id?: string | null
  task_id?: string | null
  approval_id?: string | null
  metadata?: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface CreateCalendarItemPayload {
  title: string
  content_type?: CalendarContentType
  platform?: string
  status?: CalendarItemStatus
  scheduled_at?: string
  body?: string
  department_id?: string
  author_name?: string
  author_role?: string
}

export interface UpdateCalendarItemPayload {
  title?: string
  content_type?: CalendarContentType
  platform?: string
  status?: CalendarItemStatus
  scheduled_at?: string
  published_at?: string
  body?: string
}

export const calendarApi = {
  listItems: async (
    token: string,
    start: string,
    end: string,
    filters?: { status?: string; content_type?: string },
  ): Promise<CalendarItem[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<CalendarItem[]>>('/calendar/items', {
      params: { start, end, ...filters },
    })
    return res.data.data ?? []
  },

  createItem: async (token: string, payload: CreateCalendarItemPayload): Promise<CalendarItem> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<CalendarItem>>('/calendar/items', payload)
    return res.data.data
  },

  updateItem: async (
    token: string,
    itemId: string,
    payload: UpdateCalendarItemPayload,
  ): Promise<CalendarItem> => {
    const client = createApiClient(token)
    const res = await client.patch<ApiResponse<CalendarItem>>(`/calendar/items/${itemId}`, payload)
    return res.data.data
  },

  deleteItem: async (token: string, itemId: string): Promise<void> => {
    const client = createApiClient(token)
    await client.delete(`/calendar/items/${itemId}`)
  },
}
