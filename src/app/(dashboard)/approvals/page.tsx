import { redirect } from 'next/navigation'
import { ROUTES } from '@/lib/constants'

export default function ApprovalsRedirectPage() {
  redirect(`${ROUTES.WORK}?tab=active`)
}
