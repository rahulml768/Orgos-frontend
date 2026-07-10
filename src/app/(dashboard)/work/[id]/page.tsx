'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import { useAuthToken } from '@/hooks/useAuthToken'
import { workApi, type WorkspaceDetail } from '@/lib/api/work.api'
import { WorkspaceDetailView } from '@/components/features/work/WorkspaceDetailView'
import { Loader2 } from 'lucide-react'

export default function WorkspacePage() {
  const params = useParams()
  const id = params.id as string
  const { getToken, accessToken } = useAuthToken()
  const [workspace, setWorkspace] = useState<WorkspaceDetail | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const token = await getToken()
      if (!token) return
      const data = await workApi.get(token, id)
      setWorkspace(data)
    } catch {
      setWorkspace(null)
    } finally {
      setLoading(false)
    }
  }, [getToken, id])

  useEffect(() => { load() }, [load, accessToken])

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="animate-spin text-gray-400" size={24} />
      </div>
    )
  }

  if (!workspace) {
    return (
      <div className="px-4 py-16 text-center text-sm text-gray-500 sm:px-6 lg:px-8">
        Workspace not found.
      </div>
    )
  }

  return <WorkspaceDetailView workspace={workspace} onRefresh={load} />
}
