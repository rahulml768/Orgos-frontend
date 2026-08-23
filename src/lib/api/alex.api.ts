import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

/** The kinds of thing Alex writes without being asked. */
export type AlexItemKind =
  | 'daily'
  | 'proactive'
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

/**
 * Somebody outside the company who wrote and has had no reply.
 *
 * The opposite direction from AlexQuestion: that is Alex waiting on the founder, this is a
 * client, colleague or supplier waiting on the company. The context travels with the row on
 * purpose - a name and a number sends the founder to the mailbox to work out who this is,
 * which is the errand the page exists to remove.
 */
export interface AlexPersonWaiting {
  thread_id: string
  who: string
  address: string
  subject: string
  days_waiting: number
  last_message_at: string
  /** Every address this one person writes from - tools mint a new one per message. */
  emails?: string[]
  /** What they are connected to, from their own emails. */
  works_on?: { relation: string; what: string }[]
  /** Promises made on this thread that nothing has closed. */
  open_promises?: string[]
  /**
   * Alex tried to draft a reply and stopped, because everything she could write amounted
   * to "I'm checking on that". True here means the thread is not waiting on a decision -
   * it is waiting on a fact only the founder has.
   */
  needs_you?: boolean
  /** That fact, in their terms - "whether the red cell changes are complete". */
  missing?: string | null
}

/**
 * A meeting Alex is part-way through arranging with somebody outside the company.
 *
 * The third direction on this page. `waiting_on_you` is Alex waiting on the founder,
 * `people_waiting` is somebody waiting on the company, and this is Alex waiting on a
 * stranger about a question the founder never has to think about again - unless it goes
 * quiet, which is the whole reason it is shown.
 */
export interface AlexScheduling {
  id: string
  /** Their name if we have one, otherwise the address. */
  contact: string
  address: string
  purpose: string
  /** ISO times offered. A reply can only ever book one of these. */
  options: string[]
  timezone: string | null
  duration_minutes: number
  /** Re-offers so far. >1 means they countered at least once. */
  round: number
  expires_at: string
  asked_at: string
}

export interface AlexInbox {
  waiting_on_you: AlexQuestion[]
  /** Optional: absent on a workspace with no mailbox connected. */
  people_waiting?: AlexPersonWaiting[]
  /** Optional: absent until migration 107 has run. */
  scheduling?: AlexScheduling[]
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
