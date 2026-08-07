import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Auth entry points that must stay reachable without a session.
const PUBLIC_PREFIXES = ['/login', '/signup']

// Public marketing site (root domain). These render for everyone; the home
// route additionally redirects logged-in visitors to their dashboard.
const MARKETING_PREFIXES = ['/product', '/pricing', '/ai-departments', '/marketplace-agents', '/demo', '/blog', '/p/', '/ai-team', '/docs', '/changelog', '/help', '/careers',
  // Legal pages are public by definition: a privacy policy behind a login is one
  // nobody deciding whether to trust us can read, and a platform reviewer checking
  // it before approving the app sees a sign-in screen.
  '/privacy', '/terms']

// Exact public paths (home + crawler files).
const PUBLIC_EXACT = new Set(['/', '/robots.txt', '/sitemap.xml', '/og'])

// Generated metadata images. Next serves these with a build hash appended
// (/opengraph-image-pwu6ef?<hash>), so this has to be a plain prefix match - an exact
// path never matches the real URL. They carry no extension either, so the matcher below
// does not skip them. Left gated, every shared link previews as a redirect to /login.
const PUBLIC_IMAGE_PREFIXES = ['/opengraph-image', '/twitter-image', '/icon', '/apple-icon']

function isPublic(pathname: string) {
  if (PUBLIC_EXACT.has(pathname)) return true
  if (PUBLIC_IMAGE_PREFIXES.some(p => pathname.startsWith(p))) return true
  return [...PUBLIC_PREFIXES, ...MARKETING_PREFIXES].some(
    p => pathname === p || pathname.startsWith(`${p}/`),
  )
}

export default function proxy(request: NextRequest) {
  const token = request.cookies.get('orgos_token')?.value
  const { pathname } = request.nextUrl

  if (!token && !isPublic(pathname)) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (token && (pathname === '/login' || pathname === '/signup')) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
