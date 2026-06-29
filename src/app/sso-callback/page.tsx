import { redirect } from 'next/navigation'
import { ROUTES } from '@/lib/constants'

export default function SsoCallbackPage() {
  redirect(ROUTES.LOGIN)
}
