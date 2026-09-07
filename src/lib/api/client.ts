import axios from 'axios'
import { clearAuthSession } from '@/lib/auth/session'

let kickingOut = false

function kickToLogin() {
  if (typeof window === 'undefined' || kickingOut) return
  if (window.location.pathname.startsWith('/login')) return
  kickingOut = true
  clearAuthSession()
  const next = window.location.pathname + window.location.search
  window.location.assign(`/login?next=${encodeURIComponent(next)}`)
}

export const createApiClient = (token?: string) => {
  const client = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })

  // A stale JWT still unlocks the UI (cached name, cookie) while every API returns 401.
  // Only kick out when we actually sent a token - login/signup 401s stay on the form.
  if (token) {
    client.interceptors.response.use(
      r => r,
      err => {
        if (err?.response?.status === 401) kickToLogin()
        return Promise.reject(err)
      },
    )
  }

  return client
}
