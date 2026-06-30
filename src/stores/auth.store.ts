import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Company, User } from '@/types'
import type { WorkspaceAccess } from '@/lib/api/invitations.api'

interface AuthStore {
  accessToken: string | null
  userProfile: User | null
  activeWorkspace: Company | null
  workspaceAccess: WorkspaceAccess | null
  setAccessToken: (token: string | null) => void
  setUserProfile: (profile: User | null) => void
  setActiveWorkspace: (company: Company | null) => void
  setWorkspaceAccess: (access: WorkspaceAccess | null) => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      accessToken: null,
      userProfile: null,
      activeWorkspace: null,
      workspaceAccess: null,
      setAccessToken: (token) => set({ accessToken: token }),
      setUserProfile: (profile) => set({ userProfile: profile }),
      setActiveWorkspace: (company) => set({ activeWorkspace: company }),
      setWorkspaceAccess: (access) => set({ workspaceAccess: access }),
      clearAuth: () => set({
        accessToken: null,
        userProfile: null,
        activeWorkspace: null,
        workspaceAccess: null,
      }),
    }),
    {
      name: 'orgos-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        userProfile: state.userProfile,
        activeWorkspace: state.activeWorkspace,
        workspaceAccess: state.workspaceAccess,
      }),
    },
  ),
)
