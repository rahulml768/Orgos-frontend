import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ROUTES } from '@/lib/constants'

export default async function RootPage() {
  const token = (await cookies()).get('orgos_token')?.value
  if (token) redirect(ROUTES.DASHBOARD)
  redirect(ROUTES.LOGIN)
}
