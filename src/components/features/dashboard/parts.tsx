'use client'

import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { avatarFromSlug } from '@/lib/agentAvatars'
import { CONNECTOR_CATALOG } from '@/lib/integrations/catalog'

// The card every dashboard section sits in.
export function Panel({ title, count, action, children, className = '' }: {
  title: ReactNode
  count?: number
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`min-w-0 rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-4 shadow-soft sm:p-5 ${className}`}>
      <header className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="flex min-w-0 items-center gap-2 text-[14px] font-bold tracking-[-0.01em] text-[var(--orgos-text)]">
          <span className="truncate">{title}</span>
          {!!count && <span className="rounded-full bg-[#5B3DF5] px-2 py-0.5 text-[11px] font-bold text-white">{count}</span>}
        </h2>
        {action}
      </header>
      {children}
    </section>
  )
}

// "View all" style link for a panel header.
export function PanelLink({ href, children = 'View all' }: { href: string; children?: ReactNode }) {
  return (
    <Link href={href} className="group inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[12px] font-semibold text-[var(--orgos-text-secondary)] transition hover:bg-[#f3f0fa] hover:text-[var(--orgos-text)]">
      {children}
      <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  )
}

// What a section says when it has nothing to show.
export function EmptyNote({ title, hint }: { title: string; hint?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--orgos-border)] px-4 py-6 text-center">
      <p className="text-[13px] font-semibold text-[var(--orgos-text-secondary)]">{title}</p>
      {hint && <p className="mt-1 text-[12px] text-[var(--orgos-text-muted)]">{hint}</p>}
    </div>
  )
}

// Placeholder rows while a section loads.
export function SkeletonRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="h-8 w-8 animate-pulse rounded-full bg-[#efebe4]" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-3/4 animate-pulse rounded bg-[#efebe4]" />
            <div className="h-2.5 w-1/2 animate-pulse rounded bg-[#efebe4]" />
          </div>
        </div>
      ))}
    </div>
  )
}

// An AI employee's portrait from the backend's slug, or their initial.
export function AgentFace({ slug, name, size = 32, live = false }: { slug?: string | null; name: string; size?: number; live?: boolean }) {
  const [broken, setBroken] = useState(false)
  const src = broken ? null : avatarFromSlug(slug)
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- small fixed portrait
        <img src={src} alt="" width={size} height={size} className="h-full w-full rounded-full bg-[#f1edff] object-cover" onError={() => setBroken(true)} />
      ) : (
        <span className="grid h-full w-full place-items-center rounded-full bg-[#f1edff] text-[12px] font-bold text-[#5B3DF5]">
          {(name || '?').slice(0, 1).toUpperCase()}
        </span>
      )}
      {live && <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 animate-pulse rounded-full border-2 border-[var(--orgos-surface)] bg-[#22C55E]" />}
    </span>
  )
}

// A row of tabs that reads as one control.
export function Segmented<T extends string>({ options, value, onChange, label }: {
  options: { value: T; label: ReactNode }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-[#f3efe8] p-1">
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition ${
            o.value === value ? 'bg-white text-[var(--orgos-text)] shadow-soft' : 'text-[var(--orgos-text-secondary)] hover:text-[var(--orgos-text)]'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// "seo_specialist" -> "SEO specialist", as people read role names.
export const prettyRole = (role: string) =>
  role.replace(/_/g, ' ').replace(/\b(seo|geo|sdr|ai|crm|hr)\b/gi, m => m.toUpperCase()).replace(/^\w/, c => c.toUpperCase())

// A tool's own name from the connector catalog, e.g. "linkedin" -> "LinkedIn".
export const toolName = (provider: string) =>
  CONNECTOR_CATALOG.find(c => c.id === provider || c.pipedreamApp === provider)?.name ?? prettyRole(provider)
