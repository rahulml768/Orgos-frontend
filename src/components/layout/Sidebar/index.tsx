'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { clearAuthSession } from '@/lib/auth/session'
import { useAuthStore } from '@/stores/auth.store'
import { useChatStore } from '@/stores/chat.store'
import { clearPageCache } from '@/lib/pageCache'
import { beginRouteLoad } from '@/components/layout/RouteLoader'
import { ROUTES } from '@/lib/constants'
import { OrgOsLogo } from '@/components/ui/OrgOsLogo'
import { can, isDepartmentAuthority, NAV_PERMISSIONS, canAccessMetrics } from '@/lib/auth/permissions'

// ── SVG icons ─────────────────────────────────────────────────────────────────

function IconPlus() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
      <path d="M7.5 2v11M2 7.5h11" stroke="#6B7280" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}

function navCls(active: boolean) {
  return `shrink-0 ${active ? 'text-[#0D0D0D]' : 'text-[#9CA3AF]'}`
}

function IconDashboard({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <rect x="1" y="1" width="5.5" height="5.5" rx="1.2" fill="currentColor"/>
      <rect x="7.5" y="1" width="5.5" height="5.5" rx="1.2" fill="currentColor"/>
      <rect x="1" y="7.5" width="5.5" height="5.5" rx="1.2" fill="currentColor"/>
      <rect x="7.5" y="7.5" width="5.5" height="5.5" rx="1.2" fill="currentColor"/>
    </svg>
  )
}

function IconDepts({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <rect x="1.5" y="4" width="11" height="9" rx="1.2" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M5 13V9h4v4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      <path d="M5 4V3a2 2 0 0 1 4 0v1" stroke="currentColor" strokeWidth="1.3"/>
    </svg>
  )
}

function IconWork({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <rect x="1.5" y="2.5" width="11" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M4.5 5.5h5M4.5 7.5h3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
      <path d="M5 2.5V2a1 1 0 0 1 2 0v.5" stroke="currentColor" strokeWidth="1.2"/>
    </svg>
  )
}

