'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { clearAuthSession } from '@/lib/auth/session'
import { greetingName } from '@/lib/auth/display-name'
import { useAuthStore } from '@/stores/auth.store'
import { clearPageCache } from '@/lib/pageCache'
import { ROUTES } from '@/lib/constants'
import { useChatStore } from '@/stores/chat.store'
import { ChevronDown, ChevronsLeft, ChevronsRight, LogOut, Settings, UserRound, X } from 'lucide-react'
import { UserAvatar, userInitials } from '@/components/ui/UserAvatar'
import { OrgOsLogo } from '@/components/ui/OrgOsLogo'
import { AgentraMark } from '@/components/brand/AgentraMark'
import { can, isDepartmentScoped, NAV_PERMISSIONS } from '@/lib/auth/permissions'

// When true, the sidebar renders as an icon-only rail.
const CollapseContext = createContext(false)

// ── SVG icons ─────────────────────────────────────────────────────────────────

function navCls(active: boolean) {
  return `shrink-0 ${active ? 'text-[var(--sidebar-foreground)]' : 'text-white/40'}`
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

// Retained - "What Alex knows" now lives on the Alex page, not as its own nav item.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function IconKnowledge({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <path d="M2 2.5h4a1.5 1.5 0 011.5 1.5v7.5A1.2 1.2 0 006.4 11H2V2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
      <path d="M12 2.5H8a1.5 1.5 0 00-1.5 1.5v7.5A1.2 1.2 0 017.6 11H12V2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
    </svg>
  )
}

