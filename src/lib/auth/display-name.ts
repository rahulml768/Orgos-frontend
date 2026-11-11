import type { User } from '@/types'

/**
 * The name to greet someone by. Their first name when we have it; otherwise a readable name
 * taken from the front of their email, not the raw address - "rahulmittal.768@gmail.com"
 * becomes "Rahulmittal", not "rahulmittal.768".
 */
export function greetingName(profile: Pick<User, 'first_name' | 'email'> | null | undefined, fallback = 'there'): string {
  const first = profile?.first_name?.trim()
  if (first) return first
  const token = (profile?.email ?? '').split('@')[0].split(/[^a-zA-Z]+/).find(Boolean)
  return token ? token.charAt(0).toUpperCase() + token.slice(1).toLowerCase() : fallback
}
