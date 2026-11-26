import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Auth entry points that must stay reachable without a session.
const PUBLIC_PREFIXES = ['/login', '/signup', '/sso-callback']

// Public marketing site (root domain). These render for everyone; the home
// route additionally redirects logged-in visitors to their dashboard.
const MARKETING_PREFIXES = ['/product', '/pricing', '/ai-departments', '/marketplace-agents', '/demo', '/blog', '/p/', '/ai-team', '/use-cases', '/docs', '/changelog', '/help', '/careers',
  // Legal pages are public by definition: a privacy policy behind a login is one
  // nobody deciding whether to trust us can read, and a platform reviewer checking
  // it before approving the app sees a sign-in screen.
  '/privacy', '/terms',
  // Where Meta sends someone who asked for their data to be deleted. Behind a login it
  // would ask a person who has just disconnected us to sign in to read that their data
  // is gone - and it would 404 for the reviewer checking we honour the request at all.
  '/data-deletion']

// Exact public paths (home + crawler files).
const PUBLIC_EXACT = new Set(['/', '/robots.txt', '/sitemap.xml', '/llms.txt', '/og'])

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
    // Sign-in, not the landing page. A protected URL is not discoverable - it is in no
    // sitemap and linked from nowhere public - so whoever opens one already knows the
    // product and has simply been signed out. Marketing would make them hunt for the
    // login button; this asks the one question they need to answer.
    //
    // Where they were going travels with them. The proactive digest mails a link to a
    // chat thread days after it was written, and losing that thread at the door is how a
    // founder decides the link does not work.
    const login = new URL('/login', request.url)
    login.searchParams.set('next', pathname + request.nextUrl.search)
    return NextResponse.redirect(login)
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
