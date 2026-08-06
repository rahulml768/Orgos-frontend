import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

/** The kinds of thing Alex writes without being asked. */
export type AlexItemKind =
  | 'daily'
  | 'campaign_alert'
  | 'meeting_prep'
  | 'meeting_followup'
  | (string & {})   // forward-compatible: a new kind renders with its server label

export interface AlexItem {
  id: string
  kind: AlexItemKind
  /** Human label for the kind, from the server, so a new kind never renders raw. */
  label: string
  subject_id: string | null
  content: string
  sent_at: string
  opened_at: string | null
}

export interface AlexQuestion {
  id: string
  question: string
  subject_kind: string | null
  subject_id: string | null
  subject_label: string | null
  asked_at: string
  /** Platforms it was asked on, e.g. ['slack', 'whatsapp'] - empty means in-app only. */
  asked_on: string[]
}

export interface AlexInbox {
  waiting_on_you: AlexQuestion[]
  items: AlexItem[]
}

export const alexApi = {
  getInbox: async (token: string, limit = 30): Promise<AlexInbox> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<AlexInbox>>(`/alex/inbox?limit=${limit}`)
    return res.data.data ?? { waiting_on_you: [], items: [] }
  },

  // Answer here what Alex asked on Slack or WhatsApp. The server closes the question
  // immediately and runs the answer through Alex in the background, so this returns
  // before the resulting tasks/commitments exist.
  answerQuestion: async (
    token: string,
    questionId: string,
    answer: string,
  ): Promise<{ answered: boolean; message: string }> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<{ answered: boolean; message: string }>>(
      `/alex/questions/${questionId}/answer`,
      { answer },
    )
    return res.data.data ?? { answered: false, message: '' }
  },
}
