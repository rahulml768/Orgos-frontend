import { companyApi } from '@/lib/api/company.api'
import { departmentsApi } from '@/lib/api/departments.api'
import { onboardingApi, type CreateCompanyPayload } from '@/lib/api/onboarding.api'
import type { DepartmentTemplate } from '@/types'

/** Resume from saved work, including an OAuth return or a refresh after installing teams. */
export async function restoreSetup(token: string, companyId: string) {
  const [profile, templates, departments] = await Promise.all([
    companyApi.getProfile(token),
    onboardingApi.getTemplates(token),
    departmentsApi.list(token),
  ])
  if (profile.id !== companyId) {
    throw new Error('Your active workspace changed. Reload to continue its setup.')
  }
  const installedNames = new Set(departments.map(d => d.name.trim().toLowerCase()))
  const installedIds = templates
    .filter(t => installedNames.has(t.name.trim().toLowerCase()))
    .map(t => t.id)
  // Teams installed means the founder was on the last step (connect Google, then launch).
  return { profile, templates, installedIds, step: installedIds.length > 0 ? 4 : 2 }
}

/** Going Back changes the saved workspace; it must never create another company. */
export async function saveSetupProfile(token: string, companyId: string | null, payload: CreateCompanyPayload) {
  return companyId
    ? companyApi.updateProfile(token, payload)
    : onboardingApi.createCompany(token, payload)
}

export async function installSetupDepartments(
  token: string, ids: string[], templates: DepartmentTemplate[], marketingModules?: string[],
) {
  const installed = await onboardingApi.installDepartments(token, ids, marketingModules)
  const installedNames = new Set(installed.map(d => d.name.trim().toLowerCase()))
  const missing = templates.filter(t => ids.includes(t.id) && !installedNames.has(t.name.trim().toLowerCase()))
  if (missing.length > 0 || installed.length === 0) {
    throw new Error('Some teams could not be installed. Your saved teams are kept; retry to finish setup.')
  }
  return installed
}

export async function finishSetup(token: string) {
  const company = await onboardingApi.complete(token)
  if (!company?.id || company.onboarding_completed !== true) {
    throw new Error('Setup was not completed. Please retry.')
  }
  return company
}
