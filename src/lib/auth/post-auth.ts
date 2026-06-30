import { ROUTES } from '@/lib/constants'

export function authDestination(result: {
  has_workspace?: boolean
  pending_invite_token?: string | null
}): string {
  if (result.pending_invite_token) {
    return `/invite/${result.pending_invite_token}`
  }
  if (result.has_workspace) {
    return ROUTES.DASHBOARD
  }
  return ROUTES.ONBOARDING
}