function IconDocs({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <path d="M3 1.5h5.5L11 4v8.5H3V1.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
      <path d="M8.5 1.5V4H11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M5 6.5h4M5 8.5h2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  )
}

function IconApprovals({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <path d="M7 1.5L2 3.5V7C2 10 4.5 12.5 7 13.5C9.5 12.5 12 10 12 7V3.5L7 1.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
      <path d="M4.5 7l2 2 3.5-3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

function IconIntegrations({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <path d="M5 5V2M9 5V2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
      <rect x="3" y="5" width="8" height="4" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M7 9v2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  )
}

function IconSettings({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <circle cx="7" cy="7" r="2" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M7 1.5v1M7 11.5v1M1.5 7h1M11.5 7h1M3 3l.7.7M10.3 10.3l.7.7M3 11l.7-.7M10.3 3.7l.7-.7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
    </svg>
  )
}

function IconTeam({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <circle cx="5" cy="4.5" r="2" stroke="currentColor" strokeWidth="1.3"/>
      <circle cx="10" cy="4.5" r="1.5" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M1 12c0-2.2 1.8-4 4-4s4 1.8 4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      <path d="M10 8.5c1.4.2 2.5 1.4 2.5 2.9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  )
}

function IconHiring({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <rect x="1.5" y="4" width="11" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
      <path d="M5 4V3a2 2 0 0 1 4 0v1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      <path d="M5 8h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
    </svg>
  )
}

function IconOrchestrator({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <circle cx="3" cy="7" r="1.8" stroke="currentColor" strokeWidth="1.3"/>
      <circle cx="11" cy="7" r="1.8" stroke="currentColor" strokeWidth="1.3"/>
      <circle cx="7" cy="3" r="1.8" stroke="currentColor" strokeWidth="1.3"/>
      <circle cx="7" cy="11" r="1.8" stroke="currentColor" strokeWidth="1.3"/>
      <path d="M4.8 7h2.4M7 4.8v2.4M8.2 7h.6M7 8.2v.6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  )
}

function IconWorkflow({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <rect x="1" y="5" width="3.5" height="4" rx="1" stroke="currentColor" strokeWidth="1.2"/>
      <rect x="9.5" y="5" width="3.5" height="4" rx="1" stroke="currentColor" strokeWidth="1.2"/>
      <rect x="5.2" y="1.5" width="3.5" height="3" rx="1" stroke="currentColor" strokeWidth="1.2"/>
      <rect x="5.2" y="9.5" width="3.5" height="3" rx="1" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M4.5 7H5.2M8.7 7h.8M7 4.5v5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/>
    </svg>
  )
}

function IconPlanner({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <rect x="1.5" y="2.5" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
      <path d="M1.5 5.5h11" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M4.5 1.5v2M9.5 1.5v2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      <rect x="3.5" y="7.5" width="2" height="2" rx="0.5" fill="currentColor"/>
      <rect x="6.5" y="7.5" width="2" height="2" rx="0.5" fill="currentColor"/>
    </svg>
  )
}

function IconDiscussions({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <path d="M1.5 2.5h8a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5L2.5 10.5V8.5H2a.5.5 0 0 1-.5-.5v-5a.5.5 0 0 1 .5-.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
      <path d="M10.5 5h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-.5v1.5L9 10h-1.5" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
    </svg>
  )
}

function IconAgentChat({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <rect x="2" y="5" width="10" height="7" rx="2" stroke="currentColor" strokeWidth="1.3"/>
      <circle cx="5" cy="8" r="1" fill="currentColor"/>
      <circle cx="9" cy="8" r="1" fill="currentColor"/>
      <path d="M7 5V3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      <circle cx="7" cy="3" r="1" fill="currentColor"/>
    </svg>
  )
}

function IconAiModels({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <circle cx="7" cy="7" r="2" stroke="currentColor" strokeWidth="1.3"/>
      <circle cx="7" cy="1.5" r="1" fill="currentColor"/>
      <circle cx="7" cy="12.5" r="1" fill="currentColor"/>
      <circle cx="1.5" cy="7" r="1" fill="currentColor"/>
      <circle cx="12.5" cy="7" r="1" fill="currentColor"/>
      <path d="M7 3.5v1.5M7 9v1.5M3.5 7H5M9 7h1.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/>
    </svg>
  )
}

function IconMetrics({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <path d="M1.5 11.5h11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      <path d="M3 11.5V8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M5.5 11.5V5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M8 11.5V7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M10.5 11.5V3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  )
}

function IconSignOut() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
      <path d="M5 2H2.5a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1H5M8.5 9.5l3-3-3-3M11.5 6.5H5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

function IconChevron({ open }: { open: boolean }) {
  return (
    <svg
      width="10" height="10" viewBox="0 0 10 10" fill="none"
      className={`transition-transform duration-150 ${open ? 'rotate-90' : ''}`}
    >
      <path d="M3.5 2L6.5 5L3.5 8" stroke="#C4C4CC" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

// ── Nav item ───────────────────────────────────────────────────────────────────

function NavItem({
  href,
  label,
  icon,
  badge,
}: {
  href: string
  label: string
  icon: React.ReactNode
  badge?: number
}) {
  const pathname = usePathname()
  const active = pathname === href || pathname.startsWith(href + '/')
  return (
    <Link
      href={href}
      className={`mb-px flex w-full items-center gap-2 rounded-lg px-2.5 py-1.75 text-left text-[12.5px] transition-all duration-100 ${
        active
          ? 'bg-white font-semibold text-[#0D0D0D] shadow-[0_1px_3px_rgba(0,0,0,.06)]'
          : 'font-medium text-[#6B7280] hover:bg-[#F0F0F2]'
      }`}
    >
      {icon}
      <span className={active ? 'font-semibold' : 'font-medium'}>{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="ml-auto rounded-full bg-[#EF4444] px-1.75 py-px text-[10px] font-bold text-white">
          {badge}
        </span>
      )}
    </Link>
  )
}

// ── Collapsible section ────────────────────────────────────────────────────────

function NavSection({
  label,
  defaultOpen = false,
  children,
}: {
  label: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="flex w-full items-center justify-between px-2.5 pb-0.75 pt-2.5"
      >
        <span className="text-[9.5px] font-bold uppercase tracking-[0.7px] text-[#C4C4CC]">{label}</span>
        <IconChevron open={open} />
      </button>
      {open && <div>{children}</div>}
    </div>
  )
}

// ── Sidebar ────────────────────────────────────────────────────────────────────

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { getToken } = useAuthToken()
  // Narrow selectors — subscribing to the whole store re-rendered the sidebar on
  // every auth-store change. (useChatInit runs once in the dashboard layout.)
  const userProfile = useAuthStore(s => s.userProfile)
  const activeWorkspace = useAuthStore(s => s.activeWorkspace)
  const workspaceAccess = useAuthStore(s => s.workspaceAccess)
  const createSession = useChatStore(s => s.createSession)

  const handleNewChat = async () => {
    // Show the bar immediately — createSession() is a network round trip, and
    // otherwise the button just sat there frozen with no feedback until it
    // resolved and the URL changed.
    beginRouteLoad()
    const token = await getToken()
    if (!token) return
    const id = await createSession(token)
    if (id) router.push(`/chat/${id}`)
  }

  const handleSignOut = () => {
    clearPageCache()
    clearAuthSession()
    router.push(ROUTES.LOGIN)
  }

  const firstName = userProfile?.first_name || userProfile?.email?.split('@')[0] || 'User'
  const lastName = userProfile?.last_name || ''
  const initials = (`${userProfile?.first_name?.[0] ?? ''}${lastName[0] ?? ''}`).toUpperCase()
    || firstName.slice(0, 2).toUpperCase()

  const isDashboard = pathname === ROUTES.DASHBOARD
  const isDepts = pathname === ROUTES.DEPARTMENTS || pathname.startsWith(ROUTES.DEPARTMENTS + '/')
  const isWork = pathname === ROUTES.WORK || pathname.startsWith(ROUTES.WORK + '/')
  const isDocs = pathname === ROUTES.DOCUMENTS || pathname.startsWith(ROUTES.DOCUMENTS + '/')
  const isIntegrations = pathname === ROUTES.INTEGRATIONS || pathname.startsWith(ROUTES.INTEGRATIONS + '/')
  const isSettings = pathname === ROUTES.SETTINGS || pathname.startsWith(ROUTES.SETTINGS + '/')
  const isTeam = pathname === ROUTES.TEAM || pathname.startsWith(ROUTES.TEAM + '/')
  const isHiring = pathname === ROUTES.HIRING || pathname.startsWith(ROUTES.HIRING + '/')
  const isWorkflow = pathname.startsWith('/workflows')
  const isOrchestrator = pathname.startsWith(ROUTES.ORCHESTRATOR)
  const isPlanner = pathname.startsWith(ROUTES.PLANNER)
  const isDiscussions = pathname.startsWith(ROUTES.DISCUSSIONS)
  const isAgentChat = pathname.startsWith(ROUTES.AGENT_CHAT)
  const isAiModels = pathname.startsWith(ROUTES.AI_MODELS)
  const isMetrics = pathname.startsWith(ROUTES.METRICS)

  const showNav = (key: keyof typeof NAV_PERMISSIONS) => {
    const perm = NAV_PERMISSIONS[key]
    if (!perm) return !isDepartmentAuthority(workspaceAccess)
    return can(workspaceAccess, perm)
  }

  const hasAiOps = showNav('orchestrator') || showNav('workflows') || showNav('planner')
  const hasComms = showNav('discussions') || showNav('agentChat')
  const hasConfigure = showNav('aiModels') || canAccessMetrics(workspaceAccess)

  const aiOpsOpen = isOrchestrator || isWorkflow || isPlanner
  const commsOpen = isDiscussions || isAgentChat
  const configureOpen = isAiModels || isMetrics

  return (
    <aside className="flex h-screen w-65 shrink-0 flex-col overflow-hidden border-r border-[#EBEBED] bg-[#FAFAFA]">

      {/* Logo */}
      <div className="px-4 pb-3.5 pt-5">
        <OrgOsLogo />
      </div>

      {/* New Chat button */}
      {showNav('alexChat') && (
        <div className="px-2.5 pb-2">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full cursor-pointer items-center gap-2 rounded-[9px] border border-[#E4E4E8] bg-white px-3 py-2.25 text-[13px] font-semibold text-[#3F3F46] shadow-[0_1px_2px_rgba(0,0,0,.04)] transition-all hover:border-[#D0D0D4] hover:bg-[#F8F8FA]"
          >
            <IconPlus />
            New chat
          </button>
        </div>
      )}

      {/* Nav */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <nav className="border-t border-[#EBEBED] px-2.5 py-1.5">
          {showNav('dashboard') && (
            <NavItem href={ROUTES.DASHBOARD} label="Dashboard" icon={<IconDashboard active={isDashboard} />} />
          )}
          {showNav('departments') && (
            <NavItem href={ROUTES.DEPARTMENTS} label="Departments" icon={<IconDepts active={isDepts} />} />
          )}
          {(showNav('work') || showNav('approvals')) && (
            <NavItem href={ROUTES.WORK} label="Work" icon={<IconWork active={isWork} />} />
          )}
          {showNav('documents') && (
            <NavItem href={ROUTES.DOCUMENTS} label="Documents" icon={<IconDocs active={isDocs} />} />
          )}
          {showNav('integrations') && (
            <NavItem href={ROUTES.INTEGRATIONS} label="Integrations" icon={<IconIntegrations active={isIntegrations} />} />
          )}
          {showNav('settings') && (
            <NavItem href={ROUTES.SETTINGS} label="Settings" icon={<IconSettings active={isSettings} />} />
          )}
          {showNav('team') && (
            <NavItem href={ROUTES.TEAM} label="Invitations" icon={<IconTeam active={isTeam} />} />
          )}
          {showNav('hiring') && (
            <NavItem href={ROUTES.HIRING} label="Hiring" icon={<IconHiring active={isHiring} />} />
          )}

          {hasAiOps && (
            <NavSection label="AI Operations" defaultOpen={aiOpsOpen}>
              {showNav('orchestrator') && (
                <NavItem href={ROUTES.ORCHESTRATOR} label="Orchestrator" icon={<IconOrchestrator active={isOrchestrator} />} />
              )}
              {showNav('workflows') && (
                <NavItem href={ROUTES.WORKFLOW_EDITOR} label="Workflows" icon={<IconWorkflow active={isWorkflow} />} />
              )}
              {showNav('planner') && (
                <NavItem href={ROUTES.PLANNER} label="Calendar" icon={<IconPlanner active={isPlanner} />} />
              )}
            </NavSection>
          )}

          {hasComms && (
            <NavSection label="Communication" defaultOpen={commsOpen}>
              {showNav('discussions') && (
                <NavItem href={ROUTES.DISCUSSIONS} label="Discussions" icon={<IconDiscussions active={isDiscussions} />} />
              )}
              {showNav('agentChat') && (
                <NavItem href={ROUTES.AGENT_CHAT} label="Agent Chat" icon={<IconAgentChat active={isAgentChat} />} />
              )}
            </NavSection>
          )}

          {hasConfigure && (
            <NavSection label="Configure" defaultOpen={configureOpen}>
              {showNav('aiModels') && (
                <NavItem href={ROUTES.AI_MODELS} label="AI Models" icon={<IconAiModels active={isAiModels} />} />
              )}
              {canAccessMetrics(workspaceAccess) && (
                <NavItem href={ROUTES.METRICS} label="Metrics" icon={<IconMetrics active={isMetrics} />} />
              )}
            </NavSection>
          )}
        </nav>
      </div>

      {/* Workspace badge */}
      {activeWorkspace && (
        <div className="mx-2.5 mb-2 shrink-0 rounded-[9px] border border-[#E8E8EC] bg-white px-3 py-2.5">
          <p className="mb-0.5 text-[9.5px] font-bold uppercase tracking-[0.6px] text-[#9CA3AF]">Workspace</p>
          <p className="truncate text-[12.5px] font-semibold text-[#0D0D0D]">{activeWorkspace.name}</p>
        </div>
      )}

      {/* User profile */}
      <div className="shrink-0 border-t border-[#EBEBED] p-2.5">
        <div className="flex items-center gap-2.5 px-2 pb-1.5 pt-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0D0D0D] text-[11px] font-bold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-semibold text-[#0D0D0D]">{firstName} {lastName}</p>
            <p className="truncate text-[11px] text-[#9CA3AF]">{userProfile?.email ?? ''}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-1.5 rounded-[7px] px-2 py-1.5 text-[12px] font-medium text-[#9CA3AF] transition-all hover:bg-[#F0F0F2] hover:text-[#374151]"
        >
          <IconSignOut />
          Sign out
        </button>
      </div>
    </aside>
  )
}