function IconPlaybook({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <path d="M2 2.5h3.5A1.5 1.5 0 0 1 7 4v8a1.2 1.2 0 0 0-1.2-1.2H2V2.5zM12 2.5H8.5A1.5 1.5 0 0 0 7 4v8a1.2 1.2 0 0 1 1.2-1.2H12V2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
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

function IconInvite({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <rect x="1.5" y="3" width="11" height="8" rx="1.6" stroke="currentColor" strokeWidth="1.3"/>
      <path d="M2 4l5 3.6L12 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

function IconActivity({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <path d="M1.5 7.5h2.2l1.6-4.5 3 8 1.7-3.5h2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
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

// Two arrows chasing each other: work that comes round again.
function IconRoutines({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={navCls(active)}>
      <path d="M2.5 6.5A4.5 4.5 0 0 1 10.6 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      <path d="M11.5 7.5A4.5 4.5 0 0 1 3.4 10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      <path d="M10.9 1.8 10.6 4l-2.2-.3M3.1 12.2l.3-2.2 2.2.3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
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
  active: activeOverride,
}: {
  href: string
  label: string
  icon: React.ReactNode
  badge?: number
  onNavigate?: () => void
  /** For an item that owns more than its own path - Alex is also every /chat conversation. */
  active?: boolean
}) {
  const pathname = usePathname()
  const collapsed = useContext(CollapseContext)
  const active = activeOverride ?? (pathname === href || pathname.startsWith(href + '/'))
  return (
    <Link
      href={href}
      onClick={onNavigate}
      title={collapsed ? label : undefined}
      className={`mb-0.5 flex w-full items-center rounded-lg py-2 text-left text-[13px] transition-colors duration-100 ${
        collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5'
      } ${
        active
          ? 'bg-[var(--sidebar-accent)] font-medium text-[var(--sidebar-foreground)]'
          : 'font-normal text-white/55 hover:bg-[var(--sidebar-accent)] hover:text-[var(--sidebar-foreground)]'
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
        <div className="mx-2.5 my-1.5 border-t border-[var(--sidebar-border)]" />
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
        <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-white/35">{label}</span>
        <IconChevron open={open} />
      </button>
      {open && <div>{children}</div>}
    </div>
  )
}

// ── Static group header (non-collapsible) ──────────────────────────────────────

function NavGroupHeader({ label }: { label: string }) {
  const collapsed = useContext(CollapseContext)
  if (collapsed) return <div className="mx-2.5 my-1.5 border-t border-[var(--sidebar-border)]" />
  return (
    <p className="px-2.5 pb-0.75 pt-3 text-[11px] font-medium uppercase tracking-[0.05em] text-white/35">
      {label}
    </p>
  )
}

function UserMenu({
  isRail,
  initials,
  name,
  email,
  workspace,
  avatarUrl,
  onSignOut,
  onNavigate,
}: {
  isRail: boolean
  initials: string
  name: string
  email: string
  workspace: string
  avatarUrl?: string | null
  onSignOut: () => void
  onNavigate?: () => void
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const go = () => {
    setOpen(false)
    onNavigate?.()
  }

  return (
    <div ref={wrapRef} className={`relative shrink-0 border-t border-[var(--sidebar-border)] ${isRail ? 'p-2' : 'px-2.5 py-2.5'}`}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={name || 'Account'}
        className={`flex w-full items-center rounded-lg transition ${
          isRail ? 'justify-center p-0.5' : 'gap-2.5 px-1.5 py-1.5'
        } ${open ? 'bg-white/10' : 'hover:bg-white/[0.08]'}`}
      >
        <UserAvatar src={avatarUrl} initials={initials} size={isRail ? 32 : 34} />
        {!isRail && (
          <>
            <span className="min-w-0 flex-1 text-left">
              <span className="block truncate text-[13px] font-semibold leading-tight text-[var(--sidebar-foreground)]">
                {name}
              </span>
              {workspace && (
                <span className="mt-0.5 block truncate text-[11px] leading-tight text-white/40">
                  {workspace}
                </span>
              )}
            </span>
            <ChevronDown
              size={14}
              className={`shrink-0 text-white/35 transition-transform ${open ? 'rotate-180' : ''}`}
            />
          </>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute z-50 overflow-hidden rounded-xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] py-1.5 shadow-soft-lg ${
            isRail
              ? 'bottom-2 left-[calc(100%+8px)] w-56'
              : 'bottom-[calc(100%+8px)] left-2.5 right-2.5'
          }`}
        >
          <div className="border-b border-[var(--orgos-border)] px-3 py-2.5">
            <p className="truncate text-[13px] font-semibold text-[var(--orgos-text)]">{name}</p>
            {email && <p className="truncate text-[12px] text-[var(--orgos-text-muted)]">{email}</p>}
            {workspace && (
              <p className="mt-0.5 truncate text-[11px] text-[var(--orgos-text-muted)]">{workspace}</p>
            )}
          </div>
          <Link
            href={`${ROUTES.SETTINGS}?tab=account`}
            role="menuitem"
            onClick={go}
            className="flex items-center gap-2.5 px-3 py-2 text-[13px] text-[var(--orgos-text)] hover:bg-[var(--orgos-surface-subtle)]"
          >
            <UserRound size={14} className="text-[var(--orgos-text-muted)]" />
            Profile
          </Link>
          <Link
            href={ROUTES.SETTINGS}
            role="menuitem"
            onClick={go}
            className="flex items-center gap-2.5 px-3 py-2 text-[13px] text-[var(--orgos-text)] hover:bg-[var(--orgos-surface-subtle)]"
          >
            <Settings size={14} className="text-[var(--orgos-text-muted)]" />
            Settings
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onSignOut()
            }}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-[var(--orgos-text)] hover:bg-[var(--orgos-surface-subtle)]"
          >
            <LogOut size={14} className="text-[var(--orgos-text-muted)]" />
            Log out
          </button>
        </div>
      )}
    </div>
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
  // Narrow selectors - subscribing to the whole store re-rendered the sidebar on
  // every auth-store change. (useChatInit runs once in the dashboard layout.)
  const userProfile = useAuthStore(s => s.userProfile)
  const activeWorkspace = useAuthStore(s => s.activeWorkspace)
  const companyLogo = activeWorkspace?.logo_url || null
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

  const handleSignOut = () => {
    clearPageCache()
    clearAuthSession()
    router.push(ROUTES.LOGIN)
  }

  const firstName = greetingName(userProfile, 'User')
  const lastName = userProfile?.last_name || ''
  const initials = userInitials(userProfile?.first_name, lastName, userProfile?.email)

  const isDashboard = pathname === ROUTES.DASHBOARD
  // Alex's chat lives at /chat, so being in a conversation with him is being on Alex. A chat
  // with one of the team (Reese, Quinn…) lives at /chat too, but belongs to their department.
  const chatId = pathname.startsWith(ROUTES.CHAT + '/') ? pathname.slice(ROUTES.CHAT.length + 1) : ''
  const inEmployeeChat = useChatStore(s => !!chatId && s.sessions.some(x => x.id === chatId && x.sessionKind === 'employee'))
  const isAlex = pathname === ROUTES.ALEX || pathname.startsWith(ROUTES.ALEX + '/')
    || ((pathname === ROUTES.CHAT || !!chatId) && !inEmployeeChat)
  const isDepts = pathname === ROUTES.DEPARTMENTS || pathname.startsWith(ROUTES.DEPARTMENTS + '/') || inEmployeeChat
  const isWork = pathname === ROUTES.WORK || pathname.startsWith(ROUTES.WORK + '/')
  const isDocs = pathname === ROUTES.DOCUMENTS || pathname.startsWith(ROUTES.DOCUMENTS + '/')
  const isPlaybook = pathname.startsWith(ROUTES.PLAYBOOK)
  const isIntegrations = pathname === ROUTES.INTEGRATIONS || pathname.startsWith(ROUTES.INTEGRATIONS + '/')
  const isTeam = pathname === ROUTES.TEAM || pathname.startsWith(ROUTES.TEAM + '/')
  const isMembers = pathname === ROUTES.MEMBERS || pathname.startsWith(ROUTES.MEMBERS + '/')
  const isActivity = pathname === ROUTES.ACTIVITY || pathname.startsWith(ROUTES.ACTIVITY + '/')
  const isHiring = pathname === ROUTES.HIRING || pathname.startsWith(ROUTES.HIRING + '/')
  const isMarketplace = pathname === ROUTES.MARKETPLACE || pathname.startsWith(ROUTES.MARKETPLACE + '/')
  const isPlanner = pathname.startsWith(ROUTES.PLANNER)
  const isRoutines = pathname.startsWith(ROUTES.ROUTINES)

  const showNav = (key: keyof typeof NAV_PERMISSIONS) => {
    const perm = NAV_PERMISSIONS[key]
    if (!perm) return !isDepartmentScoped(workspaceAccess)
    return can(workspaceAccess, perm)
  }

  // A teammate scoped to one department sees it by name: it is their team, not a directory.
  const scopedDepts = isDepartmentScoped(workspaceAccess)
    ? (workspaceAccess?.departments ?? []).map(d => d.name).filter(Boolean)
    : []
  const departmentsLabel = (scopedDepts.length === 1 && scopedDepts[0]) || 'Departments'

  const hasWorkspaceGroup = showNav('departments') || showNav('work') || showNav('approvals') || showNav('documents')
  // The People group (Hiring, Marketplace) is hidden for now, not removed: flip this to
  // bring it back. Every route still works from a direct link.
  const SHOW_PEOPLE_GROUP = false
  const hasPeopleGroup = SHOW_PEOPLE_GROUP && showNav('hiring')
  const hasSetupGroup = showNav('integrations')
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
        'scrollbar-none flex h-full flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar)]',
        mobileOpen
          ? 'fixed inset-y-0 left-0 z-50 h-[100dvh] w-[min(280px,92vw)] shadow-xl'
          : isRail ? 'relative h-full w-16 shrink-0' : 'relative h-full w-[260px] shrink-0',
      ].join(' ')}
    >

      {!mobileOpen && (
        <button
          type="button"
          onClick={toggleCollapsed}
          title={isRail ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={isRail ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute -right-3 top-[22px] z-50 hidden h-6 w-6 items-center justify-center rounded-full border border-[#E7E2EF] bg-white text-[#1D1A2B] shadow-[0_1px_4px_rgba(0,0,0,0.25)] transition hover:scale-110 md:flex"
        >
          {isRail ? <ChevronsRight size={14} strokeWidth={2.4} /> : <ChevronsLeft size={14} strokeWidth={2.4} />}
        </button>
      )}

      {/* Logo */}
      <div className={`flex items-center gap-2 pb-3.5 pt-5 ${isRail ? 'flex-col px-2' : 'justify-between px-4'}`}>
        {companyLogo ? (
          // White-label: the company's own logo stands in for Agentra's mark and name.
          // eslint-disable-next-line @next/next/no-img-element -- a stored data URL
          <div className="flex min-w-0 items-center gap-2.5">
            <img src={companyLogo} alt={activeWorkspace?.name ?? 'Company logo'}
              className="h-9 w-9 shrink-0 rounded-lg object-contain" />
            {/* The logo is a symbol and often says nothing on its own: the name sits beside it. */}
            {!isRail && activeWorkspace?.name && (
              <span className="min-w-0 truncate text-[15px] font-semibold tracking-[-0.01em] text-white" title={activeWorkspace.name}>
                {activeWorkspace.name}
              </span>
            )}
          </div>
        ) : isRail ? (
          <AgentraMark size={34} />
        ) : (
          <OrgOsLogo light />
        )}
        {mobileOpen && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 text-white/70 md:hidden"
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* No logo yet (none on the website, none uploaded): Agentra's stays, with a faint pointer
          for whoever can change it. */}
      {!companyLogo && !isRail && workspaceAccess?.is_full_access && (
        <Link
          href={`${ROUTES.SETTINGS}?tab=company`}
          onClick={onClose}
          className="-mt-2 mb-1 block px-4 text-[11px] text-white/35 transition hover:text-white/70"
        >
          You can upload your logo from Settings
        </Link>
      )}

      {/* Nav */}
      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <nav className="px-2.5 py-1.5">
          {showNav('dashboard') && (
            <NavItem href={ROUTES.DASHBOARD} label="Dashboard" icon={<IconDashboard active={isDashboard} />} onNavigate={onClose} />
          )}
          {showNav('alex') && (
            <NavItem href={ROUTES.ALEX} label="Alex" icon={<IconAlex active={isAlex} />} active={isAlex} onNavigate={onClose} />
          )}

          {hasWorkspaceGroup && <NavGroupHeader label="Workspace" />}
          {showNav('departments') && (
            <NavItem href={ROUTES.DEPARTMENTS} label={departmentsLabel} icon={<IconDepts active={isDepts} />} active={isDepts} onNavigate={onClose} />
          )}
          {(showNav('work') || showNav('approvals')) && (
            <NavItem href={ROUTES.WORK} label="Work" icon={<IconWork active={isWork} />} onNavigate={onClose} />
          )}
          {showNav('documents') && (
            <><NavItem href={ROUTES.PLAYBOOK} label="Playbook" icon={<IconPlaybook active={isPlaybook} />} onNavigate={onClose} />
            <NavItem href={ROUTES.DOCUMENTS} label="Documents" icon={<IconDocs active={isDocs} />} onNavigate={onClose} /></>
          )}
          {/* Promoted out of the old "AI Operations" section, which is gone - see the note
              below the Setup group. Calendar is the one item in there people actually use, and
              a collapsed section is a place things go to be forgotten. */}
          {showNav('planner') && (
            <NavItem href={ROUTES.PLANNER} label="Calendar" icon={<IconPlanner active={isPlanner} />} onNavigate={onClose} />
          )}
          {showNav('routines') && (
            <NavItem href={ROUTES.ROUTINES} label="Routines" icon={<IconRoutines active={isRoutines} />} onNavigate={onClose} />
          )}

          {/* Team, Invitations and Activity sit with the workspace, not under People. */}
          {showNav('activity') && (
            <NavItem href={ROUTES.ACTIVITY} label="Activity" icon={<IconActivity active={isActivity} />} onNavigate={onClose} />
          )}
          {showNav('members') && (
            <NavItem href={ROUTES.MEMBERS} label="Team" icon={<IconTeam active={isMembers} />} onNavigate={onClose} />
          )}
          {showNav('team') && (
            <NavItem href={ROUTES.TEAM} label="Invitations" icon={<IconInvite active={isTeam} />} onNavigate={onClose} />
          )}

          {hasPeopleGroup && <NavGroupHeader label="People" />}
          {hasPeopleGroup && (
            <NavItem href={ROUTES.HIRING} label="Hiring" icon={<IconHiring active={isHiring} />} onNavigate={onClose} />
          )}
          {hasPeopleGroup && (
            <NavItem href={ROUTES.MARKETPLACE} label="Marketplace" icon={<IconMarketplace active={isMarketplace} />} onNavigate={onClose} />
          )}

          {hasSetupGroup && <NavGroupHeader label="Setup" />}
          {showNav('integrations') && (
            <NavItem href={ROUTES.INTEGRATIONS} label="Connectors" icon={<IconIntegrations active={isIntegrations} />} onNavigate={onClose} />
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

      <UserMenu
        isRail={isRail}
        initials={initials}
        name={`${firstName} ${lastName}`.trim()}
        email={userProfile?.email ?? ''}
        workspace={activeWorkspace?.name ?? ''}
        avatarUrl={userProfile?.avatar_url}
        onSignOut={handleSignOut}
        onNavigate={onClose}
      />
    </aside>
    </CollapseContext.Provider>
  )
}
