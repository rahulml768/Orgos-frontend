'use client'

import { useState, useSyncExternalStore } from 'react'
import { useAuthStore } from '@/stores/auth.store'
import { canAccessAlex } from '@/lib/auth/permissions'
import { scrollPage } from '@/components/layout/responsive'
import {
  useAlexBriefing, useAlexInbox, useCompanyProfile, useDashboardData, usePlaybook, useSiteAnalytics, useTeams, useWeek,
} from '@/hooks/useHome'
import { AlexCard, Greeting } from '@/components/features/dashboard/AlexBar'
import { BriefingDialog } from '@/components/features/dashboard/BriefingDialog'
import { TeamLeadBar } from '@/components/features/dashboard/TeamLeadBar'
import { WaitingOnYou } from '@/components/features/dashboard/WaitingOnYou'
import { WeekGoal } from '@/components/features/dashboard/WeekGoal'
import { TeamFloor } from '@/components/features/dashboard/TeamFloor'
import { CompanyCard, CompetitorsCard, DoneCard, PlaybookCard } from '@/components/features/dashboard/CompanyRail'
import { AnalyticsRail, AnalyticsTab, type Days } from '@/components/features/dashboard/AnalyticsTab'
import { HeaderStats } from '@/components/features/dashboard/HeaderStats'
import { Segmented } from '@/components/features/dashboard/parts'

type Tab = 'today' | 'analytics'

const TAB_KEY = 'orgos_dashboard_tab'
const onStorage = (notify: () => void) => { window.addEventListener('storage', notify); return () => window.removeEventListener('storage', notify) }
const storedTab = () => { try { return localStorage.getItem(TAB_KEY) } catch { return null } }

// The tab the founder last chose, kept across visits - leaving for another page no longer resets it to Today.
function useRememberedTab(): [Tab, (tab: Tab) => void] {
  const stored = useSyncExternalStore(onStorage, storedTab, () => null)
  const [chosen, setChosen] = useState<Tab | null>(null)
  const choose = (tab: Tab) => {
    setChosen(tab)
    try { localStorage.setItem(TAB_KEY, tab) } catch { /* private window: the choice lasts this visit */ }
  }
  return [chosen ?? (stored === 'analytics' ? 'analytics' : 'today'), choose]
}

// Home: what waits on you, the week, the teams at work - with Alex and the company in the side rail.
export default function DashboardPage() {
  const { userProfile, workspaceAccess } = useAuthStore()
  const showAlex = canAccessAlex(workspaceAccess)
  const [tab, setTab] = useRememberedTab()
  // One period for both halves of the Analytics tab - the main column and the rail read the same query.
  const [days, setDays] = useState<Days>('7')
  const [briefingOpen, setBriefingOpen] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const dash = useDashboardData()
  const week = useWeek()
  const teams = useTeams()
  const profile = useCompanyProfile()
  // Asked for straight away, not after the team list: chained, the playbook card arrived seconds
  // after the rest of the page on every reload. A workspace without Marketing gets no card either way.
  const playbook = usePlaybook(true)
  const inbox = useAlexInbox(showAlex)
  const alex = useAlexBriefing(showAlex)
  const waiting = inbox.data?.people_waiting ?? []
  // The header's visitor count reads the Analytics tab's own query (7 days), so the two can never
  // disagree - the header said 0 "this week" beside a tab showing 14. It also warms that tab.
  const site = useSiteAnalytics(7, showAlex)

  return (
    <div className={scrollPage}>
      <div className="mx-auto w-full max-w-[1400px] px-4 pb-8 sm:px-6 lg:px-8">
        {!showAlex && (
          <TeamLeadBar deptNames={(workspaceAccess?.departments ?? []).map(d => d.name).filter((n): n is string => !!n)} waiting={dash.data?.stats.pending_approvals ?? 0} />
        )}

        {dash.error && (
          <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] text-red-600">
            {(dash.error as Error).message || 'Could not load the dashboard.'} - <button type="button" onClick={() => void dash.refetch()} className="underline">retry</button>
          </div>
        )}

        {/* Greeting and tabs stay at the top while the page scrolls - the tabs are how you
            move around it, and they went off-screen with the first scroll. */}
        <div className="sticky top-0 z-20 -mx-4 mb-4 flex flex-wrap items-end justify-between gap-3 bg-[var(--orgos-canvas)] px-4 pb-3 pt-3 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          {showAlex ? <Greeting firstName={userProfile?.first_name ?? ''} /> : <span />}
          <div className="flex items-center gap-3">
            {showAlex && (
              <HeaderStats
                visitors={site.data ? (site.data.ga4.totals?.visitors ?? null) : undefined}
                waiting={dash.data ? dash.data.stats.pending_approvals + waiting.length : undefined}
                done={week.data?.results.tasks_done}
                leads={week.data?.results.leads_new}
                onVisitors={() => setTab('analytics')} />
            )}
            <Segmented<Tab> label="Dashboard view" value={tab} onChange={setTab}
              options={[{ value: 'today', label: 'Today' }, { value: 'analytics', label: 'Analytics' }]} />
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-4">
            {tab === 'today' ? (
              <>
                <WaitingOnYou approvals={dash.data?.pending_approvals ?? []} loading={dash.isLoading} playbook={playbook.data} waiting={showAlex ? waiting : []} />
                <WeekGoal week={week.data} />
                <TeamFloor teams={teams.data ?? []} working={week.data?.working ?? []} worked={week.data?.worked ?? []} loading={teams.isLoading} />
              </>
            ) : (
              <AnalyticsTab days={days} onDays={setDays} />
            )}
          </div>
          {/* On a phone the rail follows the work; Alex leads it so the ask box is never far.
              On a wide screen it stays put while the work scrolls - it used to run out halfway
              down and leave an empty column beside the teams - and scrolls on its own when it
              is taller than the window. */}
          <aside className="scrollbar-none min-w-0 space-y-4 lg:sticky lg:top-[84px] lg:max-h-[calc(100dvh-96px)] lg:self-start lg:overflow-y-auto lg:pb-1">
            {showAlex && (
              <AlexCard alex={{ ...alex, runCheck: () => void alex.runCheck() }} waiting={waiting} onOpenBriefing={() => setBriefingOpen(true)} />
            )}
            {tab === 'analytics' && <AnalyticsRail days={days} />}
            {tab === 'today' && (
              <>
                <CompanyCard profile={profile.data} />
                <PlaybookCard playbook={playbook.data} />
                <CompetitorsCard competitors={profile.data ? (profile.data.competitors ?? []) : undefined} onFound={() => void profile.refetch()} />
                <DoneCard done={week.data?.done} />
              </>
            )}
          </aside>
        </div>
      </div>

      {showAlex && (
        <BriefingDialog open={briefingOpen} briefing={alex.briefing} onClose={() => setBriefingOpen(false)}
          people={(teams.data ?? []).flatMap(t => t.employees.map(e => ({ name: e.name, avatar: e.avatar })))} refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); void alex.regenerate().finally(() => setRefreshing(false)) }} />
      )}
    </div>
  )
}
