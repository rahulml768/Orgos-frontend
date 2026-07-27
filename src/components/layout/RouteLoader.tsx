'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

// Module-level so any call site (button handlers, API-driven navigation) can kick
// the bar off immediately - before router.push() even resolves - instead of
// waiting for the URL to actually change.
let starter: (() => void) | null = null

/** Show the global top-loading bar right now. Call this right before an
 * async action that will end in a client-side navigation (e.g. creating a
 * chat session then router.push-ing to it), so the user gets feedback the
 * instant they click instead of a frozen button. */
export function beginRouteLoad() {
  starter?.()
}

// Fixed minimum time the finished (100%) bar stays visible before fading out -
// avoids a 1-frame flash on already-cached navigations, without needing a
// wall-clock timestamp (keeps start/finish free of impure Date.now() calls).
const HIDE_DELAY_MS = 250
const SAFETY_TIMEOUT_MS = 8000 // never let a stuck/failed nav leave the bar stuck

export default function RouteLoader() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [pct, setPct] = useState(0)
  const [visible, setVisible] = useState(false)
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const hideRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimers = () => {
    if (tickRef.current) clearInterval(tickRef.current)
    if (hideRef.current) clearTimeout(hideRef.current)
    if (safetyRef.current) clearTimeout(safetyRef.current)
  }

  const start = () => {
    clearTimers()
    setVisible(true)
    setPct(15)
    // Ease toward (never reach) ~90% while the real navigation is in flight.
    tickRef.current = setInterval(() => {
      setPct(p => (p < 90 ? p + (90 - p) * 0.15 : p))
    }, 180)
    safetyRef.current = setTimeout(finish, SAFETY_TIMEOUT_MS)
  }

  const finish = () => {
    clearTimers()
    setPct(100)
    hideRef.current = setTimeout(() => {
      setVisible(false)
      setPct(0)
    }, HIDE_DELAY_MS)
  }

  useEffect(() => {
    starter = start
    return () => { starter = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Catch internal link clicks as early as possible (capture phase) so the bar
  // appears the instant you click - not once Next.js has already started
  // resolving the route.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as HTMLElement)?.closest?.('a')
      if (!a || !(a instanceof HTMLAnchorElement)) return
      if (a.target === '_blank' || a.hasAttribute('download')) return
      if (a.origin !== window.location.origin) return
      if (a.pathname === window.location.pathname && a.search === window.location.search) return
      start()
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  // The route actually committed → wrap up the bar.
  useEffect(() => {
    if (visible) finish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams])

  useEffect(() => clearTimers, [])

  if (!visible) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[9999] h-[2.5px] bg-transparent">
      <div
        className="h-full bg-[#0D0D0D] transition-[width] duration-200 ease-out"
        style={{ width: `${pct}%`, boxShadow: '0 0 8px rgba(13,13,13,.45)' }}
      />
    </div>
  )
}
