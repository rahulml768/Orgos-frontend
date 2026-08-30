'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createContext, useContext, useEffect, useState } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { clearAuthSession } from '@/lib/auth/session'
import { useAuthStore } from '@/stores/auth.store'
import { clearPageCache } from '@/lib/pageCache'
import { beginRouteLoad } from '@/components/layout/RouteLoader'
import { ROUTES } from '@/lib/constants'
import { X, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { OrgOsLogo } from '@/components/ui/OrgOsLogo'
import { can, isDepartmentAuthority, NAV_PERMISSIONS } from '@/lib/auth/permissions'

// When true, the sidebar renders as an icon-only rail.
const CollapseContext = createContext(false)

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

function IconAlex({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <path d="M2 3.2A1.2 1.2 0 0 1 3.2 2h7.6A1.2 1.2 0 0 1 12 3.2v5.6A1.2 1.2 0 0 1 10.8 10H5.6L3 12.2V10h-.2A1.2 1.2 0 0 1 2 8.8V3.2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
      <circle cx="7" cy="6" r="1" fill="currentColor"/>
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

function IconKnowledge({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <path d="M2 2.5h4a1.5 1.5 0 011.5 1.5v7.5A1.2 1.2 0 006.4 11H2V2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
      <path d="M12 2.5H8a1.5 1.5 0 00-1.5 1.5v7.5A1.2 1.2 0 017.6 11H12V2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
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

function IconMarketplace({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <path d="M2 5.5h10l-.6 6a1 1 0 0 1-1 .9H3.6a1 1 0 0 1-1-.9L2 5.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
      <path d="M1.5 5.5 3 2h8l1.5 3.5" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
      <path d="M5.5 8v1.5M8.5 8v1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  )
}

// Retained for the nav sections currently hidden from the sidebar - see the note in
// the nav block. Deleting these would make restoring a section a redraw, not a paste.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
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

// Retained for the nav sections currently hidden from the sidebar - see the note in
// the nav block. Deleting these would make restoring a section a redraw, not a paste.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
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

// Retained for the nav sections currently hidden from the sidebar - see the note in
// the nav block. Deleting these would make restoring a section a redraw, not a paste.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function IconDiscussions({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <path d="M1.5 2.5h8a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5L2.5 10.5V8.5H2a.5.5 0 0 1-.5-.5v-5a.5.5 0 0 1 .5-.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
      <path d="M10.5 5h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-.5v1.5L9 10h-1.5" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
    </svg>
  )
}

// Retained for the nav sections currently hidden from the sidebar - see the note in
// the nav block. Deleting these would make restoring a section a redraw, not a paste.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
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

// Retained for the nav sections currently hidden from the sidebar - see the note in
// the nav block. Deleting these would make restoring a section a redraw, not a paste.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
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

// Retained for the nav sections currently hidden from the sidebar - see the note in
// the nav block. Deleting these would make restoring a section a redraw, not a paste.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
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
  onNavigate,
}: {
  href: string
  label: string
  icon: React.ReactNode
  badge?: number
  onNavigate?: () => void
}) {
  const pathname = usePathname()
  const collapsed = useContext(CollapseContext)
  const active = pathname === href || pathname.startsWith(href + '/')
  return (
    <Link
      href={href}
      onClick={onNavigate}
      title={collapsed ? label : undefined}
      className={`mb-px flex w-full items-center rounded-md py-1.5 text-left text-[13px] transition-colors duration-100 ${
        collapsed ? 'justify-center px-0' : 'gap-2 px-2.5'
      } ${
        active
          ? 'bg-[#f5f6f8] font-medium text-[#323338]'
          : 'font-normal text-[#676879] hover:bg-[#f5f6f8] hover:text-[#323338]'
      }`}
    >
      <span className="relative flex shrink-0 items-center justify-center">
        {icon}
        {collapsed && badge !== undefined && badge > 0 && (
          <span className="absolute -right-1.5 -top-1.5 h-2 w-2 rounded-full bg-[#EF4444]" />
        )}
      </span>
      {!collapsed && <span className="min-w-0 truncate">{label}</span>}
      {!collapsed && badge !== undefined && badge > 0 && (
        <span className="ml-auto rounded-full bg-[#EF4444] px-1.75 py-px text-[10px] font-bold text-white">
          {badge}
        </span>
      )}
    </Link>
  )
}

// ── Collapsible section ────────────────────────────────────────────────────────

// Retained for the nav sections currently hidden from the sidebar - see the note in
// the nav block. Deleting these would make restoring a section a redraw, not a paste.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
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
  const collapsed = useContext(CollapseContext)
  // In the icon rail there's no room for a header - show items directly, with a
  // subtle divider above the group.
  if (collapsed) {
    return (
      <div>
        <div className="mx-2.5 my-1.5 border-t border-[#e6e9ef]" />
        {children}
      </div>
    )
  }
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="flex w-full items-center justify-between px-2.5 pb-0.75 pt-2.5"
      >
        <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#9aa0b3]">{label}</span>
        <IconChevron open={open} />
      </button>
      {open && <div>{children}</div>}
    </div>
  )
}

