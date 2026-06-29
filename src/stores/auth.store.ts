import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Company, User } from '@/types'

interface AuthStore {
  accessToken: string | null
  userProfile: User | null
  activeWorkspace: Company | null
  setAccessToken: (token: string | null) => void
  setUserProfile: (profile: User | null) => void
  setActiveWorkspace: (company: Company | null) => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      accessToken: null,
      userProfile: null,
      activeWorkspace: null,
      setAccessToken: (token) => set({ accessToken: token }),
      setUserProfile: (profile) => set({ userProfile: profile }),
      setActiveWorkspace: (company) => set({ activeWorkspace: company }),
      clearAuth: () => set({ accessToken: null, userProfile: null, activeWorkspace: null }),
    }),
    {
      name: 'orgos-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        userProfile: state.userProfile,
        activeWorkspace: state.activeWorkspace,
      }),
    },
  ),
)
