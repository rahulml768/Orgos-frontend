'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Send, Trash2 } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { apiErrorMessage } from '@/lib/api/onboarding.api'
import { workApi, type WorkComment } from '@/lib/api/work.api'
import { ago } from './WorkBoard'

/** The conversation on one piece of work: what the team and the founder said about it, oldest first. */
export function WorkComments({ workId }: { workId: string }) {
  const { getToken } = useAuthToken()
  const [comments, setComments] = useState<WorkComment[] | null>(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const token = await getToken()
      if (!token) return
      setComments(await workApi.comments(token, workId))
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not load the comments.'))
      setComments(prev => prev ?? [])
    }
  }, [getToken, workId])

  useEffect(() => { void load() }, [load])

  const send = async () => {
    const body = text.trim()
    if (!body || sending) return
    setSending(true)
    setError('')
    try {
      const token = await getToken()
      if (!token) throw new Error('Please sign in again.')
      const saved = await workApi.addComment(token, workId, body)
      setComments(prev => [...(prev ?? []), saved])
      setText('')
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not post the comment.'))
    } finally {
      setSending(false)
    }
  }

  const remove = async (id: string) => {
    try {
      const token = await getToken()
      if (!token) return
      await workApi.deleteComment(token, workId, id)
      setComments(prev => (prev ?? []).filter(c => c.id !== id))
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not delete the comment.'))
    }
  }

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-5" data-testid="work-comments">
      <h2 className="text-sm font-semibold text-gray-900">
        Comments{comments && comments.length > 0 ? ` (${comments.length})` : ''}
      </h2>

      {comments === null ? (
        <p className="mt-3 flex items-center gap-2 text-xs text-gray-400"><Loader2 size={12} className="animate-spin" /> Loading…</p>
      ) : comments.length === 0 ? (
        <p className="mt-3 text-sm text-gray-400">No comments yet. Say what you think of this, or what should change.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {comments.map(c => (
            <li key={c.id} className="flex gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#EFEAF8] text-[11px] font-bold text-[#4527D6]">
                {c.author_name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] text-gray-500">
                  <span className="font-semibold text-gray-900">{c.author_name}</span> · {ago(c.created_at)}
                  {c.mine && (
                    <button type="button" onClick={() => void remove(c.id)} aria-label="Delete comment"
                      className="ml-2 inline-flex items-center text-gray-400 hover:text-red-600">
                      <Trash2 size={11} />
                    </button>
                  )}
                </p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-gray-800">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-end gap-2">
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void send() }}
          rows={2}
          maxLength={4000}
          placeholder="Write a comment…  (Ctrl+Enter to post)"
          className="min-h-[44px] flex-1 resize-y rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-gray-300 focus:bg-white"
        />
        <button
          type="button"
          onClick={() => void send()}
          disabled={sending || !text.trim()}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0D0D0D] px-3.5 text-sm font-semibold text-white hover:bg-[#262626] disabled:opacity-40"
        >
          {sending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
          Post
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-600" role="alert">{error}</p>}
    </section>
  )
}
