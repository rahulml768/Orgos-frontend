'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthToken } from '@/hooks/useAuthToken'
import { departmentsApi } from '@/lib/api/departments.api'
import { chatApi, type WorkflowPlan } from '@/lib/api/chat.api'
import { workflowsApi } from '@/lib/api/workflows.api'
import WorkflowPlanPanel from '@/components/features/workflows/WorkflowPlanPanel'
import { createBlankPlan } from '@/components/features/workflows/WorkflowStepEditor'
import { GitBranch, Loader2, Plus } from 'lucide-react'
import { scrollPage } from '@/components/layout/responsive'

const PLAN_STORAGE_KEY = 'orgos_workflow_editor_plan'

// useSearchParams() must sit inside a Suspense boundary during static export.
export default function WorkflowEditorPage() {
  return (
    <Suspense fallback={null}>
      <WorkflowEditorPageInner />
    </Suspense>
  )
}

function WorkflowEditorPageInner() {
  return (
    <Suspense
      fallback={(
        <div className="flex items-center gap-2 p-8 text-sm text-gray-500">
          <Loader2 size={16} className="animate-spin" />
          Loading workflow editor…
        </div>
      )}
    >
      <WorkflowEditorContent />
    </Suspense>
  )
}

function WorkflowEditorContent() {
  const { getToken } = useAuthToken()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([])
  const [departmentId, setDepartmentId] = useState('')
  const [templates, setTemplates] = useState<{ slug: string; name: string; step_count?: number }[]>([])
  const [plan, setPlan] = useState<WorkflowPlan | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      setError('')
      try {
        const token = await getToken()
        if (!token) return

        const depts = await departmentsApi.list(token)
        const marketing = depts.find(d => d.name.toLowerCase().includes('marketing')) ?? depts[0]
        if (!marketing) {
          setError('Install a department first (e.g. Marketing).')
          return
        }
        setDepartments(depts.map(d => ({ id: d.id, name: d.name })))
        setDepartmentId(marketing.id)

        const tplSlug = searchParams.get('template')
        const stored = typeof window !== 'undefined' ? sessionStorage.getItem(PLAN_STORAGE_KEY) : null

        if (stored) {
          setPlan(JSON.parse(stored) as WorkflowPlan)
        } else if (tplSlug) {
          const p = await workflowsApi.getTemplatePlan(token, marketing.id, tplSlug)
          setPlan(p)
        } else {
          setPlan(createBlankPlan(marketing.id, marketing.name))
        }

        const tpls = await workflowsApi.listTemplates(token, marketing.id)
        setTemplates(tpls)
      } catch {
        setError('Could not load workflow editor.')
      } finally {
        setLoading(false)
      }
    }
    void init()
  }, [getToken, searchParams])

  const loadTemplate = async (slug: string) => {
    const token = await getToken()
    if (!token || !departmentId) return
    setLoading(true)
    try {
      const p = await workflowsApi.getTemplatePlan(token, departmentId, slug)
      setPlan(p)
      sessionStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(p))
    } catch {
      setError('Could not load template')
    } finally {
      setLoading(false)
    }
  }

  const newBlank = () => {
    const dept = departments.find(d => d.id === departmentId)
    const p = createBlankPlan(departmentId, dept?.name ?? 'Marketing')
    setPlan(p)
    sessionStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(p))
  }

  const handleApprove = async (approvedPlan: WorkflowPlan) => {
    const token = await getToken()
    if (!token) return
    const result = await chatApi.approveWorkflowPlan(token, {
      department_id: approvedPlan.department_id,
      plan: approvedPlan,
    })
    sessionStorage.removeItem(PLAN_STORAGE_KEY)
    router.push(`/chat?started=${result.run_id}`)
  }

  if (loading && !plan) {
    return (
      <div className="flex items-center gap-2 p-8 text-sm text-gray-500">
        <Loader2 size={16} className="animate-spin" />
        Loading workflow editor…
      </div>
    )
  }

  return (
    <div className={`${scrollPage} bg-gray-50/40`}>
      <div className="border-b border-gray-100 bg-white px-4 py-4 sm:px-6 lg:px-8 lg:py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100">
            <GitBranch size={18} className="text-violet-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Workflow editor</h1>
            <p className="mt-0.5 text-sm text-gray-500">
              Drag-and-drop steps, edit tasks, save templates, or run directly
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[280px_1fr] lg:gap-8 lg:px-8 lg:py-8">
        <aside className="space-y-4">
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
              Department
            </label>
            <select
              value={departmentId}
              onChange={e => setDepartmentId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
            >
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                Templates
              </p>
              <button
                type="button"
                onClick={newBlank}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-600 hover:text-violet-800"
              >
                <Plus size={12} />
                Blank
              </button>
            </div>
            <div className="max-h-80 space-y-1 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2">
              {templates.map(t => (
                <button
                  key={t.slug}
                  type="button"
                  onClick={() => void loadTemplate(t.slug)}
                  className="block w-full rounded-lg px-2.5 py-2 text-left text-[12px] hover:bg-gray-50"
                >
                  <p className="font-medium text-gray-800">{t.name}</p>
                  <p className="text-[10px] text-gray-400">{t.step_count ?? 0} steps</p>
                </button>
              ))}
              {templates.length === 0 && (
                <p className="px-2 py-4 text-[12px] text-gray-400">No templates yet</p>
              )}
            </div>
          </div>
        </aside>

        <div>
          {error && <p className="mb-4 text-sm text-red-500">{error}</p>}
          {plan && (
            <WorkflowPlanPanel
              plan={plan}
              onApprove={handleApprove}
              showSaveTemplate
              onPlanChange={p => {
                setPlan(p)
                sessionStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(p))
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}
