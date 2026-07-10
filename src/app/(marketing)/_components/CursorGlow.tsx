'use client'

import { useEffect } from 'react'

/** Soft radial glow that follows the cursor across the marketing site. */
export function CursorGlow() {
  useEffect(() => {
    const el = document.getElementById('cursor-glow')
    if (!el) return
    const onMove = (e: MouseEvent) => {
      el.style.left = e.clientX + 'px'
      el.style.top = e.clientY + 'px'
    }
    document.addEventListener('mousemove', onMove)
    return () => document.removeEventListener('mousemove', onMove)
  }, [])

  return <div id="cursor-glow" aria-hidden="true" />
}
