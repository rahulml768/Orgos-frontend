'use client'

import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthToken } from '@/hooks/useAuthToken'
import { employeesApi } from '@/lib/api/employees.api'
import { useChatStore } from '@/stores/chat.store'

/** Open (or reuse) the chat with one employee and go to it. Throws so the caller can say why. */
export function useOpenEmployeeChat() {
  const router = useRouter()
  const { getToken } = useAuthToken()
  const ensureSession = useChatStore(s => s.ensureSession)

  return useCallback(async (employeeId: string) => {
    const token = await getToken()
    if (!token) return
    const session = await employeesApi.createChatSession(token, employeeId)
    ensureSession({
      id: session.id, title: session.title, created_at: session.created_at,
      updated_at: session.updated_at, employee_id: session.employee_id,
      employee_name: session.employee_name, employee_role: session.employee_role,
      employee_avatar: session.employee_avatar,
      department_name: session.department_name, session_kind: 'employee',
    })
    router.push(`/chat/${session.id}`)
  }, [getToken, ensureSession, router])
}
