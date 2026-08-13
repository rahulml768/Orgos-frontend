import Link from 'next/link'
import { MARKETING_ROUTES } from '@/lib/site'
import { ROUTES } from '@/lib/constants'
import { SiteLogo } from './Logo'

const colLink: React.CSSProperties = {
  fontSize: 13,
  color: 'rgba(255,255,255,.32)',
  textAlign: 'left',
  transition: 'color .15s',
}
const colHead: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  color: 'rgba(255,255,255,.18)',
  textTransform: 'uppercase',
  letterSpacing: '.7px',
  margin: '0 0 14px',
}

export function SiteFooter() {
  return (
    <footer style={{ borderTop: '1px solid rgba(255,255,255,.07)', padding: '48px 40px', background: '#060606' }}>
      <div className="site-footer-grid" style={{ maxWidth: 1260, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr auto auto auto auto', gap: 60, alignItems: 'start' }}>
        <div>
          <div style={{ marginBottom: 14 }}>
            <SiteLogo size={28} />
          </div>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,.2)', lineHeight: 1.7, maxWidth: 220, margin: 0 }}>
            The AI operating system for modern companies.
          </p>
        </div>

        <div>
          <p style={colHead}>Product</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <Link href={MARKETING_ROUTES.product} style={colLink} className="site-nav-link">Features</Link>
            <Link href={MARKETING_ROUTES.departments} style={colLink} className="site-nav-link">Departments</Link>
            <Link href={MARKETING_ROUTES.marketplace} style={colLink} className="site-nav-link">Marketplace</Link>
          </div>
        </div>

        <div>
          <p style={colHead}>Company</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <Link href={MARKETING_ROUTES.product} style={colLink} className="site-nav-link">About</Link>
            <Link href={MARKETING_ROUTES.product} style={colLink} className="site-nav-link">Blog</Link>
            <Link href={MARKETING_ROUTES.careers} style={colLink} className="site-nav-link">Careers</Link>
            {/* A plain address, not a form. Someone deciding whether to trust a company
                with their inbox wants to see that a person is reachable - and the legal
                pages already promise this address, so the footer should not be the one
                place it is missing. */}
            <a href="mailto:info@zavorik.com" style={colLink} className="site-nav-link">Contact</a>
          </div>
        </div>

        <div>
          <p style={colHead}>Legal</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <Link href={MARKETING_ROUTES.privacy} style={colLink} className="site-nav-link">Privacy</Link>
            <Link href={MARKETING_ROUTES.terms} style={colLink} className="site-nav-link">Terms</Link>
            {/* Reachable from the site, not only from a link Meta hands out. A reviewer
                checking whether deletion is honoured looks for it here, and someone who
                wants their data gone should not have to disconnect the app to find out
                how to ask. */}
            <Link href={MARKETING_ROUTES.dataDeletion} style={colLink} className="site-nav-link">Data deletion</Link>
          </div>
        </div>

        <div>
          <Link
            href={ROUTES.SIGNUP}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '11px 20px', background: '#fff', color: '#060606', borderRadius: 9, fontSize: 13, fontWeight: 700 }}
          >
            Start free →
          </Link>
          <p style={{ fontSize: 11.5, color: 'rgba(255,255,255,.15)', margin: '10px 0 0' }}>No credit card required</p>
        </div>
      </div>

      <div style={{ maxWidth: 1260, margin: '28px auto 0', paddingTop: 22, borderTop: '1px solid rgba(255,255,255,.06)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,.13)' }}>© {new Date().getFullYear()} Zavorik AI Inc. All rights reserved.</span>
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,.13)' }}>Made with care for builders</span>
      </div>
    </footer>
  )
}
