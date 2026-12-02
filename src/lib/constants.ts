export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  ONBOARDING: '/onboarding',
  DASHBOARD: '/dashboard',
  ALEX: '/alex',
  DEPARTMENTS: '/departments',
  APPROVALS: '/approvals',
  TASKS: '/tasks',
  WORK: '/work',
  DOCUMENTS: '/documents',
  PLAYBOOK: '/playbook',
  KNOWLEDGE: '/knowledge',
  INTEGRATIONS: '/integrations',
  SETTINGS: '/settings',
  TEAM: '/team',
  MEMBERS: '/members',
  ACTIVITY: '/activity',
  CHAT: '/chat',
  WORKFLOW_EDITOR: '/workflows/editor',
  ORCHESTRATOR: '/orchestrator',
  PLANNER: '/planner',
  ROUTINES: '/routines',
  DISCUSSIONS: '/discussions',
  AGENT_CHAT: '/agent-chat',
  AI_MODELS: '/ai-models',
  METRICS: '/metrics',
  HIRING: '/hiring',
  MARKETPLACE: '/marketplace',
} as const

export const QUERY_KEYS = {
  DASHBOARD: ['dashboard'],
  DEPARTMENTS: ['departments'],
  APPROVALS: ['approvals'],
  TASKS: ['tasks'],
  WORK: ['work'],
  INTEGRATIONS: ['integrations'],
  TEMPLATES: ['department-templates'],
} as const

export const TASK_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  DONE: 'done',
  CANCELLED: 'cancelled',
} as const

export const APPROVAL_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
} as const
