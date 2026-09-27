'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { isSignedInBrowser, saveFirstTask } from '@/lib/firstTask'

/**
 * The first instruction, typed on the homepage.
 *
 * A visitor who writes what they want done has already started using the product - the
 * button that said "Build your organization" asked them to imagine that instead. The task
 * travels through signup and onboarding (lib/firstTask) and is the first message Alex
 * receives, so the first thing they see after setup is their own job being worked on.
 */
const TASKS: { label: string; task: string }[] = [
  { label: 'Launch a product',
    task: 'We are launching our new product next week. Plan the launch and write the posts and emails for it.' },
  { label: 'Find customers',
    task: 'Find 20 companies that fit our ideal customer and draft a first email to each for me to approve.' },
  { label: 'Weekly report',
    task: 'Send me a weekly report every Monday on our traffic, leads and what the team did.' },
  { label: 'Win back customers',
    task: 'Win back customers who went quiet in the last three months.' },
  { label: 'SEO audit',
    task: 'Audit our website SEO and tell me the five fixes that matter most.' },
  { label: 'Social posts',
    task: 'Write three LinkedIn posts about what we do, one of them with an image.' },
]

export function HeroTaskBox() {
  const router = useRouter()
  const [task, setTask] = useState('')
  const [focused, setFocused] = useState(false)
  const [hint, setHint] = useState('')
  const box = useRef<HTMLTextAreaElement>(null)

  // The placeholder types out real examples, so an empty box shows what "one instruction"
  // means instead of asking the visitor to invent one. Still when they have reduced motion
  // on, or the moment they start typing.
  useEffect(() => {
    if (task || focused) return
    const still = typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (still) { setHint(TASKS[0].task); return }
    let i = 0, n = 0, alive = true
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      if (!alive) return
      const full = TASKS[i % TASKS.length].task
      n += 1
      setHint(full.slice(0, n))
      if (n < full.length) timer = setTimeout(tick, 32)
      else timer = setTimeout(() => { i += 1; n = 0; tick() }, 2200)
    }
    tick()
    return () => { alive = false; clearTimeout(timer) }
  }, [task, focused])

  const start = () => {
    const t = task.trim()
    if (!t) { box.current?.focus(); return }
    saveFirstTask(t)
    router.push(isSignedInBrowser() ? ROUTES.CHAT : ROUTES.SIGNUP)
  }

  return (
    <div className="zx-taskbox">
      <form
        className="zx-taskbox-card"
        onSubmit={(e) => { e.preventDefault(); start() }}
      >
        <label htmlFor="zx-first-task" className="zx-taskbox-label">
          What should your organization do first?
        </label>
        <textarea
          id="zx-first-task"
          ref={box}
          rows={3}
          value={task}
          maxLength={1200}
          placeholder={hint}
          onChange={(e) => setTask(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); start() }
          }}
        />
        <div className="zx-taskbox-foot">
          <span>Alex plans it, your team does it, you approve what matters.</span>
          <button type="submit" className="warm-button">
            Start <ArrowUpRight size={18} aria-hidden="true" />
          </button>
        </div>
      </form>
      <div className="zx-taskbox-chips" role="list" aria-label="Example first tasks">
        {TASKS.map((t) => (
          <button
            key={t.label}
            type="button"
            role="listitem"
            className="zx-taskbox-chip"
            onClick={() => { setTask(t.task); box.current?.focus() }}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  )
}
