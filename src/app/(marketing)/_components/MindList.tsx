'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Image from 'next/image'
import { Check } from 'lucide-react'
import { avatarUrl } from './agentRoster'

// Each thing on a founder's mind, and the same thing once the team has had it. Examples.
const ITEMS = [
  { todo: "I haven't posted on LinkedIn in two weeks", done: 'Three LinkedIn posts drafted, waiting for your OK', by: 'quinn', name: 'Quinn' },
  { todo: 'Google cuts off our homepage title', done: 'A shorter homepage title, ready to publish', by: 'reese', name: 'Reese' },
  { todo: "Last month's leads never got a follow-up", done: 'Follow-ups written for every quiet lead', by: 'sales-casey', name: 'Casey' },
  { todo: 'Someone asked about us on Reddit. Nobody answered.', done: 'A Reddit reply drafted for you to post', by: 'riley', name: 'Riley' },
]
// One beat per hand-off, then a pause with everything done before it starts over.
const BEAT_MS = 1300
const HOLD_BEATS = 3

const beat = (i: number) => ({ '--i': i }) as CSSProperties

// The list in your head goes to Alex and comes back done, one thing at a time, on a loop.
export function MindList() {
  const root = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(false)
  const [step, setStep] = useState(0)

  // Runs only while the section is on screen.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Hands one thing over per beat; reduced motion shows everything done instead.
  useEffect(() => {
    if (!visible || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => setStep(s => (s + 1) % (ITEMS.length + HOLD_BEATS + 1)), BEAT_MS)
    return () => window.clearInterval(id)
  }, [visible])

  return (
    <section ref={root} className="zx-mind warm-container" aria-labelledby="zx-mind-title">
      <div className="zx-mind-copy">
        <span className="warm-eyebrow">OFF YOUR MIND</span>
        <h2 id="zx-mind-title">Everything you keep <em>meaning to do.</em></h2>
        <p>
          You carry the list, so it never gets shorter. Say it to Alex once - he hands each thing to the
          person who does it, and it comes back done. You only approve what goes out.
        </p>
      </div>
      <div className="zx-mind-board" data-nosnippet>
        <ol className="zx-mind-todo" aria-label="On your mind">
          {ITEMS.map((it, i) => (
            <li key={it.todo} style={beat(i)} data-done={i < step}>
              <span className="zx-mind-box" aria-hidden="true">{i < step && <Check size={11} strokeWidth={3} />}</span>{it.todo}
            </li>
          ))}
        </ol>
        <div className="zx-mind-hand" aria-hidden="true">
          <span key={Math.min(step, ITEMS.length)}><Image src={avatarUrl('alex')} alt="" width={26} height={26} /> Alex hands it out</span>
        </div>
        <ol className="zx-mind-done" aria-label="Done by your team">
          {ITEMS.map((it, i) => (
            <li key={it.done} style={beat(i)} data-on={i < step}>
              <span className="zx-mind-tick" aria-hidden="true"><Check size={13} strokeWidth={3} /></span>
              <span className="zx-mind-text">{it.done}</span>
              <Image className="zx-mind-face" src={avatarUrl(it.by)} alt={`by ${it.name}`} title={it.name} width={34} height={34} />
            </li>
          ))}
        </ol>
        <p className="zx-mind-note">Example.</p>
      </div>
    </section>
  )
}
