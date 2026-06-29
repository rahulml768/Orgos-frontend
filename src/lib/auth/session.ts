import { useAuthStore } from '@/stores/auth.store'

const COOKIE_NAME = 'orgos_token'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7 // 7 days

export function setAuthSession(token: string) {
  useAuthStore.getState().setAccessToken(token)
  if (typeof document !== 'undefined') {
    document.cookie = `${COOKIE_NAME}=${encodeURIComponent(token)}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`
  }
}

export function clearAuthSession() {
  useAuthStore.getState().clearAuth()
  if (typeof document !== 'undefined') {
    document.cookie = `${COOKIE_NAME}=; path=/; max-age=0`
  }
}

export function getAccessToken(): string | null {
  return useAuthStore.getState().accessToken
}

export async function getAuthToken(): Promise<string | null> {
  return getAccessToken()
}
