'use client'

import { createContext, useContext } from 'react'

/** Chat thread list lives as a drawer over the conversation, never a third column. */
export type ChatHistoryApi = {
  open: boolean
  toggle: () => void
  setOpen: (open: boolean) => void
}

const ChatHistoryContext = createContext<ChatHistoryApi>({
  open: false,
  toggle: () => {},
  setOpen: () => {},
})

export const ChatHistoryProvider = ChatHistoryContext.Provider

export function useChatHistory() {
  return useContext(ChatHistoryContext)
}
