import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // StrictMode double-mounts every component in dev, so each page visibly loaded
  // twice (every fetch fired 2x). The app's data effects don't rely on
  // double-invoke semantics, so turn it off for a saner dev experience.
  reactStrictMode: false,
  experimental: {
    optimizePackageImports: ['lucide-react'],
    // Résumé uploads on careers apply (kept as a safety net if any server action remains).
    serverActions: {
      bodySizeLimit: '11mb',
    },
  },
  images: {
    // Agent portraits carry a ?v= cache-buster so a re-rendered face actually reaches
    // people who already saw the old one. `search` is pinned to the exact value the
    // docs recommend — leaving it open would let anyone use the optimiser on arbitrary
    // query strings.
    localPatterns: [
      { pathname: '/agents/**', search: '?v=2' },
      { pathname: '/**', search: '' },
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.simpleicons.org',
      },
    ],
  },
}

export default nextConfig
