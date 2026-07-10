'use client'

import { useEffect } from 'react'

/**
 * Wires up the shared marketing scroll animations so every page behaves
 * identically: `.reveal`/`.reveal-scale` fade-in on scroll, and `.counter`
 * elements that count up to `data-target` (with optional `data-suffix`).
 */
export function useMarketingAnim() {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // Scroll reveal
    const revealEls = Array.from(document.querySelectorAll<HTMLElement>('.reveal, .reveal-scale'))
    if (prefersReduced) {
      revealEls.forEach(el => el.classList.add('in'))
    } else if (revealEls.length) {
      const obs = new IntersectionObserver(
        entries => {
          entries.forEach(e => {
            if (e.isIntersecting) {
              e.target.classList.add('in')
              obs.unobserve(e.target)
            }
          })
        },
        { threshold: 0.12 },
      )
      revealEls.forEach(el => { if (!el.classList.contains('in')) obs.observe(el) })
    }

    // Count-up numbers
    const counters = Array.from(document.querySelectorAll<HTMLElement>('.counter:not(.counted)'))
    const counterObservers: IntersectionObserver[] = []
    counters.forEach(el => {
      const run = () => {
        el.classList.add('counted')
        const target = parseFloat(el.dataset.target || '0')
        const suffix = el.dataset.suffix || ''
        const isFloat = target % 1 !== 0
        if (prefersReduced) {
          el.textContent = (isFloat ? target.toFixed(1) : Math.floor(target).toLocaleString()) + suffix
          return
        }
        const duration = 1400
        const start = performance.now()
        const animate = (now: number) => {
          const p = Math.min((now - start) / duration, 1)
          const ease = 1 - Math.pow(1 - p, 3)
          const val = target * ease
          el.textContent = (isFloat ? val.toFixed(1) : Math.floor(val).toLocaleString()) + suffix
          if (p < 1) requestAnimationFrame(animate)
        }
        requestAnimationFrame(animate)
      }
      if (prefersReduced) { run(); return }
      const obs = new IntersectionObserver(
        entries => {
          entries.forEach(e => {
            if (!e.isIntersecting) return
            obs.unobserve(el)
            run()
          })
        },
        { threshold: 0.4 },
      )
      obs.observe(el)
      counterObservers.push(obs)
    })

    return () => counterObservers.forEach(o => o.disconnect())
  }, [])
}
