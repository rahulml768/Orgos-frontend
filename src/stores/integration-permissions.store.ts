import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  CONNECTOR_CATALOG,
  EXTERNAL_TOOLS,
  type ActionPermission,
} from '@/lib/integrations/catalog'

function buildDefaults(): Record<string, Record<string, ActionPermission>> {
  const map: Record<string, Record<string, ActionPermission>> = {}
  for (const c of [...CONNECTOR_CATALOG, ...EXTERNAL_TOOLS]) {
    map[c.id] = {}
    for (const a of c.actions) {
      map[c.id][a.id] = a.defaultPermission
    }
  }
  return map
}

interface IntegrationPermissionsStore {
  permissions: Record<string, Record<string, ActionPermission>>
  getPermission: (toolId: string, actionId: string, fallback?: ActionPermission) => ActionPermission
  setPermission: (toolId: string, actionId: string, permission: ActionPermission) => void
  hydrateFromBackend: (toolId: string, backendPermissions: Record<string, ActionPermission>) => void
  resetTool: (toolId: string) => void
}

export const useIntegrationPermissionsStore = create<IntegrationPermissionsStore>()(
  persist(
    (set, get) => ({
      permissions: buildDefaults(),

      getPermission: (toolId, actionId, fallback = 'ask') => {
        return get().permissions[toolId]?.[actionId] ?? fallback
      },

      setPermission: (toolId, actionId, permission) => {
        set(state => ({
          permissions: {
            ...state.permissions,
            [toolId]: {
              ...state.permissions[toolId],
              [actionId]: permission,
            },
          },
        }))
      },

      hydrateFromBackend: (toolId, backendPermissions) => {
        if (!backendPermissions || Object.keys(backendPermissions).length === 0) return
        set(state => ({
          permissions: {
            ...state.permissions,
            [toolId]: {
              ...state.permissions[toolId],
              ...backendPermissions,
            },
          },
        }))
      },

      resetTool: (toolId) => {
        const connector = [...CONNECTOR_CATALOG, ...EXTERNAL_TOOLS].find(c => c.id === toolId)
        if (!connector) return
        set(state => ({
          permissions: {
            ...state.permissions,
            [toolId]: Object.fromEntries(
              connector.actions.map(a => [a.id, a.defaultPermission]),
            ),
          },
        }))
      },
    }),
    { name: 'orgos-integration-permissions' },
  ),
)
