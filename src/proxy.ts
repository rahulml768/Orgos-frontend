import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Auth entry points that must stay reachable without a session.
const PUBLIC_PREFIXES = ['/login', '/signup']

// Public marketing site (root domain). These render for everyone; the home
// route additionally redirects logged-in visitors to their dashboard.
const MARKETING_PREFIXES = ['/product', '/pricing', '/ai-departments', '/marketplace-agents', '/demo', '/blog', '/p/', '/ai-team', '/docs', '/changelog', '/help']

// Exact public paths (home + crawler files).
const PUBLIC_EXACT = new Set(['/', '/robots.txt', '/sitemap.xml'])

function isPublic(pathname: string) {
  if (PUBLIC_EXACT.has(pathname)) return true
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
