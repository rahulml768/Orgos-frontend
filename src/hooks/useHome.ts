'use client'

import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { dashboardApi } from '@/lib/api/dashboard.api'
import { departmentsApi } from '@/lib/api/departments.api'
import { companyApi } from '@/lib/api/company.api'
import { integrationsApi } from '@/lib/api/integrations.api'
import { marketingFoundationApi } from '@/lib/api/marketing-foundation.api'
import { metricsApi } from '@/lib/api/metrics.api'
import { forecastsApi, type DepartmentForecast } from '@/lib/api/forecasts.api'
import { alexApi } from '@/lib/api/alex.api'
import { briefingsApi, type Briefing } from '@/lib/api/briefings.api'
import { proactiveApi } from '@/lib/api/proactive.api'
import { approvalsApi } from '@/lib/api/approvals.api'
import { employeesApi, type EmployeeOnboarding } from '@/lib/api/employees.api'
import { normalizeProvider } from '@/lib/integrations/providers'
import { clearPageCache } from '@/lib/pageCache'
import type { Approval, DashboardData } from '@/types'

// Keyed by workspace, so switching company never shows the last one's data.
function useHomeKey(name: string, ...extra: unknown[]): QueryKey {
  const ws = useAuthStore(s => s.activeWorkspace?.id ?? 'ws')
  return ['home', ws, name, ...extra]
}

// One signed-in fetch, cached and shared by every component that asks for it.
function useAuthed<T>(name: string, fetcher: (token: string) => Promise<T>, enabled = true, ...extra: unknown[]) {
  const { getToken, isSignedIn } = useAuthToken()
  const queryKey = useHomeKey(name, ...extra)
  return useQuery({
    queryKey,
    enabled: enabled && !!isSignedIn,
    queryFn: async () => {
      const token = await getToken()
      if (!token) throw new Error('Signed out')
      return fetcher(token)
    },
  })
}

export const useDashboardData = () => useAuthed('dashboard', dashboardApi.get)

/** One agent's onboarding card; `setCard` puts a confirm/correct answer straight into the cache. */
export function useEmployeeOnboarding(employeeId: string) {
  const query = useAuthed(
    'onboarding', (token: string) => employeesApi.getOnboarding(token, employeeId),
    !!employeeId, employeeId,
  )
  const qc = useQueryClient()
  const key = useHomeKey('onboarding', employeeId)
  const setCard = (card: EmployeeOnboarding) => qc.setQueryData(key, card)
  return { ...query, setCard }
}
/** The week, re-read every 30 seconds so "working now" follows the team's live runs. */
export function useWeek() {
  const { getToken, isSignedIn } = useAuthToken()
  const queryKey = useHomeKey('week')
  return useQuery({
    queryKey,
    enabled: !!isSignedIn,
    queryFn: async () => {
      const token = await getToken()
      if (!token) throw new Error('Signed out')
      return dashboardApi.week(token)
    },
    refetchInterval: 30_000,
  })
}
export const useTeams = () => useAuthed('teams', departmentsApi.list)
export const useCompanyProfile = () => useAuthed('profile', companyApi.getProfile)
// The playbook is being written for the first minute or two after setup, so it is re-read every few
// seconds until it is ready (or has stopped), and left alone after that.
export function usePlaybook(enabled: boolean) {
  const { getToken, isSignedIn } = useAuthToken()
  const queryKey = useHomeKey('playbook')
  return useQuery({
    queryKey,
    enabled: enabled && !!isSignedIn,
    queryFn: async () => {
      const token = await getToken()
      if (!token) throw new Error('Signed out')
      return marketingFoundationApi.get(token)
    },
    // Asked for on every dashboard, not only once Marketing is known to be installed - so it must
    // stop by itself where there is nothing to watch: an error (no Marketing access), a finished or
    // failed setup, or a workspace where no setup has started after about a minute.
    refetchInterval: query => {
      if (query.state.status === 'error') return false
      const status = query.state.data?.setup?.status
      if (status === 'ready' || status === 'failed') return false
      if (!status && query.state.dataUpdateCount > 15) return false
      return 4000
    },
    retry: false,
  })
}
export const useBudget = (enabled: boolean) => useAuthed('budget', metricsApi.getBudget, enabled)
/** Website analytics for the dashboard's Analytics tab; re-read every minute for the live count. */
export function useSiteAnalytics(days: number, enabled = true) {
  const { getToken, isSignedIn } = useAuthToken()
  const queryKey = useHomeKey('site-analytics', days)
  return useQuery({
    queryKey,
    enabled: enabled && !!isSignedIn,
    queryFn: async () => {
      const token = await getToken()
      if (!token) throw new Error('Signed out')
      return dashboardApi.analytics(token, days)
    },
    refetchInterval: 60_000,
    retry: 1,
  })
}
export const useAlexInbox = (enabled: boolean) => useAuthed('inbox', t => alexApi.getInbox(t), enabled)

