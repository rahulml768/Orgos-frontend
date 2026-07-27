import type { WorkspaceAccess } from '@/lib/api/invitations.api'

export function can(access: WorkspaceAccess | null | undefined, slug: string): boolean {
  if (!access) return true
  if (access.is_full_access) return true
  return (access.permissions ?? []).includes(slug)
}

export function isDepartmentAuthority(access: WorkspaceAccess | null | undefined): boolean {
  return Boolean(access?.is_department_authority && !access?.is_full_access)
}

export function canAccessAlex(access: WorkspaceAccess | null | undefined): boolean {
  return can(access, 'chat.alex')
}

/** Company-wide token/cost metrics - owners/admins only (not department managers). */
export function canAccessMetrics(access: WorkspaceAccess | null | undefined): boolean {
  if (!access) return true
  return Boolean(access.is_full_access)
}

export const NAV_PERMISSIONS: Record<string, string | null> = {
  dashboard: 'dashboard.view',
  departments: 'departments.view',
  tasks: null,
  work: null,
  documents: null,
  approvals: 'approvals.review_department',
  integrations: 'integrations.manage',
  settings: 'settings.company',
  team: 'team.invite',
  orchestrator: 'workflows.manage',
  workflows: 'workflows.manage',
  planner: 'workflows.manage',
  discussions: 'discussions.view',
  agentChat: 'chat.employees',
  alexChat: 'chat.alex',
  aiModels: 'workflows.manage',
  metrics: null,
  hiring: 'team.invite',
}