// ── Static group header (non-collapsible) ──────────────────────────────────────

function NavGroupHeader({ label }: { label: string }) {
  const collapsed = useContext(CollapseContext)
  if (collapsed) return <div className="mx-2.5 my-1.5 border-t border-[#e6e9ef]" />
  return (
    <p className="px-2.5 pb-0.75 pt-3 text-[11px] font-medium uppercase tracking-[0.05em] text-[#9aa0b3]">
      {label}
    </p>
  )
}

// ── Sidebar ────────────────────────────────────────────────────────────────────

export default function Sidebar({
  mobileOpen = false,
  onClose,
}: {
  mobileOpen?: boolean
  onClose?: () => void
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { getToken } = useAuthToken()
  // Narrow selectors - subscribing to the whole store re-rendered the sidebar on
  // every auth-store change. (useChatInit runs once in the dashboard layout.)
  const userProfile = useAuthStore(s => s.userProfile)
  const activeWorkspace = useAuthStore(s => s.activeWorkspace)
  const workspaceAccess = useAuthStore(s => s.workspaceAccess)

  // Icon-rail collapse (desktop only), persisted per browser.
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => {
    try { setCollapsed(localStorage.getItem('orgos_sidebar_collapsed') === '1') } catch {}
  }, [])
  const toggleCollapsed = () =>
    setCollapsed(c => {
      const next = !c
      try { localStorage.setItem('orgos_sidebar_collapsed', next ? '1' : '0') } catch {}
      return next
    })
  const isRail = collapsed && !mobileOpen

  const handleNewChat = () => {
    // Just open an empty thread - do NOT create the session yet.
    //
    // This used to call createSession() on click, which wrote a row titled "New Chat"
    // the moment the button was pressed. Open the app, click around, change your mind:
    // every one of those left a permanent empty "New Chat" in the history. send() already
    // creates the session lazily on the first message (and titles it from that message),
    // so a chat now appears in the list only once it actually contains something.
    //
    // Bonus: no network round trip, so the empty thread opens instantly.
    beginRouteLoad()
    router.push('/chat')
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
  const isAlex = pathname === ROUTES.ALEX || pathname.startsWith(ROUTES.ALEX + '/')
  const isDepts = pathname === ROUTES.DEPARTMENTS || pathname.startsWith(ROUTES.DEPARTMENTS + '/')
  const isWork = pathname === ROUTES.WORK || pathname.startsWith(ROUTES.WORK + '/')
  const isDocs = pathname === ROUTES.DOCUMENTS || pathname.startsWith(ROUTES.DOCUMENTS + '/')
  const isKnowledge = pathname === ROUTES.KNOWLEDGE
  const isIntegrations = pathname === ROUTES.INTEGRATIONS || pathname.startsWith(ROUTES.INTEGRATIONS + '/')
  const isSettings = pathname === ROUTES.SETTINGS || pathname.startsWith(ROUTES.SETTINGS + '/')
  const isTeam = pathname === ROUTES.TEAM || pathname.startsWith(ROUTES.TEAM + '/')
  const isHiring = pathname === ROUTES.HIRING || pathname.startsWith(ROUTES.HIRING + '/')
  const isMarketplace = pathname === ROUTES.MARKETPLACE || pathname.startsWith(ROUTES.MARKETPLACE + '/')
  const isPlanner = pathname.startsWith(ROUTES.PLANNER)

  const showNav = (key: keyof typeof NAV_PERMISSIONS) => {
    const perm = NAV_PERMISSIONS[key]
    if (!perm) return !isDepartmentAuthority(workspaceAccess)
    return can(workspaceAccess, perm)
  }

  const hasWorkspaceGroup = showNav('departments') || showNav('work') || showNav('approvals') || showNav('documents')
  const hasPeopleGroup = showNav('team') || showNav('hiring')
  const hasSetupGroup = showNav('integrations') || showNav('settings')
  // hasAiOps / hasComms / hasConfigure lived here, gating the three collapsible sections
  // that are no longer rendered. Their routes are untouched; only the nav entries are gone.


  return (
    <CollapseContext.Provider value={isRail}>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={onClose}
        />
      )}
    <aside
      className={[
        'scrollbar-none flex h-full flex-col overflow-hidden border-r border-[#e6e9ef] bg-white',
        mobileOpen
          ? 'fixed inset-y-0 left-0 z-50 h-[100dvh] w-[min(280px,92vw)] shadow-xl'
          : isRail ? 'relative h-full w-16 shrink-0' : 'relative h-full w-[260px] shrink-0',
      ].join(' ')}
    >

      {/* Logo + collapse toggle */}
      <div className={`flex items-center gap-2 pb-3.5 pt-5 ${isRail ? 'flex-col px-2' : 'justify-between px-4'}`}>
        {isRail ? (
          <div className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#0D0D0D]">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5.5 6.5H18.5L5.5 17.5H18.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="5.5" cy="6.5" r="1.9" fill="#fff" />
              <circle cx="18.5" cy="6.5" r="1.9" fill="#fff" />
              <circle cx="5.5" cy="17.5" r="1.9" fill="#fff" />
              <circle cx="18.5" cy="17.5" r="2.3" fill="#A78BFA" />
            </svg>
          </div>
        ) : (
          <OrgOsLogo />
        )}
        {mobileOpen ? (
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E8E8EC] text-[#72727E] md:hidden"
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleCollapsed}
            title={isRail ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isRail ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#9CA3AF] transition hover:bg-[#f5f6f8] hover:text-[#323338] md:flex"
          >
            {isRail ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        )}
      </div>

      {/* New Chat button */}
      {showNav('alexChat') && (
        <div className={isRail ? 'px-2 pb-2' : 'px-2.5 pb-2'}>
          <button
            type="button"
            onClick={handleNewChat}
            title={isRail ? 'New chat' : undefined}
            className={`flex w-full cursor-pointer items-center rounded-md border border-[#e6e9ef] bg-white text-[13px] font-medium text-[#323338] transition hover:bg-[#f5f6f8] ${
              isRail ? 'justify-center px-0 py-2' : 'gap-2 px-3 py-2'
            }`}
          >
            <IconPlus />
            {!isRail && 'New chat'}
          </button>
          </div>
      )}

      {/* Nav */}
      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <nav className="border-t border-[#e6e9ef] px-2.5 py-1.5">
          {showNav('dashboard') && (
            <NavItem href={ROUTES.DASHBOARD} label="Dashboard" icon={<IconDashboard active={isDashboard} />} onNavigate={onClose} />
          )}
          {showNav('alex') && (
            <NavItem href={ROUTES.ALEX} label="Alex" icon={<IconAlex active={isAlex} />} onNavigate={onClose} />
          )}

          {hasWorkspaceGroup && <NavGroupHeader label="Workspace" />}
          {showNav('departments') && (
            <NavItem href={ROUTES.DEPARTMENTS} label="Departments" icon={<IconDepts active={isDepts} />} onNavigate={onClose} />
          )}
          {(showNav('work') || showNav('approvals')) && (
            <NavItem href={ROUTES.WORK} label="Work" icon={<IconWork active={isWork} />} onNavigate={onClose} />
          )}
          {showNav('documents') && (
            <NavItem href={ROUTES.DOCUMENTS} label="Documents" icon={<IconDocs active={isDocs} />} onNavigate={onClose} />
          )}
          {/* Sits beside Documents because it answers the neighbouring question: those are
              the files the team produced, this is what the team UNDERSTANDS. Not behind a
              settings screen - a founder who cannot find what the product believes about
              them has no way to correct it. */}
          <NavItem href={ROUTES.KNOWLEDGE} label="What Alex knows" icon={<IconKnowledge active={isKnowledge} />} onNavigate={onClose} />
          {/* Promoted out of the old "AI Operations" section, which is gone - see the note
              below the Setup group. Calendar is the one item in there people actually use, and
              a collapsed section is a place things go to be forgotten. */}
          {showNav('planner') && (
            <NavItem href={ROUTES.PLANNER} label="Calendar" icon={<IconPlanner active={isPlanner} />} onNavigate={onClose} />
          )}

          {hasPeopleGroup && <NavGroupHeader label="People" />}
          {showNav('team') && (
            <NavItem href={ROUTES.TEAM} label="Invitations" icon={<IconTeam active={isTeam} />} onNavigate={onClose} />
          )}
          {showNav('hiring') && (
            <NavItem href={ROUTES.HIRING} label="Hiring" icon={<IconHiring active={isHiring} />} onNavigate={onClose} />
          )}
          {showNav('hiring') && (
            <NavItem href={ROUTES.MARKETPLACE} label="Marketplace" icon={<IconMarketplace active={isMarketplace} />} onNavigate={onClose} />
          )}

          {hasSetupGroup && <NavGroupHeader label="Setup" />}
          {showNav('integrations') && (
            <NavItem href={ROUTES.INTEGRATIONS} label="Integrations" icon={<IconIntegrations active={isIntegrations} />} onNavigate={onClose} />
          )}
          {showNav('settings') && (
            <NavItem href={ROUTES.SETTINGS} label="Settings" icon={<IconSettings active={isSettings} />} onNavigate={onClose} />
          )}

          {/* Three collapsible sections used to sit here - "AI Operations" (Orchestrator,
              Workflows, Calendar), "Communication" (Discussions, Agent Chat) and "Configure"
              (AI Models, Metrics) - and they are hidden from the nav on request: seven entries
              nobody was using, which made the nine that matter harder to find. On a first
              sign-up they read as features to understand before starting.

              HIDDEN, NOT DELETED. Every route still exists and still renders, so a direct URL
              or an existing bookmark works exactly as before and nothing downstream breaks.
              Restoring a section is putting its block back here. Calendar was the one item
              worth keeping and has moved up into Workspace. */}
        </nav>
      </div>

      {/* Workspace badge */}
      {activeWorkspace && !isRail && (
        <div className="mx-2.5 mb-2 shrink-0 rounded-lg border border-[#e6e9ef] bg-white px-3 py-2">
          <p className="mb-0.5 text-[10px] font-medium uppercase tracking-[0.04em] text-[#9aa0b3]">Workspace</p>
          <p className="truncate text-[13px] font-medium text-[#323338]">{activeWorkspace.name}</p>
        </div>
      )}

      {/* User profile */}
      <div className={`shrink-0 border-t border-[#e6e9ef] ${isRail ? 'flex flex-col items-center gap-1 p-2' : 'p-2.5'}`}>
        {isRail ? (
          <>
            <div
              title={`${firstName} ${lastName}`.trim()}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0D0D0D] text-[11px] font-bold text-white"
            >
              {initials}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="flex h-8 w-8 items-center justify-center rounded-[7px] text-[#9CA3AF] transition-all hover:bg-[#F0F0F2] hover:text-[#374151]"
            >
              <IconSignOut />
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2.5 px-2 pb-1.5 pt-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0D0D0D] text-[11px] font-bold text-white">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-[#323338]">{firstName} {lastName}</p>
                <p className="truncate text-[12px] text-[#676879]">{userProfile?.email ?? ''}</p>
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
          </>
        )}
      </div>
    </aside>
    </CollapseContext.Provider>
  )
}
