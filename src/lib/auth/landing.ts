import { chatApi } from '@/lib/api/chat.api'
import { ROUTES } from '@/lib/constants'

/**
 * Where somebody lands after signing in when nothing in particular was asked for.
 *
 * `/chat` on its own is a blank new conversation. Someone coming back wants the one they were
 * in - for a founder who has just set up, that is the thread where their growth plan is
 * written - so the newest conversation is opened. Anything that is not the plain chat
 * destination (an invite, onboarding, a deep link they followed) is left exactly as decided,
 * and a failure to look just falls back to the blank chat rather than blocking the sign-in.
 */
export async function resolveLanding(destination: string, token: string): Promise<string> {
  if (destination !== ROUTES.CHAT) return destination
  try {
    const page = await chatApi.getSessions(token, 1, 0)
    const newest = page.sessions[0]
    return newest?.id ? `${ROUTES.CHAT}/${newest.id}` : destination
  } catch {
    return destination
  }
}
