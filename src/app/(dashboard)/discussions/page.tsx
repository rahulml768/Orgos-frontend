'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Hash, Plus, Search, Send, Loader2, RefreshCw } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import {
  discussionsApi,
  type ChannelMember,
  type DiscussionChannel,
  type DiscussionMessage,
} from '@/lib/api/discussions.api'
import { MarkdownText } from '@/components/ui/MarkdownText'
import { appPage } from '@/components/layout/responsive'
import { PromptDialog } from '@/components/ui/PromptDialog'

const DEPT_COLORS: Record<string, string> = {
  Marketing: 'bg-[#EC4899]',
  Sales: 'bg-[#22C55E]',
  Support: 'bg-[#3B82F6]',
  Finance: 'bg-[#F59E0B]',
  HR: 'bg-[#8B5CF6]',
  'Zavorik AI': 'bg-[#0D0D0D]',
}

function deptColor(name?: string | null) {
  if (!name) return 'bg-[#0D0D0D]'
  for (const [k, v] of Object.entries(DEPT_COLORS)) {
    if (name.toLowerCase().includes(k.toLowerCase())) return v
  }
  return 'bg-[#6366F1]'
}

function initials(name: string) {
  return name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  } catch {
    return ''
  }
}

function senderColor(msg: DiscussionMessage) {
  if (msg.sender_name === 'Alex') return 'bg-[#0D0D0D]'
  return 'bg-[#6366F1]'
}

