'use client'

import { useEffect, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { createPortal } from 'react-dom'

/**
 * The dashboard's loading state: route changes and page fetches inside the app.
 *
 * Mounted by the dashboard layout, not the root. It used to sit in the root providers, so
 * it also covered the marketing site - an app-styled white card dropped over the hero on
 * every click, even for navigations that finished in a fifth of a second.
 */

/** A navigation that finishes inside this never shows the spinner. A flash on a fast click
 *  reads as the app stuttering, not as the app working. */
const SHOW_AFTER_MS = 300

let holds = 0
let notify: ((busy: boolean) => void) | null = null
let safety: ReturnType<typeof setTimeout> | null = null

function setBusy(next: boolean) {
  notify?.(next)
}

function bump(delta: number) {
  holds = Math.max(0, holds + delta)
  if (safety) clearTimeout(safety)
  if (holds > 0) {
    setBusy(true)
    safety = setTimeout(() => {
      holds = 0
      setBusy(false)
    }, 12000)
  } else {
    setBusy(false)
  }
}

/** Hold the spinner - routes, page fetches, anything that used to draw a bar. */
export function beginRouteLoad() {
  bump(1)
}

export function endRouteLoad() {
  bump(-1)
}

export default function RouteLoader() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null
    const onBusy = (busy: boolean) => {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      if (busy) timer = setTimeout(() => setVisible(true), SHOW_AFTER_MS)
      else setVisible(false)
    }
    notify = onBusy
    onBusy(holds > 0)
    return () => {
      if (timer) clearTimeout(timer)
      notify = null
      // Leaving the dashboard ends whatever it was waiting for. Without this a hold taken
      // on the click that left would still be counted when the dashboard mounts again.
      holds = 0
      if (safety) {
        clearTimeout(safety)
        safety = null
      }
    }
  }, [])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as HTMLElement)?.closest?.('a')
      if (!a || !(a instanceof HTMLAnchorElement)) return
      if (a.target === '_blank' || a.hasAttribute('download')) return
      if (a.origin !== window.location.origin) return
      if (a.pathname === window.location.pathname && a.search === window.location.search) return
      beginRouteLoad()
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  useEffect(() => {
    endRouteLoad()
  }, [pathname, searchParams])

  if (!visible) return null
  // A page-shaped skeleton over the content area, not a spinner over everything: the
  // sidebar and header stay put, and the wait reads as the next page arriving.
  const host = typeof document === 'undefined' ? null : document.querySelector('.dashboard-shell-main')
  const skeleton = (
    <div
      className="pointer-events-none absolute inset-0 z-[60] overflow-hidden bg-[var(--orgos-canvas)] px-4 pt-3 sm:px-6 lg:px-8"
      role="status"
      aria-label="Loading"
    >
      <div className="route-skel mb-3 h-[92px] rounded-2xl" />
      <div className="mb-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {[0, 1, 2, 3].map(i => <div key={i} className="route-skel h-[78px] rounded-xl" />)}
      </div>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {[0, 1].map(i => (
          <div key={i} className="rounded-xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-4">
            <div className="route-skel mb-4 h-3.5 w-32 rounded" />
            {[0, 1, 2, 3].map(r => (
              <div key={r} className="mb-3 flex items-center gap-3">
                <div className="route-skel h-8 w-8 shrink-0 rounded-full" />
                <div className="flex-1">
                  <div className="route-skel mb-1.5 h-3 w-3/4 rounded" />
                  <div className="route-skel h-2.5 w-1/2 rounded" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
  return host ? createPortal(skeleton, host) : null
}
