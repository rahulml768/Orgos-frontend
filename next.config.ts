import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // StrictMode double-mounts every component in dev, so each page visibly loaded
  // twice (every fetch fired 2x). The app's data effects don't rely on
  // double-invoke semantics, so turn it off for a saner dev experience.
  reactStrictMode: false,
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.simpleicons.org',
      },
    ],
  },
}

export default nextConfig