// Provider ids of the accounts that are connected and working.
export const useConnected = () =>
  useAuthed('connected', async t => (await integrationsApi.getIntegrations(t))
    .filter(i => i.status === 'connected').map(i => normalizeProvider(i.provider)))

// Marks accounts connected in the shared cache, right after an in-page connect.
export function useSetConnected() {
  const client = useQueryClient()
  const key = useHomeKey('connected')
  return (ids: Set<string>) => client.setQueryData(key, [...ids])
}

// Home items the founder put off with "Not now", remembered in this browser per workspace.
export function useDismissed() {
  const ws = useAuthStore(s => s.activeWorkspace?.id ?? 'ws')
  const storageKey = `home-dismissed:${ws}`
  const [ids, setIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(storageKey) || '[]') } catch { return [] }
  })
  const dismiss = (id: string) => setIds(prev => {
    const next = [...new Set([...prev, id])]
    try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* storage blocked: forgets on reload */ }
    return next
  })
  return { dismissed: new Set(ids), dismiss }
}

// One forecast per department; a department that fails is left out, not the whole set.
export const useForecasts = (deptIds: string[], enabled: boolean) =>
  useAuthed('forecasts', async t => {
    const rows = await Promise.all(deptIds.map(async id => {
      try { return [id, await forecastsApi.department(t, id)] as const } catch { return null }
    }))
    return Object.fromEntries(rows.filter(Boolean) as [string, DepartmentForecast][])
  }, enabled && deptIds.length > 0, deptIds.join(','))

// Alex's latest check-in; written fresh only when there has never been one.
export function useAlexBriefing(enabled: boolean) {
  const { getToken } = useAuthToken()
  const client = useQueryClient()
  const key = useHomeKey('briefing')
  const query = useAuthed('briefing', async t => (await briefingsApi.getLatest(t)) ?? briefingsApi.generate(t), enabled)
  const [running, setRunning] = useState(false)
  const [note, setNote] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  const put = (b: Briefing | null) => client.setQueryData(key, b)

  // Asks Alex to check the company now, then waits for the new check-in to land.
  const runCheck = async () => {
    if (running) return
    const token = await getToken()
    if (!token) return
    const startedId = query.data?.id ?? null
    setRunning(true)
    setNote('On it - scanning tasks, goals and what is landing soon…')
    try {
      await proactiveApi.run(token)
    } catch {
      setRunning(false)
      setNote('Could not start a check just now - try again in a moment.')
      return
    }
    let tries = 0
    const poll = async () => {
      tries += 1
      const b = await briefingsApi.getLatest(token).catch(() => null)
      if (b && b.id !== startedId) { put(b); setRunning(false); setNote(''); return }
      if (tries >= 9) { setRunning(false); setNote('Still working - his update will land in your inbox shortly.'); return }
      timer.current = setTimeout(() => void poll(), 5000)
    }
    timer.current = setTimeout(() => void poll(), 5000)
  }

  // Writes a new check-in from live data.
  const regenerate = async () => {
    const token = await getToken()
    if (token) put(await briefingsApi.generate(token).catch(() => query.data ?? null))
  }

  return { briefing: query.data ?? null, loading: query.isLoading, running, note, runCheck, regenerate }
}

// Approve / reject from the dashboard, and drop the decided one from every cached view.
export function useApprovalReview() {
  const { getToken } = useAuthToken()
  const client = useQueryClient()
  const key = useHomeKey('dashboard')
  const [busy, setBusy] = useState<string | null>(null)

  const review = async (id: string, status: 'approved' | 'rejected', feedback?: string, edited?: Record<string, unknown>) => {
    setBusy(id + status)
    try {
      const token = await getToken()
      if (!token) return
      await approvalsApi.review(token, id, status, feedback, edited)
      client.setQueryData<DashboardData>(key, prev => prev && {
        ...prev,
        pending_approvals: prev.pending_approvals.filter(a => a.id !== id),
        stats: { ...prev.stats, pending_approvals: Math.max(0, prev.stats.pending_approvals - 1) },
      })
      void client.invalidateQueries({ queryKey: [key[0], key[1], 'week'] })
      clearPageCache('work:')
    } finally {
      setBusy(null)
    }
  }

  // Keeps an edited reply as the draft without deciding it.
  const saveDraft = async (ap: Approval, body: string) => {
    const token = await getToken()
    if (token) await approvalsApi.revise(token, ap.id, { body })
  }

  const isBusy = (id: string) => busy === id + 'approved' || busy === id + 'rejected'
  return { review, saveDraft, isBusy, busy }
}
