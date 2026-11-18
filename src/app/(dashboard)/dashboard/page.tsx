'use client'

import { useState } from 'react'
import { useAuthStore } from '@/stores/auth.store'
import { canAccessAlex } from '@/lib/auth/permissions'
import { scrollPage } from '@/components/layout/responsive'
import {
  useAlexBriefing, useAlexInbox, useCompanyProfile, useDashboardData, usePlaybook, useTeams, useWeek,
} from '@/hooks/useHome'
import { AlexBar } from '@/components/features/dashboard/AlexBar'
import { BriefingDialog } from '@/components/features/dashboard/BriefingDialog'
import { TeamLeadBar } from '@/components/features/dashboard/TeamLeadBar'
import { WaitingOnYou } from '@/components/features/dashboard/WaitingOnYou'
import { WeekGoal } from '@/components/features/dashboard/WeekGoal'
import { TeamFloor } from '@/components/features/dashboard/TeamFloor'
import { CompanyCard, CompetitorsCard, DoneCard, PlaybookCard } from '@/components/features/dashboard/CompanyRail'
import { NumbersTab } from '@/components/features/dashboard/NumbersTab'
import { Segmented } from '@/components/features/dashboard/parts'

type Tab = 'today' | 'numbers'

// Home: Alex on top, what waits on you, the week, the teams at work - and the company on the side.
export default function DashboardPage() {
  const { userProfile, workspaceAccess } = useAuthStore()
  const showAlex = canAccessAlex(workspaceAccess)
  const [tab, setTab] = useState<Tab>('today')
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

  return (
    <div className={scrollPage}>
      <div className="mx-auto w-full max-w-[1400px] px-4 pb-8 pt-3 sm:px-6 lg:px-8">
        {showAlex
          ? <AlexBar firstName={userProfile?.first_name ?? ''} alex={{ ...alex, runCheck: () => void alex.runCheck() }} waiting={waiting} onOpenBriefing={() => setBriefingOpen(true)} />
          : <TeamLeadBar deptNames={(workspaceAccess?.departments ?? []).map(d => d.name).filter((n): n is string => !!n)} waiting={dash.data?.stats.pending_approvals ?? 0} />}

        {dash.error && (
          <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] text-red-600">
            {(dash.error as Error).message || 'Could not load the dashboard.'} - <button type="button" onClick={() => void dash.refetch()} className="underline">retry</button>
          </div>
        )}

        <div className="mb-4">
          <Segmented<Tab> label="Dashboard view" value={tab} onChange={setTab}
            options={[{ value: 'today', label: 'Today' }, { value: 'numbers', label: 'Numbers' }]} />
        </div>

        {tab === 'today' ? (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4">
              <WaitingOnYou approvals={dash.data?.pending_approvals ?? []} loading={dash.isLoading} playbook={playbook.data} waiting={showAlex ? waiting : []} />
              <WeekGoal week={week.data} />
              <TeamFloor teams={teams.data ?? []} working={week.data?.working ?? []} loading={teams.isLoading} />
            </div>
            <aside className="min-w-0 space-y-4">
              <CompanyCard profile={profile.data} />
              <PlaybookCard playbook={playbook.data} />
              <CompetitorsCard competitors={profile.data?.competitors ?? []} onFound={() => void profile.refetch()} />
              <DoneCard done={week.data?.done ?? []} />
            </aside>
          </div>
        ) : (
          <NumbersTab tasks={dash.data?.recent_tasks ?? []} departments={dash.data?.departments ?? []} loading={dash.isLoading} />
        )}
      </div>

      {showAlex && (
        <BriefingDialog open={briefingOpen} briefing={alex.briefing} onClose={() => setBriefingOpen(false)} refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); void alex.regenerate().finally(() => setRefreshing(false)) }} />
      )}
    </div>
  )
}
