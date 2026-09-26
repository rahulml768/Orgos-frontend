'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Plays the next slide's CSS entrance sequence whenever it scrolls back into view, and
 * every `every` ms while it stays visible. A play-once animation is over before most people look at it;
 * re-keying the wrapper restarts every animation inside without any animation code here.
 */
export function ReplayLoop({ slides, every = 11000 }: { slides: ReactNode[]; every?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [run, setRun] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timer: ReturnType<typeof setInterval> | undefined
    let leftView = false
    const io = new IntersectionObserver(([entry]) => {
      clearInterval(timer)
      if (entry.isIntersecting) {
        if (leftView) setRun((n) => n + 1)
        timer = setInterval(() => setRun((n) => n + 1), every)
      } else {
        leftView = true
      }
    }, { threshold: 0.4 })
    io.observe(el)
    return () => { io.disconnect(); clearInterval(timer) }
  }, [every])

  return <div ref={ref}><div key={run}>{slides[run % slides.length]}</div></div>
}
