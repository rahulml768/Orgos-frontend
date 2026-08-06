'use client'

import { useState } from 'react'
import type { AlexQuestion } from '@/lib/api/alex.api'
import { askedOnLabel, timeAgo } from './kinds'

/**
 * One thing Alex asked and hasn't heard back on.
 *
 * The reason this exists at all: Alex could ask ("what came out of that call?") on Slack,
 * on WhatsApp and by email, and the founder could answer in exactly one of those - a Slack
 * thread. Email is outbound-only and the app had no reply box anywhere. So a question asked
 * three ways had one way home, and every other founder's answer went nowhere.
 *
 * Says WHERE it was asked, because "Alex asked you this on WhatsApp 2h ago" explains a
 * message they half-remember; "you have an unanswered question" reads like a scolding for
 * something they never saw.
 */
export function QuestionCard({
  question,
  onAnswer,
}: {
  question: AlexQuestion
  onAnswer: (id: string, answer: string) => Promise<void>
}) {
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const asked = askedOnLabel(question.asked_on)
  const canSend = answer.trim().length > 0 && !busy

  async function send() {
    if (!canSend) return
    setBusy(true)
    setError('')
    try {
      await onAnswer(question.id, answer.trim())
      setAnswer('')
    } catch {
      // Kept in the box rather than cleared - a failed send that also ate what they typed
      // is the one thing worse than a failed send.
      setError('That didn’t go through. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-[14px] border border-[#e7e3f3] bg-white p-3.5 shadow-soft sm:p-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {question.subject_label && (
          <span className="text-[13px] font-semibold tracking-[-0.01em] text-[#111318]">
            {question.subject_label}
          </span>
        )}
        <span className="text-[11.5px] text-[#9CA3AF]">
          Alex asked {timeAgo(question.asked_at)}
          {asked ? ` on ${asked}` : ''}
        </span>
      </div>

      <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-relaxed text-[#4B5563]">
        {question.question}
      </p>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
        <textarea
          value={answer}
          onChange={e => setAnswer(e.target.value)}
          onKeyDown={e => {
            // Enter sends, Shift+Enter breaks the line. The expected answer is one
            // sentence, so making them reach for a button would be the slow path.
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              void send()
            }
          }}
          rows={2}
          placeholder="Answer in a sentence - Alex turns it into tasks and follow-ups"
          className="min-h-[62px] w-full resize-y rounded-[10px] border border-[#e6e9ef] bg-[#fbfbfd] px-3 py-2 text-[13px] leading-relaxed text-[#323338] outline-none transition placeholder:text-[#9CA3AF] focus:border-[#8B5CF6] focus:bg-white"
        />
        <button
          type="button"
          onClick={() => void send()}
          disabled={!canSend}
          className="h-9 shrink-0 rounded-[10px] bg-[#0D0D0D] px-4 text-[12px] font-bold text-white transition hover:bg-[#262626] disabled:opacity-40"
        >
          {busy ? 'Sending…' : 'Send'}
        </button>
      </div>

      {error && <p className="mt-1.5 text-[12px] text-red-600">{error}</p>}
    </div>
  )
}
