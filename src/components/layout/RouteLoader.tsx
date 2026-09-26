'use client'

import { useEffect, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { Loader2 } from 'lucide-react'

/**
 * The dashboard's spinner: route changes and page fetches inside the app.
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
  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] shadow-soft-lg">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--orgos-accent)]" aria-label="Loading" />
      </div>
    </div>
  )
}