export default function DiscussionsPage() {
  const { getToken, accessToken } = useAuthToken()
  const [channels, setChannels] = useState<DiscussionChannel[]>([])
  const [activeChannel, setActiveChannel] = useState<DiscussionChannel | null>(null)
  const [messages, setMessages] = useState<DiscussionMessage[]>([])
  const [members, setMembers] = useState<ChannelMember[]>([])
  const [input, setInput] = useState('')
  const [search, setSearch] = useState('')
  const [loadingChannels, setLoadingChannels] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [newChannelOpen, setNewChannelOpen] = useState(false)
  const [channelCreating, setChannelCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mobileChannels, setMobileChannels] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)

  const loadChannels = useCallback(async () => {
    setLoadingChannels(true)
    setError(null)
    try {
      const token = await getToken()
      if (!token) return
      const data = await discussionsApi.listChannels(token)
      setChannels(data)
      setActiveChannel(prev => {
        if (prev && data.some(c => c.id === prev.id)) return prev
        return data[0] ?? null
      })
    } catch (e) {
      setChannels([])
      setError(e instanceof Error ? e.message : 'Could not load channels')
    } finally {
      setLoadingChannels(false)
    }
  }, [getToken])

  const loadMessages = useCallback(async (channelId: string) => {
    setLoadingMessages(true)
    setError(null)
    try {
      const token = await getToken()
      if (!token) return
      const [data, mems] = await Promise.all([
        discussionsApi.listMessages(token, channelId),
        discussionsApi.listMembers(token, channelId),
      ])
      setMessages(data)
      setMembers(mems)
    } catch (e) {
      setMessages([])
      setMembers([])
      setError(e instanceof Error ? e.message : 'Could not load messages')
    } finally {
      setLoadingMessages(false)
    }
  }, [getToken])

  useEffect(() => {
    if (accessToken) void loadChannels()
  }, [accessToken, loadChannels])

  useEffect(() => {
    if (activeChannel) void loadMessages(activeChannel.id)
  }, [activeChannel?.id, loadMessages])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const searchLower = search.toLowerCase()
  const filtered = channels.filter(c =>
    c.name.toLowerCase().includes(searchLower)
    || (c.department_name ?? '').toLowerCase().includes(searchLower),
  )

  const createChannel = async (name: string) => {
    setChannelCreating(true)
    setError(null)
    try {
      const token = await getToken()
      if (!token) return
      const ch = await discussionsApi.createChannel(token, name)
      setChannels(prev => [...prev, ch])
      setActiveChannel(ch)
      setNewChannelOpen(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create channel')
    } finally {
      setChannelCreating(false)
    }
  }

  const send = async () => {
    const text = input.trim()
    if (!text || !activeChannel || sending) return

    setSending(true)
    setInput('')
    setError(null)
    try {
      const token = await getToken()
      if (!token) return
      await discussionsApi.postMessage(token, activeChannel.id, text)
      // Reload from server so the thread matches DB (user msg + any @replies).
      await loadMessages(activeChannel.id)
    } catch (e) {
      setInput(text)
      setError(e instanceof Error ? e.message : 'Could not send message')
    } finally {
      setSending(false)
    }
  }

  const deptLabel = activeChannel?.department_name ?? 'Company-wide'
  const deptClr = deptColor(activeChannel?.department_name ?? 'Zavorik AI')
  const mentionHint = members
    .slice(0, 6)
    .map(m => `@${m.mention}`)
    .join(' ')

  return (
    <div className={appPage}>
      <aside className={`flex w-full shrink-0 flex-col border-r border-[#EBEBED] bg-white sm:w-64 ${mobileChannels ? 'flex' : 'hidden'} md:flex`}>
        <div className="border-b border-[#EBEBED] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h1 className="text-[15px] font-semibold tracking-[-0.01em] text-[#323338]">Discussions</h1>
            <button
              type="button"
              title="Refresh channels"
              onClick={() => void loadChannels()}
              className="rounded-md p-1 text-[#9CA3AF] hover:bg-[#F4F4F5] hover:text-[#72727E]"
            >
              <RefreshCw size={13} className={loadingChannels ? 'animate-spin' : ''} />
            </button>
          </div>
          <div className="flex items-center gap-2 rounded-md border border-[#e6e9ef] bg-[#f5f6f8] px-3 py-1.5">
            <Search size={13} className="shrink-0 text-[#9aa0b3]" />
            <input
              type="text"
              placeholder="Search channels…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-transparent text-[13px] text-[#323338] outline-none placeholder:text-[#9aa0b3]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          <p className="px-2 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.6px] text-[#C4C4CC]">Channels</p>
          {loadingChannels ? (
            <div className="flex justify-center py-8">
              <Loader2 size={18} className="animate-spin text-[#9CA3AF]" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="px-2 py-4 text-[12px] text-[#9CA3AF]">
              {channels.length === 0
                ? 'No channels yet. Add a department or create one below.'
                : 'No channels match your search.'}
            </p>
          ) : (
            filtered.map(ch => (
              <button
                key={ch.id}
                type="button"
                onClick={() => { setActiveChannel(ch); setMobileChannels(false) }}
                className={`mb-px flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left transition ${
                  activeChannel?.id === ch.id
                    ? 'bg-[#F4F4F5] text-[#0D0D0D]'
                    : 'text-[#72727E] hover:bg-[#F8F8FA]'
                }`}
              >
                <Hash size={12} className="shrink-0 text-[#9CA3AF]" />
                <span className="flex-1 truncate text-[12.5px] font-medium">{ch.name}</span>
              </button>
            ))
          )}

          <button
            type="button"
            onClick={() => setNewChannelOpen(true)}
            className="mt-2 flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-[12px] text-[#9CA3AF] hover:bg-[#F8F8FA]"
          >
            <Plus size={12} />
            New channel
          </button>
        </div>
      </aside>

      <div className={`flex min-w-0 flex-1 flex-col ${!mobileChannels && activeChannel ? 'flex' : 'hidden'} md:flex`}>
        {error && (
          <div className="shrink-0 border-b border-amber-200 bg-amber-50 px-6 py-2 text-[12px] text-amber-900">
            {error}
          </div>
        )}

        {activeChannel ? (
          <>
            <div className="flex shrink-0 items-center gap-3 border-b border-[#EBEBED] bg-white px-4 py-3 sm:px-6 sm:py-4">
              <button
                type="button"
                onClick={() => setMobileChannels(true)}
                className="rounded-md px-2 py-1 text-[12px] font-semibold text-[#72727E] hover:bg-[#F4F4F5] md:hidden"
              >
                ← Channels
              </button>
              <Hash size={15} className="hidden text-[#9CA3AF] sm:block" />
              <div>
                <p className="text-[14px] font-bold text-[#0D0D0D]">{activeChannel.name}</p>
                <p className="text-[11px] text-[#72727E]">{deptLabel}</p>
              </div>
              <button
                type="button"
                title="Refresh messages"
                onClick={() => void loadMessages(activeChannel.id)}
                className="ml-auto rounded-md p-1.5 text-[#9CA3AF] hover:bg-[#F4F4F5] hover:text-[#72727E]"
              >
                <RefreshCw size={14} className={loadingMessages ? 'animate-spin' : ''} />
              </button>
              <div className={`flex h-6 w-6 items-center justify-center rounded-[6px] text-[9px] font-extrabold text-white ${deptClr}`}>
                {deptLabel[0]}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6 sm:py-6">
              {loadingMessages ? (
                <div className="flex justify-center py-12">
                  <Loader2 size={22} className="animate-spin text-[#9CA3AF]" />
                </div>
              ) : messages.length === 0 ? (
                <div className="mx-auto max-w-md text-center">
                  <p className="text-[13px] text-[#9CA3AF]">
                    No messages in this channel yet.
                  </p>
                  <p className="mt-2 text-[12px] text-[#C4C4CC]">
                    Say hello - use @mentions for live status from your team (real workflow & task data only).
                  </p>
                  {mentionHint && (
                    <p className="mt-3 text-[11px] text-[#9CA3AF]">
                      In this channel: {mentionHint}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-5">
                  {messages.map(msg => (
                    <div key={msg.id} className="flex items-start gap-3">
                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-[11px] font-bold text-white ${senderColor(msg)}`}>
                        {initials(msg.sender_name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex items-baseline gap-2">
                          <span className="text-[13px] font-bold text-[#0D0D0D]">{msg.sender_name}</span>
                          {msg.sender_type === 'employee' && (
                            <span className="rounded-full bg-[#F4F4F5] px-1.5 py-px text-[9px] font-bold text-[#72727E]">AI</span>
                          )}
                          <span className="text-[11px] text-[#9CA3AF]">{formatTime(msg.created_at)}</span>
                        </div>
                        <div className="text-[13.5px] leading-[1.6] text-[#3F3F46]">
                          <MarkdownText content={msg.content} />
                        </div>
                      </div>
                    </div>
                  ))}
                  {sending && (
                    <div className="flex items-center gap-2 text-[12px] text-[#9CA3AF]">
                      <Loader2 size={14} className="animate-spin" />
                      Waiting for team replies…
                    </div>
                  )}
                  <div ref={bottomRef} />
                </div>
              )}
            </div>

            <div className="shrink-0 border-t border-[#EBEBED] bg-white px-6 py-4">
              {mentionHint && (
                <p className="mb-2 text-[11px] text-[#9CA3AF]">
                  Mention: {mentionHint}
                  <span className="text-[#C4C4CC]"> · status replies use live DB data only</span>
                </p>
              )}
              <div className="flex items-center gap-3 rounded-[12px] border-[1.5px] border-[#E8E8EC] bg-white px-4 py-3 focus-within:border-[#0D0D0D] focus-within:shadow-[0_0_0_3px_rgba(13,13,13,.07)]">
                <input
                  type="text"
                  placeholder={`Message #${activeChannel.name}…`}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }}
                  disabled={sending}
                  className="flex-1 bg-transparent text-[14px] text-[#0D0D0D] outline-none placeholder:text-[#9CA3AF] disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => void send()}
                  disabled={!input.trim() || sending}
                  className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#0D0D0D] text-white transition hover:bg-[#262626] disabled:opacity-30"
                >
                  {sending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-[13px] text-[#9CA3AF]">
            {loadingChannels ? <Loader2 size={22} className="animate-spin" /> : 'Select or create a channel'}
          </div>
        )}
      </div>

      <PromptDialog
        open={newChannelOpen}
        title="New channel"
        description="Create a team discussion channel."
        placeholder="e.g. marketing-general"
        confirmLabel="Create"
        required
        loading={channelCreating}
        onConfirm={name => void createChannel(name)}
        onCancel={() => setNewChannelOpen(false)}
      />
    </div>
  )
}
