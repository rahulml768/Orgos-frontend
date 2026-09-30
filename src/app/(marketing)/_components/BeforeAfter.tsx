'use client'

import Image from 'next/image'
import { Fragment, useEffect, useRef, useState } from 'react'
import {
  ArrowRight, Check, Hash, MessageSquare, Repeat, Search, Sheet, UserRound,
  type LucideIcon,
} from 'lucide-react'
import { avatarUrl } from './agentRoster'

/**
 * The founder's job, before and after. The benefit is not "more AI agents" - it is that the
 * founder stops coordinating the work: today they are the relay between every tool and
 * person; with Zavorik they give one instruction and make one decision.
 */
type Hop = { icon?: LucideIcon; label: string; you?: boolean }

const BEFORE: Hop[] = [
  { label: 'You', you: true },
  { icon: MessageSquare, label: 'ChatGPT' },
  { icon: Search, label: 'SEO tool' },
  { icon: UserRound, label: 'Freelancer' },
  { icon: Sheet, label: 'Spreadsheet' },
  { icon: Hash, label: 'Slack' },
  { icon: Repeat, label: 'Follow-up' },
]

const TEAM = ['taylor', 'blake', 'reese', 'sales-dana']

export function BeforeAfter() {
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)

  // Plays once, when the section first comes into view. Without the observer (reduced
  // motion) CSS shows the finished state.
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setSeen(true); io.disconnect() }
    }, { threshold: 0.3 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={ref} className={`zx-ba${seen ? ' is-in' : ''}`}>
      <div className="zx-ba-card is-before">
        <div className="zx-ba-top">
          <span className="zx-ba-tag">Before Zavorik</span>
          <strong>You are the glue.</strong>
        </div>
        <ol className="zx-ba-flow">
          {BEFORE.map(({ icon: Icon, label, you }, i) => (
            <Fragment key={label}>
              {i > 0 && <li aria-hidden="true" className="zx-ba-arrow" style={{ ['--i' as string]: i }}><ArrowRight size={14} /></li>}
              <li className={`zx-ba-node${you ? ' is-you' : ''}`} style={{ ['--i' as string]: i }}>
                <span className="zx-ba-ico">{Icon ? <Icon size={16} aria-hidden="true" /> : 'You'}</span>
                {!you && <span>{label}</span>}
              </li>
            </Fragment>
          ))}
        </ol>
        <p className="zx-ba-cost">6 handoffs. Every copy-paste, reminder and chase is yours.</p>
      </div>

      <div className="zx-ba-card is-after">
        <div className="zx-ba-top">
          <span className="zx-ba-tag">With Zavorik</span>
          <strong>You give the instruction. You make the call.</strong>
        </div>
        <div className="zx-ba-track">
        <ol className="zx-ba-flow">
          <li className="zx-ba-node is-you"><span className="zx-ba-ico">You</span></li>
          <li aria-hidden="true" className="zx-ba-arrow"><ArrowRight size={14} /></li>
          <li className="zx-ba-node">
            <Image className="zx-ba-face" src={avatarUrl('alex')} alt="" width={34} height={34} />
            <span>Alex</span>
          </li>
          <li aria-hidden="true" className="zx-ba-arrow"><ArrowRight size={14} /></li>
          <li className="zx-ba-node is-team">
            <span className="zx-ba-faces">
              {TEAM.map((s) => <Image key={s} src={avatarUrl(s)} alt="" width={30} height={30} />)}
            </span>
            <span>Your organization executes</span>
          </li>
          <li aria-hidden="true" className="zx-ba-arrow"><ArrowRight size={14} /></li>
          <li className="zx-ba-node is-ok">
            <span className="zx-ba-ico"><Check size={16} aria-hidden="true" /></span>
            <span>Your approval</span>
          </li>
        </ol>
        <i className="zx-ba-pulse" aria-hidden="true" />
        </div>
        <p className="zx-ba-cost">One instruction in, one decision out. The coordinating is gone.</p>
      </div>
    </div>
  )
}
