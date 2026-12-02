import type { WorkspaceAccess } from '@/lib/api/invitations.api'

export function can(access: WorkspaceAccess | null | undefined, slug: string): boolean {
  if (!access) return true
  if (access.is_full_access) return true
  return (access.permissions ?? []).includes(slug)
}


export function isDepartmentScoped(access: WorkspaceAccess | null | undefined): boolean {
  return Boolean(access && !access.is_full_access)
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
  // Alex's inbox is Alex talking to you, so it rides on the same permission as talking
  // back to him - anyone who can't chat with him has nothing to read here.
  alex: 'chat.alex',
  departments: 'departments.view',
  tasks: null,
  work: null,
  documents: null,
  approvals: 'approvals.review_department',
  integrations: 'integrations.manage',
  settings: 'settings.company',
  team: 'team.invite',
  members: 'team.invite',
  // The whole-workspace timeline: shown to anyone not scoped to a single department.
  activity: null,
  orchestrator: 'workflows.manage',
  workflows: 'workflows.manage',
  planner: 'workflows.manage',
  // Anyone who can see the workspace can see its routines; starting one is checked on the server.
  routines: null,
  discussions: 'discussions.view',
  agentChat: 'chat.employees',
  alexChat: 'chat.alex',
  aiModels: 'workflows.manage',
  metrics: null,
  // Hiring borrowed 'team.invite' before it had permissions of its own. Anyone who could
  // invite a teammate could read every applicant's résumé, and anyone who could not was
  // shut out of a board they were expected to work.
  hiring: 'hiring.view',
}

/** Hiring is split by consequence, not seniority - see migration 077. */
export const HIRING = {
  view: 'hiring.view',
  interview: 'hiring.interview',
  manage: 'hiring.manage',
  publish: 'hiring.publish',
  deploy: 'hiring.deploy',
  audit: 'hiring.audit',
  erase: 'hiring.data.erase',
} as const
