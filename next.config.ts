import type { NextConfig } from 'next'
import { AVATAR_VERSION } from './src/lib/avatarVersion'

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: '/pricing', destination: '/', permanent: false }]
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ]
  },

  reactStrictMode: false,
  
  devIndicators: false,
  experimental: {
    optimizePackageImports: ['lucide-react'],
    // Résumé uploads on careers apply (kept as a safety net if any server action remains).
    serverActions: {
      bodySizeLimit: '11mb',
    },
  },
  images: {
  
    localPatterns: [
      { pathname: '/agents/**', search: `?v=${AVATAR_VERSION}` },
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
