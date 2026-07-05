'use client'

import { Suspense, useEffect } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '@/lib/queryClient'
import { useAuthStore } from '@/stores/auth.store'
import RouteLoader from '@/components/layout/RouteLoader'

function AuthCookieSync() {
  useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (token && !document.cookie.includes('orgos_token=')) {
      document.cookie = `orgos_token=${encodeURIComponent(token)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`
    }
  }, [])
  return null
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={null}>
        <RouteLoader />
      </Suspense>
      <AuthCookieSync />
      {children}
    </QueryClientProvider>
  )
}
