'use client'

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
  { label: 'Pricing', href: MARKETING_ROUTES.pricing },
]

export function SiteNav() {
  const pathname = usePathname()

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
        <Link href={MARKETING_ROUTES.home} aria-label="OrgOS home" style={{ marginRight: 40, flexShrink: 0 }}>
          <SiteLogo />
        </Link>

        <div className="site-nav-links" style={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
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
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link
            href={ROUTES.LOGIN}
            className="site-nav-link"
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
        </div>
      </div>
    </nav>
  )
}
