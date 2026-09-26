import Link from 'next/link'
import { MARKETING_ROUTES as R } from '@/lib/site'
import { SiteLogo } from './Logo'

const groups = [
  {
    title: 'Explore',
    links: [
      ['Product', R.product],
      ['Our team', R.team],
      ['Departments', R.departments],
      ['Marketplace', R.marketplace],
    ],
  },
  {
    title: 'Resources',
    links: [
      ['Journal', R.blog],
      ['Documentation', R.docs],
      ['What’s new', R.changelog],
      ['Help', R.help],
    ],
  },
  {
    title: 'Say hello',
    links: [
      ['Book a demo', R.demo],
      ['Careers', R.careers],
      ['info@zavorik.com', 'mailto:info@zavorik.com'],
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="warm-footer">
      <div className="warm-container">
        <div className="warm-footer-top">
          <div>
            <Link href="/" aria-label="Zavorik home">
              <SiteLogo size={32} />
            </Link>
            <p>
              A little less busy.
              <br />A lot more possible.
            </p>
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
          <span>© {new Date().getFullYear()} Zavorik</span>
          <div>
            <Link href={R.privacy}>Privacy</Link>
            <Link href={R.terms}>Terms</Link>
            <Link href={R.dataDeletion}>Data deletion</Link>
          </div>
          <span>Made for working together.</span>
        </div>
      </div>
    </footer>
  )
}
