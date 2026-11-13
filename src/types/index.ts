export interface ApiResponse<T = unknown> {
  success: boolean
  message: string
  data: T
}

export interface User {
  id: string
  email: string
  first_name: string
  last_name: string
  phone_number?: string
  avatar_url?: string | null
  is_email_verified: boolean
}

export interface Company {
  id: string
  name: string
  website?: string
  industry?: string
  description?: string
  company_size?: string
  knowledge?: string
  /** The company's own logo (a small image data URL); the sidebar shows it instead of Agentra's. */
  logo_url?: string | null
  onboarding_completed: boolean
  created_at: string
}

export interface Department {
  id: string
  company_id: string
  name: string
  status: 'active' | 'inactive'
  employee_count?: number
  installed_at: string
}

export interface DepartmentEmployee {
  id: string
  department_id: string
  name: string
  role: string
  system_prompt?: string
  is_active: boolean
  /** Portrait slug assigned by the backend (app/data/agent_avatars.py). */
  avatar?: string
}

/** One installable part of a department that comes in parts (Marketing). */
export interface TemplateModule {
  key: string
  label: string
  about: string
  /** Core: always installed, cannot be switched off. */
  always: boolean
  people: { name: string; role: string; avatar?: string }[]
  /** Only on a department that is already installed. */
  installed?: boolean
}

export interface DepartmentTemplate {
  id: string
  name: string
  description: string
  icon: string
  display_order: number
  department_template_employees: DepartmentEmployee[]
  department_template_integrations: TemplateIntegration[]
  /** Present on a department that comes in parts: the owner picks which to install. */
  modules?: TemplateModule[]
  /** Roles that arrive on install - fewer than the template lists for a department that comes in parts. */
  install_roles?: string[]
}

export interface TemplateIntegration {
  id: string
  provider: string
  is_required: boolean
}

export interface Approval {
  id: string
  title: string
  type: string
  status: 'pending' | 'approved' | 'rejected'
  approval_stage?: 'department_authority' | 'ceo'
  department_id?: string
  department_name?: string
  created_by?: string
  created_at: string
  reviewed_by_user_id?: string | null
  reviewer_name?: string | null
  reviewed_at?: string | null
  feedback?: string | null
  payload?: Record<string, unknown>
}

export interface TaskOutput {
  deliverable?: string
  agent?: string
  role?: string
  note?: string
  delegations?: Array<{
    name?: string
    to?: string
    subtask?: string
    output?: string
    assets?: Array<{ asset_id: string; platform?: string; prompt?: string; url?: string }>
    social_posts?: Array<{ platform?: string; copy?: string; caption?: string; asset_id?: string }>
    delegations?: TaskOutput['delegations']
  }>
  assets?: Array<{ asset_id: string; platform?: string; prompt?: string; url?: string }>
  files?: Array<{ report_id: string; name: string; url: string; format?: string }>
  social_posts?: Array<{ platform?: string; copy?: string; caption?: string; asset_id?: string }>
  community_inbox?: {
    safe?: Array<{
      platform?: string
      comment?: string
      reply?: string
      reason?: string
      posted?: boolean
      on_file?: boolean
      needs_human_check?: boolean
    }>
    escalate?: Array<{
      platform?: string
      comment?: string
      reply?: string
      reason?: string
      posted?: boolean
      on_file?: boolean
      needs_human_check?: boolean
    }>
    ignore?: Array<{
      platform?: string
      comment?: string
      reply?: string
      reason?: string
      posted?: boolean
      on_file?: boolean
      needs_human_check?: boolean
    }>
    not_connected?: string[]
  }
  best_times?: {
    timezone?: string
    card_only?: boolean
    platforms?: Array<{
      platform?: string
      basis?: string
      why?: string
      slots?: Array<{ weekday?: string; hour?: number; label?: string }>
      plan?: Array<{ weekday?: string; hour?: number; label?: string }>
    }>
  }
  evergreen?: {
    recycle_after_days?: number
    empty?: boolean
    post_count?: number
    why?: string
    categories?: Array<{
      name?: string
      count?: number
      recycle?: number
      first_post?: number
      too_soon?: number
      posts?: Array<{
        category?: string
        platform?: string
        copy?: string
        source?: string
        kind?: string
        next_at?: string
        needs_visual?: boolean
      }>
    }>
  }
}

export interface Task {
  id: string
  title: string
  status: 'pending' | 'in_progress' | 'done' | 'cancelled'
  description?: string
  assigned_to?: string
  department_name?: string
  department_id?: string
  output?: TaskOutput | null
  created_at: string
  due_date?: string | null
  is_overdue?: boolean
  display_status?: 'pending' | 'in_progress' | 'completed' | 'overdue' | 'cancelled'
  // Set when this task is a "human_task" workflow step waiting on a real teammate.
  workflow_run_id?: string | null
  estimated_minutes?: number | null
  used_ai_assistance?: boolean
}

export interface DashboardStats {
  active_departments: number
  ai_employees: number
  pending_approvals: number
  tasks_in_progress: number
}

export interface DashboardData {
  stats: DashboardStats
  departments: Department[]
  pending_approvals: Approval[]
  recent_tasks: Task[]
}

export interface ActiveWorkspace {
  active_company_id: string
  companies: Company
}
