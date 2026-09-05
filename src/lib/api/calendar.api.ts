import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

// 'paused' is a hold, not a decision: the publisher skips it exactly like
// 'cancelled', but it is meant to be put back. Cancelling to buy time loses the
// slot and the plan along with it.
export type CalendarItemStatus =
  | 'draft' | 'scheduled' | 'paused' | 'published' | 'cancelled' | 'failed'
  | 'publishing'
// 'event' is a real meeting (interview, call) rather than something to be published.
export type CalendarContentType = 'post' | 'email' | 'campaign' | 'blog' | 'event' | 'other'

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
  /** Set when this row mirrors an event in a connected calendar ('google'). */
  external_source?: string | null
  external_id?: string | null
  external_link?: string | null
  external_hangout_link?: string | null
  created_at: string
  updated_at: string
}

export interface GoogleCalendarStatus {
  provider: string
  /** Server has the OAuth client configured at all. */
  configured: boolean
  connected: boolean
  /** We hold a token, but the provider has stopped honouring it - revoked, or expired
   *  (Google expires grants after 7 days while an app is in Testing). */
  needs_reconnect?: boolean
  reconnect_reason?: string | null
  grant_failed_at?: string | null
  account?: string | null
  calendar_id?: string
  last_synced_at?: string | null
  last_sync?: { pulled?: number; updated?: number; pushed?: number; skipped?: number } | null
  push_content_slots?: boolean
}

export interface CalendarSyncResult {
  pulled: number
  updated: number
  pushed: number
  skipped?: number
  errors?: string[]
  synced_at?: string
}

export interface CalendarDisconnectResult {
  disconnected: boolean
  imported_events_removed: number
  pushed_events_left_in_google: number
  note?: string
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

  // ── Google Calendar ────────────────────────────────────────────────────────

  googleStatus: async (token: string): Promise<GoogleCalendarStatus> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<GoogleCalendarStatus>>('/calendar/google/status')
    return res.data.data
  },

  /** Google consent lives on Google - this only fetches where to send them. */
  googleAuthorizeUrl: async (token: string): Promise<string> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<{ authorize_url: string }>>(
      '/integrations/google-calendar/authorize',
    )
    return res.data.data.authorize_url
  },

  /** Safe to call repeatedly - events are matched on Google's own id. */
  googleSync: async (
    token: string,
    direction: 'both' | 'in' | 'out' = 'both',
  ): Promise<CalendarSyncResult> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<CalendarSyncResult>>(
      `/calendar/google/sync?direction=${direction}`,
    )
    return res.data.data
  },

  googleDisconnect: async (token: string): Promise<CalendarDisconnectResult> => {
    const client = createApiClient(token)
    const res = await client.delete<ApiResponse<CalendarDisconnectResult>>('/calendar/google')
    return res.data.data
  },

  /**
   * Hold every upcoming slot at once, or release what is held.
   *
   * The moment a founder wants this - connecting an account, going away, something
   * looking wrong - is never about one post, and holding a month of them by hand is not
   * a stop button. Only touches what is still ahead: rewriting published rows would
   * erase the record that they went out.
   */
  holdUpcoming: async (token: string, resume = false): Promise<{ changed: number; status: string }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ changed: number; status: string }>>(
      `/calendar/hold?resume=${resume ? 'true' : 'false'}`,
    )
    return res.data.data
  },
}
