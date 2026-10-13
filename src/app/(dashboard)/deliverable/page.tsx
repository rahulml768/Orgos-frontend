'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { createApiClient } from '@/lib/api/client'

export default function DeliverablePage() {
  return <Suspense fallback={<p className="p-6">Loading file…</p>}><FileDownload /></Suspense>
}

function FileDownload() {
  const params = useSearchParams()
  const report = params.get('report') || ''
  const name = params.get('name') || ''
  const workspace = useAuthStore(s => s.activeWorkspace?.id)
  const { getToken } = useAuthToken()
  const [file, setFile] = useState<{ url: string; workspace?: string; name: string; report: string } | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    let url = ''
    void (async () => {
      try {
        if (!report || !name || /[/\\]|\.\./.test(report + name)) throw new Error('Invalid file link')
        const token = await getToken()
        if (!token || !active) return
        const result = await createApiClient(token).get(`/deliverables/${encodeURIComponent(report)}/${encodeURIComponent(name)}`, { responseType: 'blob' })
        if (!active) return
        url = URL.createObjectURL(result.data)
        setFile({ url, workspace, name, report }); setError('')
      } catch { if (active) setError('This file is unavailable in your current workspace. It may have been removed or may belong to another workspace.') }
    })()
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [report, name, workspace, getToken])
  const ready = file?.workspace === workspace && file?.name === name && file?.report === report && !error
  return <main className="p-6"><h1 className="text-lg font-semibold">Prepared file</h1>
    <p className="my-3 text-sm">{name}</p>
    {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : ready && file
      ? <a href={file.url} download={name} className="text-violet-700 underline">Download {name}</a>
      : <p role="status">Loading file…</p>}
  </main>
}
