'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Image from 'next/image'
import { Check } from 'lucide-react'
import { avatarUrl } from './agentRoster'

// What a founder keeps meaning to do - and the same things once the team has had them. Examples.
const ON_YOUR_MIND = [
  "I haven't posted on LinkedIn in two weeks",
  'Google cuts off our homepage title',
  "Last month's leads never got a follow-up",
  'Someone asked about us on Reddit. Nobody answered.',
]
const DONE = [
  { text: 'Three LinkedIn posts drafted, waiting for your OK', by: 'quinn', name: 'Quinn' },
  { text: 'A shorter homepage title, ready to publish', by: 'reese', name: 'Reese' },
  { text: 'Follow-ups written for every quiet lead', by: 'sales-casey', name: 'Casey' },
  { text: 'A Reddit reply drafted for you to post', by: 'riley', name: 'Riley' },
]

const beat = (i: number) => ({ '--i': i }) as CSSProperties

// The list in your head goes to Alex and comes back done, each line with who did it.
export function MindList() {
  const root = useRef<HTMLElement>(null)
  const [seen, setSeen] = useState(false)

  // Plays once, when the section scrolls into view.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.3 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section ref={root} className={`zx-mind warm-container${seen ? ' is-in' : ''}`} aria-labelledby="zx-mind-title">
      <div className="zx-mind-copy">
        <span className="warm-eyebrow">OFF YOUR MIND</span>
        <h2 id="zx-mind-title">Everything you keep <em>meaning to do.</em></h2>
        <p>
          You carry the list, so it never gets shorter. Say it to Alex once - he hands each thing to the
          person who does it, and it comes back done. You only approve what goes out.
        </p>
      </div>
      <div className="zx-mind-board">
        <ol className="zx-mind-todo" aria-label="On your mind">
          {ON_YOUR_MIND.map((t, i) => (
            <li key={t} style={beat(i)}><span className="zx-mind-box" aria-hidden="true" />{t}</li>
          ))}
        </ol>
        <div className="zx-mind-hand" aria-hidden="true">
          <span><Image src={avatarUrl('alex')} alt="" width={26} height={26} /> Alex hands it out</span>
        </div>
        <ol className="zx-mind-done" aria-label="Done by your team">
          {DONE.map((d, i) => (
            <li key={d.text} style={beat(i)}>
              <span className="zx-mind-tick" aria-hidden="true"><Check size={13} strokeWidth={3} /></span>
              <span className="zx-mind-text">{d.text}</span>
              <Image className="zx-mind-face" src={avatarUrl(d.by)} alt={`by ${d.name}`} title={d.name} width={34} height={34} />
            </li>
          ))}
        </ol>
        <p className="zx-mind-note">Example.</p>
      </div>
    </section>
  )
}
