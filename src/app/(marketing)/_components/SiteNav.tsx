'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { MARKETING_ROUTES } from '@/lib/site'
import { SiteLogo } from './Logo'
import { USE_CASES_PAGE_LIVE } from './useCasesData'

const links = [
  { label: 'Product', href: MARKETING_ROUTES.product },
  ...(USE_CASES_PAGE_LIVE ? [{ label: 'Use cases', href: MARKETING_ROUTES.useCases }] : []),
  { label: 'Our team', href: MARKETING_ROUTES.team },
  { label: 'Departments', href: MARKETING_ROUTES.departments },
  { label: 'Marketplace', href: MARKETING_ROUTES.marketplace },
]

export function SiteNav() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [tucked, setTucked] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const pathname = usePathname()
  // The pill tightens and lifts a little once the page has moved, so it reads as floating
  // above the content rather than as a bar the content slides under. Reading down the page it
  // tucks away - a floating pill otherwise sits on top of whatever is being read (the website
  // preview's cards, a section heading) - and any scroll up brings it straight back.
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 24)
      if (y < 160) setTucked(false)
      else if (y > last + 6) setTucked(true)
      else if (y < last - 6) setTucked(false)
      last = y
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    const desktop = window.matchMedia('(min-width: 901px)')
    const resize = () => {
      if (desktop.matches) setOpen(false)
    }
    window.addEventListener('keydown', close)
    desktop.addEventListener('change', resize)
    return () => {
      window.removeEventListener('keydown', close)
      desktop.removeEventListener('change', resize)
    }
  }, [open])
  return (
    <header className="warm-nav" data-scrolled={scrolled || undefined} data-tucked={(tucked && !open) || undefined}>
      <a className="warm-skip" href="#site-content">
        Skip to content
      </a>
      <nav className="warm-nav-inner" aria-label="Main navigation">
        <Link
          href="/"
          aria-label="Agentra home"
          onClick={() => setOpen(false)}
        >
          <SiteLogo size={28} tagline={false} />
        </Link>
        <div className="warm-nav-links">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? 'page' : undefined}
            >
              {link.label}
            </Link>
          ))}
        </div>
        <div className="warm-nav-actions">
          <Link href={ROUTES.LOGIN}>Log in</Link>
          <Link href={ROUTES.SIGNUP} className="warm-button warm-button-small">
            Get started <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <button
          ref={toggle}
          className="warm-menu-toggle"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-site-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X size={23} /> : <Menu size={23} />}
        </button>
      </nav>
      <div id="mobile-site-menu" className="warm-mobile-menu" hidden={!open}>
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
            aria-current={pathname === link.href ? 'page' : undefined}
          >
            {link.label}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        ))}
        <Link href={ROUTES.LOGIN} onClick={() => setOpen(false)}>
          Log in
        </Link>
        <Link
          className="warm-button"
          href={ROUTES.SIGNUP}
          onClick={() => setOpen(false)}
        >
          Get started <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </header>
  )
}
