import Link from 'next/link'
import { MARKETING_ROUTES as R } from '@/lib/site'
import { SiteLogo } from './Logo'
import { USE_CASES_PAGE_LIVE } from './useCasesData'

// Minimal but complete. No Pricing link: plans are not set, and /pricing only redirects
// home - a footer link that goes nowhere is worse than none.
const groups = [
  {
    title: 'Product',
    links: [
      ['Overview', R.product],
      ...(USE_CASES_PAGE_LIVE ? [['Use cases', R.useCases]] : []),
      ['Departments', R.departments],
      ['Integrations', `${R.product}#integrations`],
      ['Our team', R.team],
      ['Marketplace', R.marketplace],
    ],
  },
  {
    title: 'Company',
    links: [
      ['Journal', R.blog],
      ['Careers', R.careers],
      ['What’s new', R.changelog],
      ['Help', R.help],
    ],
  },
  {
    title: 'Contact',
    links: [
      ['Book a demo', R.demo],
      ['agentra69@gmail.com', 'mailto:agentra69@gmail.com'],
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="warm-footer">
      <div className="warm-container">
        <div className="warm-footer-top">
          <div>
            <Link href="/" aria-label="Agentra home">
              <SiteLogo size={32} />
            </Link>
            <p>Your people and AI employees, working as one organization.</p>
          </div>
          {groups.map((group) => (
            <div className="warm-footer-group" key={group.title}>
              <h2>{group.title}</h2>
              {group.links.map(([label, href]) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="warm-footer-bottom">
          <span>© {new Date().getFullYear()} Agentra</span>
          <div>
            <Link href={R.privacy}>Privacy</Link>
            <Link href={R.terms}>Terms</Link>
            <Link href={R.dataDeletion}>Data deletion</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
