import type { DepartmentEmployeeRow, DepartmentOverview } from '@/lib/api/departments.api'

/**
 * Who a teammate briefs when they cannot brief Alex: their department's director, the one
 * employee whose job is handing work to the right specialist on the team. A department
 * without one falls back to whoever sits at the top of it, then to anyone at all.
 */
export function teamLead(dept: DepartmentOverview | null | undefined): DepartmentEmployeeRow | null {
  const active = (dept?.employees ?? []).filter(e => e.is_active)
  return active.find(e => e.node_type === 'director')
    ?? active.find(e => !e.parent_id && e.node_type === 'manager')
    ?? active[0]
    ?? null
}

export function roleLabel(role?: string | null): string {
  return (role || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}
