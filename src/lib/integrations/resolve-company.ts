import { authApi } from '@/lib/api/auth.api'
import { useAuthStore } from '@/stores/auth.store'

export async function resolveCompanyId(token: string): Promise<string> {
  const { activeWorkspace } = useAuthStore.getState()
  if (activeWorkspace?.id) return activeWorkspace.id

  const me = await authApi.me(token)
  const ws = me.active_workspace
  if (ws?.companies?.id) {
    useAuthStore.getState().setActiveWorkspace({
      created_at: new Date().toISOString(),
      ...ws.companies,
    })
    return ws.companies.id
  }
  if (ws?.active_company_id) {
    useAuthStore.getState().setActiveWorkspace({
      id: ws.active_company_id,
      name: 'Workspace',
      onboarding_completed: true,
      created_at: new Date().toISOString(),
    })
    return ws.active_company_id
  }

  throw new Error('Workspace not ready — refresh the page')
}
