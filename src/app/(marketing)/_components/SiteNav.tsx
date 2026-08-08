'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MARKETING_ROUTES } from '@/lib/site'
import { ROUTES } from '@/lib/constants'
import { SiteLogo } from './Logo'

const LINKS = [
  { label: 'Product', href: MARKETING_ROUTES.product },
  { label: 'Departments', href: MARKETING_ROUTES.departments },
  { label: 'The team', href: MARKETING_ROUTES.team },
  { label: 'Marketplace', href: MARKETING_ROUTES.marketplace },
]

const RESOURCES = [
  { label: 'Blog', href: MARKETING_ROUTES.blog },
  { label: 'Documentation', href: MARKETING_ROUTES.docs },
  { label: 'Changelog', href: MARKETING_ROUTES.changelog },
  { label: 'Help Center', href: MARKETING_ROUTES.help },
]

export function SiteNav() {
  const pathname = usePathname()
  const [resourcesOpen, setResourcesOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const resourcesRef = useRef<HTMLDivElement>(null)
  // Tapping a link is what closes the sheet. Watching the path in an effect instead would
  // make the same event drive state twice, and leaves the menu open on a tap that lands
  // on the page you are already on.
  const closeMenu = () => setMenuOpen(false)

  // A fixed overlay over a scrollable page scrolls the page behind it. Locking the body
  // while the sheet is open is what stops the menu drifting away under a thumb.
  useEffect(() => {
    if (!menuOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [menuOpen])

  // Close on an outside click or Escape. Both listeners are attached only while the
  // menu is open, so a closed nav costs nothing.
  useEffect(() => {
    if (!resourcesOpen) return
    const onPointerDown = (e: MouseEvent) => {
      if (resourcesRef.current && !resourcesRef.current.contains(e.target as Node)) {
        setResourcesOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setResourcesOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [resourcesOpen])

  const resourceActive = RESOURCES.some(r => pathname.startsWith(r.href))

  return (
    <nav
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        borderBottom: '1px solid rgba(255,255,255,.07)',
        background: 'rgba(6,6,6,.92)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
      }}
    >
      <div
        style={{
          maxWidth: 1260,
          margin: '0 auto',
          padding: '0 40px',
          height: 64,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Link href={MARKETING_ROUTES.home} aria-label="Zavorik AI home" style={{ marginRight: 40, flexShrink: 0 }}>
          <SiteLogo />
        </Link>

        <div className="site-nav-links" style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {LINKS.map(l => {
            const active = pathname === l.href
            return (
              <Link
                key={l.href}
                href={l.href}
                className="site-nav-link"
                style={{
                  padding: '7px 14px',
                  borderRadius: 7,
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  color: active ? '#fff' : 'rgba(255,255,255,.4)',
                  transition: 'color .15s',
                }}
              >
                {l.label}
              </Link>
            )
          })}

          <div ref={resourcesRef} style={{ position: 'relative' }}>
            <button
              type="button"
              className="site-nav-link"
              aria-expanded={resourcesOpen}
              aria-haspopup="true"
              onClick={() => setResourcesOpen(o => !o)}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '7px 14px', borderRadius: 7, fontSize: 13,
                fontWeight: resourceActive ? 700 : 500,
                color: resourceActive || resourcesOpen ? '#fff' : 'rgba(255,255,255,.4)',
                background: 'none', border: 'none', cursor: 'pointer',
                fontFamily: 'inherit', transition: 'color .15s',
              }}
            >
              Resources
              <svg width="9" height="9" viewBox="0 0 10 10" fill="none" aria-hidden="true"
                   style={{ transform: resourcesOpen ? 'rotate(180deg)' : 'none', transition: 'transform .18s' }}>
                <path d="M2 3.5L5 6.5l3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {resourcesOpen && (
              <div
                style={{
                  position: 'absolute', top: 'calc(100% + 8px)', left: 0, minWidth: 190,
                  background: 'rgba(10,10,12,.98)',
                  border: '1px solid rgba(255,255,255,.1)',
                  borderRadius: 12, padding: 6,
                  boxShadow: '0 20px 50px -20px rgba(0,0,0,.9)',
                  backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
                }}
              >
                {RESOURCES.map(r => {
                  const active = pathname.startsWith(r.href)
                  return (
                    <Link
                      key={r.href}
                      href={r.href}
                      className="site-nav-link"
                      onClick={() => setResourcesOpen(false)}
                      style={{
                        display: 'block', padding: '9px 12px', borderRadius: 8,
                        fontSize: 13, fontWeight: active ? 700 : 500,
                        color: active ? '#fff' : 'rgba(255,255,255,.45)',
                      }}
                    >
                      {r.label}
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto' }}>
          <Link
            href={ROUTES.LOGIN}
            className="site-nav-link site-nav-signin"
            style={{ padding: '8px 18px', fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,.4)', transition: 'color .15s' }}
          >
            Sign in
          </Link>
          <Link
            href={ROUTES.SIGNUP}
            style={{
              padding: '9px 22px',
              background: '#fff',
              color: '#060606',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            Get started free
          </Link>

          <button
            type="button"
            className="site-nav-toggle"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen(o => !o)}
          >
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              {menuOpen
                ? <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                : <path d="M2.5 5h13M2.5 9h13M2.5 13h13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="site-nav-sheet" id="site-menu">
          {LINKS.map(l => (
            <Link key={l.href} href={l.href} data-active={pathname === l.href}
                  onClick={closeMenu}>
              {l.label}
            </Link>
          ))}
          <p className="site-nav-sheet__head">Resources</p>
          {RESOURCES.map(r => (
            <Link key={r.href} href={r.href} data-active={pathname.startsWith(r.href)}
                  onClick={closeMenu}>
              {r.label}
            </Link>
          ))}
          {/* Sign in belongs here because it is hidden from the bar on small screens -
              dropping it from both would strand anyone who already has an account. */}
          <Link href={ROUTES.LOGIN} data-active={false} onClick={closeMenu}>Sign in</Link>
          <Link href={ROUTES.SIGNUP} className="site-nav-sheet__cta" onClick={closeMenu}>
            Get started free
          </Link>
        </div>
      )}
    </nav>
  )
}
